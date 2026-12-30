/* ============================================================
   The contact form's message: limits shared by the form and the
   server, and the server-side check of untrusted input.
   ============================================================ */
import type { Locale } from "@/lib/i18n/config";

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  subjectMin: 2,
  subjectMax: 120,
  messageMin: 10,
  messageMax: 1500,
} as const;

export const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type ContactField = "name" | "email" | "subject" | "message";

export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
  locale: Locale;
}

export type ContactCheck = { ok: true; message: ContactMessage } | { ok: false; fields: ContactField[] };

/** Control characters other than tab and line breaks never belong in a message. */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n").replace(CONTROL, "").trim() : "";
}

/** One line: line breaks would let a value spill into mail headers or the subject. */
function line(value: unknown): string {
  return text(value).replace(/\s+/g, " ");
}

/** Which fields of a message break the rules (empty when it is fine). */
export function contactProblems(values: Omit<ContactMessage, "locale">): ContactField[] {
  const L = CONTACT_LIMITS;
  const problems: ContactField[] = [];
  if (values.name.length < L.nameMin || values.name.length > L.nameMax) problems.push("name");
  if (values.email.length > L.emailMax || !CONTACT_EMAIL_PATTERN.test(values.email)) problems.push("email");
  if (values.subject.length < L.subjectMin || values.subject.length > L.subjectMax) problems.push("subject");
  if (values.message.length < L.messageMin || values.message.length > L.messageMax) problems.push("message");
  return problems;
}

/** Clean and check a message sent by an anonymous visitor. */
export function parseContactMessage(input: unknown): ContactCheck {
  const raw = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const values = {
    name: line(raw.name),
    email: line(raw.email),
    subject: line(raw.subject),
    message: text(raw.message),
  };
  const fields = contactProblems(values);
  if (fields.length > 0) return { ok: false, fields };
  const locale: Locale = raw.locale === "en" ? "en" : "tr";
  return { ok: true, message: { ...values, locale } };
}
