import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { LIMITS, projectSchema } from "@/lib/cms/schema";
import { SWIPIX } from "@/lib/projects/swipix";
import { PROJECTS } from "@/lib/work";
import { INDUSTRIES, coverShowsTitle } from "@/lib/work-types";

const ASSETS = path.join(process.cwd(), "assets");
const MEDIA_PREFIX = "/work/swipix/";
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

const ALL = leaves(SWIPIX);

describe("Swipix case study", () => {
  test("is the fourth project on the work list", () => {
    expect(PROJECTS.map((project) => project.slug).at(-1)).toBe("swipix");
  });

  test("is a valid panel record", () => {
    const parsed = projectSchema.safeParse(JSON.parse(JSON.stringify({ ...SWIPIX, status: "published" })));

    expect(parsed.success ? [] : parsed.error.issues).toEqual([]);
  });

  test("uses an industry the site knows", () => {
    expect(INDUSTRIES).toContain(SWIPIX.industry);
  });

  test("links to its App Store listing over https", () => {
    expect(SWIPIX.live?.href).toMatch(/^https:\/\/apps\.apple\.com\//);
    expect(SWIPIX.live?.label.tr).toBe("App Store’da görüntüleyin");
  });

  test("has a designed image cover in both shapes, which carries the name", () => {
    expect(SWIPIX.cover.src).toBe(`${MEDIA_PREFIX}cover-v5.png`);
    expect(SWIPIX.cover.wideSrc).toBe(`${MEDIA_PREFIX}cover-wide-v5.png`);
    expect(coverShowsTitle(SWIPIX.cover, false)).toBe(true);
  });

  test("keeps the SEO title and description within the limits, in both languages", () => {
    for (const lang of ["en", "tr"] as const) {
      const title = SWIPIX.seo.title[lang];
      const description = SWIPIX.seo.description[lang];

      expect(title.length, `${lang} title: ${title.length}`).toBeLessThanOrEqual(SEO_TITLE_MAX);
      expect(description.length, `${lang} description: ${description.length}`).toBeGreaterThanOrEqual(SEO_DESCRIPTION_MIN);
      expect(description.length, `${lang} description: ${description.length}`).toBeLessThanOrEqual(LIMITS.seoDescription);
    }
  });

  test("points only at image files that exist", () => {
    const files = ALL.filter((leaf) => leaf.value.startsWith(MEDIA_PREFIX)).map((leaf) => leaf.value);
    const missing = [...new Set(files)].filter((file) => !existsSync(path.join(ASSETS, file)));

    expect(files.length).toBeGreaterThan(10);
    expect(missing).toEqual([]);
  });

  test("gives every repeated section type its own anchor", () => {
    const ids = SWIPIX.sections.map((section) => section.id ?? section.type);

    expect(new Set(ids).size).toBe(ids.length);
  });

  test("keeps leads and alt texts within the panel's limits", () => {
    for (const section of SWIPIX.sections) {
      for (const lang of ["en", "tr"] as const) expect(section.lead?.[lang].length ?? 0, `${section.id ?? section.type} lead ${lang}`).toBeLessThanOrEqual(LIMITS.sectionLead);
    }
    for (const alt of ALL.filter((leaf) => /(^|\.)alt\.(en|tr)$/.test(leaf.path))) expect(alt.value.length, `${alt.path}: ${alt.value.length}`).toBeLessThanOrEqual(LIMITS.altText);
  });
});
