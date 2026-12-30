/* ============================================================
   "Çeviriler": the fields that are empty in one language, per
   area, each with a readable label and a link to the screen where
   it is fixed. Pure: content in, report out.
   ============================================================ */
import { HOME_SECTIONS, STATS_SECTION, careerSectionOf, homeSection } from "@/lib/cms/home-config";
import { fieldName } from "@/lib/cms/i18n/blocks";
import { fill, type PanelLang } from "@/lib/cms/i18n";
import type { TranslationReportStrings } from "@/lib/cms/i18n/translations";
import type { CmsLocale, HomeRecord, PhotoRecord, ProjectRecord, RoleRecord, SettingsRecord } from "@/lib/cms/schema";
import type { StoredDoc } from "@/lib/cms/store/types";
import { analyzeTranslations, coverage, mergeStats, missingCount, type TranslationGap, type TranslationStats } from "@/lib/cms/translation";

export type ReportAreaKind = "home" | "project" | "roles" | "photos" | "settings";

export interface ReportGap {
  /** Unique within the area, e.g. "sections.5.lead". */
  path: string;
  /** "Bölüm 6 · Giriş metni"; the raw path when the field is not known. */
  label: string;
  /** The language that is empty. */
  missing: CmsLocale;
  /** Panel-relative link to the screen (and tab or section) where the field is edited. */
  href: string;
}

export interface ReportArea {
  id: string;
  kind: ReportAreaKind;
  title: string;
  href: string;
  /** Share of fields filled per language, 0–100. */
  percent: Record<CmsLocale, number>;
  gaps: ReportGap[];
}

export interface TranslationReport {
  areas: ReportArea[];
  /** Empty fields per language, across all areas. */
  missing: Record<CmsLocale, number>;
  percent: Record<CmsLocale, number>;
}

export interface ReportContent {
  home: HomeRecord;
  projects: readonly StoredDoc<ProjectRecord>[];
  roles: readonly StoredDoc<RoleRecord>[];
  photos: readonly PhotoRecord[];
  settings: SettingsRecord;
}

/** Tabs of the project editor and of the settings screen, as they appear in the URL (?tab=…). */
export const PROJECT_TABS = { general: "general", caseStudy: "case", cover: "cover", seo: "seo" } as const;
export const SETTINGS_TABS = { general: "general", seo: "seo" } as const;

/** Home sections that hold the lists stored outside `sections`. */
const STEPS_SECTION = "approach";

const INDEXED_PATH = /^(\w+)\.(\d+)\.(.+)$/;

type Labeler = (gap: TranslationGap) => Pick<ReportGap, "label" | "href">;

interface IndexedPath {
  list: string;
  index: number;
  rest: string;
}

function indexedPath(path: string): IndexedPath | null {
  const match = INDEXED_PATH.exec(path);
  return match ? { list: match[1], index: Number(match[2]), rest: match[3] } : null;
}

function numbered(template: string, index: number): string {
  return fill(template, { n: index + 1 });
}

function toGaps(stats: TranslationStats, labeler: Labeler, pathPrefix = ""): ReportGap[] {
  return stats.gaps.map((gap) => ({ path: `${pathPrefix}${gap.path}`, missing: gap.missing, ...labeler(gap) }));
}

function area(base: Omit<ReportArea, "percent">, stats: TranslationStats): ReportArea {
  return { ...base, percent: coverage(stats) };
}

/* ---------- home ---------- */

function homeSectionLabel(path: string, lang: PanelLang, s: TranslationReportStrings): Pick<ReportGap, "label" | "href"> | null {
  const [root, sectionId, key, ...extra] = path.split(".");
  if (root !== "sections" || !key || extra.length > 0) return null;
  const section = HOME_SECTIONS.find((entry) => entry.id === sectionId);
  const field = section?.fields.find((entry) => entry.key === key);
  if (!section || !field) return null;
  return { label: `${section.label[lang]}${s.separator}${field.label[lang]}`, href: `/home?section=${section.id}` };
}

function homeListLabel(path: string, s: TranslationReportStrings): Pick<ReportGap, "label" | "href"> | null {
  const parsed = indexedPath(path);
  if (!parsed) return null;
  if (parsed.list === "stats" && parsed.rest in s.statFields) {
    return { label: `${numbered(s.stat, parsed.index)}${s.separator}${s.statFields[parsed.rest]}`, href: `/home?section=${STATS_SECTION}` };
  }
  if (parsed.list === "approachSteps" && parsed.rest in s.stepFields) {
    return { label: `${numbered(s.step, parsed.index)}${s.separator}${s.stepFields[parsed.rest]}`, href: `/home?section=${STEPS_SECTION}` };
  }
  return null;
}

/** "career.awards.2.title" → "Kökler · Ödüller 3 · Başlık", linked to the section that edits it. */
function careerLabel(path: string, lang: PanelLang, s: TranslationReportStrings): Pick<ReportGap, "label" | "href"> | null {
  const [root, key, ...rest] = path.split(".");
  const sectionId = root === "career" ? careerSectionOf(key) : undefined;
  if (!sectionId) return null;
  const parts = [homeSection(sectionId).label[lang], fieldName(key)[lang]];
  const [index, field] = rest;
  if (index !== undefined && /^\d+$/.test(index)) parts[1] = `${parts[1]} ${Number(index) + 1}`;
  else if (index !== undefined && index !== "en" && index !== "tr") parts.push(fieldName(index)[lang]);
  if (field !== undefined && field !== "en" && field !== "tr") parts.push(fieldName(field)[lang]);
  return { label: parts.join(s.separator), href: `/home?section=${sectionId}` };
}

