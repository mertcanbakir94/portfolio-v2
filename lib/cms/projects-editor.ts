/* ============================================================
   Pure helpers of the project editor: slugs, section edits, the
   checks a save needs, and how a field path maps to a tab.
   Client-safe: types only from the schema, no server imports,
   and nothing here changes the value it is given.
   ============================================================ */
import type { SectionType } from "@/lib/case-study/types";
import type { CmsLocale, Localized, LocalizedList, MediaRef, SectionRecord } from "@/lib/cms/schema";

export const EDITOR_TABS = ["general", "case", "cover", "seo"] as const;
export type EditorTab = (typeof EDITOR_TABS)[number];

/** Field path ("title.en", "sections.3.lead.tr") → message key, as server actions report them. */
export type FieldErrors = Record<string, string>;

/** Same rules as the schema (lib/cms/schema.ts), repeated here so the browser can check before saving. */
const SLUG_MAX_LENGTH = 80;
/** Longest search text the project list accepts (the list query cuts longer text). */
export const SEARCH_MAX_LENGTH = 80;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SECTION_ID_MAX_LENGTH = 64;
const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FALLBACK_RATIO = "4 / 3";
const FIRST_COPY_NUMBER = 2;

const TAB_BY_FIELD: Record<string, EditorTab> = { sections: "case", overview: "case", cover: "cover", heroArt: "cover", theme: "cover", seo: "seo", glance: "seo" };
const MIME_LABELS: Record<string, string> = { "image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WebP", "image/svg+xml": "SVG", "video/mp4": "MP4" };

export function isEditorTab(value: unknown): value is EditorTab {
  return typeof value === "string" && (EDITOR_TABS as readonly string[]).includes(value);
}

/* ---------- slugs ---------- */

/** "Şipşak Kurye / İstanbul" → "sipsak-kurye-istanbul" */
export function slugFromTitle(value: string): string {
  return value
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // "é" → "e": drop the accent, keep the letter
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/, "");
}

/* ---------- the project list's URL ---------- */

export interface ProjectListParams {
  status?: string;
  q?: string;
  industry?: string;
  page?: number;
}

/** Panel path of the project list for the given filters; defaults ("all", page 1) stay out of the URL. */
export function projectListPath(params: ProjectListParams): string {
  const search = new URLSearchParams();
  if (params.status && params.status !== "all") search.set("status", params.status);
  if (params.q) search.set("q", params.q);
  if (params.industry && params.industry !== "all") search.set("industry", params.industry);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const text = search.toString();
  return text ? `/projects?${text}` : "/projects";
}

/* ---------- lists ---------- */

export function replaceAt<T>(items: readonly T[], index: number, item: T): T[] {
  return items.map((current, position) => (position === index ? item : current));
}

export function removeAt<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, position) => position !== index);
}

export function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  return [...items.slice(0, index), item, ...items.slice(index)];
}

/** Put `items` (identified by `keys`) into the order of `nextKeys`. An order that does not match leaves the list as it is. */
export function reorderByKeys<T>(items: readonly T[], keys: readonly string[], nextKeys: readonly string[]): T[] {
  const byKey = new Map(keys.map((key, index) => [key, items[index]]));
  const matches = nextKeys.length === items.length && new Set(nextKeys).size === nextKeys.length && nextKeys.every((key) => byKey.has(key));
  if (!matches) return [...items];
  return nextKeys.map((key) => byKey.get(key) as T);
}

/* ---------- optional fields ---------- */

function omitKey<T extends Record<string, unknown>>(target: T, key: string): T {
  return Object.fromEntries(Object.entries(target).filter(([name]) => name !== key)) as T;
}

function isBlankText(value: Localized): boolean {
  return value.en.trim() === "" && value.tr.trim() === "";
}

/** Set an optional value; `undefined` removes the key instead of storing it. */
export function setField<T extends Record<string, unknown>>(target: T, key: string, value: unknown): T {
  return value === undefined ? omitKey(target, key) : { ...target, [key]: value };
}

/** Set an optional text; when both languages are empty the key is removed, so the site falls back to its default. */
export function setTextField<T extends Record<string, unknown>>(target: T, key: string, value: Localized): T {
  return isBlankText(value) ? omitKey(target, key) : { ...target, [key]: value };
}

