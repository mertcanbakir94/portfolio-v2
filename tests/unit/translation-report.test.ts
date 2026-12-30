import { describe, expect, test } from "vitest";
import { SECTION_TYPES } from "@/lib/case-study/types";
import { TRANSLATIONS } from "@/lib/cms/i18n/translations";
import { HOME_SECTION_IDS, type HomeRecord, type Localized, type ProjectRecord, type RoleRecord, type SectionRecord, type SettingsRecord } from "@/lib/cms/schema";
import type { StoredDoc } from "@/lib/cms/store/types";
import { buildTranslationReport, type ReportArea, type ReportContent, type ReportGap } from "@/lib/cms/translation-report";

const TR = TRANSLATIONS.tr.report;
const EN = TRANSLATIONS.en.report;

const both = (value: string): Localized => ({ en: value, tr: value });
const onlyTr = (value: string): Localized => ({ en: "", tr: value });
const onlyEn = (value: string): Localized => ({ en: value, tr: "" });

function doc<T>(id: string, data: T): StoredDoc<T> {
  return { id, position: 0, updatedAt: "2026-11-22T10:00:00.000Z", data };
}

function home(overrides: Partial<HomeRecord> = {}): HomeRecord {
  const sections = Object.fromEntries(HOME_SECTION_IDS.map((id) => [id, {}])) as HomeRecord["sections"];
  return { sections, stats: [], approachSteps: [], ...overrides };
}

function project(overrides: Partial<ProjectRecord> = {}): ProjectRecord {
  return {
    slug: "tovivu",
    status: "published",
    title: both("Tovivu"),
    company: "Freelance",
    industry: "education",
    platforms: { en: ["iOS"], tr: ["iOS"] },
    role: both("Designer"),
    summary: both("Summary"),
    seo: { title: both("Title"), description: both("Description") },
    glance: { challenge: both("Challenge"), approach: both("Approach"), outcome: both("Outcome") },
    sections: [],
    tags: { en: ["Mobile"], tr: ["Mobil"] },
    cover: { field: "paper", ink: "ink", motif: "grid" },
    ...overrides,
  };
}

function section(overrides: Partial<SectionRecord> = {}): SectionRecord {
  return { type: SECTION_TYPES[0], title: both("Heading"), ...overrides };
}

function role(overrides: Partial<RoleRecord> = {}): RoleRecord {
  return { title: both("Designer"), company: "Elratech", start: "2025-09", end: null, summary: both("Summary"), selected: [], ...overrides };
}

function settings(overrides: Partial<SettingsRecord> = {}): SettingsRecord {
  return {
    name: "Mert Can Bakır",
    email: "owner@example.test",
    url: "https://example.test",
    indexable: true,
    role: both("Designer"),
    location: both("Istanbul"),
    currentTitle: both("Designer"),
    seoTitle: both("Title"),
    description: both("Description"),
    knowsAbout: ["UX design"],
    socials: { linkedin: "", dribbble: "" },
    locales: { default: "en" },
    ...overrides,
  };
}

function content(overrides: Partial<ReportContent> = {}): ReportContent {
  return { home: home(), projects: [doc("tovivu", project())], roles: [doc("elratech", role())], photos: [], settings: settings(), ...overrides };
}

function areaOf(areas: readonly ReportArea[], id: string): ReportArea {
  const found = areas.find((area) => area.id === id);
  if (!found) throw new Error(`No area ${id}`);
  return found;
}

function gapOf(area: ReportArea, path: string): ReportGap {
  const found = area.gaps.find((gap) => gap.path === path);
  if (!found) throw new Error(`No gap ${path} in ${area.id}`);
  return found;
}

