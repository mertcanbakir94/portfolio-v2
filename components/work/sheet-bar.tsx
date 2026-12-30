import type { RefObject } from "react";
import { IconArrowLeft, IconArrowRight, IconClose } from "@/components/ui/icons";

interface SheetBarLabels {
  close: string;
  prev: string;
  next: string;
}

interface SheetBarProps {
  title: string;
  /** "2 of 5": shown only when there is more than one project */
  position?: string;
  labels: SheetBarLabels;
  /** both set, or neither: the arrows only mean something with more than one project */
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  /** the row that holds the controls: the sheet checks whether focus is in it */
  barRef: RefObject<HTMLDivElement | null>;
  closeRef: RefObject<HTMLButtonElement | null>;
}

/**
 * The floating bar of the case-study sheet: Liquid Glass capsules; the soft scroll edge behind
 * them lives in the scroller. No drag handle: the sheet closes with the close button, Escape or Back.
 */
export function SheetBar({ title, position, labels, onPrev, onNext, onClose, barRef, closeRef }: SheetBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[calc(var(--sheet-bar)+var(--safe-top))] pt-[var(--safe-top)]">
      <div ref={barRef} className="relative mx-auto flex h-full max-w-[1240px] items-center justify-between gap-3 frame pt-2">
        <p className="liquid-glass pointer-events-auto flex h-10 min-w-0 items-center gap-2.5 rounded-full px-4 text-sm">
          <span className="truncate font-semibold">{title}</span>
          {position && <span className="shrink-0 tabular text-fg/65">{position}</span>}
        </p>
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          {/* prev/next share one capsule, like an iOS toolbar group */}
          {onPrev && onNext && (
            <div className="liquid-glass flex items-center rounded-full p-0.5">
              <ArrowButton label={labels.prev} dir="left" onClick={onPrev} />
              <ArrowButton label={labels.next} dir="right" onClick={onNext} />
            </div>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="grid h-10 w-10 place-items-center rounded-full bg-solid text-on-solid shadow-[0_12px_32px_-14px_rgba(10,10,10,0.45)] transition-[transform,background-color] duration-300 hover:bg-solid-hover active:scale-90"
          >
            <IconClose className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ArrowButton({ label, dir, onClick }: { label: string; dir: "left" | "right"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="glass-hit grid h-9 w-9 place-items-center rounded-full text-fg">
      {dir === "left" ? <IconArrowLeft className="h-[18px] w-[18px]" /> : <IconArrowRight className="h-[18px] w-[18px]" />}
    </button>
  );
}
