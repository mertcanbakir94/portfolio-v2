"use client";

/* The line chart of Apex UI's Analytics page (Figma 174:4331) with its Chart Tooltip (165:541). */
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { fill, type PanelLang } from "@/lib/cms/i18n";
import { TRAFFIC } from "@/lib/cms/i18n/traffic";
import type { TrafficDay } from "@/lib/cms/services/traffic";
import { axisStep } from "./traffic-model";

const GRID_LINES = 4;
/** In the 30-day view every fifth day is named. */
const LABEL_EVERY = 5;

/** The day is a UTC day: format it as one, or it slips to its neighbour. */
function formatChartDay(date: string, lang: PanelLang, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", { timeZone: "UTC", ...options }).format(new Date(date));
}

export function TrafficChart({ days }: { days: TrafficDay[] }) {
  const { lang } = usePanel();
  const s = TRAFFIC[lang];
  const [active, setActive] = useState<number | null>(null);
  const last = days.length - 1;
  const step = axisStep(Math.max(...days.map((day) => day.visitors ?? 0)), GRID_LINES);
  const top = step * GRID_LINES;
  const number = new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", { notation: "compact" });
  const isWeek = days.length <= 7;

  const x = (index: number): number => ((index + 0.5) / days.length) * 100;
  const y = (visitors: number): number => 100 - (visitors / top) * 100;
  const counted = days.flatMap((day, index) => (day.visitors === null ? [] : [{ index, visitors: day.visitors }]));
  const path = counted.map((point, i) => `${i ? "L" : "M"}${x(point.index)} ${y(point.visitors)}`).join("");

  const describe = (day: TrafficDay): string => {
    const date = formatChartDay(day.date, lang, { day: "numeric", month: "long" });
    return day.visitors === null ? fill(s.notCounted, { date }) : fill(s.chartValue, { date, visitors: day.visitors, pageviews: day.pageviews ?? 0 });
  };

  const onPointer = (event: PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * days.length);
    setActive(Math.min(last, Math.max(0, index)));
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const from = active ?? last;
    const next = { ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, next)));
  };

  // A single counted day has no line to draw: its dot stands alone.
  const shown = active ?? (counted.length === 1 ? counted[0].index : null);
  const dot = shown === null ? null : days[shown].visitors;
  const activeDay = active === null ? null : days[active];
  const isLeftHalf = active !== null && active < days.length / 2;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 one-screen:min-h-0 one-screen:flex-1 one-screen:grid-rows-[minmax(0,1fr)_auto]">
      <div
        role="slider"
        tabIndex={0}
        aria-label={s.chart}
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={(active ?? last) + 1}
        aria-valuetext={describe(days[active ?? last])}
        className="relative h-40 touch-pan-y rounded-4 xl:h-50 one-screen:h-auto"
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={() => setActive(null)}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) setActive((current) => current ?? last);
        }}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: GRID_LINES + 1 }, (_, line) => (
          <span key={line} aria-hidden className="absolute inset-x-0 h-px bg-stroke-soft-200" style={{ top: `${(line / GRID_LINES) * 100}%` }} />
        ))}
        {days.map((day, index) =>
          isWeek || (last - index) % LABEL_EVERY === 0 ? (
            <span key={day.date} aria-hidden className="absolute inset-y-0 border-l border-dashed border-stroke-soft-200" style={{ left: `${x(index)}%` }} />
          ) : null,
        )}
        {active === null ? null : <span aria-hidden className="absolute inset-y-0 w-px bg-stroke-sub-300" style={{ left: `${x(active)}%` }} />}
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-primary-base">
          <path d={path} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {shown !== null && dot !== null ? (
          <span
            aria-hidden
            className="absolute size-2.5 -translate-1/2 rounded-full bg-primary-base ring-2 ring-bg-white-0"
            style={{ left: `${x(shown)}%`, top: `${y(dot)}%` }}
          />
        ) : null}
        {active !== null && activeDay ? (
          <div
            aria-hidden
            className={cx(
              "pointer-events-none absolute z-10 flex -translate-y-1/2 flex-col gap-0.5 rounded-12 border border-stroke-soft-200 bg-bg-white-0 px-3 py-2 whitespace-nowrap shadow-regular-md",
              isLeftHalf ? "translate-x-3" : "-translate-x-[calc(100%+0.75rem)]",
            )}
            style={{ left: `${x(active)}%`, top: `${Math.min(75, Math.max(25, y(activeDay.visitors ?? 0)))}%` }}
          >
            <span className="text-paragraph-xs text-text-soft-400">{formatChartDay(activeDay.date, lang, { weekday: "short", day: "numeric", month: "short" })}</span>
            {activeDay.visitors === null ? (
              <span className="text-label-sm text-text-sub-600">–</span>
            ) : (
              <>
                <span className="flex items-baseline gap-1.5 text-label-xs text-text-sub-600">
                  <span className="text-title-h6 text-text-strong-950 tabular-nums">{activeDay.visitors}</span>
                  {s.visitors.toLocaleLowerCase(lang)}
                </span>
                <span className="text-label-xs text-text-sub-600 tabular-nums">
                  {activeDay.pageviews} {s.columns.pageviews.toLocaleLowerCase(lang)}
                </span>
              </>
            )}
          </div>
        ) : null}
      </div>

      <div aria-hidden className="relative min-w-6 text-label-xs text-text-soft-400 tabular-nums">
        {/* keeps the column as wide as its widest number */}
        <span className="invisible">{number.format(top)}</span>
        {Array.from({ length: GRID_LINES + 1 }, (_, line) => (
          <span key={line} className="absolute left-0 -translate-y-1/2" style={{ top: `${(line / GRID_LINES) * 100}%` }}>
            {number.format(top - line * step)}
          </span>
        ))}
      </div>

      <div aria-hidden className="relative mt-3 h-4 text-label-xs text-text-soft-400">
        {days.map((day, index) =>
          isWeek || (last - index) % LABEL_EVERY === 0 ? (
            <span key={day.date} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(index)}%` }}>
              {isWeek ? (
                <>
                  <span className="sm:hidden">{formatChartDay(day.date, lang, { weekday: "short" })}</span>
                  <span className="hidden sm:inline">{formatChartDay(day.date, lang, { weekday: "long" })}</span>
                </>
              ) : (
                formatChartDay(day.date, lang, { day: "numeric", month: "short" })
              )}
            </span>
          ) : null,
        )}
      </div>

      <table className="sr-only">
        <caption>{s.chart}</caption>
        <thead>
          <tr>
            <th scope="col">{s.day}</th>
            <th scope="col">{s.visitors}</th>
            <th scope="col">{s.pageviews}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{formatChartDay(day.date, lang, { day: "numeric", month: "long" })}</th>
              <td>{day.visitors ?? "–"}</td>
              <td>{day.pageviews ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
