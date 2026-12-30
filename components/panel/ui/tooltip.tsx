"use client";

import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";

/* ---------- keyboard key ---------- */

/** A key cap, e.g. ⌘K. Decorative by default: say the shortcut in words elsewhere if it matters. */
export function Kbd({ children, className, tone = "soft" }: { children: ReactNode; className?: string; tone?: "soft" | "inverse" }) {
  return (
    <kbd
      className={cx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-4 px-1 font-mono text-subheading-2xs",
        tone === "soft" ? "bg-bg-weak-50 text-text-sub-600 ring-1 ring-stroke-soft-200 ring-inset" : "bg-static-white/15 text-static-white",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** "⌘" on Apple devices, "Ctrl" elsewhere. Decided after mount so server and client markup match. */
export function useModKey(): string {
  const [mod, setMod] = useState("⌘");
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod("Ctrl");
  }, []);
  return mod;
}

/* ---------- tooltip ---------- */

const OPEN_DELAY_MS = 350;
const GAP_PX = 8;
const EDGE_PX = 8;
const JUST_OPENED_MS = 300;

type Placement = "top" | "bottom";

interface Position {
  top: number;
  left: number;
  placement: Placement;
}

export interface TooltipProps {
  /** The text in the bubble. */
  content: string;
  /** Keys shown after the text, e.g. ["⌘", "S"]. */
  shortcut?: string[];
  /**
   * When the trigger already carries the same words as its accessible name (an icon button's
   * aria-label), the bubble is visual only. Set to true to also link it with aria-describedby.
   */
  describe?: boolean;
  placement?: Placement;
  /** One focusable element; it keeps its own props and handlers. */
  children: ReactElement<Record<string, unknown>>;
}

function place(trigger: DOMRect, bubble: DOMRect, preferred: Placement): Position {
  const fitsAbove = trigger.top - bubble.height - GAP_PX >= EDGE_PX;
  const fitsBelow = trigger.bottom + bubble.height + GAP_PX <= window.innerHeight - EDGE_PX;
  const placement: Placement = preferred === "top" ? (fitsAbove || !fitsBelow ? "top" : "bottom") : fitsBelow || !fitsAbove ? "bottom" : "top";
  const top = placement === "top" ? trigger.top - bubble.height - GAP_PX : trigger.bottom + GAP_PX;
  const centred = trigger.left + trigger.width / 2 - bubble.width / 2;
  const left = Math.min(Math.max(centred, EDGE_PX), window.innerWidth - bubble.width - EDGE_PX);
  return { top, left, placement };
}

/**
 * A small dark label that appears on hover (after a short delay) and on keyboard focus.
 * It is drawn in a portal so cards and scroll areas never clip it; inside a modal it
 * goes into the <dialog> so it stays above the backdrop. Escape hides it.
 */
export function Tooltip({ content, shortcut, describe = false, placement = "top", children }: TooltipProps) {
  const id = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [host, setHost] = useState<Element | null>(null);

  const show = (immediate: boolean): void => {
    window.clearTimeout(timer.current);
    const reveal = (): void => {
      setHost(triggerRef.current?.closest("dialog") ?? document.body);
      setOpen(true);
    };
    if (immediate) reveal();
    else timer.current = window.setTimeout(reveal, OPEN_DELAY_MS);
  };

  const hide = (): void => {
    window.clearTimeout(timer.current);
    setOpen(false);
    setPosition(null);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // A focused button that becomes disabled (a save starting) fires no blur or pointerleave.
  const isDisabled = Boolean((children.props as { disabled?: boolean }).disabled);
  useEffect(() => {
    if (isDisabled) hide();
  }, [isDisabled]);

  // Measure after the bubble renders, then again on scroll/resize while open.
  useEffect(() => {
    if (!open) return;
    const update = (): void => {
      const trigger = triggerRef.current;
      const bubble = bubbleRef.current;
      if (!trigger || !bubble) return;
      setPosition(place(trigger.getBoundingClientRect(), bubble.getBoundingClientRect(), placement));
    };
    update();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, placement]);

  const own = children.props as {
    onPointerEnter?: (event: unknown) => void;
    onPointerLeave?: (event: unknown) => void;
    onFocus?: (event: unknown) => void;
    onBlur?: (event: unknown) => void;
    onClick?: (event: unknown) => void;
    "aria-describedby"?: string;
  };

  const trigger = cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
    },
    "aria-describedby": describe && open ? cx(own["aria-describedby"], id) : own["aria-describedby"],
    onPointerEnter: (event: { pointerType?: string }) => {
      own.onPointerEnter?.(event);
      if (event.pointerType !== "touch") show(false);
    },
    onPointerLeave: (event: unknown) => {
      own.onPointerLeave?.(event);
      hide();
    },
    onFocus: (event: { currentTarget: Element }) => {
      own.onFocus?.(event);
      // Keyboard focus only: a mouse click should not pin the tooltip open.
      // Not when a modal just opened and the browser put focus on its close button.
      const dialog = event.currentTarget.closest<HTMLElement>("dialog");
      const justOpened = dialog ? performance.now() - Number(dialog.dataset.openedAt ?? 0) < JUST_OPENED_MS : false;
      if (event.currentTarget.matches(":focus-visible") && !justOpened) show(true);
    },
    onBlur: (event: unknown) => {
      own.onBlur?.(event);
      hide();
    },
    onClick: (event: unknown) => {
      own.onClick?.(event);
      hide();
    },
  });

  return (
    <>
      {trigger}
      {open && host
        ? createPortal(
            <div
              ref={bubbleRef}
              id={id}
              role="tooltip"
              aria-hidden={describe ? undefined : true}
              style={{ top: position?.top ?? 0, left: position?.left ?? 0 }}
              className={cx(
                "pointer-events-none fixed z-[60] flex max-w-60 items-center gap-2 rounded-8 bg-bg-strong-950 px-2.5 py-1.5 text-label-xs text-text-white-0 shadow-tooltip",
                position ? "animate-[panel-fade-in_120ms_ease-out]" : "invisible",
              )}
            >
              <span>{content}</span>
              {shortcut?.length ? (
                <span className="flex gap-0.5">
                  {shortcut.map((key) => (
                    <Kbd key={key} tone="inverse">
                      {key}
                    </Kbd>
                  ))}
                </span>
              ) : null}
            </div>,
            host,
          )
        : null}
    </>
  );
}

/** Wraps a save button: hovering or focusing it shows "Kaydet ⌘S". */
export function SaveShortcutTooltip({ label, children }: { label: string; children: ReactElement<Record<string, unknown>> }) {
  const mod = useModKey();
  return (
    <Tooltip content={label} shortcut={[mod, "S"]} placement="bottom">
      {children}
    </Tooltip>
  );
}
