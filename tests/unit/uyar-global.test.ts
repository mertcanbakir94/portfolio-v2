import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { subdivisions, toColumns, fitToUnits } from "@/components/case-study/timeline";
import { LIMITS, projectSchema } from "@/lib/cms/schema";
import { UYAR_GLOBAL } from "@/lib/projects/uyar-global";
import { PROJECTS } from "@/lib/work";
import { INDUSTRIES, coverShowsTitle } from "@/lib/work-types";

const ASSETS = path.join(process.cwd(), "assets");
const MEDIA_PREFIX = "/work/uyar-global/";
const SEO_TITLE_MAX = 43;
const SEO_DESCRIPTION_MIN = 120;

interface Leaf {
  path: string;
  value: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function leaves(value: unknown, at = ""): Leaf[] {
  if (typeof value === "string") return [{ path: at, value }];
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${at}[${index}]`));
  if (isRecord(value)) return Object.entries(value).flatMap(([key, item]) => leaves(item, at ? `${at}.${key}` : key));
  return [];
}

function localized(value: unknown, at = ""): { path: string; en: unknown; tr: unknown }[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => localized(item, `${at}[${index}]`));
  if (!isRecord(value)) return [];
  const own = "en" in value && "tr" in value ? [{ path: at, en: value.en, tr: value.tr }] : [];
  return [...own, ...Object.entries(value).flatMap(([key, item]) => localized(item, at ? `${at}.${key}` : key))];
}

function shape(value: unknown): unknown {
  if (typeof value === "string") return "s";
  if (Array.isArray(value)) return value.map(shape);
  if (isRecord(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === "tone" ? "fixed" : shape(item)]));
  return value;
}

const ALL = leaves(UYAR_GLOBAL);
const PAIRS = localized(UYAR_GLOBAL);
const COPY = ALL.filter((leaf) => !/(^|\.)(src|full|wideSrc|ratio|value|field|ink|brand|brandInk|accent|accentInk|slug|kind|type|id|tone|style|layout|frame|fit|captions|asideSide|motif|industry)$/.test(leaf.path));

describe("Uyar Global case study", () => {
  test("is the third project on the work list, before Swipix", () => {
    expect(PROJECTS.map((project) => project.slug)).toEqual(["tovivu", "caregarden", "uyar-global", "swipix"]);
  });

  test("is a valid panel record", () => {
    const parsed = projectSchema.safeParse(JSON.parse(JSON.stringify({ ...UYAR_GLOBAL, status: "published" })));

    expect(parsed.success ? [] : parsed.error.issues).toEqual([]);
  });

  test("uses an industry the site knows", () => {
    expect(INDUSTRIES).toContain(UYAR_GLOBAL.industry);
  });

  test("has a designed image cover in both shapes, which carries the name", () => {
    expect(UYAR_GLOBAL.cover.src).toBe(`${MEDIA_PREFIX}cover-v6.png`);
    expect(UYAR_GLOBAL.cover.wideSrc).toBe(`${MEDIA_PREFIX}cover-wide-v6.png`);
    expect(coverShowsTitle(UYAR_GLOBAL.cover, false)).toBe(true);
    expect(coverShowsTitle(UYAR_GLOBAL.cover, true)).toBe(true);
  });

  test("keeps the SEO title and description within the limits, in both languages", () => {
    for (const lang of ["en", "tr"] as const) {
      const title = UYAR_GLOBAL.seo.title[lang];
      const description = UYAR_GLOBAL.seo.description[lang];

      expect(title.length, `${lang} title: ${title.length}`).toBeLessThanOrEqual(SEO_TITLE_MAX);
      expect(description.length, `${lang} description: ${description.length}`).toBeGreaterThanOrEqual(SEO_DESCRIPTION_MIN);
      expect(description.length, `${lang} description: ${description.length}`).toBeLessThanOrEqual(LIMITS.seoDescription);
    }
  });

  test("says the same thing in both languages: every pair is filled and has the same structure", () => {
    for (const pair of PAIRS) {
      expect(shape(pair.en), pair.path).toEqual(shape(pair.tr));
      for (const text of [...leaves(pair.en), ...leaves(pair.tr)]) expect(text.value.trim(), `${pair.path}${text.path}`).not.toBe("");
    }
  });

  test("agrees with its stats: 52 component sets and 8 pages, as the sections say", () => {
    const [pages, , sets] = (UYAR_GLOBAL.stats ?? []).map((stat) => stat.value);
    const designSystem = UYAR_GLOBAL.sections.find((section) => section.type === "visual-design");
    const allScreens = UYAR_GLOBAL.sections.find((section) => section.id === "all-screens");

    expect(designSystem?.lead?.tr).toContain(sets);
    expect(designSystem?.lead?.en).toContain(sets);
    expect(pages).toBe("8");
    expect(allScreens?.title?.en).toContain("Eight");
    expect(allScreens?.title?.tr).toContain("Sekiz");
  });

  test("points only at image files that exist", () => {
    const files = ALL.filter((leaf) => leaf.value.startsWith(MEDIA_PREFIX)).map((leaf) => leaf.value);
    const missing = [...new Set(files)].filter((file) => !existsSync(path.join(ASSETS, file)));

    expect(files.length).toBeGreaterThan(15);
    expect(missing).toEqual([]);
  });

  test("gives every repeated section type its own anchor", () => {
    const ids = UYAR_GLOBAL.sections.map((section) => section.id ?? section.type);

    expect(new Set(ids).size).toBe(ids.length);
  });

  test("keeps leads and alt texts within the panel's limits", () => {
    for (const section of UYAR_GLOBAL.sections) {
      for (const lang of ["en", "tr"] as const) expect(section.lead?.[lang].length ?? 0, `${section.id ?? section.type} lead ${lang}`).toBeLessThanOrEqual(LIMITS.sectionLead);
    }
    for (const alt of ALL.filter((leaf) => /(^|\.)alt\.(en|tr)$/.test(leaf.path))) expect(alt.value.length, `${alt.path}: ${alt.value.length}`).toBeLessThanOrEqual(LIMITS.altText);
  });

  test("follows the copy rules: no semicolons, no first person", () => {
    const firstPerson = /\b(I|my|we|our)\b|\b(ben|biz|bizim|yaptım|tasarladım|geliştirdim)\b/;

    for (const leaf of COPY) {
      expect(leaf.value, leaf.path).not.toContain(";");
      expect(firstPerson.test(leaf.value), `${leaf.path}: ${leaf.value}`).toBe(false);
    }
  });
});

describe("timeline with half-unit phases", () => {
  const bars = [
    { label: { en: "A", tr: "A" }, start: 1, span: 0.5 },
    { label: { en: "B", tr: "B" }, start: 2.5, span: 1.5 },
  ];

  test("splits each unit in two when a phase starts or ends halfway", () => {
    expect(subdivisions(bars)).toBe(2);
    expect(subdivisions([{ label: { en: "C", tr: "C" }, start: 2, span: 3 }])).toBe(1);
  });

  test("places half-unit bars on the matching columns", () => {
    expect(toColumns(fitToUnits(bars[0], 4), 2, 4)).toEqual({ start: 1, span: 1 });
    expect(toColumns(fitToUnits(bars[1], 4), 2, 4)).toEqual({ start: 4, span: 3 });
  });

  test("keeps whole-unit bars as they were", () => {
    const bar = fitToUnits({ label: { en: "D", tr: "D" }, start: 2, span: 2 }, 6);
    expect(toColumns(bar, 1, 6)).toEqual({ start: 2, span: 2 });
  });

  test("keeps a bar inside the chart", () => {
    const bar = fitToUnits({ label: { en: "E", tr: "E" }, start: 4, span: 3 }, 4);
    expect(toColumns(bar, 2, 4)).toEqual({ start: 7, span: 2 });
  });
});