describe("buildTranslationReport", () => {
  test("lists the home page, each project, the roles and the settings, all complete when nothing is missing", () => {
    const report = buildTranslationReport(content(), "tr", TR);

    expect(report.areas.map((area) => [area.id, area.kind, area.title, area.href])).toEqual([
      ["home", "home", "Anasayfa metinleri", "/home"],
      ["project-tovivu", "project", "Tovivu", "/projects/tovivu"],
      ["roles", "roles", "Deneyim", "/experience"],
      ["settings", "settings", "SEO ve ayarlar", "/settings"],
    ]);
    expect(report.areas.every((area) => area.gaps.length === 0 && area.percent.tr === 100 && area.percent.en === 100)).toBe(true);
    expect(report.missing).toEqual({ en: 0, tr: 0 });
    expect(report.percent).toEqual({ en: 100, tr: 100 });
  });

  test("names a home page field by its section and field label and links to that section", () => {
    const sections = { ...home().sections, hero: { lead: onlyTr("Ana cümle"), ctaWork: both("İşler") } };

    const report = buildTranslationReport(content({ home: home({ sections }) }), "tr", TR);

    expect(areaOf(report.areas, "home").gaps).toEqual([{ path: "sections.hero.lead", label: "Hero · Ana cümle", missing: "en", href: "/home?section=hero" }]);
    expect(areaOf(report.areas, "home").percent).toEqual({ en: 50, tr: 100 });
  });

  test("names stats and approach steps by their position, counted from one", () => {
    const report = buildTranslationReport(
      content({
        home: home({
          stats: [
            { id: "stat-1", value: "7+", label: both("Yıl") },
            { id: "stat-2", value: "10+", label: onlyEn("Products") },
          ],
          approachSteps: [{ id: "step-1", title: onlyTr("Keşif"), body: onlyTr("Metin") }],
        }),
      }),
      "tr",
      TR,
    );
    const area = areaOf(report.areas, "home");

    expect(gapOf(area, "stats.1.label")).toMatchObject({ label: "Sayı 2 · Etiket", missing: "tr", href: "/home?section=approach" });
    expect(gapOf(area, "approachSteps.0.title")).toMatchObject({ label: "Yaklaşım adımı 1 · Başlık", missing: "en", href: "/home?section=approach" });
    expect(gapOf(area, "approachSteps.0.body").label).toBe("Yaklaşım adımı 1 · Metin");
  });

  test("names a project section field by the section's position and links to the case study tab", () => {
    const sections = [section(), section(), section(), section(), section(), section({ lead: onlyEn("Lead"), aside: { alt: onlyTr("Alt"), ratio: "4/3" } })];

    const report = buildTranslationReport(content({ projects: [doc("tovivu", project({ sections }))] }), "tr", TR);
    const area = areaOf(report.areas, "project-tovivu");

    expect(gapOf(area, "sections.5.lead")).toEqual({ path: "sections.5.lead", label: "Bölüm 6 · Giriş metni", missing: "tr", href: "/projects/tovivu?tab=case" });
    expect(gapOf(area, "sections.5.aside.alt")).toMatchObject({ label: "Bölüm 6 · Yan görsel · Alternatif metin", missing: "en" });
  });

  test("sends general, SEO and cover fields of a project to their own tabs", () => {
    const data = project({
      platforms: { en: ["iOS"], tr: [] },
      seo: { title: onlyTr("Başlık"), description: both("Description") },
      glance: { challenge: onlyTr("Zorluk"), approach: both("Approach"), outcome: both("Outcome") },
      cover: { field: "paper", ink: "ink", motif: "grid", alt: onlyEn("Cover") },
    });

    const report = buildTranslationReport(content({ projects: [doc("tovivu", data)] }), "tr", TR);
    const area = areaOf(report.areas, "project-tovivu");

    expect(gapOf(area, "platforms")).toMatchObject({ label: "Platformlar", missing: "tr", href: "/projects/tovivu?tab=general" });
    expect(gapOf(area, "seo.title")).toMatchObject({ label: "SEO başlığı", missing: "en", href: "/projects/tovivu?tab=seo" });
    // the "at a glance" texts sit on the SEO tab of the editor
    expect(gapOf(area, "glance.challenge")).toMatchObject({ missing: "en", href: "/projects/tovivu?tab=seo" });
    expect(gapOf(area, "cover.alt")).toMatchObject({ label: "Kapak · Alternatif metin", missing: "tr", href: "/projects/tovivu?tab=cover" });
  });

  test("falls back to the raw path for a field it has no label for", () => {
    const data = project({ pressQuote: onlyTr("Alıntı"), sections: [section({ footnote: onlyEn("Note") })] });

    const report = buildTranslationReport(content({ projects: [doc("tovivu", data)], home: home({ sections: { ...home().sections, hero: { unknownField: onlyTr("x") } } }) }), "tr", TR);

    expect(gapOf(areaOf(report.areas, "project-tovivu"), "pressQuote")).toMatchObject({ label: "pressQuote", href: "/projects/tovivu?tab=general" });
    expect(gapOf(areaOf(report.areas, "project-tovivu"), "sections.0.footnote")).toMatchObject({ label: "sections.0.footnote", href: "/projects/tovivu?tab=case" });
    expect(gapOf(areaOf(report.areas, "home"), "sections.hero.unknownField")).toMatchObject({ label: "sections.hero.unknownField", href: "/home" });
  });

  test("gathers every role in one area, naming the company and linking to the role", () => {
    const roles = [doc("elratech", role()), doc("worktivity", role({ company: "Worktivity", summary: onlyTr("Özet") }))];

    const report = buildTranslationReport(content({ roles }), "tr", TR);
    const area = areaOf(report.areas, "roles");

    expect(area.gaps).toEqual([{ path: "worktivity.summary", label: "Worktivity · Özet", missing: "en", href: "/experience?role=worktivity" }]);
    expect(area.percent).toEqual({ en: 75, tr: 100 });
  });

  test("links settings fields to the tab that holds them", () => {
    const report = buildTranslationReport(content({ settings: settings({ seoTitle: onlyEn("Title"), currentTitle: onlyTr("Unvan") }) }), "tr", TR);
    const area = areaOf(report.areas, "settings");

    expect(gapOf(area, "seoTitle")).toMatchObject({ label: "Sayfa başlığı", missing: "tr", href: "/settings?tab=seo" });
    expect(gapOf(area, "currentTitle")).toMatchObject({ label: "Durum satırı", missing: "en", href: "/settings?tab=general" });
  });

  test("adds up the empty fields per language across all areas", () => {
    const report = buildTranslationReport(
      content({
        projects: [doc("tovivu", project({ summary: onlyTr("Özet"), role: onlyEn("Role") })), doc("holacon", project({ slug: "holacon", title: both("Holacon"), team: onlyTr("Ekip") }))],
        settings: settings({ location: onlyEn("Istanbul") }),
      }),
      "tr",
      TR,
    );

    expect(report.missing).toEqual({ en: 2, tr: 2 });
    expect(report.areas.map((area) => area.id)).toEqual(["home", "project-tovivu", "project-holacon", "roles", "settings"]);
    expect(report.percent.en).toBeLessThan(100);
  });

  test("writes labels and titles in English when the panel is in English", () => {
    const sections = { ...home().sections, hero: { lead: onlyTr("Ana cümle") } };
    const data = project({ title: { en: "Tovivu app", tr: "Tovivu uygulaması" }, sections: [section({ lead: onlyTr("Giriş") })] });

    const report = buildTranslationReport(content({ home: home({ sections }), projects: [doc("tovivu", data)] }), "en", EN);

    expect(areaOf(report.areas, "home").title).toBe("Home page copy");
    expect(gapOf(areaOf(report.areas, "home"), "sections.hero.lead").label).toBe("Hero · Lead");
    expect(areaOf(report.areas, "project-tovivu").title).toBe("Tovivu app");
    expect(gapOf(areaOf(report.areas, "project-tovivu"), "sections.0.lead").label).toBe("Section 1 · Lead");
  });
});
