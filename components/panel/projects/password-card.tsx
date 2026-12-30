"use client";

import { useId, useState, type FormEvent } from "react";
import { faCircleInfo, faLock, faLockOpen } from "@fortawesome/free-solid-svg-icons";
import { clearProjectPasswordAction, setProjectPasswordAction } from "@/app/panel/(app)/projects/actions";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { Card } from "@/components/panel/ui/display";
import { TextField } from "@/components/panel/ui/form";
import { Icon } from "@/components/panel/ui/icon";
import { useRunAction } from "@/components/panel/ui/toast";
import { formatDateTime } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS, projectFieldMessage } from "@/lib/cms/i18n/projects";
import { RemovePasswordDialog } from "./remove-password-dialog";
import type { PasswordLimits, ProjectLockState } from "./types";

/** Anchor of the card, so the project list can link straight to it (/projects/{id}?tab=general#project-password). */
export const PASSWORD_CARD_ID = "project-password";

export interface PasswordCardProps {
  projectId: string;
  /** Name of the project, for the question asked before the password is removed. */
  projectTitle: string;
  /** The lock as the server last read it; null when the project has no password. */
  lock: ProjectLockState | null;
  limits: PasswordLimits;
}

/** The same length rule as the service, so a wrong length is caught before the password is sent. */
function lengthProblem(password: string, limits: PasswordLimits): string | undefined {
  if (password.length < limits.min) return "passwordTooShort";
  if (password.length > limits.max) return "passwordTooLong";
  return undefined;
}

/**
 * "Şifre koruması": put a password on the project's case study, change it or remove it.
 * It has its own buttons and is not part of "Kaydet": a password applies as soon as it is saved.
 * The password lives in this field only until it is sent; the panel can never show it again.
 */
export function PasswordCard({ projectId, projectTitle, lock: serverLock, limits }: PasswordCardProps) {
  const { t, lang } = usePanel();
  const strings = PROJECTS[lang];
  const s = strings.password;
  const { pending, run } = useRunAction();
  const fieldId = useId();
  const [lock, setLock] = useState(serverLock);
  const [seenServerLock, setSeenServerLock] = useState(serverLock);
  const [password, setPassword] = useState("");
  const [errorKey, setErrorKey] = useState<string>();
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false);

  // When the server reports another lock (changed from the project list or in another tab), follow it.
  if (serverLock?.updatedAt !== seenServerLock?.updatedAt) {
    setSeenServerLock(serverLock);
    setLock(serverLock);
  }

  const changePassword = (value: string): void => {
    setPassword(value);
    setErrorKey(undefined);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (pending) return;
    const problem = lengthProblem(password, limits);
    if (problem) {
      setErrorKey(problem);
      document.getElementById(fieldId)?.focus();
      return;
    }
    run(() => setProjectPasswordAction(projectId, password), {
      success: lock ? s.changed : s.saved,
      onSuccess: (data) => {
        setLock({ updatedAt: data.updatedAt });
        setPassword("");
        setErrorKey(undefined);
      },
      onFailure: (failure) => setErrorKey(failure.fieldErrors?.password),
    });
  };

  const remove = (): void => {
    run(() => clearProjectPasswordAction(projectId), {
      success: s.removed,
      onSuccess: () => {
        setLock(null);
        setIsConfirmingRemoval(false);
      },
    });
  };

  const error = errorKey ? fill(projectFieldMessage(t, strings, errorKey) ?? "", { ...limits }) : undefined;

  return (
    <Card className="flex flex-col gap-5 p-5">
      <div id={PASSWORD_CARD_ID} className="flex scroll-mt-[var(--panel-sticky-top)] flex-col gap-2">
        <h2 className="text-label-md text-text-strong-950">{s.title}</h2>
        <p className="flex items-start gap-2 text-paragraph-sm text-text-strong-950">
          <Icon icon={lock ? faLock : faLockOpen} className={lock ? "text-success-base" : "text-icon-soft-400"} />
          <span>{lock ? fill(s.stateLocked, { date: formatDateTime(lock.updatedAt, lang) }) : s.stateOpen}</span>
        </p>
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <TextField
          id={fieldId}
          type="password"
          label={lock ? s.fieldNew : s.field}
          value={password}
          onChange={changePassword}
          error={error}
          hint={fill(s.hint, { ...limits })}
          revealLabels={{ show: s.show, hide: s.hide }}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          fieldClassName="max-w-105"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="neutral" icon={faLock} loading={pending && !isConfirmingRemoval}>
            {lock ? s.change : s.save}
          </Button>
          {lock ? (
            <Button variant="dangerStroke" disabled={pending} onClick={() => setIsConfirmingRemoval(true)}>
              {s.remove}
            </Button>
          ) : null}
        </div>
      </form>

      <div className="flex flex-col gap-1.5 border-t border-stroke-soft-200 pt-4 text-paragraph-xs text-text-sub-600">
        {[s.noteImmediate, s.noteForgotten].map((note) => (
          <p key={note} className="flex items-start gap-1.5">
            <Icon icon={faCircleInfo} size={16} className="text-icon-soft-400" />
            <span>{note}</span>
          </p>
        ))}
      </div>

      <RemovePasswordDialog
        open={isConfirmingRemoval}
        projectTitle={projectTitle}
        loading={pending}
        onConfirm={remove}
        onCancel={() => setIsConfirmingRemoval(false)}
      />
    </Card>
  );
}