/** Set an optional list of chips; an empty list in both languages removes the key. */
export function setListField<T extends Record<string, unknown>>(target: T, key: string, value: LocalizedList): T {
  return value.en.length === 0 && value.tr.length === 0 ? omitKey(target, key) : { ...target, [key]: value };
}

export interface LiveLinkDraft {
  href: string;
  label: Localized;
}

const EMPTY_LIVE_LINK: LiveLinkDraft = { href: "", label: { en: "", tr: "" } };

/** The live link as the editor shows it: empty fields when the project has none. */
export function liveLinkDraft(record: { live?: LiveLinkDraft }): LiveLinkDraft {
  return record.live ?? EMPTY_LIVE_LINK;
}

/** Set the live link; an empty address with an empty button text removes it, so the site shows no button. */
export function setLiveLink<T extends Record<string, unknown>>(target: T, link: LiveLinkDraft): T {
  const href = link.href.trim();
  return href === "" && isBlankText(link.label) ? omitKey(target, "live") : { ...target, live: { href, label: link.label } };
}

/** Set an optional list of plain values (not per language); an empty list removes the key. */
export function setPlainListField<T extends Record<string, unknown>>(target: T, key: string, value: readonly string[]): T {
  return value.length === 0 ? omitKey(target, key) : { ...target, [key]: [...value] };
}

/* ---------- overview ---------- */

export interface OverviewDraft {
  statement: Localized;
  statementMuted?: Localized;
  media?: { src?: string; alt: Localized; ratio: string; [key: string]: unknown };
  [key: string]: unknown;
}

const EMPTY_OVERVIEW: OverviewDraft = { statement: { en: "", tr: "" } };

/** The overview as the editor shows it: an empty statement when the project has none. */
export function overviewDraft(record: { overview?: OverviewDraft }): OverviewDraft {
  return record.overview ?? EMPTY_OVERVIEW;
}

/**
 * Set the overview. With no statement, no muted part and no image it is removed, so the site
 * falls back to the glance texts; an empty muted part is dropped on its own.
 */
export function setOverview<T extends Record<string, unknown>>(target: T, overview: OverviewDraft): T {
  const muted = overview.statementMuted;
  const next = muted && isBlankText(muted) ? omitKey(overview, "statementMuted") : overview;
  const isEmpty = isBlankText(next.statement) && !next.statementMuted && !next.media?.src;
  return isEmpty ? omitKey(target, "overview") : { ...target, overview: next };
}

/** Set the overview's image; an existing one keeps its alt text, ratio and layout settings. */
export function withOverviewImage(overview: OverviewDraft, image: PickedImage): OverviewDraft {
  const media = overview.media;
  return { ...overview, media: media ? { ...media, src: image.url } : { src: image.url, alt: { en: "", tr: "" }, ratio: ratioOf(image.width, image.height) } };
}

/** Take the file off the overview's image; its alt text stays for the next image. */
export function withoutOverviewImage(overview: OverviewDraft): OverviewDraft {
  return overview.media?.src ? { ...overview, media: omitKey(overview.media, "src") } : overview;
}

/* ---------- sections ---------- */

/** The anchor each section answers to: its own id, or its type. */
function usedAnchors(sections: readonly SectionRecord[]): Set<string> {
  return new Set(sections.map((section) => section.id ?? section.type));
}

function nextFreeId(base: string, used: ReadonlySet<string>): string {
  const stem = base.replace(/-\d+$/, "").slice(0, SECTION_ID_MAX_LENGTH - 4);
  let number = FIRST_COPY_NUMBER;
  while (used.has(`${stem}-${number}`)) number += 1;
  return `${stem}-${number}`;
}

/** A new, empty section. It gets an id only when its type is already on the page (two sections cannot share an anchor). */
export function newSection(type: SectionType, existing: readonly SectionRecord[]): SectionRecord {
  const used = usedAnchors(existing);
  return used.has(type) ? { type, id: nextFreeId(type, used) } : { type };
}

/** A deep copy of a section with its own anchor id. */
export function duplicateSection(source: SectionRecord, existing: readonly SectionRecord[]): SectionRecord {
  return { ...structuredClone(source), id: nextFreeId(source.id ?? source.type, usedAnchors(existing)) };
}

