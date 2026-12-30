"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cardCentres, useSwipe } from "@/lib/use-swipe";
import { centredScroll, nearestIndex } from "@/lib/swipe";

/** Dots under a card strip: one per card, the current one drawn as a short bar. */
export interface SwipeDots {
  /** how many cards the strip holds (known on the server, so the row is there from the first paint) */
  count: number;
  /** name of the row of dots, e.g. "Slides" */
  label: string;
  /** name of one dot, with {n} and {total}, e.g. "Show slide {n} of {total}" */
  dotLabel: string;
  /** e.g. "sm:hidden" where the strip turns into a grid */
  className?: string;
}

interface SwipeScrollerProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Selector of the cards when the box is a card strip: swipes move one card on and centre it (lib/use-swipe.ts). */
  items?: string;
  /** dot pagination under a card strip (needs `items`) */
  dots?: SwipeDots;
  role?: "group";
  "aria-label"?: string;
  /** focusable, so the keyboard can scroll it */
  focusable?: boolean;
}

/**
 * A box that scrolls sideways under a finger without moving the page at the same time
 * (lib/use-swipe.ts). Server components use it in place of a plain `overflow-x-auto` div.
 */
export function SwipeScroller({ children, className, style, items, dots, role, focusable, ...aria }: SwipeScrollerProps) {
  const ref = useRef<HTMLDivElement>(null);
  useSwipe(ref, { items });
  const box = (
    <div ref={ref} role={role} aria-label={aria["aria-label"]} tabIndex={focusable ? 0 : undefined} className={className} style={style}>
      {children}
    </div>
  );
  if (!dots || !items || dots.count < 2) return box;
  return (
    <>
      {box}
      <Dots scroller={ref} items={items} dots={dots} />
    </>
  );
}

interface DotsProps {
  scroller: RefObject<HTMLDivElement | null>;
  items: string;
  dots: SwipeDots;
}

/** Which card is centred, followed as the strip scrolls; whether the strip scrolls at all. */
function useActiveCard(scroller: RefObject<HTMLDivElement | null>, items: string) {
  const [active, setActive] = useState(0);
  const [scrolls, setScrolls] = useState(true);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setScrolls(el.scrollWidth - el.clientWidth > 1);
      setActive(Math.max(0, nearestIndex(cardCentres(el, items), el.scrollLeft + el.clientWidth / 2)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener("scroll", schedule, { passive: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", schedule);
      resize.disconnect();
    };
  }, [scroller, items]);
  return { active, scrolls };
}

function Dots({ scroller, items, dots }: DotsProps) {
  const { active, scrolls } = useActiveCard(scroller, items);
  if (!scrolls) return null;

  const goTo = (index: number) => {
    const el = scroller.current;
    if (!el) return;
    const left = centredScroll(cardCentres(el, items)[index] ?? 0, el.clientWidth, el.scrollWidth - el.clientWidth);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <nav aria-label={dots.label} className={`mt-5 flex justify-center ${dots.className ?? ""}`}>
      <ul className="flex items-center">
        {Array.from({ length: dots.count }, (_, i) => (
          <li key={i}>
            {/* "Dot Pagination [1.1]" look: 6 px dots. Each button is a 24 px wide, 44 px tall target
                (WCAG 2.5.8), so a dot is never smaller than a fingertip can hit; the dots sit 18 px apart. */}
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-label={dots.dotLabel.replace("{n}", String(i + 1)).replace("{total}", String(dots.count))}
              aria-current={i === active ? "true" : undefined}
              className="group grid h-11 min-w-6 place-items-center rounded-full px-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              <span
                aria-hidden
                className={`block h-1.5 rounded-full bg-current transition-[width,opacity] duration-300 ease-out ${i === active ? "w-5 opacity-90" : "w-1.5 opacity-25 group-hover:opacity-50"}`}
              />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
