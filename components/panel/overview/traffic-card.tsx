"use client";

import { useState } from "react";
import { faChartLine } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Badge, Card, CardHeader, CardScroll, EmptyState, RangeTabs, TabPanel, Tabs } from "@/components/panel/ui/display";
import { formatDay } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { TRAFFIC } from "@/lib/cms/i18n/traffic";
import type { Localized } from "@/lib/cms/schema";
import type { Traffic, TrafficPeriod, TrafficRow } from "@/lib/cms/services/traffic";
import { TrafficChart } from "./traffic-chart";
import { countryLabel, pageLabel } from "./traffic-model";

/** On one screen the card takes the height the page leaves it. */
const CARD = "one-screen:flex one-screen:min-h-0 one-screen:flex-1 one-screen:flex-col";

type ListId = "sources" | "pages" | "countries";
const LISTS: ListId[] = ["sources", "pages", "countries"];

export interface TrafficCardProps {
  traffic: Traffic;
  /** Project titles by slug, to name the case-study pages. */
  titles: Record<string, Localized>;
}

/** Visitors of the public site: totals, the daily line and where the visits come from. */
export function TrafficCard({ traffic, titles }: TrafficCardProps) {
  const { lang } = usePanel();
  const s = TRAFFIC[lang];
  const [range, setRange] = useState<"7" | "30">("7");

  if (traffic.status === "problem") {
    const problem = s.problems[traffic.problem];
    return (
      <Card className={CARD}>
        <CardHeader icon={faChartLine} title={s.title} />
        <CardScroll label={s.title} className="p-4">
          <EmptyState icon={faChartLine} title={problem.title} text={problem.text} />
        </CardScroll>
      </Card>
    );
  }

  const period = traffic.periods[range === "7" ? 7 : 30];
  return (
    <Card className={CARD}>
      <CardHeader
        icon={faChartLine}
        title={s.title}
        action={
          <RangeTabs
            label={s.range}
            value={range}
            onChange={setRange}
            options={[
              { value: "7", label: s.ranges[7] },
              { value: "30", label: s.ranges[30] },
            ]}
          />
        }
      />
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_352px] one-screen:min-h-0 one-screen:flex-1">
        <div className="flex min-w-0 flex-col gap-6 p-4 one-screen:min-h-0 one-screen:gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 one-screen:flex-nowrap">
            <TrafficTotals period={period} />
            <TrafficNote period={period} />
          </div>
          <TrafficChart key={range} days={period.days} />
        </div>
        <div className="flex min-w-0 flex-col border-t border-stroke-soft-200 p-4 xl:border-t-0 xl:border-l one-screen:min-h-0 one-screen:pb-1">
          <TrafficLists period={period} titles={titles} />
        </div>
      </div>
    </Card>
  );
}

function TrafficTotals({ period }: { period: TrafficPeriod }) {
  const { lang } = usePanel();
  const s = TRAFFIC[lang];
  const number = new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", { maximumFractionDigits: 1 });
  const { change } = period;
  const changeText = change === null ? null : `${change > 0 ? "+" : change < 0 ? "−" : ""}${lang === "tr" ? `%${Math.abs(change)}` : `${Math.abs(change)}%`}`;
  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-4 one-screen:flex-nowrap sm:divide-x sm:divide-stroke-soft-200 sm:[&>div:not(:last-child)]:pr-7">
      <div>
        <dt className="text-label-xs whitespace-nowrap text-text-sub-600">{s.visitors}</dt>
        <dd className="mt-0.5 flex flex-wrap items-center gap-2">
          <span className="text-title-h5 text-text-strong-950 tabular-nums">{number.format(period.visitors)}</span>
          {changeText === null || change === null ? null : (
            <>
              <Badge tone={change > 0 ? "success" : change < 0 ? "error" : "faded"}>{changeText}</Badge>
              <span className="text-paragraph-xs text-text-sub-600">{s.versusPrevious}</span>
            </>
          )}
        </dd>
      </div>
      <div>
        <dt className="text-label-xs whitespace-nowrap text-text-sub-600">{s.pageviews}</dt>
        <dd className="mt-0.5 text-title-h5 text-text-strong-950 tabular-nums">{number.format(period.pageviews)}</dd>
      </div>
      <div>
        <dt className="text-label-xs whitespace-nowrap text-text-sub-600">{s.dailyAverage}</dt>
        <dd className="mt-0.5 text-title-h5 text-text-strong-950 tabular-nums">{number.format(period.dailyAverage)}</dd>
      </div>
    </dl>
  );
}

