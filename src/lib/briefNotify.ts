import type { Payload } from "payload";

import { briefEmailHtml, briefEmailSubject, briefEmailText, type BriefEmailInput } from "@/lib/briefEmail";
import { clickUpRecipients, env, features, hrRecipients } from "@/lib/env";

/**
 * Sends a new brief to ClickUp's "email to task" address(es) as its own email, BCC only, like the old
 * PHP site did. Separate from the team email so its subject (the task name) and plain-text body suit
 * ClickUp, and so a failure here never affects the team email. Chat follow-up rounds are skipped:
 * each would open a duplicate task.
 *
 * Needs SMTP; never throws.
 */
export async function notifyClickUp(
  payload: Payload,
  submissionId: number | string,
  message: BriefEmailInput,
): Promise<void> {
  if (clickUpRecipients.length === 0 || message.isUpdate) return;
  if (!features.smtp && env.NODE_ENV === "production") return;
  try {
    const prefix = env.CLICKUP_SUBJECT?.trim() || "CRACKWITS - Brief us - Website";
    await payload.sendEmail({
      bcc: clickUpRecipients,
      replyTo: message.email,
      // Callers pass cleaned names (no line breaks), so the subject cannot be used for header injection.
      subject: `${prefix} - ${message.fullName}`,
      text: briefEmailText(message),
    });
  } catch (error) {
    const reason = error as { code?: string; response?: string; message?: string };
    const firstLine = (reason.response ?? reason.message ?? "").split(/\r?\n/)[0];
    payload.logger.error(`Brief ${submissionId}: ClickUp email failed. ${reason.code ?? ""} ${firstLine}`.trim());
  }
}

/**
 * Emails the team about a stored brief and marks it as emailed. Shared by the Brief Us form
 * (api/brief) and Wit, the site chat (api/chat).
 *
 * Real delivery needs SMTP. Locally (no SMTP) the message is still "sent" so Payload prints it in the
 * terminal, which makes briefs easy to test. In production without SMTP nothing is logged: the brief is
 * only stored under Content → Briefs.
 *
 * Never throws: the brief is saved, and a failed notification must not fail the visitor's request.
 * Returns whether an email was handed to the mail server.
 */
export async function notifyTeam(
  payload: Payload,
  submissionId: number | string,
  message: BriefEmailInput,
): Promise<boolean> {
  await notifyClickUp(payload, submissionId, message);
  if (!features.smtp && env.NODE_ENV === "production") return false;
  try {
    const settings = await payload.findGlobal({ slug: "site-settings", depth: 0 });
    const to = hrRecipients.length > 0 ? hrRecipients : [settings.contactEmail];
    await payload.sendEmail({
      to,
      replyTo: message.email,
      // Callers pass cleaned names (no line breaks), so the subject cannot be used for header injection.
      subject: briefEmailSubject(message.fullName, message),
      text: briefEmailText(message),
      html: briefEmailHtml(message),
    });
    if (features.smtp) {
      await payload.update({
        collection: "form-submissions",
        id: submissionId,
        data: { emailed: true },
        context: { disableRevalidate: true },
      });
    }
    return features.smtp;
  } catch (error) {
    // Log the mail server's own reason (e.g. "535 Username and Password not accepted") but never the
    // visitor's details or any credentials.
    const reason = error as { code?: string; response?: string; message?: string };
    const firstLine = (reason.response ?? reason.message ?? "").split(/\r?\n/)[0];
    payload.logger.error(`Brief ${submissionId}: notification email failed. ${reason.code ?? ""} ${firstLine}`.trim());
    return false;
  }
}
