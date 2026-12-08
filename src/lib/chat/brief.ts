import type Anthropic from "@anthropic-ai/sdk";
import { getPayload } from "payload";
import config from "@payload-config";

import type { BriefAttribution } from "@/lib/briefEmail";
import { notifyTeam } from "@/lib/briefNotify";
import { env } from "@/lib/env";

/** The tool Wit calls to send a brief. `services` are the Brief Us form's options, from the CMS. */
export const briefTool = (services: string[]): Anthropic.Tool => ({
  name: "submit_brief",
  description:
    "Send the visitor's project brief to the Crackwits team. Call it only after the visitor has confirmed a summary. " +
    "Call it once with is_update false when the starter questions and contact details are done, and again with is_update true " +
    "whenever the visitor answers further rounds, including every answer collected so far.",
  // Inputs stream as they are generated; parseBrief() validates them, since streamed input is not checked by the API.
  eager_input_streaming: true,
  input_schema: {
    type: "object",
    properties: {
      full_name: { type: "string", description: "Visitor's full name" },
      email: { type: "string", description: "Visitor's email address" },
      phone: { type: "string", description: "Phone number including country code, e.g. +971 50 123 4567" },
      company: { type: "string", description: "Brand or company name, empty if not given" },
      services: {
        type: "array",
        items: { type: "string", enum: services },
        description: "Services the visitor is interested in",
      },
      answers: {
        type: "array",
        description: "Every questionnaire answer collected so far",
        items: {
          type: "object",
          properties: {
            section: { type: "string", description: "Questionnaire section, e.g. Website or About the business" },
            question: { type: "string" },
            answer: { type: "string" },
          },
          required: ["section", "question", "answer"],
          additionalProperties: false,
        },
      },
      summary: { type: "string", description: "Two or three sentences summarising what the visitor needs" },
      is_update: { type: "boolean", description: "false for the first send, true for later sends with more answers" },
    },
    required: ["full_name", "email", "phone", "company", "services", "answers", "summary", "is_update"],
    additionalProperties: false,
  },
});

export type ChatBrief = {
  fullName: string;
  email: string;
  phone: string;
  company: string;
  services: string[];
  answers: { section: string; question: string; answer: string }[];
  summary: string;
  isUpdate: boolean;
};

/** Removes control characters and collapses whitespace, like the Brief Us form route. */
const clean = (value: string): string =>
  value
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
const str = (value: unknown, max: number): string => (typeof value === "string" ? clean(value).slice(0, max) : "");

/** Validates the model's tool input; returns the cleaned brief, or a reason to send back to the model. */
export function parseBrief(input: unknown, services: string[]): { brief: ChatBrief } | { error: string } {
  if (!input || typeof input !== "object") return { error: "Input must be an object." };
  const i = input as Record<string, unknown>;
  const fullName = str(i.full_name, 120);
  const email = str(i.email, 254);
  const phone = str(i.phone, 40);
  if (!fullName) return { error: "full_name is missing." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "email is missing or invalid." };
  if (!/^\+?[0-9 ()\-.]{6,25}$/.test(phone)) return { error: "phone is missing or invalid; include the country code." };
  const allowed = new Set(services);
  const picked = Array.isArray(i.services)
    ? i.services.filter((s): s is string => typeof s === "string" && allowed.has(s))
    : [];
  if (picked.length === 0) return { error: `services must list at least one of: ${services.join(", ")}.` };
  if (typeof i.is_update !== "boolean") return { error: "is_update must be true or false." };
  const answers = (Array.isArray(i.answers) ? i.answers : [])
    .slice(0, 300)
    .map((a) => {
      const r = (a ?? {}) as Record<string, unknown>;
      return { section: str(r.section, 80), question: str(r.question, 300), answer: str(r.answer, 2000) };
    })
    .filter((a) => a.question && a.answer);
  return {
    brief: {
      fullName,
      email,
      phone,
      company: str(i.company, 160),
      services: [...new Set(picked)],
      answers,
      summary: str(i.summary, 2000),
      isUpdate: i.is_update,
    },
  };
}

/**
 * Stores the brief under Content → Briefs and emails the team. A later round (is_update) replaces the
 * answers on the brief this chat already sent, so one project stays one entry; a new project from the
 * same chat ("Brief another project") is a new entry.
 */
export async function saveChatBrief(
  brief: ChatBrief,
  meta: { chatRef: string; attribution: BriefAttribution },
): Promise<void> {
  const payload = await getPayload({ config });
  const data = {
    fullName: brief.fullName,
    email: brief.email,
    phone: brief.phone,
    company: brief.company || undefined,
    services: brief.services.map((label) => ({ label })),
    summary: brief.summary || undefined,
    answers: brief.answers,
  };

  const existing = brief.isUpdate
    ? await payload.find({
        collection: "form-submissions",
        where: { chatRef: { equals: meta.chatRef } },
        sort: "-createdAt",
        limit: 1,
        depth: 0,
      })
    : null;
  const previous = existing?.docs[0];
  // The first round's attribution is where the visitor came from; stored empty fields read back as null.
  const attribution: BriefAttribution = previous?.attribution
    ? Object.fromEntries(Object.entries(previous.attribution).filter(([, value]) => typeof value === "string"))
    : meta.attribution;

  const submission = previous
    ? await payload.update({
        collection: "form-submissions",
        id: previous.id,
        data,
        context: { disableRevalidate: true },
      })
    : await payload.create({
        collection: "form-submissions",
        data: { ...data, attribution: meta.attribution, source: "chat", chatRef: meta.chatRef, status: "new" },
        context: { disableRevalidate: true },
      });

  await notifyTeam(payload, submission.id, {
    fullName: brief.fullName,
    email: brief.email,
    phone: brief.phone,
    services: brief.services,
    receivedAt: new Date(),
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
    attribution,
    source: "chat",
    isUpdate: Boolean(previous),
    company: brief.company || undefined,
    summary: brief.summary || undefined,
    answers: brief.answers,
  });
}
