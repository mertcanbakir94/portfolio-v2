"use client";

import { useEffect, useRef, type RefObject } from "react";
import Lenis from "lenis";
import { driveLenis, lenisFeel } from "@/components/providers/smooth-scroll";
import { lockPageScroll } from "@/lib/scroll-lock";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* Scrolling pieces of the case-study sheet: the page lock shared with the unlock dialog,
   the sheet's own smooth scroll and the soft edge under its floating bar. */

let pageHolds = 0;
let releasePage: (() => void) | null = null;

/**
 * Freezes the page behind an overlay until the returned function is called. The sheet and the
 * unlock dialog can both be open: the page is released only when the last of them lets go
 * (lockPageScroll on its own would unfreeze the page as soon as the first one closed).
 */
export function holdPageScroll(): () => void {
  pageHolds += 1;
  if (pageHolds === 1) releasePage = lockPageScroll();
  let isReleased = false;
  return () => {
    if (isReleased) return;
    isReleased = true;
    pageHolds -= 1;
    if (pageHolds > 0) return;
    releasePage?.();
    releasePage = null;
  };
}

/**
 * iOS-style soft scroll edge behind the floating capsules: a progressive blur
 * (strongest under the bar, gone by the bottom of the fade) plus a light paper
 * overlay. Gentle blurs that each fade out over their own, staggered band, so
 * the blur steps down gradually instead of stopping at one line.
 */
const EDGE_BLUR_LAYERS: { px: number; from: number; to: number }[] = [
  { px: 1, from: 60, to: 100 },
  { px: 2, from: 45, to: 88 },
  { px: 4, from: 30, to: 74 },
  { px: 6, from: 15, to: 60 },
];

/** Scroll distance (px) after which the edge appears: at the very top nothing sits under the bar yet. */
export const EDGE_SHOW_AFTER_PX = 4;
const EDGE_FADE = "duration-300 ease-out";

/** `active` is false while the sheet is at its top, so the first panel is not blurred before any scrolling. */
export function ScrollEdge({ active }: { active: boolean }) {
  return (
    <div aria-hidden className="absolute inset-x-0 top-0 h-[calc(var(--sheet-bar)+var(--safe-top)+64px)]">
      {EDGE_BLUR_LAYERS.map(({ px, from, to }) => {
        const mask = `linear-gradient(to bottom, #000 0%, #000 ${from}%, transparent ${to}%)`;
        // the radius animates, not an opacity: a faded parent would cut the layers off from the content they blur
        const blur = `blur(${active ? px : 0}px)`;
        return (
          <div
            key={px}
            className={`absolute inset-0 transition-[backdrop-filter,-webkit-backdrop-filter] ${EDGE_FADE}`}
            style={{
              backdropFilter: blur,
              WebkitBackdropFilter: blur,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
      <div className={`sheet-edge-tint absolute inset-0 transition-opacity ${EDGE_FADE} ${active ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}

/**
 * Smooth (Lenis) scrolling inside the sheet, tuned like the page's.
 * The page's own Lenis is stopped while the sheet is open and ignores this
 * area via data-lenis-prevent. Off with reduced motion (native scroll).
 */
export function useSheetLenis(wrapperRef: RefObject<HTMLDivElement | null>, contentRef: RefObject<HTMLDivElement | null>): RefObject<Lenis | null> {
  const lenisRef = useRef<Lenis | null>(null);
  const rm = useReducedMotion();

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (rm || !wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      ...lenisFeel(),
    });
    lenisRef.current = lenis;
    const stopDriving = driveLenis(lenis);

    return () => {
      stopDriving();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [rm, wrapperRef, contentRef]);

  return lenisRef;
}