function TrafficNote({ period }: { period: TrafficPeriod }) {
  const { lang } = usePanel();
  const s = TRAFFIC[lang];
  const firstCounted = period.days.find((day) => day.visitors !== null);
  const startsInside = firstCounted !== undefined && firstCounted !== period.days[0];
  const text = period.pageviews === 0 ? s.empty : startsInside ? fill(s.startsOn, { date: formatDay(firstCounted.date, lang) }) : null;
  return text ? <p className="text-paragraph-xs text-text-sub-600 one-screen:max-w-56 one-screen:text-right">{text}</p> : null;
}

/** The table of Apex UI's Visitor Channels widget (Figma 157:307), one per tab. */
function TrafficLists({ period, titles }: { period: TrafficPeriod; titles: Record<string, Localized> }) {
  const { lang } = usePanel();
  const s = TRAFFIC[lang];
  const [list, setList] = useState<ListId>("sources");
  const number = new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US");

  const name = (id: ListId, row: TrafficRow): string => {
    if (row.isOthers) return s.others;
    if (row.key === null) return id === "sources" ? s.direct : id === "countries" ? s.unknownCountry : "/";
    if (id === "pages") return pageLabel(row.key, s.home, titles, lang);
    return id === "countries" ? countryLabel(row.key, lang) : row.key.replace(/^www\./, "");
  };

  return (
    <>
      <Tabs variant="segmented" idBase="traffic" label={s.lists} value={list} onChange={setList} tabs={LISTS.map((id) => ({ id, label: s.tabs[id] }))} className="shrink-0" />
      {LISTS.map((id) => (
        <TabPanel key={id} idBase="traffic" id={id} active={list === id} className="pt-4 one-screen:min-h-0 one-screen:overflow-y-auto one-screen:pt-2">
          {period[id].length === 0 ? (
            <p className="text-paragraph-sm text-text-sub-600">{s.noRows}</p>
          ) : (
            <table className="w-full table-fixed text-left text-label-sm text-text-sub-600">
              <thead className="text-label-xs text-text-soft-400">
                <tr>
                  <th scope="col" className="pb-2 font-medium">{s.columns[id]}</th>
                  <th scope="col" className="w-14 pb-2 text-right font-medium">{s.columns.percent}</th>
                  <th scope="col" className="w-24 pb-2 text-right font-medium">{id === "pages" ? s.columns.pageviews : s.columns.visitors}</th>
                </tr>
              </thead>
              <tbody>
                {period[id].map((row) => (
                  <tr key={row.key ?? ""}>
                    <th scope="row" className="truncate py-2 font-medium one-screen:py-1 text-text-strong-950" title={name(id, row)}>{name(id, row)}</th>
                    <td className="py-2 text-right tabular-nums one-screen:py-1">{lang === "tr" ? `%${row.percent}` : `${row.percent}%`}</td>
                    <td className="py-2 text-right tabular-nums one-screen:py-1">{number.format(row.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </TabPanel>
      ))}
    </>
  );
}

/** Holds the card's place while Vercel answers. */
export function TrafficSkeleton() {
  const { lang } = usePanel();
  const s = TRAFFIC[lang];
  return (
    <Card className={CARD}>
      <CardHeader icon={faChartLine} title={s.title} />
      <div aria-busy="true" className="flex flex-col gap-6 p-4 one-screen:min-h-0 one-screen:flex-1">
        <p role="status" className="sr-only">
          {s.loading}
        </p>
        <span aria-hidden className="block h-12 w-72 max-w-full animate-pulse rounded-6 bg-bg-weak-50" />
        <span aria-hidden className="block h-47 animate-pulse xl:h-57 one-screen:h-auto one-screen:min-h-0 one-screen:flex-1 rounded-6 bg-bg-weak-50" />
      </div>
    </Card>
  );
}
