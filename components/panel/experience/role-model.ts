/* ============================================================
   Pure helpers of the experience editor: the role as the list
   holds it, an empty role, and the texts of a collapsed card.
   Client-safe: types only from the content model.
   ============================================================ */
import { formatYearMonth } from "@/lib/cms/format";
import { fill, type PanelLang } from "@/lib/cms/i18n";
import type { Localized, RoleRecord } from "@/lib/cms/schema";

/** A stored role as the page passes it to the editor. */
export interface RoleItem {
  id: string;
  data: RoleRecord;
  /** The stored version, sent back on save so a role changed elsewhere is not overwritten. */
  updatedAt: string;
}

/** A panel project as the role form knows it: a selected entry equal to a published slug links to its case study on the site. */
export interface ProjectOption {
  slug: string;
  title: Localized;
  isPublished: boolean;
}

/** One entry of "Projelerinden seç": a published project, marked when the role already lists it. */
export interface ProjectChoice {
  slug: string;
  label: string;
  isAdded: boolean;
}

function localizedName(title: Localized, lang: PanelLang, fallback: string): string {
  const other: PanelLang = lang === "tr" ? "en" : "tr";
  return title[lang].trim() || title[other].trim() || fallback;
}

/** The name a chip shows: the project's title for a panel project's slug, else the entry as it was typed. */
export function projectLabel(value: string, projects: readonly ProjectOption[], lang: PanelLang): string {
  const project = projects.find((option) => option.slug === value);
  return project ? localizedName(project.title, lang, value) : value;
}

/** The published projects in panel order, the ones `selected` already holds marked as added. */
export function projectChoices(projects: readonly ProjectOption[], selected: readonly string[], lang: PanelLang): ProjectChoice[] {
  return projects
    .filter((project) => project.isPublished)
    .map((project) => ({ slug: project.slug, label: localizedName(project.title, lang, project.slug), isAdded: selected.includes(project.slug) }));
}

/** Key of the card for a role that is not stored yet. Role ids hold only a–z, 0–9 and "-", so it can't clash. */
export const NEW_ROLE_KEY = "_new";

const YEAR_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function emptyRole(): RoleRecord {
  return { title: { en: "", tr: "" }, company: "", start: "", end: null, summary: { en: "", tr: "" }, selected: [] };
}

export function isYearMonth(value: string | null): value is string {
  return value !== null && YEAR_MONTH_PATTERN.test(value);
}

/** The role's links in a fixed order, without empty ones. */
function linkEntries(role: RoleRecord): [string, string][] {
  return Object.entries(role.links ?? {})
    .filter(([, href]) => href !== "")
    .sort(([a], [b]) => a.localeCompare(b));
}

/** The chips that can carry a link to a public page: every entry that is not a published project (those link to their case study). */
export function linkableEntries(selected: readonly string[], projects: readonly ProjectOption[]): string[] {
  return selected.filter((value) => !projects.some((project) => project.slug === value && project.isPublished));
}

/** The role with `href` as the link of `entry`; an empty value takes the link away. */
export function withLink(role: RoleRecord, entry: string, href: string): RoleRecord {
  const { [entry]: _old, ...rest } = role.links ?? {};
  return { ...role, links: href === "" ? rest : { ...rest, [entry]: href } };
}

export function isSameRole(a: RoleRecord, b: RoleRecord): boolean {
  const fields = (role: RoleRecord): unknown[] => [role.title.en, role.title.tr, role.company, role.start, role.end, role.summary.en, role.summary.tr, role.selected, linkEntries(role)];
  return JSON.stringify(fields(a)) === JSON.stringify(fields(b));
}

/** The title in the panel language, the other language when that one is empty, else the fallback. */
export function roleTitle(role: RoleRecord, lang: PanelLang, fallback: string): string {
  return localizedName(role.title, lang, fallback);
}

/** "Eyl 2025 – Günümüz"; empty until the role has a start month. */
export function rolePeriod(role: RoleRecord, lang: PanelLang, strings: { period: string; present: string }): string {
  if (!isYearMonth(role.start)) return "";
  const end = isYearMonth(role.end) ? formatYearMonth(role.end, lang) : strings.present;
  return fill(strings.period, { start: formatYearMonth(role.start, lang), end });
}

/** The ids with `id` moved one place up (-1) or down (+1); unchanged at either end. */
export function moveId(ids: readonly string[], id: string, step: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return [...ids];
  const without = ids.filter((entry) => entry !== id);
  return [...without.slice(0, to), id, ...without.slice(to)];
}
