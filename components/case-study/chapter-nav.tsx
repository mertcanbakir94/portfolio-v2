"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { getLenis } from "@/components/providers/smooth-scroll";

/** How the case study scrolls to a chapter: the page's Lenis by default, the sheet's own inside the sheet. */
type ScrollToEl = (el: HTMLElement, offset: number) => void;

const ScrollContext = createContext<ScrollToEl | null>(null);

export function CaseStudyScrollProvider({ scrollTo, children }: { scrollTo: ScrollToEl; children: ReactNode }) {
  return <ScrollContext.Provider value={scrollTo}>{children}</ScrollContext.Provider>;
}

function defaultScrollTo(el: HTMLElement, offset: number) {
  // a pixel target, not the element: Lenis would also apply the global scroll-margin-top
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(top);
  else window.scrollTo({ top, behavior: "smooth" });
}

export interface NavChapter {
  id: string;
  label: string;
}

interface ChapterNavProps {
  chapters: NavChapter[];
  label: string;
  /** distance from the top of the scroll area where the bar sticks, in px */
  stickTop: number;
}

const BAR_SPACE_PX = 64; // bar height + breathing room, so a chapter heading lands below it
const CLICK_LOCK_MS = 900;
const PILL_SPRING = { type: "spring" as const, stiffness: 480, damping: 36 };

/**
 * Sticky chapter bar for long case studies. Tracks the chapter being read
 * (scroll events from the page or the sheet are caught in the capture phase)
 * and jumps to a chapter on click without touching the URL — the sheet's
 * history entry must stay intact so Back still closes it.
 */
export function ChapterNav({ chapters, label, stickTop }: ChapterNavProps) {
  const scrollTo = useContext(ScrollContext) ?? defaultScrollTo;
  const rm = useReducedMotion();
  const [active, setActive] = useState(chapters[0]?.id);
  const listRef = useRef<HTMLOListElement>(null);
  const navRef = useRef<HTMLElement>(null);
  /** Where the bar really sticks: stickTop plus the iOS status bar (safe area), read from the CSS. */
  const stuckTop = useCallback(() => {
    const el = navRef.current;
    const top = el ? parseFloat(getComputedStyle(el).top) : NaN;
    return Number.isFinite(top) ? top : stickTop;
  }, [stickTop]);
  const lockUntil = useRef(0);

  const update = useCallback(() => {
    if (performance.now() < lockUntil.current) return;
    const line = stuckTop() + BAR_SPACE_PX + 24;
    let current = chapters[0]?.id;
    for (const c of chapters) {
      const el = document.getElementById(c.id);
      if (el && el.getBoundingClientRect().top <= line) current = c.id;
    }
    // a short last chapter may never reach the line: once it is fully on screen, it is the one being read
    const last = chapters[chapters.length - 1];
    const lastEl = last && document.getElementById(last.id);
    if (lastEl && lastEl.getBoundingClientRect().bottom <= window.innerHeight) current = last.id;
    setActive(current);
  }, [chapters, stuckTop]);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    update();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [update]);

  // Keep the active pill in view when the bar overflows on phones (horizontal only —
  // scrollIntoView would also move the page).
  useEffect(() => {
    const list = listRef.current;
    const pill = list?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!list || !pill || list.scrollWidth <= list.clientWidth) return;
    const left = pill.offsetLeft - (list.clientWidth - pill.offsetWidth) / 2;
    list.scrollTo({ left, behavior: rm ? "auto" : "smooth" });
  }, [active, rm]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    lockUntil.current = performance.now() + CLICK_LOCK_MS;
    scrollTo(el, stuckTop() + BAR_SPACE_PX);
  };

  return (
    <nav ref={navRef} aria-label={label} className="pointer-events-none sticky z-20 mt-6 flex justify-center frame" style={{ top: `calc(${stickTop}px + var(--safe-top))` }}>
      {/* Glass on a fixed frame, scrolling on the list inside it: the glass sheen is an
          absolutely positioned layer and would scroll away with the tabs if it lived on the scroller. */}
      <div className="liquid-glass pointer-events-auto flex max-w-full overflow-hidden rounded-full">
      <ol ref={listRef} className="no-bar relative flex min-w-0 overflow-x-auto rounded-full p-1">
        {chapters.map((c) => {
          const on = c.id === active;
          return (
            <li key={c.id} data-id={c.id} className="shrink-0">
              {/* same language as the industry filter chips: ink pill for the current item, the accent dot marks "you are here" */}
              <button
                type="button"
                onClick={() => go(c.id)}
                aria-current={on ? "location" : undefined}
                className={`relative inline-flex min-h-9 items-center rounded-full px-4 text-[0.8125rem] font-medium tracking-tight transition-colors duration-300 ${
                  on ? "text-on-solid" : "text-fg/65 hover:text-fg"
                }`}
              >
                {on && <motion.span layoutId="cs-chapter-pill" transition={rm ? { duration: 0 } : PILL_SPRING} className="absolute inset-0 rounded-full bg-solid" />}
                {on && <span aria-hidden className="pop relative mr-2 h-1.5 w-1.5 rounded-full bg-accent" />}
                <span className="relative">{c.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
      </div>
    </nav>
  );
}
