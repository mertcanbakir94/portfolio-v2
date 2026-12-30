import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { LIMITS, projectSchema } from "@/lib/cms/schema";
import { CAREGARDEN } from "@/lib/projects/caregarden";
import { PROJECTS } from "@/lib/work";
import { INDUSTRIES, coverShowsTitle } from "@/lib/work-types";

const ASSETS = path.join(process.cwd(), "assets");
const MEDIA_PREFIX = "/work/caregarden/";
/** docs/case-study-template.md: the layout appends the site name, so the title itself stays short. */
const SEO_TITLE_MAX = 43;
const SEO_DESCRIPTION_MIN = 120;

interface Leaf {
  path: string;
  value: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Every string in the project, with the path that leads to it. */
function leaves(value: unknown, at = ""): Leaf[] {
  if (typeof value === "string") return [{ path: at, value }];
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${at}[${index}]`));
  if (isRecord(value)) return Object.entries(value).flatMap(([key, item]) => leaves(item, at ? `${at}.${key}` : key));
  return [];
}

/** Every `{ en, tr }` pair in the project. */
function localized(value: unknown, at = ""): { path: string; en: unknown; tr: unknown }[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => localized(item, `${at}[${index}]`));
  if (!isRecord(value)) return [];
  const own = "en" in value && "tr" in value ? [{ path: at, en: value.en, tr: value.tr }] : [];
  return [...own, ...Object.entries(value).flatMap(([key, item]) => localized(item, at ? `${at}.${key}` : key))];
}

/** A rough outline of a value: strings collapse to "s", so two translations of one structure compare equal. */
function shape(value: unknown): unknown {
  if (typeof value === "string") return "s";
  if (Array.isArray(value)) return value.map(shape);
  if (isRecord(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === "portrait" || key === "tone" ? "fixed" : shape(item)]));
  return value;
}

const ALL = leaves(CAREGARDEN);
const PAIRS = localized(CAREGARDEN);
/** Text a visitor reads: everything except file paths, colours, ratios and technical keys. */
const COPY = ALL.filter((leaf) => !/(^|\.)(src|full|wideSrc|ratio|value|field|ink|brand|brandInk|accent|accentInk|slug|kind|type|id|tone|style|layout|frame|fit|captions|asideSide|motif|industry)$/.test(leaf.path));

describe("CareGarden case study", () => {
  test("is on the work list, after Tovivu", () => {
    expect(PROJECTS.map((project) => project.slug).slice(0, 2)).toEqual(["tovivu", "caregarden"]);
  });

  test("is a valid panel record", () => {
    const parsed = projectSchema.safeParse(JSON.parse(JSON.stringify({ ...CAREGARDEN, status: "published" })));

    expect(parsed.success ? [] : parsed.error.issues).toEqual([]);
  });

  test("marks its cover image as carrying the name, and the panel keeps the mark", () => {
    const record = JSON.parse(JSON.stringify({ ...CAREGARDEN, status: "published" }));
    const parsed = projectSchema.safeParse(record);

    // the name is part of the image, so the work card must not print it a second time
    expect(coverShowsTitle(CAREGARDEN.cover, false)).toBe(true);
    expect(coverShowsTitle(CAREGARDEN.cover, true)).toBe(true);
    expect(parsed.success && parsed.data.cover.titled).toBe(true);
    expect(projectSchema.safeParse({ ...record, cover: { ...record.cover, titled: "yes" } }).success).toBe(false);
  });

  test("uses an industry the site knows", () => {
    expect(INDUSTRIES).toContain(CAREGARDEN.industry);
  });

  test("keeps the SEO title and description within the limits, in both languages", () => {
    for (const lang of ["en", "tr"] as const) {
      const title = CAREGARDEN.seo.title[lang];
      const description = CAREGARDEN.seo.description[lang];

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

  test("adds up: the three screen counts make the total the page states", () => {
    const [, mobile, panel, web] = (CAREGARDEN.stats ?? []).map((stat) => Number(stat.value));
    const total = String(mobile + panel + web);
    const allScreens = CAREGARDEN.sections.find((section) => section.id === "all-screens");

    expect(total).toBe("324");
    expect(allScreens?.title?.en).toContain(total);
    expect(allScreens?.title?.tr).toContain(total);
  });

  test("points only at image files that exist", () => {
    const files = ALL.filter((leaf) => leaf.value.startsWith(MEDIA_PREFIX)).map((leaf) => leaf.value);
    const missing = [...new Set(files)].filter((file) => !existsSync(path.join(ASSETS, file)));

    expect(files.length).toBeGreaterThan(30);
    expect(missing).toEqual([]);
  });

  test("gives every repeated section type its own anchor", () => {
    const ids = CAREGARDEN.sections.map((section) => section.id ?? section.type);

    expect(new Set(ids).size).toBe(ids.length);
  });

  test("keeps leads and alt texts within the panel's limits", () => {
    for (const section of CAREGARDEN.sections) {
      for (const lang of ["en", "tr"] as const) expect(section.lead?.[lang].length ?? 0, `${section.id ?? section.type} lead ${lang}`).toBeLessThanOrEqual(LIMITS.sectionLead);
    }
    const alts = ALL.filter((leaf) => /(^|\.)alt\.(en|tr)$/.test(leaf.path));

    expect(alts.length).toBeGreaterThan(40);
    for (const alt of alts) expect(alt.value.length, `${alt.path}: ${alt.value.length}`).toBeLessThanOrEqual(LIMITS.altText);
  });

  test("follows the copy rules: no semicolons, no first person, nothing about how the venture ended", () => {
    const firstPerson = /\b(I|my|we|our)\b|\b(ben|biz|bizim|yaptım|tasarladım|geliştirdim)\b/;
    const ending = /\b(failed|shut down|closed|discontinued|kapandı|başarısız|sonlandı)\b/i;

    for (const leaf of COPY) {
      expect(leaf.value, leaf.path).not.toContain(";");
      // quotes belong to a persona, not to the narrator
      if (!leaf.path.endsWith(".quote")) expect(firstPerson.test(leaf.value), `${leaf.path}: ${leaf.value}`).toBe(false);
      expect(ending.test(leaf.value), `${leaf.path}: ${leaf.value}`).toBe(false);
    }
  });
});
