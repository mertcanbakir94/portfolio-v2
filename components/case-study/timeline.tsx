"use client";

import { useRef, type CSSProperties } from "react";
import { motion, type Variants } from "motion/react";
import type { Locale } from "@/lib/i18n/config";
import { fade, viewportOnce } from "@/lib/motion";
import { useAutoPan } from "@/lib/use-auto-pan";
import { useSwipe } from "@/lib/use-swipe";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { TimelineBar } from "@/lib/case-study/types";

interface TimelineProps {
  /** column labels, e.g. the weeks */
  units: string[];
  bars: TimelineBar[];
  locale: Locale;
  /** accessible name of the scrolling region; passed in so the dictionary stays out of the client bundle */
  label: string;
}

/** Narrowest the chart is drawn before it scrolls sideways: a one-unit bar still fits two short lines. */
const CHART_MIN_W = 760;
/** Narrowest one column is drawn: a half-unit bar must still fit its longest word ("incelemesi") on a phone. */
const COLUMN_MIN_W = 120;
/**
 * Below lg the chart is wider than its column and scrolls. There the scroll area reaches past
 * the page margin on both sides, so the bars run to the edge of the panel instead of being cut
 * off one margin short of it; the same margin is given back as padding, so both ends line up
 * with the text above.
 */
const EDGE_TO_EDGE = "max-lg:-mx-[var(--pad)] max-lg:px-[var(--pad)]";

/* The chart loads like a progress display. Scrolling it into view starts the sequence; from
   there it runs on its own clock. Each bar fills from its start to its end, one after another.
   A bar starts while the one before it is still settling, so the sequence reads as one flowing
   movement instead of separate steps. */
const BAR_RADIUS = "22px";
/** seconds the guides get before the first bar starts */
const FILL_START = 0.3;
/** seconds between the start of one bar and the start of the next */
const FILL_STAGGER = 0.2;
/** seconds one bar takes to fill */
const FILL_DURATION = 1;
/** eases in and out, so a bar neither jumps off nor stops dead */
const FILL_EASE = [0.65, 0, 0.35, 1] as const;
/** share of the fill over which the bar also fades in, softening its first edge */
const FADE_SHARE = 0.45;

const EMPTY = `inset(0 100% 0 0 round ${BAR_RADIUS})`;
const FULL = `inset(0 0% 0 0 round ${BAR_RADIUS})`;

const barsInTurn: Variants = {
  hidden: {},
  show: { transition: { delayChildren: FILL_START, staggerChildren: FILL_STAGGER } },
};

/* clip-path wipes the bar in without stretching its label and stays off the layout. */
const fill: Variants = {
  hidden: { clipPath: EMPTY, opacity: 0 },
  show: {
    clipPath: FULL,
    opacity: 1,
    transition: { clipPath: { duration: FILL_DURATION, ease: FILL_EASE }, opacity: { duration: FILL_DURATION * FADE_SHARE, ease: "easeOut" } },
  },
};

/* Reduced motion: the server renders the bars empty (it cannot know the setting), so they still
   have to be filled when the chart comes into view; they fill at once, with no sequence. */
const barsAtOnce: Variants = { hidden: {}, show: {} };
const fillAtOnce: Variants = {
  hidden: fill.hidden,
  show: { clipPath: FULL, opacity: 1, transition: { duration: 0 } },
};

/** A simple Gantt chart: one bar per phase, laid over the units it covers. */
export function Timeline({ units, bars, locale, label }: TimelineProps) {
  const rm = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  // on narrow screens the chart does not fit: it pans by itself until the reader scrolls it
  useAutoPan(scroller, !rm);
  // a sideways drag never scrolls the page at the same time
  useSwipe(scroller);
  const sub = subdivisions(bars);
  const columns: CSSProperties = { gridTemplateColumns: `repeat(${units.length * sub}, minmax(0, 1fr))` };

  return (
    // focusable so the chart can be scrolled with the keyboard on narrow screens
    <div ref={scroller} role="group" aria-label={label} tabIndex={0} className={`no-bar min-w-0 overflow-x-auto overflow-y-hidden ${EDGE_TO_EDGE}`}>
      <motion.div className="relative" style={{ minWidth: Math.max(CHART_MIN_W, units.length * sub * COLUMN_MIN_W) }} initial={rm ? false : "hidden"} whileInView="show" viewport={viewportOnce}>
        <motion.div aria-hidden className="absolute inset-0 grid" style={columns} variants={fade}>
          {units.map((u) => (
            <span key={u} className="border-l border-line-ink pl-2 text-xs text-fog-ink" style={{ gridColumn: `span ${sub}` }}>
              {u}
            </span>
          ))}
        </motion.div>
        <motion.ol className="relative grid gap-y-2.5 pb-2 pt-9" style={columns} variants={rm ? barsAtOnce : barsInTurn}>
          {bars.map((bar, i) => {
            const b = fitToUnits(bar, units.length);
            const cell = toColumns(b, sub, units.length);
            return (
              <motion.li
                key={b.label.en}
                variants={rm ? fillAtOnce : fill}
                // each bar keeps its own row, so two that do not overlap never share one
                style={{ gridColumn: `${cell.start} / span ${cell.span}`, gridRow: i + 1, borderRadius: BAR_RADIUS }}
                // a long label in a short bar wraps instead of being cut off
                className={`mx-1 flex min-h-11 items-center px-3 xl:px-4 py-2 text-[0.9375rem] font-medium leading-tight hyphens-auto [overflow-wrap:anywhere] ${b.highlight ? "bg-solid text-on-solid" : "on-surface"}`}
              >
                <span className="sr-only">{rangeLabel(units, b)}: </span>
                {b.label[locale]}
              </motion.li>
            );
          })}
        </motion.ol>
      </motion.div>
    </div>
  );
}

/** Columns per unit: two when a bar starts or ends halfway through a unit (a phase of half a week), one otherwise. */
const HALF = 2;
export function subdivisions(bars: TimelineBar[]): number {
  return bars.some((b) => !Number.isInteger(b.start) || !Number.isInteger(b.span)) ? HALF : 1;
}

/** Keeps a bar inside the chart: one that starts or ends outside the units would add columns and skew every bar. Halves are kept. */
export function fitToUnits(bar: TimelineBar, count: number): TimelineBar {
  const halves = (n: number) => Math.round(n * HALF) / HALF;
  const start = Math.min(Math.max(1, halves(bar.start)), count);
  const span = Math.min(Math.max(1 / HALF, halves(bar.span)), count - start + 1);
  return { ...bar, start, span };
}

/** A fitted bar as grid columns, `sub` columns to a unit. */
export function toColumns(bar: TimelineBar, sub: number, count: number): { start: number; span: number } {
  const start = Math.min(Math.round((bar.start - 1) * sub) + 1, count * sub);
  const span = Math.max(1, Math.min(Math.round(bar.span * sub), count * sub - start + 1));
  return { start, span };
}

/** "W1–W2" for a bar that covers the first two units; a single unit reads "W6". */
function rangeLabel(units: string[], bar: TimelineBar): string {
  const first = units[Math.floor(bar.start) - 1] ?? "";
  const last = units[Math.ceil(bar.start + bar.span - 1) - 1] ?? first;
  return first === last ? first : `${first}–${last}`;
}
