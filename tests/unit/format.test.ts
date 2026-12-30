import { describe, expect, test } from "vitest";
import { formatBytes, formatDateTime, formatDay, formatRelative, formatTime, formatYearMonth } from "@/lib/cms/format";
import { fill, isPanelLang, isPanelTheme } from "@/lib/cms/i18n";
import { COMMON, fieldMessage } from "@/lib/cms/i18n/common";

describe("dates", () => {
  // 11:32 UTC is 14:32 in Istanbul (UTC+3, no daylight saving).
  const iso = "2026-11-20T11:32:00.000Z";

  test("formats a day with a short month in each panel language", () => {
    expect(formatDay(iso, "tr")).toBe("20 Kas 2026");
    expect(formatDay(iso, "en")).toBe("20 Nov 2026");
  });

  test("shows the time in Istanbul, with a dot in Turkish and a colon in English", () => {
    expect(formatTime(iso, "tr")).toBe("14.32");
    expect(formatTime(iso, "en")).toBe("14:32");
    expect(formatDateTime(iso, "tr")).toBe("20 Kas 2026, 14.32");
  });

  test("uses the Istanbul calendar day, not the UTC one", () => {
    // 22:30 UTC on the 20th is already the 21st in Istanbul.
    expect(formatDay("2026-11-20T22:30:00.000Z", "tr")).toBe("21 Kas 2026");
  });

  test("says today and yesterday, then falls back to the date", () => {
    const now = new Date("2026-11-22T09:00:00.000Z");
    expect(formatRelative("2026-11-22T08:20:00.000Z", "tr", now)).toBe("Bugün, 11.20");
    expect(formatRelative("2026-11-21T14:05:00.000Z", "tr", now)).toBe("Dün, 17.05");
    expect(formatRelative("2026-11-21T14:05:00.000Z", "en", now)).toBe("Yesterday, 17:05");
    expect(formatRelative("2026-11-18T10:00:00.000Z", "tr", now)).toBe("18 Kas 2026");
  });

  test("formats a year-month value", () => {
    expect(formatYearMonth("2025-09", "tr")).toBe("Eyl 2025");
    expect(formatYearMonth("2025-09", "en")).toBe("Sep 2025");
    expect(formatYearMonth("2019-01", "tr")).toBe("Oca 2019");
  });
});

describe("sizes", () => {
  test("picks the unit by size and uses a decimal comma in Turkish", () => {
    expect(formatBytes(640, "tr")).toBe("640 B");
    expect(formatBytes(1024 * 218, "tr")).toBe("218 KB");
    expect(formatBytes(1024 * 1024 * 1.2, "tr")).toBe("1,2 MB");
    expect(formatBytes(1024 * 1024 * 1.2, "en")).toBe("1.2 MB");
  });
});

describe("panel strings", () => {
  test("fills placeholders and leaves unknown ones in place", () => {
    expect(fill("{count} proje · {name}", { count: 5, name: "Tovivu" })).toBe("5 proje · Tovivu");
    expect(fill("{missing} kaldı", {})).toBe("{missing} kaldı");
  });

  test("recognises panel languages and themes", () => {
    expect(isPanelLang("tr")).toBe(true);
    expect(isPanelLang("de")).toBe(false);
    expect(isPanelLang(undefined)).toBe(false);
    expect(isPanelTheme("dark")).toBe(true);
    expect(isPanelTheme("blue")).toBe(false);
  });

  test("turns validation keys into sentences and falls back for unknown keys", () => {
    expect(fieldMessage(COMMON.tr, "required")).toBe("Bu alan zorunlu.");
    expect(fieldMessage(COMMON.en, "slug")).toContain("lowercase");
    expect(fieldMessage(COMMON.tr, "some zod message")).toBe(COMMON.tr.fields.invalid);
    expect(fieldMessage(COMMON.tr, undefined)).toBeUndefined();
  });

  test("has the same keys in Turkish and English", () => {
    const keys = (value: unknown, prefix = ""): string[] =>
      typeof value === "object" && value !== null
        ? Object.entries(value).flatMap(([key, child]) => keys(child, `${prefix}${key}.`))
        : [prefix.slice(0, -1)];
    expect(keys(COMMON.en).sort()).toEqual(keys(COMMON.tr).sort());
  });
});
