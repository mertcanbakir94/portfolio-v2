"use client";

import { OpticalSpace, OpticalText } from "@/components/ui/optical-text";
import { useId, useState, useTransition, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n/config";
import { useSiteContent, useSiteDict } from "@/components/providers/site-content";
import { sendContactAction } from "@/app/[locale]/contact-actions";
import { CONTACT_EMAIL_PATTERN, CONTACT_LIMITS, type ContactField } from "@/lib/contact/message";
import { TextReveal } from "@/components/ui/text-reveal";
import { Reveal } from "@/components/ui/reveal";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { IconArrowRight, IconCheck, IconCopy } from "@/components/ui/icons";
import { Toast, type ToastMessage } from "@/components/ui/toast";

type Values = Record<ContactField, string>;
type Errors = Partial<Record<ContactField, string>>;
/** Why the last send did not go through, shown above the button. */
type Failure = { kind: "failed" } | { kind: "rateLimited"; minutes: number };

const EMPTY: Values = { name: "", email: "", subject: "", message: "" };
const FIELDS: ContactField[] = ["name", "email", "subject", "message"];
const COPIED_MS = 2200;
const L = CONTACT_LIMITS;

/** The message as plain text, for copying when sending fails. */
function asText(values: Values): string {
  return `${values.subject.trim()} — ${values.name.trim()}\n\n${values.message.trim()}\n\n—\n${values.name.trim()}\n${values.email.trim()}`;
}

export function Contact({ locale }: { locale: Locale }) {
  const t = useSiteDict(locale).contact;
  const { site } = useSiteContent();
  const [values, setValues] = useState<Values>(EMPTY);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = (next: Omit<ToastMessage, "id">) => setToast((prev) => ({ ...next, id: (prev?.id ?? 0) + 1 }));
  const retryBody = (lead: string) => `${lead} ${site.email}${t.retryAfter === "." ? "." : ` ${t.retryAfter}`}`;

  const set = (key: ContactField, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const errorText: Record<ContactField, string> = { name: t.errors.name, email: t.errors.email, subject: t.errors.subject, message: t.errors.message };

  const validate = (v: Values): Errors => {
    const e: Errors = {};
    if (v.name.trim().length < L.nameMin) e.name = t.errors.name;
    if (!CONTACT_EMAIL_PATTERN.test(v.email.trim())) e.email = t.errors.email;
    if (v.subject.trim().length < L.subjectMin) e.subject = t.errors.subject;
    if (v.message.trim().length < L.messageMin) e.message = t.errors.message;
    if (v.message.length > L.messageMax) e.message = t.errors.long;
    return e;
  };

  const focusField = (field: ContactField) => {
    const element = document.getElementById(`contact-${field}`);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const found = validate(values);
    setErrors(found);
    setFailure(null);
    const first = FIELDS.find((k) => found[k]);
    if (first) {
      focusField(first);
      return;
    }
    startTransition(async () => {
      try {
        const result = await sendContactAction({ ...values, website: honeypot, locale });
        if (result.ok) {
          const replyTo = values.email.trim();
          setSentTo(replyTo);
          setValues(EMPTY);
          notify({ tone: "success", title: t.sentTitle, body: `${t.sentBefore} ${replyTo} ${t.sentAfter}` });
          return;
        }
        if (result.reason === "invalid") {
          const fromServer = Object.fromEntries(result.fields.map((field) => [field, errorText[field]])) as Errors;
          setErrors(fromServer);
          if (result.fields[0]) focusField(result.fields[0]);
          return;
        }
        if (result.reason === "rateLimited") {
          setFailure({ kind: "rateLimited", minutes: result.retryAfterMinutes });
          notify({ tone: "error", title: t.rateLimitedTitle, body: retryBody(t.retryIn.replace("{minutes}", String(result.retryAfterMinutes))) });
          return;
        }
        setFailure({ kind: "failed" });
        notify({ tone: "error", title: t.failedTitle, body: retryBody(t.retryLater) });
      } catch {
        setFailure({ kind: "failed" });
        notify({ tone: "error", title: t.failedTitle, body: retryBody(t.retryLater) });
      }
    });
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(asText(values));
      setMessageCopied(true);
      window.setTimeout(() => setMessageCopied(false), COPIED_MS);
    } catch {
      setMessageCopied(false);
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  const emailLink = (
    <a className="font-medium underline underline-offset-2" href={`mailto:${site.email}`}>
      {site.email}
    </a>
  );

  return (
    <ScrollPanel
      id="contact"
      labelledBy="contact-title"
      className="panel grain relative isolate overflow-hidden bg-panel text-white contain frame py-[var(--spacing-section)]"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-[var(--gutter)] gap-y-12 lg:grid-cols-12">
        <div className="flex flex-col lg:col-span-7">
          <div id="contact-title">
            <TextReveal as="h2" text={t.title} className="display text-display font-semibold" />
          </div>
          <Reveal as="p" className="mt-8 max-w-lg text-h2 font-medium leading-tight tracking-tight" delay={0.1}>
            <OpticalText text={t.lead} />
          </Reveal>

          <Reveal delay={0.15} className="mt-12 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyEmail}
              aria-label={`${site.email}, ${copied ? t.copied : t.copy}`}
              className="group flex min-h-12 w-full min-w-0 items-center justify-between gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-ink transition-transform duration-300 active:scale-[0.98] sm:w-auto"
            >
              <span className="min-w-0 truncate text-[clamp(0.8125rem,4.2vw,1rem)] font-medium">{site.email}</span>
              <span
                key={copied ? "done" : "copy"}
                aria-hidden
                className={`pop flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                  copied ? "bg-live text-ink" : "bg-ink text-white group-hover:bg-ink-3"
                }`}
              >
                <span className="max-sm:hidden">{copied ? t.copied : t.copy}</span>
                {copied ? <IconCheck className="h-4 w-4 sm:hidden" /> : <IconCopy className="h-4 w-4 sm:hidden" />}
              </span>
            </button>
            <p className="sr-only" aria-live="polite">
              {copied ? t.copiedSr : ""}
            </p>
          </Reveal>
        </div>

        <Reveal className="lg:col-span-5">
          <div className="rounded-[26px] bg-surface p-5 text-fg sm:p-8">
            <h3 className="text-[clamp(1.6rem,4vw,2.1rem)] font-semibold leading-[1.05] tracking-tight">
              <OpticalText text={t.formTitle} />
              <OpticalSpace before={t.formMuted} />
              <span className="text-fog-ink"><OpticalText text={t.formMuted} /></span>
            </h3>

            {sentTo ? (
              <div className="pop mt-8 rounded-2xl bg-inset p-5">
                <p className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-live text-ink">
                    <IconCheck className="h-3.5 w-3.5" />
                  </span>
                  {t.sentTitle}
                </p>
                <p className="mt-2 text-sm text-fg/75">
                  {t.sentBefore} <span className="font-medium text-fg">{sentTo}</span> {t.sentAfter}
                </p>
                <button
                  type="button"
                  onClick={() => setSentTo(null)}
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-2"
                >
                  {t.newMessage}
                </button>
              </div>
            ) : (
              <form className="mt-7" noValidate onSubmit={onSubmit} aria-busy={pending}>
                <Field id="contact-name" label={t.name} autoComplete="name" maxLength={L.nameMax} value={values.name} error={errors.name} onChange={(v) => set("name", v)} />
                <Field
                  id="contact-email"
                  label={t.emailField}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  maxLength={L.emailMax}
                  value={values.email}
                  error={errors.email}
                  onChange={(v) => set("email", v)}
                />
                <Field
                  id="contact-subject"
                  label={t.subject}
                  maxLength={L.subjectMax}
                  value={values.subject}
                  error={errors.subject}
                  onChange={(v) => set("subject", v)}
                />
                <Field
                  id="contact-message"
                  label={t.message}
                  textarea
                  value={values.message}
                  error={errors.message}
                  hint={values.message.length > 0 ? `${values.message.length}/${L.messageMax}` : undefined}
                  onChange={(v) => set("message", v)}
                />

                {/* People never see this field; bots that fill it are dropped on the server. */}
                <div aria-hidden className="absolute -left-[10000px] h-px w-px overflow-hidden">
                  <label htmlFor="contact-website">Website</label>
                  <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>

                {failure && (
                  <div className="pop mt-6 rounded-2xl bg-inset p-4 text-sm">
                    <p className="font-semibold text-danger">{failure.kind === "rateLimited" ? t.rateLimitedTitle : t.failedTitle}</p>
                    <p className="mt-1.5 text-fg/75">
                      {failure.kind === "rateLimited" ? t.retryIn.replace("{minutes}", String(failure.minutes)) : t.retryLater} {emailLink}
                      {t.retryAfter === "." ? "." : ` ${t.retryAfter}`}
                    </p>
                    <button type="button" onClick={copyMessage} className="mt-1 inline-flex min-h-11 items-center font-medium underline underline-offset-2">
                      {messageCopied ? t.messageCopied : t.copyMessage}
                    </button>
                    <p className="sr-only" aria-live="polite">
                      {messageCopied ? t.messageCopied : ""}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pending}
                  className="group mt-7 flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-solid px-5 py-4 text-sm font-medium text-on-solid transition-[transform,background-color,opacity] duration-300 hover:bg-solid-hover active:scale-[0.98] disabled:cursor-progress disabled:opacity-70"
                >
                  <span>{pending ? t.sending : t.submit}</span>
                  {pending ? (
                    <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none" />
                  ) : (
                    <IconArrowRight className="h-4 w-4" />
                  )}
                </button>
                <p className="mt-4 text-xs leading-relaxed text-fog-ink">{t.note}</p>
              </form>
            )}
          </div>
        </Reveal>
      </div>
      <Toast toast={toast} closeLabel={t.toastClose} onClose={() => setToast(null)} />
    </ScrollPanel>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: string;
  textarea?: boolean;
  autoComplete?: string;
  inputMode?: "email" | "text";
  maxLength?: number;
}

function Field({ id, label, value, onChange, error, hint, type = "text", textarea = false, autoComplete, inputMode, maxLength }: FieldProps) {
  const errId = useId();
  const cls = `mt-2 w-full rounded-xl bg-paper-2 px-4 py-3.5 text-base text-fg outline-none ring-1 ring-inset transition-[box-shadow,background-color] duration-300 focus:bg-surface focus:ring-2 focus:ring-fg ${
    error ? "ring-danger" : "ring-transparent"
  }`;
  const shared = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errId : undefined,
    required: true,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };

  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium text-fg/75">
          {label}
        </label>
        {hint && <span className="text-xs tabular text-fog-ink">{hint}</span>}
      </div>
      {textarea ? (
        <textarea {...shared} rows={4} className={`${cls} resize-y`} />
      ) : (
        <input {...shared} type={type} autoComplete={autoComplete} inputMode={inputMode} maxLength={maxLength} className={cls} />
      )}
      {error && (
        <p id={errId} className="pop mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
