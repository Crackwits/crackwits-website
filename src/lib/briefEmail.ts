/**
 * Branded notification email for a new brief. Email clients ignore external CSS and web fonts, so the
 * layout is a table with inline styles. Palette follows the site: ink #252325, muted #51565b / #a9a6b0,
 * Brink Pink #d7586c as the single accent.
 */

export type BriefAttribution = {
  pageUrl?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
};

export type BriefEmailInput = {
  fullName: string;
  email: string;
  phone: string;
  services: string[];
  receivedAt: Date;
  siteUrl: string;
  attribution: BriefAttribution;
};

const INK = "#252325";
const MUTED = "#51565b";
const SOFT = "#a9a6b0";
const LINE = "#e6e4e9";
const ACCENT = "#d7586c";
const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";

const esc = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Only http(s) URLs become links; anything else is shown as plain text. */
const safeHref = (value: string | undefined): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};

const utmRows = (a: BriefAttribution): [string, string][] =>
  (
    [
      ["utm_source", a.utmSource],
      ["utm_medium", a.utmMedium],
      ["utm_campaign", a.utmCampaign],
      ["utm_term", a.utmTerm],
      ["utm_content", a.utmContent],
    ] as [string, string | undefined][]
  ).filter((row): row is [string, string] => Boolean(row[1]));

const row = (label: string, valueHtml: string): string => `
<tr>
  <td style="padding:14px 0;border-top:1px solid ${LINE};width:140px;vertical-align:top;font:600 11px ${FONT};letter-spacing:0.08em;text-transform:uppercase;color:${SOFT};">${esc(label)}</td>
  <td style="padding:14px 0;border-top:1px solid ${LINE};vertical-align:top;font:400 16px/1.5 ${FONT};letter-spacing:-0.01em;color:${INK};">${valueHtml}</td>
</tr>`;

const link = (href: string, label: string): string =>
  `<a href="${esc(href)}" style="color:${INK};text-decoration:underline;text-decoration-color:${ACCENT};word-break:break-all;">${esc(label)}</a>`;

export function briefEmailSubject(fullName: string): string {
  return `New brief from ${fullName}`;
}

export function briefEmailHtml(input: BriefEmailInput): string {
  const { fullName, email, phone, services, receivedAt, siteUrl, attribution } = input;
  const utms = utmRows(attribution);
  const pageHref = safeHref(attribution.pageUrl);
  const referrerHref = safeHref(attribution.referrer);
  const received = receivedAt.toUTCString().replace(" GMT", " UTC");

  const serviceChips = services.length
    ? services
        .map(
          (service) =>
            `<span style="display:inline-block;margin:0 6px 6px 0;padding:6px 12px;border:1px solid ${INK};border-radius:999px;font:400 14px ${FONT};color:${INK};">${esc(service)}</span>`,
        )
        .join("")
    : `<span style="color:${SOFT};">None selected</span>`;

  const sourceRows = [
    row("Page", pageHref ? link(pageHref, attribution.pageUrl ?? "") : esc(attribution.pageUrl ?? "—")),
    row(
      "Came from",
      referrerHref ? link(referrerHref, attribution.referrer ?? "") : esc(attribution.referrer || "Direct"),
    ),
    utms.length
      ? row(
          "Campaign",
          utms
            .map(([key, value]) => `<span style="color:${SOFT};">${esc(key)}</span>&nbsp;&nbsp;${esc(value)}`)
            .join("<br>"),
        )
      : row("Campaign", `<span style="color:${SOFT};">No UTM parameters</span>`),
  ].join("");

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(briefEmailSubject(fullName))}</title></head>
<body style="margin:0;padding:0;background:#f4f3f6;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(fullName)} sent a brief${services.length ? ` about ${esc(services.join(", "))}` : ""}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3f6;padding:32px 12px;">
<tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:6px;overflow:hidden;">
    <tr><td style="background:${INK};padding:26px 36px;">
      <a href="${esc(siteUrl)}" style="font:700 22px ${FONT};letter-spacing:0.04em;color:#ffffff;text-decoration:none;">CRACKWITS<span style="color:${ACCENT};">&#9650;</span></a>
    </td></tr>
    <tr><td style="padding:40px 36px 8px;">
      <div style="font:600 11px ${FONT};letter-spacing:0.1em;text-transform:uppercase;color:${ACCENT};">New project brief</div>
      <h1 style="margin:10px 0 0;font:300 34px/1.1 ${FONT};letter-spacing:-0.04em;color:${INK};">${esc(fullName)} wants to work with us.</h1>
    </td></tr>
    <tr><td style="padding:24px 36px 8px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row("Name", esc(fullName))}
        ${row("Email", link(`mailto:${email}`, email))}
        ${row("Phone", link(`tel:${phone.replace(/[^+\d]/g, "")}`, phone))}
        ${row("Services", serviceChips)}
        ${row("Received", esc(received))}
      </table>
    </td></tr>
    <tr><td style="padding:28px 36px 0;">
      <div style="font:600 11px ${FONT};letter-spacing:0.1em;text-transform:uppercase;color:${ACCENT};">Where it came from</div>
    </td></tr>
    <tr><td style="padding:8px 36px 8px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${sourceRows}</table>
    </td></tr>
    <tr><td style="padding:24px 36px 40px;">
      <a href="mailto:${esc(email)}" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:999px;font:500 15px ${FONT};letter-spacing:-0.01em;">Reply to ${esc(fullName.split(" ")[0] ?? fullName)}</a>
      <p style="margin:18px 0 0;font:400 13px/1.5 ${FONT};color:${MUTED};">Replying to this email answers the sender directly. The brief is also stored in the CMS under Content &rarr; Briefs.</p>
    </td></tr>
    <tr><td style="padding:20px 36px;border-top:1px solid ${LINE};font:400 12px ${FONT};color:${SOFT};">
      Sent automatically by <a href="${esc(siteUrl)}" style="color:${SOFT};">${esc(siteUrl.replace(/^https?:\/\//, ""))}</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

export function briefEmailText(input: BriefEmailInput): string {
  const { fullName, email, phone, services, receivedAt, attribution } = input;
  return [
    "A new project brief was sent through the website.",
    "",
    `Name: ${fullName}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    `Services: ${services.length ? services.join(", ") : "—"}`,
    `Received: ${receivedAt.toISOString()}`,
    "",
    "Where it came from",
    `Page: ${attribution.pageUrl || "—"}`,
    `Came from: ${attribution.referrer || "Direct"}`,
    ...utmRows(attribution).map(([key, value]) => `${key}: ${value}`),
    "",
    "Reply to this email to answer the sender. It is also stored in the CMS under Content → Briefs.",
  ].join("\n");
}
