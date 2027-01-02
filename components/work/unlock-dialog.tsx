"use client";

import { OpticalText } from "@/components/ui/optical-text";
import { useEffect, useId, useRef, type MouseEvent, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import { EASE, shiftY } from "@/lib/motion";
import { SCROLL_LOCK_ALLOW_ATTR } from "@/lib/scroll-lock";
import type { ProjectCard } from "@/lib/site-content/types";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { IconClose } from "@/components/ui/icons";
import { LockBadge } from "@/components/work/lock-overlay";
import { holdPageScroll } from "@/components/work/sheet-scroll";
import { UnlockForm } from "@/components/work/unlock-form";

interface UnlockDialogProps {
  card: ProjectCard;
  locale: Locale;
  /** Gets the keyboard focus back when the dialog closes: the card (or button) that asked for the project. */
  returnFocusTo: HTMLElement | null;
  /** Closed without unlocking: Escape, the close button or a click beside the panel. */
  onClose: () => void;
  onUnlocked: () => void;
}

/**
 * Asks for the password of a locked case study. A native modal <dialog>: the page behind it
 * (the case-study sheet included) is inert, focus stays inside, Escape closes it.
 * Rendered only while it is open; the caller unmounts it to close it.
 */
export function UnlockDialog({ card, locale, returnFocusTo, onClose, onUnlocked }: UnlockDialogProps) {
  const t = getDict(locale).lock;
  const rm = useReducedMotion();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const leadId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    fieldRef.current?.focus({ preventScroll: true });
    const releasePage = holdPageScroll();
    // Keys stay in the dialog: the sheet behind it listens on window and would close on the same Escape.
    const keepInside = (event: KeyboardEvent) => event.stopPropagation();
    dialog.addEventListener("keydown", keepInside);
    return () => {
      dialog.removeEventListener("keydown", keepInside);
      releasePage();
      if (dialog.open) dialog.close();
      if (returnFocusTo?.isConnected) returnFocusTo.focus({ preventScroll: true });
    };
  }, [returnFocusTo]);

  // Escape: the browser asks to close the dialog; React state decides, so the two never disagree.
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };
  // The browser closed it anyway (it may ignore a second prevented Escape): follow it.
  const onNativeClose = () => {
    if (!dialogRef.current?.open) onClose();
  };
  const onBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={leadId}
      data-lenis-prevent
      {...{ [SCROLL_LOCK_ALLOW_ATTR]: "" }}
      onCancel={onCancel}
      onClose={onNativeClose}
      // the dialog is the full-viewport layer; the veil and the panel are drawn inside it
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-fg backdrop:bg-transparent"
    >
      <motion.div aria-hidden className="fixed inset-0 bg-ink/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} />
      <div className="relative grid min-h-full place-items-center p-4 pt-[calc(1rem+var(--safe-top))]" onClick={onBackdropClick}>
        <motion.div
          className="relative w-full max-w-[26rem] rounded-[26px] bg-surface p-5 shadow-[0_32px_80px_-24px_rgba(10,10,10,0.55)] sm:p-8"
          initial={rm ? { opacity: 0 } : { opacity: 0, transform: `${shiftY(24)} scale(0.97)` }}
          animate={rm ? { opacity: 1 } : { opacity: 1, transform: `${shiftY(0)} scale(1)` }}
          transition={rm ? { duration: 0.15 } : { duration: 0.45, ease: EASE }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-paper-2 text-fg transition-transform duration-300 hover:bg-paper-3 active:scale-90 sm:right-6 sm:top-6"
          >
            <IconClose className="h-[18px] w-[18px]" />
          </button>
          <LockBadge />
          <h2 id={titleId} className="mt-5 pr-10 text-[clamp(1.6rem,4vw,2.1rem)] font-semibold leading-[1.05] tracking-tight">
            <OpticalText text={card.title[locale]} />
          </h2>
          <p id={leadId} className="mt-3 text-[0.9375rem] leading-snug text-fg/75">
            {t.lead}
          </p>
          <UnlockForm slug={card.slug} locale={locale} onUnlocked={onUnlocked} inputRef={fieldRef} />
        </motion.div>
      </div>
    </dialog>,
    document.body,
  );
}
