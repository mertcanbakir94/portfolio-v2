/* ============================================================
   Delivery of contact form mail through Resend's HTTP API.
   Settings come from the environment:
     RESEND_API_KEY      required to send
     CONTACT_TO_EMAIL    the owner's inbox (default: the site e-mail)
     CONTACT_FROM_EMAIL  the sender (default: Resend's test sender,
                         which only delivers to the Resend account's
                         own address; use a verified domain for more)
     CONTACT_DRY_RUN=1   accept messages without sending (tests)
   ============================================================ */
import type { ContactEmail } from "./email-template";

export const RESEND_ENDPOINT = "https://api.resend.com/emails";
export const DEFAULT_FROM = "Mert Can Bakır · Portfolyo <onboarding@resend.dev>";
const TIMEOUT_MS = 10_000;

type Env = Record<string, string | undefined>;

export interface MailConfig {
  apiKey: string;
  to: string;
  from: string;
}

export type MailSetup = { mode: "send"; config: MailConfig } | { mode: "dryRun" } | { mode: "off" };

/** How mail goes out in this environment; "off" when nothing is configured. */
export function mailSetup(fallbackTo: string, env: Env = process.env): MailSetup {
  if (env.CONTACT_DRY_RUN === "1") return { mode: "dryRun" };
  const apiKey = env.RESEND_API_KEY?.trim();
  const to = env.CONTACT_TO_EMAIL?.trim() || fallbackTo.trim();
  if (!apiKey || !to) return { mode: "off" };
  return { mode: "send", config: { apiKey, to, from: env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_FROM } };
}

export type SendResult = { ok: true; id: string } | { ok: false; status: number; error: string };

/** Send one e-mail to the owner; replies go to the visitor. Never throws. */
export async function sendContactEmail(
  config: MailConfig,
  mail: ContactEmail,
  replyTo: string,
  fetcher: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const response = await fetcher(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: replyTo,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await response.json().catch(() => ({}))) as { id?: unknown; message?: unknown; name?: unknown };
    if (response.ok && typeof body.id === "string") return { ok: true, id: body.id };
    const error = typeof body.message === "string" ? body.message : typeof body.name === "string" ? body.name : `HTTP ${response.status}`;
    return { ok: false, status: response.status, error };
  } catch (error: unknown) {
    return { ok: false, status: 0, error: error instanceof Error ? error.message : "Request failed" };
  }
}