/** What a section is called in the list: its tag, else its title, else the name of its type. */
export function sectionName(section: SectionRecord, locale: CmsLocale, typeTitle: Localized): string {
  return section.tag?.[locale]?.trim() || section.title?.[locale]?.trim() || typeTitle[locale];
}

export interface PickedImage {
  url: string;
  width?: number;
  height?: number;
}

/** "560 / 363" from the file's size; 4:3 when the size is unknown. */
export function ratioOf(width: number | undefined, height: number | undefined): string {
  return width && height && width > 0 && height > 0 ? `${width} / ${height}` : FALLBACK_RATIO;
}

/** Set the image beside a section. An existing aside keeps its alt text, ratio and layout settings. */
export function withAsideImage(section: SectionRecord, image: PickedImage): SectionRecord {
  if (section.aside) return { ...section, aside: { ...section.aside, src: image.url } };
  return { ...section, aside: { src: image.url, alt: { en: "", tr: "" }, ratio: ratioOf(image.width, image.height) } };
}

/** Take the file off the aside; its alt text and layout stay for the next image. */
export function withoutAsideImage(section: SectionRecord): SectionRecord {
  if (!section.aside?.src) return section;
  return { ...section, aside: omitKey(section.aside, "src") };
}

/**
 * Set the device render beside the title of the case study. Its ratio follows the new file, because
 * the hero sizes the render from it; the alt text stays until it is rewritten.
 */
export function withHeroArt(heroArt: MediaRef | undefined, image: PickedImage): MediaRef {
  const ratio = image.width && image.height ? ratioOf(image.width, image.height) : (heroArt?.ratio ?? FALLBACK_RATIO);
  return { ...heroArt, src: image.url, alt: heroArt?.alt ?? { en: "", tr: "" }, ratio };
}

/** Take the file off the hero; its alt text stays for the next image. */
export function withoutHeroArt(heroArt: MediaRef | undefined): MediaRef | undefined {
  if (!heroArt?.src) return heroArt;
  return omitKey(heroArt, "src");
}

/* ---------- validation and field paths ---------- */

/** The checks that need no server: both titles and a well-formed slug. Keys match the server's field paths. */
export function validateDraft(record: { slug: string; title: Localized }): FieldErrors {
  const slug = record.slug.trim();
  const slugError = slug === "" ? "required" : slug.length > SLUG_MAX_LENGTH || !SLUG_PATTERN.test(slug) ? "slug" : null;
  return {
    ...(slugError ? { slug: slugError } : {}),
    ...(record.title.tr.trim() === "" ? { "title.tr": "required" } : {}),
    ...(record.title.en.trim() === "" ? { "title.en": "required" } : {}),
  };
}

/** The editor tab a field lives on. */
export function tabOfField(path: string): EditorTab {
  return TAB_BY_FIELD[path.split(".")[0]] ?? "general";
}

/** The section a field path points into ("sections.3.lead.tr" → 3), or null. */
export function sectionIndexOfField(path: string): number | null {
  const match = /^sections\.(\d+)(?:\.|$)/.exec(path);
  return match ? Number(match[1]) : null;
}

/* ---------- files ---------- */

function pathOf(url: string): string {
  const withoutQuery = url.split(/[?#]/)[0];
  if (!/^https?:\/\//i.test(withoutQuery)) return withoutQuery;
  try {
    return new URL(withoutQuery).pathname;
  } catch {
    return withoutQuery;
  }
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** "/work/tovivu/setup-phones.jpg" → "setup-phones.jpg" */
export function fileNameOf(url: string): string {
  const path = pathOf(url);
  return decode(path.slice(path.lastIndexOf("/") + 1));
}

/** "/work/tovivu/setup-phones.jpg" → "/work/tovivu" */
export function folderOf(url: string): string {
  const path = pathOf(url);
  const end = path.lastIndexOf("/");
  return end <= 0 ? "" : decode(path.slice(0, end));
}

/** "image/jpeg" → "JPEG" */
export function mimeLabel(mime: string): string {
  return MIME_LABELS[mime] ?? (mime.split("/")[1] ?? mime).replace(/\+.*$/, "").toUpperCase();
}

/** Cover colours are stored as text and used in inline styles, so only plain hex values are let through. */
export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value);
}
