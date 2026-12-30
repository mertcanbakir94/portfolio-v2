import { afterEach, describe, expect, it, vi } from "vitest";
import { axisStep, countryLabel, pageLabel } from "@/components/panel/overview/traffic-model";
import { fillDays, getTraffic, topRows } from "@/lib/cms/services/traffic";

const NOW = new Date("2027-02-10T09:00:00Z");
const ENV = { ANALYTICS_TOKEN: "token" };

const json = (data: unknown): Response => Response.json({ version: 1, query: {}, data });

/** Answers like Vercel's API: 40 visitors in the current week, 32 in the one before. */
function vercel(url: string): Response {
  const { pathname, searchParams } = new URL(url);
  if (pathname.endsWith("/count")) return json(searchParams.get("since") === "2027-01-28" ? { visitors: 32, pageviews: 50 } : { visitors: 40, pageviews: 90 });
  if (searchParams.get("by") === "day") return json([{ timestamp: "2027-02-10T00:00:00.000Z", visitors: 40, pageviews: 90 }]);
  return json([{ [searchParams.get("by") ?? ""]: "x", visitors: 40, pageviews: 90 }]);
}

afterEach(() => vi.restoreAllMocks());

describe("getTraffic", () => {
  it("does not ask Vercel without a token", async () => {
    const request = vi.fn();
    expect(await getTraffic(NOW, {}, request)).toEqual({ status: "problem", problem: "missingToken" });
    expect(request).not.toHaveBeenCalled();
  });

  it("compares the week with the one before and leaves the month without a comparison", async () => {
    const request = vi.fn(async (url: string) => vercel(url));
    const traffic = await getTraffic(NOW, ENV, request as never);
    if (traffic.status !== "ready") throw new Error("not ready");
    expect(traffic.periods[7]).toMatchObject({ visitors: 40, pageviews: 90, change: 25 });
    expect(traffic.periods[7].dailyAverage).toBeCloseTo(40 / 7);
    expect(traffic.periods[30].change).toBeNull();
    // the free plan refuses anything older than 31 days
    for (const [url] of request.mock.calls) expect(new URL(url).searchParams.get("since")! >= "2027-01-12").toBe(true);
  });

  it("does not compare with a week that was not fully counted", async () => {
    const traffic = await getTraffic(new Date("2027-01-04T09:00:00Z"), ENV, (async (url: string) => vercel(url)) as never);
    expect(traffic.status === "ready" && traffic.periods[7].change).toBeNull();
  });

  it("says whether the token or the service failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const answer = (status: number) => (async () => new Response("{}", { status })) as never;
    expect(await getTraffic(NOW, ENV, answer(403))).toEqual({ status: "problem", problem: "rejectedToken" });
    expect(await getTraffic(NOW, ENV, answer(503))).toEqual({ status: "problem", problem: "unavailable" });
    expect(await getTraffic(NOW, ENV, answer(200))).toEqual({ status: "problem", problem: "unavailable" });
  });
});

describe("traffic rows", () => {
  it("keeps days before counting began unknown and quiet days at zero", () => {
    const days = fillDays([{ timestamp: "2026-12-26T00:00:00.000Z", visitors: 3, pageviews: 5 }], new Date("2026-12-27T10:00:00Z"), 7);
    expect(days.map((day) => day.visitors)).toEqual([null, null, null, 0, 0, 3, 0]);
  });

  it("puts the rest last and shares out of the list's own total", () => {
    const rows = topRows(
      [
        { country: "Others", visitors: 50, pageviews: 50 },
        { country: "TR", visitors: 30, pageviews: 30 },
        { country: "", visitors: 20, pageviews: 20 },
      ],
      "country",
      "visitors",
    );
    expect(rows.map((row) => [row.key, row.isOthers, row.percent])).toEqual([["TR", false, 30], [null, false, 20], ["Others", true, 50]]);
    expect(topRows([], "country", "visitors")).toEqual([]);
  });
});

describe("traffic labels", () => {
  it("steps the axis in round whole numbers", () => {
    expect([0, 4, 5, 9, 37, 41, 900].map((max) => axisStep(max, 4))).toEqual([1, 1, 2, 5, 10, 20, 500]);
  });

  it("names pages and countries", () => {
    const titles = { swipix: { tr: "Swipix", en: "Swipix" } };
    expect(pageLabel("/tr", "Anasayfa", titles, "tr")).toBe("Anasayfa · TR");
    expect(pageLabel("/en/work/swipix", "Anasayfa", titles, "tr")).toBe("Swipix · EN");
    expect(pageLabel("/tr/work/eski", "Anasayfa", titles, "tr")).toBe("eski · TR");
    expect(pageLabel("/x", "Anasayfa", titles, "tr")).toBe("/x");
    expect(countryLabel("DE", "tr")).toBe("Almanya");
    expect(countryLabel("??", "tr")).toBe("??");
  });
});
