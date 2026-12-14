import { z } from "zod";

/**
 * Typed, validated environment. Importing this module (from payload.config.ts
 * and instrumentation.ts) makes the app fail at startup or build time with a
 * readable list of problems instead of breaking later at runtime.
 *
 * Server-only. The only values that reach the browser are the NEXT_PUBLIC_ ones.
 */

const emptyToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);
const optional = <T extends z.ZodTypeAny>(schema: T) => z.preprocess(emptyToUndefined, schema.optional());
const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

/** One email address, or several separated by commas. */
const emailList = z.string().refine(
  (value) => splitList(value).every((address) => z.string().email().safeParse(address).success),
  "must be an email address, or several separated by commas",
);

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    // Site
    NEXT_PUBLIC_SITE_URL: z
      .string()
      .url("must be a full URL such as https://example.com")
      .refine((value) => !value.endsWith("/"), "must not end with a slash"),
    NEXT_PUBLIC_HIDE_DRAFT_MARKERS: optional(z.string()),
    /** Extra origins allowed to call the API / admin (comma separated). The site URL is always allowed. */
    ALLOWED_ORIGINS: optional(z.string()),

    // Payload
    PAYLOAD_SECRET: z.string().min(32, "must be at least 32 characters (openssl rand -hex 32)"),
    PREVIEW_SECRET: z.string().min(16, "must be at least 16 characters (openssl rand -hex 24)"),
    DATABASE_URI: z
      .string()
      .url("must be a postgres connection URL")
      .refine((value) => /^postgres(ql)?:\/\//.test(value), "must start with postgres:// or postgresql://"),

    // Media storage (S3 / Cloudflare R2). All-or-nothing; empty means local disk.
    S3_BUCKET: optional(z.string()),
    S3_REGION: optional(z.string()),
    S3_ENDPOINT: optional(z.string().url()),
    S3_ACCESS_KEY_ID: optional(z.string()),
    S3_SECRET_ACCESS_KEY: optional(z.string()),
    S3_PUBLIC_URL: optional(z.string().url()),

    // Email (SMTP). All-or-nothing; without it, brief submissions are stored but not emailed.
    SMTP_HOST: optional(z.string()),
    SMTP_PORT: optional(z.coerce.number().int().min(1).max(65535)),
    SMTP_USER: optional(z.string()),
    SMTP_PASS: optional(z.string()),
    SMTP_FROM: optional(z.string().email()),

    // Cloudflare Turnstile. Both or neither; without them the form relies on the honeypot and rate limit.
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional(z.string()),
    TURNSTILE_SECRET_KEY: optional(z.string()),

    // Who receives the project briefs sent from /briefus. Each takes one address or several separated
    // by commas. Either or both; with neither, the site's contact email (Settings → Site settings) is used.
    HR_EMAIL: optional(emailList),
    HR_EMAIL1: optional(emailList),
    // ClickUp "email to task" address(es). Each new brief is also sent here as a separate, plain-text email
    // (BCC only), so ClickUp opens a task for it. Empty = no ClickUp copy.
    CLICKUP_EMAIL: optional(emailList),
    // Subject of the ClickUp copy, which becomes the task name. The visitor's name is appended.
    CLICKUP_SUBJECT: optional(z.string()),

    // Wit, the site chat (Claude API). Without a key the chat and the "Ask Wit" bars are not shown.
    ANTHROPIC_API_KEY: optional(z.string()),
  })
  .superRefine((env, ctx) => {
    const groups: Record<string, (keyof typeof env)[]> = {
      "Media storage (S3_*)": ["S3_BUCKET", "S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_URL"],
      "Email (SMTP_*)": ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"],
      Turnstile: ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"],
    };
    for (const [label, keys] of Object.entries(groups)) {
      const set = keys.filter((key) => env[key] !== undefined);
      if (set.length > 0 && set.length < keys.length) {
        const missing = keys.filter((key) => env[key] === undefined);
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [label],
          message: `incomplete: also set ${missing.join(", ")}`,
        });
      }
    }
    // SMTP_FROM defaults to the SMTP login when that is an email address (true for most providers).
    if (env.SMTP_HOST && !env.SMTP_FROM && !z.string().email().safeParse(env.SMTP_USER).success) {
      ctx.addIssue({
        code: "custom",
        path: ["SMTP_FROM"],
        message: "set SMTP_FROM (the sender address); SMTP_USER is not an email address, so it cannot be used instead",
      });
    }
    // Production must be served over https. Plain http is only accepted for localhost, so a
    // production build can still be tested on your own machine.
    const { protocol, hostname } = new URL(env.NEXT_PUBLIC_SITE_URL);
    const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
    const isProduction = env.NODE_ENV === "production";
    if (isProduction && protocol !== "https:" && !isLocal) {
      ctx.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_SITE_URL"],
        message: "must use https:// in production (http is only allowed for localhost)",
      });
    }
    // Turnstile is skipped locally (development, or a localhost URL) when its keys are empty, but a real
    // production site must verify visitors.
    if (isProduction && !isLocal && !env.TURNSTILE_SECRET_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["TURNSTILE_SECRET_KEY"],
        message:
          "required in production (NEXT_PUBLIC_TURNSTILE_SITE_KEY too). It may be left empty only for local development.",
      });
    }
  });

export type Env = z.infer<typeof schema>;

function load(): Env {
  const result = schema.safeParse(process.env);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`);
  throw new Error(`Invalid environment configuration:\n${lines.join("\n")}\nSee .env.example.`);
}

export const env: Env = load();

export const features = {
  s3: Boolean(env.S3_BUCKET),
  smtp: Boolean(env.SMTP_HOST),
  turnstile: Boolean(env.TURNSTILE_SECRET_KEY),
  chat: Boolean(env.ANTHROPIC_API_KEY),
} as const;

/** The site itself plus anything listed in ALLOWED_ORIGINS. Used for CORS/CSRF and the contact form. */
export const allowedOrigins: string[] = [
  env.NEXT_PUBLIC_SITE_URL,
  ...(env.ALLOWED_ORIGINS?.split(",")
    .map((value) => value.trim().replace(/\/+$/, ""))
    .filter(Boolean) ?? []),
];

/**
 * Whether a browser `Origin` header may call our endpoints. Besides the list above, any localhost
 * origin is accepted outside production, so the dev server works on whichever port Next picks.
 */
export function isAllowedOrigin(origin: string): boolean {
  if (allowedOrigins.includes(origin)) return true;
  if (env.NODE_ENV === "production") return false;
  try {
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

/** Sender address of outgoing email: SMTP_FROM, or the SMTP login when that is an email address. */
export const smtpFrom: string = env.SMTP_FROM ?? env.SMTP_USER ?? "";

/** ClickUp "email to task" addresses that get a BCC copy of every new brief. */
export const clickUpRecipients: string[] = splitList(env.CLICKUP_EMAIL ?? "");

/** Addresses that receive project briefs: everything listed in HR_EMAIL and HR_EMAIL1, without repeats. */
export const hrRecipients: string[] = [
  ...new Set([env.HR_EMAIL, env.HR_EMAIL1].flatMap((value) => splitList(value ?? "").map((a) => a.toLowerCase()))),
];
