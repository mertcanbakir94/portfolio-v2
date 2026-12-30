"use client";

import { useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { unlockProjectAction } from "@/app/[locale]/work/actions";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import { IconLock } from "@/components/work/lock-overlay";
import { unlockFailureMessage } from "@/components/work/lock-state";

/** Same limit as the server (PROJECT_PASSWORD_MAX), which checks it again. */
const MAX_PASSWORD_LENGTH = 200;

type Phase = "idle" | "checking" | "done";

interface UnlockFormProps {
  slug: string;
  locale: Locale;
  /** Called once the server has accepted the password and remembered the unlock. */
  onUnlocked: () => void;
  /** The password field, for whoever needs to move focus into the form. */
  inputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Password form for a locked case study, styled like the contact form. The password goes to the
 * server action and nowhere else. Errors are written out under the field and announced.
 */
export function UnlockForm({ slug, locale, onUnlocked, inputRef }: UnlockFormProps) {
  const t = getDict(locale).lock;
  const fieldId = useId();
  const errorId = useId();
  const ownRef = useRef<HTMLInputElement>(null);
  const fieldRef = inputRef ?? ownRef;
  const [password, setPassword] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");

  const fail = (message: string) => {
    setError(message);
    setPhase("idle");
    fieldRef.current?.focus({ preventScroll: true });
    fieldRef.current?.select();
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase !== "idle") return;
    if (password.length === 0) {
      fail(t.errors.empty);
      return;
    }
    setPhase("checking");
    setError(""); // emptied first, so the same message is announced again if it comes back
    try {
      const result = await unlockProjectAction(slug, password);
      if (!result.ok) {
        fail(unlockFailureMessage(t.errors, result));
        return;
      }
      setPhase("done");
      onUnlocked();
    } catch {
      // the request itself failed (offline, server unreachable): say so instead of leaving the form stuck
      fail(t.errors.unavailable);
    }
  };

  const isBusy = phase !== "idle";
  const buttonLabel = phase === "checking" ? t.checking : phase === "done" ? t.opening : t.unlock;

  return (
    <form className="mt-6" noValidate onSubmit={onSubmit}>
      <label htmlFor={fieldId} className="text-sm font-medium text-fg/75">
        {t.password}
      </label>
      <input
        ref={fieldRef}
        id={fieldId}
        type="password"
        name="case-study-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          if (error) setError("");
        }}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={MAX_PASSWORD_LENGTH}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={`mt-2 w-full rounded-xl bg-paper-2 px-4 py-3.5 text-base text-fg outline-none ring-1 ring-inset focus:bg-surface focus:ring-2 focus:ring-fg ${
          error ? "ring-danger" : "ring-transparent"
        }`}
      />
      {/* always in the page, so a screen reader announces the text when it arrives */}
      <p id={errorId} aria-live="polite" className="mt-1.5 min-h-5 text-sm text-danger">
        {error && (
          <span className="pop flex items-start gap-1.5">
            <CircleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} />
            <span>{error}</span>
          </span>
        )}
      </p>
      <button
        type="submit"
        // aria-disabled, not disabled: a disabled button would drop the keyboard focus while the password is checked
        aria-disabled={isBusy ? true : undefined}
        className="mt-4 flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-solid px-5 py-4 text-sm font-medium text-on-solid transition-transform duration-300 hover:bg-solid-hover active:scale-[0.98] aria-disabled:cursor-default aria-disabled:opacity-70"
      >
        <IconLock className="h-4 w-4" />
        <span>{buttonLabel}</span>
      </button>
    </form>
  );
}

/**
 * The form on the locked case-study page. After the right password the page is asked again,
 * and the server, which now sees the unlock, renders the case study in the form's place.
 */
export function UnlockOnPage({ slug, locale }: { slug: string; locale: Locale }) {
  const router = useRouter();
  return <UnlockForm slug={slug} locale={locale} onUnlocked={() => router.refresh()} />;
}