function homeArea(home: HomeRecord, lang: PanelLang, s: TranslationReportStrings): { area: ReportArea; stats: TranslationStats } {
  const stats = analyzeTranslations(home);
  const labeler: Labeler = (gap) => homeSectionLabel(gap.path, lang, s) ?? homeListLabel(gap.path, s) ?? careerLabel(gap.path, lang, s) ?? { label: gap.path, href: "/home" };
  return { area: area({ id: "home", kind: "home", title: s.areas.home, href: "/home", gaps: toGaps(stats, labeler) }, stats), stats };
}

/* ---------- projects ---------- */

function projectTab(path: string): string {
  if (path.startsWith("sections.") || path.startsWith("overview.")) return PROJECT_TABS.caseStudy;
  // The "at a glance" texts are edited on the SEO tab too.
  if (path.startsWith("seo.") || path.startsWith("glance.")) return PROJECT_TABS.seo;
  if (path.startsWith("cover.")) return PROJECT_TABS.cover;
  return PROJECT_TABS.general;
}

function projectFieldLabel(path: string, s: TranslationReportStrings): string {
  const parsed = indexedPath(path);
  if (parsed?.list === "sections" && parsed.rest in s.sectionFields) {
    return `${numbered(s.section, parsed.index)}${s.separator}${s.sectionFields[parsed.rest]}`;
  }
  return s.projectFields[path] ?? path;
}

function projectArea(doc: StoredDoc<ProjectRecord>, lang: PanelLang, s: TranslationReportStrings): { area: ReportArea; stats: TranslationStats } {
  const stats = analyzeTranslations(doc.data);
  const href = `/projects/${doc.id}`;
  const labeler: Labeler = (gap) => ({ label: projectFieldLabel(gap.path, s), href: `${href}?tab=${projectTab(gap.path)}` });
  const title = doc.data.title[lang] || doc.data.title.en || doc.data.slug;
  return { area: area({ id: `project-${doc.id}`, kind: "project", title, href, gaps: toGaps(stats, labeler) }, stats), stats };
}

/* ---------- roles ---------- */

function rolesArea(roles: readonly StoredDoc<RoleRecord>[], s: TranslationReportStrings): { area: ReportArea; stats: TranslationStats } {
  const perRole = roles.map((doc) => {
    const stats = analyzeTranslations(doc.data);
    const href = `/experience?role=${doc.id}`;
    const labeler: Labeler = (gap) => ({ label: `${doc.data.company}${s.separator}${s.roleFields[gap.path] ?? gap.path}`, href });
    return { stats, gaps: toGaps(stats, labeler, `${doc.id}.`) };
  });
  const stats = mergeStats(perRole.map((entry) => entry.stats));
  const gaps = perRole.flatMap((entry) => entry.gaps);
  return { area: area({ id: "roles", kind: "roles", title: s.areas.roles, href: "/experience", gaps }, stats), stats };
}

/* ---------- photographs ---------- */

function photosArea(photos: readonly PhotoRecord[], lang: PanelLang, s: TranslationReportStrings): { area: ReportArea; stats: TranslationStats } {
  const perPhoto = photos.map((photo, index) => {
    const stats = analyzeTranslations(photo);
    const name = photo.place[lang] || photo.place.tr || photo.place.en || numbered(s.photo, index);
    const labeler: Labeler = (gap) => ({ label: `${name}${s.separator}${s.photoFields[gap.path] ?? gap.path}`, href: `/photos?photo=${photo.id}` });
    return { stats, gaps: toGaps(stats, labeler, `${photo.id}.`) };
  });
  const stats = mergeStats(perPhoto.map((entry) => entry.stats));
  return { area: area({ id: "photos", kind: "photos", title: s.areas.photos, href: "/photos", gaps: perPhoto.flatMap((entry) => entry.gaps) }, stats), stats };
}

/* ---------- settings ---------- */

const SEO_SETTINGS_FIELDS: ReadonlySet<string> = new Set(["seoTitle", "description"]);

function settingsArea(settings: SettingsRecord, s: TranslationReportStrings): { area: ReportArea; stats: TranslationStats } {
  const stats = analyzeTranslations(settings);
  const labeler: Labeler = (gap) => ({
    label: s.settingsFields[gap.path] ?? gap.path,
    href: `/settings?tab=${SEO_SETTINGS_FIELDS.has(gap.path) ? SETTINGS_TABS.seo : SETTINGS_TABS.general}`,
  });
  return { area: area({ id: "settings", kind: "settings", title: s.areas.settings, href: "/settings", gaps: toGaps(stats, labeler) }, stats), stats };
}

/** The translation state of all content, in the panel language `lang`. */
export function buildTranslationReport(content: ReportContent, lang: PanelLang, s: TranslationReportStrings): TranslationReport {
  const parts = [
    homeArea(content.home, lang, s),
    ...content.projects.map((doc) => projectArea(doc, lang, s)),
    rolesArea(content.roles, s),
    ...(content.photos.length > 0 ? [photosArea(content.photos, lang, s)] : []),
    settingsArea(content.settings, s),
  ];
  const everything = mergeStats(parts.map((part) => part.stats));
  return { areas: parts.map((part) => part.area), missing: missingCount(everything), percent: coverage(everything) };
}
