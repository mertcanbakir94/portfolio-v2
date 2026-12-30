"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconCheck, IconClose } from "@/components/ui/icons";

/* A short notification at the bottom of the screen, in the site's language: a dark rounded
   card with grain, a round status mark (green check for success, red "!" for a problem; never the orange accent) and a
   close button. It announces itself through a live region that is mounted before any toast
   arrives, so screen readers read it every time. */

export interface ToastMessage {
  /** Changes for every new toast, so the same text can be shown again. */
  id: number;
  tone: "success" | "error";
  title: string;
  body?: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  closeLabel: string;
  onClose: () => void;
}

const SUCCESS_MS = 6000;
const ERROR_MS = 10000;
/** After the pointer or focus leaves the toast, it stays this long before closing. */
const LINGER_MS = 2500;

export function Toast({ toast, closeLabel, onClose }: ToastProps) {
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => setMounted(true), []);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const start = (ms: number) => {
    stop();
    timer.current = setTimeout(() => close.current(), ms);
  };

  useEffect(() => {
    if (!toast) return undefined;
    start(toast.tone === "error" ? ERROR_MS : SUCCESS_MS);
    return stop;
  }, [toast]);

  useEffect(() => {
    if (!toast) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toast]);

  if (!mounted) return null;

  return createPortal(
    <div
      aria-live={toast?.tone === "error" ? "assertive" : "polite"}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex justify-center px-[calc(var(--frame)+12px)] pb-[calc(env(safe-area-inset-bottom,0px)+16px)] sm:pb-6"
    >
      {toast && (
        <div
          key={toast.id}
          role={toast.tone === "error" ? "alert" : "status"}
          onPointerEnter={stop}
          onPointerLeave={() => start(LINGER_MS)}
          onFocus={stop}
          onBlur={() => start(LINGER_MS)}
          style={{ ["--rise" as string]: "24px" }}
          className="rise grain pointer-events-auto relative isolate flex w-full max-w-[440px] items-start gap-3.5 rounded-[22px] bg-ink py-3.5 pl-4 pr-2 text-white shadow-[0_18px_50px_-12px_rgba(10,10,10,0.45)] ring-1 ring-inset ring-line"
        >
          <span
            aria-hidden
            className={`pop mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
              toast.tone === "error" ? "bg-[#c0341d] text-white" : "bg-live text-ink"
            }`}
          >
            {toast.tone === "error" ? "!" : <IconCheck className="h-3.5 w-3.5" />}
          </span>
          <div className="min-w-0 flex-1 py-0.5">
            <p className="text-[15px] font-semibold leading-snug tracking-tight">{toast.title}</p>
            {toast.body && <p className="mt-1 text-sm leading-snug text-fog [overflow-wrap:anywhere]">{toast.body}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="-my-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-fog transition-colors duration-300 hover:bg-ink-3 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
