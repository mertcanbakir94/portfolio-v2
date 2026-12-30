"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { faCircleExclamation, faCircleInfo, faLock } from "@fortawesome/free-solid-svg-icons";
import { faEnvelope, faUser } from "@fortawesome/free-regular-svg-icons";
import { setPanelLangAction } from "@/app/panel/(app)/actions";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Mark } from "@/components/panel/shell/sidebar";
import { Button } from "@/components/panel/ui/button";
import { Alert, Segmented } from "@/components/panel/ui/display";
import { Checkbox, TextField } from "@/components/panel/ui/form";
import { Icon } from "@/components/panel/ui/icon";
import { PANEL_LANGS, fill, type PanelLang } from "@/lib/cms/i18n";
import { LOGIN } from "@/lib/cms/i18n/screens";
import { signInAction, type LoginState } from "./actions";

export interface LoginFormProps {
  /** Whether a sign-in method is set up at all. */
  configured: boolean;
  /** Whether "forgot password" can send an email (Supabase) or only explains the terminal command. */
  canEmailReset: boolean;
}

type ForgotNote = "local" | "sent" | "needEmail" | null;

export function LoginForm({ configured, canEmailReset }: LoginFormProps) {
  const { t, lang } = usePanel();
  const s = LOGIN[lang];
  const router = useRouter();
  const [state, formAction, pending] = useActionState<LoginState, FormData>(signInAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [forgot, setForgot] = useState<ForgotNote>(null);
  const [, startTransition] = useTransition();

  const error = !configured
    ? s.errors.notConfigured
    : state.error === "rateLimited"
      ? fill(s.errors.rateLimited, { minutes: state.minutes ?? 15 })
      : state.error
        ? s.errors[state.error]
        : null;

  const setLang = (next: PanelLang): void => {
    startTransition(async () => {
      await setPanelLangAction(next);
      router.refresh();
    });
  };

  const onForgot = (): void => {
    if (!canEmailReset) {
      setForgot("local");
      return;
    }
    setForgot(email.trim() ? "sent" : "needEmail");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg-weak-50">
      <header className="flex items-center gap-3 px-4 py-6 sm:px-8">
        <Mark />
        <p className="flex-1 text-label-sm text-text-strong-950">{t.product.name}</p>
        <Segmented size="sm" label={t.chrome.panelLanguage} value={lang} onChange={setLang} options={PANEL_LANGS.map((value) => ({ value, label: value.toUpperCase() }))} />
      </header>

      <main className="grid flex-1 place-items-center px-4 py-8">
        <div className="w-full max-w-100 rounded-20 border border-stroke-soft-200 bg-bg-white-0 p-6 shadow-regular-md sm:p-8">
          <span className="mx-auto grid size-14 place-items-center rounded-full border border-stroke-soft-200 text-icon-sub-600 shadow-regular-xs">
            <Icon icon={faUser} size={24} />
          </span>
          <h1 className="mt-6 text-center text-title-h5 text-text-strong-950">{s.title}</h1>
          <p className="mt-1 text-center text-paragraph-sm text-text-sub-600">{s.subtitle}</p>

          <form action={formAction} className="mt-6 flex flex-col gap-5" noValidate>
            {error ? (
              <Alert tone="error" icon={faCircleExclamation} role="alert">
                {error}
              </Alert>
            ) : null}
            <TextField
              label={s.email}
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              placeholder={s.emailPlaceholder}
              icon={faEnvelope}
              value={email}
              onChange={setEmail}
              required
              disabled={!configured}
            />
            <TextField
              label={s.password}
              name="password"
              type="password"
              autoComplete="current-password"
              icon={faLock}
              value={password}
              onChange={setPassword}
              revealLabels={{ show: s.showPassword, hide: s.hidePassword }}
              required
              disabled={!configured}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Checkbox name="remember" label={s.remember} checked={remember} onChange={setRemember} />
              <button type="button" onClick={onForgot} className="rounded-4 text-label-sm text-text-sub-600 underline underline-offset-2 transition-ui hover:text-text-strong-950">
                {s.forgot}
              </button>
            </div>
            {forgot ? (
              <Alert tone="information" icon={faCircleInfo}>
                {forgot === "local" ? s.forgotLocal : forgot === "sent" ? s.forgotSent : s.forgotNeedEmail}
              </Alert>
            ) : null}
            <Button type="submit" variant="primary" loading={pending} disabled={!configured} className="w-full">
              {s.submit}
            </Button>
          </form>
        </div>
      </main>

      <footer className="px-4 py-6 text-center text-paragraph-xs text-text-sub-600">{t.product.ownerOnly}</footer>
    </div>
  );
}
