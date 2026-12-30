"use server";

import { headers } from "next/headers";
import { attemptLimiter, type AttemptLimiter } from "@/lib/cms/auth/attempts";
import { strictest } from "@/lib/cms/auth/rate-limit";
import { renderContactEmail } from "@/lib/contact/email-template";
import { parseContactMessage, type ContactField } from "@/lib/contact/message";
import { mailSetup, sendContactEmail } from "@/lib/contact/send";
import { getSiteContent } from "@/lib/site-content/server";
import { isBot } from "@/lib/bot-check";

/* Server side of the home page contact form. Visitors are anonymous: their input is checked again
   here, bots that fill the hidden field are told "sent" and dropped, and sending is rate-limited
   per visitor and overall so the form cannot be used to flood the inbox or spend the mail quota.
   Bots that Vercel BotID recognises are dropped the same way before they count (lib/bot-check.ts). */

const HOUR_MS = 60 * 60 * 1000;
/** Messages one visitor address may send per hour. */
const MAX_PER_CLIENT = 5;
/** Messages the whole site may send per hour, even when addresses are forged. */
const MAX_OVERALL = 40;

let limiters: { client: AttemptLimiter; overall: AttemptLimiter } | null = null;
function contactLimiters() {
  limiters ??= {
    client: attemptLimiter("contact-client", MAX_PER_CLIENT, HOUR_MS),
    overall: attemptLimiter("contact-all", MAX_OVERALL, HOUR_MS),
  };
  return limiters;
}

export type ContactResult =
  | { ok: true }
  | { ok: false; reason: "invalid"; fields: ContactField[] }
  | { ok: false; reason: "rateLimited"; retryAfterMinutes: number }
  | { ok: false; reason: "unavailable" };

async function clientAddress(): Promise<string> {
  const requestHeaders = await headers();
  return requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Send a contact form message to the site owner's inbox. */
export async function sendContactAction(input: unknown): Promise<ContactResult> {
  const raw = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  // The honeypot: people never see this field, form-filling bots do.
  if (typeof raw.website === "string" && raw.website.trim() !== "") return { ok: true };
  // Bots BotID recognises get the same answer and never reach the limits, so they cannot use up the hourly quota.
  if (await isBot()) return { ok: true };

  const parsed = parseContactMessage(raw);
  if (!parsed.ok) return { ok: false, reason: "invalid", fields: parsed.fields };

  const clientKey = await clientAddress();
  const { client, overall } = contactLimiters();
  const limit = strictest(await Promise.all([client.check(clientKey), overall.check("site")]));
  if (!limit.allowed) return { ok: false, reason: "rateLimited", retryAfterMinutes: Math.max(1, Math.ceil(limit.retryAfterMs / 60_000)) };

  try {
    const { site } = await getSiteContent();
    const setup = mailSetup(site.email);
    if (setup.mode === "off") {
      console.error("[contact] mail is not configured (RESEND_API_KEY / CONTACT_TO_EMAIL)");
      return { ok: false, reason: "unavailable" };
    }
    await Promise.all([client.hit(clientKey), overall.hit("site")]);
    if (setup.mode === "dryRun") return { ok: true };

    const mail = renderContactEmail(parsed.message, { receivedAt: new Date(), siteUrl: site.url });
    const sent = await sendContactEmail(setup.config, mail, parsed.message.email);
    if (!sent.ok) {
      console.error(`[contact] Resend refused the message (${sent.status}): ${sent.error}`);
      return { ok: false, reason: "unavailable" };
    }
    return { ok: true };
  } catch (error: unknown) {
    console.error("[contact] sending failed", error);
    return { ok: false, reason: "unavailable" };
  }
}
