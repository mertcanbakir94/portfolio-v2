/* ============================================================
   Visitors of the site for "Genel bakış", read from Vercel Web
   Analytics (the site counts through components/providers/
   visit-counter.tsx). Days are UTC days, as Vercel groups them.
   Limits of the free plan: the latest 31 days, so the 30-day view
   has no earlier period to compare with.
   ============================================================ */
import "server-only";
import { z } from "zod";

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

const API = "https://api.vercel.com/v1/query/web-analytics/visits";
const TEAM_ID = "team_sKFRg6zK1TeygtAechBRZP1r";
const PROJECT_ID = "prj_BC5k0sj1INKGNg9tTHdraJWUUqXf";

/** The first day the site counted visits. Days before it are unknown, not zero. */
export const COUNTING_SINCE = "2026-12-24";
export const TRAFFIC_RANGES = [7, 30] as const;
export type TrafficRange = (typeof TRAFFIC_RANGES)[number];

/** How long an answer is reused before Vercel is asked again. */
const REVALIDATE_SECONDS = 600;
const TIMEOUT_MS = 8_000;
const TOP_ROWS = 5;
/** Name Vercel gives the row that adds up everything past the limit. */
const OTHERS = "Others";

export interface TrafficDay {
  /** "YYYY-MM-DD" */
  date: string;
  /** Null before counting began. */
  visitors: number | null;
  pageviews: number | null;
}

export interface TrafficRow {
  /** The host, path or country code; null for visits without one (typed address, unknown country). */
  key: string | null;
  isOthers: boolean;
  count: number;
  /** Share of the list's total, 0–100. */
  percent: number;
}

export interface TrafficPeriod {
  days: TrafficDay[];
  visitors: number;
  pageviews: number;
  /** Visitors per counted day. */
  dailyAverage: number;
  /** Change in visitors against the period before, in percent; null when there is nothing to compare with. */
  change: number | null;
  sources: TrafficRow[];
  pages: TrafficRow[];
  countries: TrafficRow[];
}

export type TrafficProblem = "missingToken" | "rejectedToken" | "unavailable";
export type Traffic = { status: "ready"; periods: Record<TrafficRange, TrafficPeriod> } | { status: "problem"; problem: TrafficProblem };

const count = z.number().nonnegative();
const totalsSchema = z.object({ data: z.object({ visitors: count, pageviews: count }) });
const rowsSchema = z.object({ data: z.array(z.looseObject({ visitors: count, pageviews: count })) });
type Rows = z.infer<typeof rowsSchema>["data"];

class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Vercel Web Analytics answered ${status}`);
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The UTC day `offset` days before `now`. */
function dayBefore(now: Date, offset: number): string {
  return new Date(now.getTime() - offset * DAY_MS).toISOString().slice(0, 10);
}

export function fillDays(rows: Rows, now: Date, range: number): TrafficDay[] {
  const byDate = new Map(rows.map((row) => [String(row.timestamp).slice(0, 10), row]));
  return Array.from({ length: range }, (_, index) => {
    const date = dayBefore(now, range - 1 - index);
    if (date < COUNTING_SINCE) return { date, visitors: null, pageviews: null };
    const row = byDate.get(date);
    return { date, visitors: row?.visitors ?? 0, pageviews: row?.pageviews ?? 0 };
  });
}

export function topRows(rows: Rows, dimension: string, metric: "visitors" | "pageviews"): TrafficRow[] {
  const total = rows.reduce((sum, row) => sum + row[metric], 0);
  if (total === 0) return [];
  return rows
    .map((row) => {
      const value = row[dimension];
      const key = typeof value === "string" && value !== "" ? value : null;
      return { key, isOthers: key === OTHERS, count: row[metric], percent: Math.round((row[metric] / total) * 100) };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => Number(a.isOthers) - Number(b.isOthers) || b.count - a.count);
}

export async function getTraffic(now: Date = new Date(), env: Env = process.env, request: Fetch = fetch): Promise<Traffic> {
  const token = env.ANALYTICS_TOKEN?.trim();
  if (!token) return { status: "problem", problem: "missingToken" };

  const ask = async (endpoint: "count" | "aggregate", params: Record<string, string>): Promise<unknown> => {
    const query = new URLSearchParams({ teamId: TEAM_ID, projectId: PROJECT_ID, ...params });
    const response = await request(`${API}/${endpoint}?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) throw new ApiError(response.status);
    return response.json();
  };
  const totals = async (since: string, until: string) => totalsSchema.parse(await ask("count", { since, until })).data;
  const rows = async (by: string, since: string, until: string, limit: number) =>
    rowsSchema.parse(await ask("aggregate", { by, since, until, limit: String(limit) })).data;

  const today = dayBefore(now, 0);

  const period = async (range: TrafficRange): Promise<TrafficPeriod> => {
    const since = dayBefore(now, range - 1);
    const previousSince = dayBefore(now, 2 * range - 1);
    const isComparable = range === 7 && previousSince >= COUNTING_SINCE;
    const [byDay, sum, previous, sources, pages, countries] = await Promise.all([
      rows("day", since, today, range),
      totals(since, today),
      isComparable ? totals(previousSince, dayBefore(now, range)) : null,
      rows("referrerHostname", since, today, TOP_ROWS),
      rows("requestPath", since, today, TOP_ROWS),
      rows("country", since, today, TOP_ROWS),
    ]);
    const days = fillDays(byDay, now, range);
    const counted = days.filter((day) => day.visitors !== null).length;
    return {
      days,
      visitors: sum.visitors,
      pageviews: sum.pageviews,
      dailyAverage: counted > 0 ? sum.visitors / counted : 0,
      change: previous && previous.visitors > 0 ? Math.round(((sum.visitors - previous.visitors) / previous.visitors) * 100) : null,
      sources: topRows(sources, "referrerHostname", "visitors"),
      pages: topRows(pages, "requestPath", "pageviews"),
      countries: topRows(countries, "country", "visitors"),
    };
  };

  try {
    const [week, month] = await Promise.all([period(7), period(30)]);
    return { status: "ready", periods: { 7: week, 30: month } };
  } catch (error: unknown) {
    // The card says what happened; the rest of the page does not depend on Vercel answering.
    console.error("[traffic] Vercel Web Analytics could not be read", error);
    const isRejected = error instanceof ApiError && (error.status === 401 || error.status === 403);
    return { status: "problem", problem: isRejected ? "rejectedToken" : "unavailable" };
  }
}
