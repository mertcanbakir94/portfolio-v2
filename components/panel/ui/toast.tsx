"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { faCircleCheck, faCircleExclamation, faXmark } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import type { ActionFailure, ActionResult } from "@/lib/cms/result";
import { cx } from "./cx";
import { Icon } from "./icon";

const SUCCESS_MS = 5000;
const ERROR_MS = 9000;

export interface ToastInput {
  tone: "success" | "error";
  message: string;
  /** An inline action such as "Geri al". */
  action?: { label: string; onAction: () => void };
}

interface ToastEntry extends ToastInput {
  id: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = usePanel();
  const [entries, setEntries] = useState<ToastEntry[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current;
      nextId.current += 1;
      setEntries((current) => [...current.slice(-2), { ...input, id }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), input.tone === "error" ? ERROR_MS : SUCCESS_MS),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const active = timers.current;
    return () => {
      for (const timer of active.values()) clearTimeout(timer);
    };
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex flex-col items-end gap-2 sm:left-auto sm:right-6" aria-live="polite" aria-atomic="false">
        {entries.map((entry) => (
          <div
            key={entry.id}
            role={entry.tone === "error" ? "alert" : "status"}
            className="pointer-events-auto flex min-h-12 w-full max-w-105 items-center gap-3 rounded-12 border border-stroke-soft-200 bg-bg-white-0 py-2 pr-2 pl-3.5 text-paragraph-sm text-text-strong-950 shadow-regular-md animate-[panel-toast-in_200ms_var(--ease-out)]"
          >
            <Icon icon={entry.tone === "error" ? faCircleExclamation : faCircleCheck} className={entry.tone === "error" ? "text-error-base" : "text-success-base"} />
            <p className="min-w-0 flex-1">{entry.message}</p>
            {entry.action ? (
              <button
                type="button"
                onClick={() => {
                  entry.action?.onAction();
                  dismiss(entry.id);
                }}
                className="rounded-4 text-label-sm text-text-strong-950 underline underline-offset-2"
              >
                {entry.action.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label={t.toast.dismiss}
              onClick={() => dismiss(entry.id)}
              className={cx("grid size-7 shrink-0 place-items-center rounded-6 text-icon-sub-600 transition-ui hover:bg-bg-weak-50 hover:text-icon-strong-950")}
            >
              <Icon icon={faXmark} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}

/** What a thrown action (dropped connection, crash) counts as. A literal: lib/cms/result pulls zod into the browser. */
const SERVER_FAILURE: ActionFailure = { ok: false, code: "server" };

export interface RunOptions<T> {
  /** Toast shown on success; pass `false` for no toast. Defaults to "Değişiklikler kaydedildi." */
  success?: string | false;
  /** Offered in the success toast, e.g. undo. */
  successAction?: ToastInput["action"];
  onSuccess?: (data: T) => void;
  /** Called with the failure (e.g. to show field errors). The error toast is still shown. */
  onFailure?: (failure: ActionFailure) => void;
  /** Re-read server data after success (default true). */
  refresh?: boolean;
}

/**
 * Runs a panel server action the same way everywhere: pending state, success toast,
 * a plain-language error toast, a trip to the sign-in screen when the session ended,
 * and a refresh of the page's server data.
 */
export function useRunAction(): { pending: boolean; run: <T>(action: () => Promise<ActionResult<T>>, options?: RunOptions<T>) => void } {
  const { t, href } = usePanel();
  const { toast } = useToast();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    <T,>(action: () => Promise<ActionResult<T>>, options: RunOptions<T> = {}) => {
      startTransition(async () => {
        let result: ActionResult<T>;
        try {
          result = await action();
        } catch {
          // A dropped connection or a crash: reported like any other failure, so the screen's own clean-up runs too.
          result = SERVER_FAILURE;
        }
        if (!result.ok) {
          toast({ tone: "error", message: t.errors[result.code] });
          options.onFailure?.(result);
          if (result.code === "unauthorized") router.push(href("/login"));
          return;
        }
        if (options.success !== false) toast({ tone: "success", message: options.success ?? t.toast.saved, action: options.successAction });
        options.onSuccess?.(result.data);
        if (options.refresh !== false) router.refresh();
      });
    },
    [href, router, t, toast],
  );

  return { pending, run };
}
