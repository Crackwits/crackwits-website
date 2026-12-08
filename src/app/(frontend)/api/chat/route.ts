import Anthropic from "@anthropic-ai/sdk";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { briefTool, parseBrief, saveChatBrief } from "@/lib/chat/brief";
import { getChatContext } from "@/lib/chat/prompt";
import { features, isAllowedOrigin } from "@/lib/env";
import { clientIp, rateLimit } from "@/utilities/rateLimit";

export const runtime = "nodejs";

/**
 * Wit, the site chat. The browser keeps the conversation and sends it back with each message; replies
 * stream back as newline-delimited JSON events: {type:"text"}, then {type:"done"} with the messages to
 * append to the history, or {type:"error"}.
 */

/** Short, friendly chat at low cost: the model the old site's chat ran on. */
const MODEL = "claude-haiku-5-5";
const MAX_HISTORY_MESSAGES = 120;
const MAX_BODY_BYTES = 400_000;
const MAX_USER_CHARS = 2_000;
const MAX_TURNS_PER_REQUEST = 4; // model → tool → model, with room for one retry

// Created on first use (reads ANTHROPIC_API_KEY), so a site without a key never constructs it.
let anthropic: Anthropic | null = null;
const getClient = (): Anthropic => (anthropic ??= new Anthropic());

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

const opt = (max: number) =>
  z
    .string()
    .optional()
    .catch(undefined)
    .transform((value) => value?.trim().slice(0, max) || undefined);

const bodySchema = z.object({
  message: z.string(),
  history: z.array(z.unknown()).max(MAX_HISTORY_MESSAGES),
  /** The chat's id, kept in the visitor's session: later brief rounds update the brief it sent. */
  ref: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  attribution: z
    .object({
      pageUrl: opt(500),
      referrer: opt(500),
      utmSource: opt(120),
      utmMedium: opt(120),
      utmCampaign: opt(120),
      utmTerm: opt(120),
      utmContent: opt(120),
    })
    .optional()
    .catch(undefined),
});

const ASSISTANT_BLOCKS = new Set(["text", "thinking", "redacted_thinking", "tool_use"]);
const USER_BLOCKS = new Set(["text", "tool_result"]);

/** Accept only history shaped like what this route itself produced. */
function validHistory(value: unknown[]): value is Anthropic.MessageParam[] {
  return value.every((m) => {
    if (!m || typeof m !== "object") return false;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") return false;
    if (typeof content === "string") return true;
    if (!Array.isArray(content)) return false;
    const allowed = role === "user" ? USER_BLOCKS : ASSISTANT_BLOCKS;
    return content.every((b) => b && typeof b === "object" && allowed.has((b as { type?: string }).type ?? ""));
  });
}

export async function POST(request: NextRequest): Promise<Response> {
  if (!features.chat) return json({ error: "Not found" }, 404);

  // Same-site only: a browser always sends Origin on cross-origin POSTs.
  const origin = request.headers.get("origin");
  if (origin && !isAllowedOrigin(origin)) return json({ error: "Forbidden" }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "Unsupported request" }, 415);

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES)
    return json({ error: "This conversation is too long. Please start a new one." }, 413);

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(JSON.parse(raw));
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  const message = body.message.trim().slice(0, MAX_USER_CHARS);
  if (!message || !validHistory(body.history)) return json({ error: "Bad request" }, 400);

  const ip = clientIp(request.headers);
  const limit = rateLimit(`chat:${ip}`, 40, 10 * 60_000);
  if (!limit.allowed) {
    return json({ error: "You're sending messages quickly. Please wait a few minutes and try again." }, 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  let context: Awaited<ReturnType<typeof getChatContext>>;
  try {
    context = await getChatContext();
  } catch (error) {
    console.error("[chat] could not load the site content:", error instanceof Error ? error.message : error);
    return json({ error: "The chat is unavailable right now. Please try again shortly." }, 503);
  }
  const { system, services, contactEmail } = context;
  const fallback = `Sorry, I can't help with that here. You can reach the team at ${contactEmail}.`;
  const tool = briefTool(services);

  const messages: Anthropic.MessageParam[] = [...body.history, { role: "user", content: message }];
  const added: Anthropic.MessageParam[] = [{ role: "user", content: message }];
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      let briefSent = false;

      try {
        for (let turn = 0; turn < MAX_TURNS_PER_REQUEST; turn++) {
          const response = getClient().messages.stream({
            model: MODEL,
            max_tokens: 8000, // short chat replies; a cost cap, not a quality limit
            cache_control: { type: "ephemeral" },
            output_config: { effort: "low" },
            system,
            tools: [tool],
            messages,
          });
          response.on("text", (delta) => send({ type: "text", text: delta }));

          let reply: Anthropic.Message;
          try {
            reply = await response.finalMessage();
          } catch (error) {
            // A tool input that could not be parsed at all: run the turn again. API errors are real failures.
            if (error instanceof Anthropic.APIError || turn === MAX_TURNS_PER_REQUEST - 1) throw error;
            continue;
          }

          if (reply.stop_reason === "refusal") {
            // Leave the conversation as it was, so the refused exchange is not replayed.
            send({ type: "text", text: fallback });
            send({ type: "done", messages: [] });
            controller.close();
            return;
          }

          messages.push({ role: "assistant", content: reply.content });
          added.push({ role: "assistant", content: reply.content });

          const toolUses = reply.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
          if (toolUses.length === 0) break;

          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const use of toolUses) {
            // A reply cut off by max_tokens can end inside a tool call: never act on a partial input.
            const parsed =
              reply.stop_reason === "max_tokens"
                ? { error: "The input was cut off. Send it again." }
                : use.name === tool.name
                  ? parseBrief(use.input, services)
                  : { error: `Unknown tool ${use.name}` };
            if ("error" in parsed) {
              results.push({ type: "tool_result", tool_use_id: use.id, is_error: true, content: parsed.error });
              continue;
            }
            if (!rateLimit(`chat-brief:${ip}`, 8, 60 * 60_000).allowed) {
              results.push({
                type: "tool_result",
                tool_use_id: use.id,
                is_error: true,
                content: "Too many briefs from this visitor in the last hour.",
              });
              continue;
            }
            try {
              await saveChatBrief(parsed.brief, { chatRef: body.ref, attribution: body.attribution ?? {} });
              briefSent = true;
              results.push({ type: "tool_result", tool_use_id: use.id, content: "Sent. The team has the brief." });
            } catch (error) {
              console.error("[chat] saving the brief failed:", error instanceof Error ? error.message : error);
              results.push({
                type: "tool_result",
                tool_use_id: use.id,
                is_error: true,
                content: "The brief could not be saved.",
              });
            }
          }
          messages.push({ role: "user", content: results });
          added.push({ role: "user", content: results });
          send({ type: "text", text: "\n\n" });
        }

        send({ type: "done", messages: added, briefSent });
      } catch (error) {
        if (error instanceof Anthropic.AuthenticationError) console.error("[chat] ANTHROPIC_API_KEY was rejected");
        else if (error instanceof Anthropic.RateLimitError) console.error("[chat] rate limited by Anthropic");
        else if (error instanceof Anthropic.APIError)
          console.error(`[chat] Anthropic error ${error.status}:`, error.message);
        else console.error("[chat] failed:", error instanceof Error ? error.message : error);
        send({ type: "error", error: `Something went wrong on our side. Please try again, or email ${contactEmail}.` });
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
