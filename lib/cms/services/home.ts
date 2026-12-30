/* ============================================================
   "Anasayfa": the home page copy is one document, saved whole.
   The document is validated, limited to the sections and fields
   the panel knows (lib/cms/home-config.ts), and the change log
   names the sections that changed.
   ============================================================ */
import { SINGLETON } from "@/lib/cms/content";
import { CAREER_SECTIONS, HOME_SECTIONS, STATS_SECTION, STEPS_SECTION, type HomeSection } from "@/lib/cms/home-config";
import { withNewSections } from "@/lib/cms/home-copy";
import { CmsError, parseInput } from "@/lib/cms/result";
import { homeSchema, type ApproachStepRecord, type HomeRecord, type HomeSectionId, type Localized, type StatRecord } from "@/lib/cms/schema";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";
import { homeOrder } from "@/lib/home-order";
import { logActivity } from "./activity";
import { assertVersion } from "./version";

/** Most steps the approach section holds: the same number as in homeSchema. */
export const MAX_APPROACH_STEPS = 8;

/** The change log is written in the panel's main language. */
const LOG_LANG = "tr";
const ORDER_SUBJECT = "Bölüm sırası";
/** The sections that show the stats and the approach steps on the site. */
const EMPTY_TEXT: Localized = { en: "", tr: "" };

type FieldError = [path: string, messageKey: string];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Section ids and field keys the panel does not know, e.g. "sections.hero.tagline" → "unknownField". */
function unknownKeyErrors(input: unknown): FieldError[] {
  if (!isRecord(input) || !isRecord(input.sections)) return [];
  return Object.entries(input.sections).flatMap(([sectionId, fields]): FieldError[] => {
    const section = HOME_SECTIONS.find((entry) => entry.id === sectionId);
    if (!section) return [[`sections.${sectionId}`, "unknownSection"]];
    if (!isRecord(fields)) return [];
    const known = new Set(section.fields.map((field) => field.key));
    return Object.keys(fields)
      .filter((key) => !known.has(key))
      .map((key): FieldError => [`sections.${sectionId}.${key}`, "unknownField"]);
  });
}

/** Rows of a list need their own id: the editor orders and removes them by it. */
function duplicateIdErrors(items: readonly { id: string }[], path: string): FieldError[] {
  return items.flatMap((item, index): FieldError[] => (items.findIndex((other) => other.id === item.id) < index ? [[`${path}.${index}.id`, "duplicate"]] : []));
}

function assertNoErrors(errors: readonly FieldError[], message: string): void {
  if (errors.length > 0) throw new CmsError("validation", message, Object.fromEntries(errors));
}

/** The stored document always holds every configured field, and an order that names every section once. */
function withEveryField(home: HomeRecord): HomeRecord {
  const sections = Object.fromEntries(
    HOME_SECTIONS.map((section) => [section.id, Object.fromEntries(section.fields.map((field) => [field.key, home.sections[section.id]?.[field.key] ?? EMPTY_TEXT]))]),
  ) as HomeRecord["sections"];
  return { ...home, sections, ...(home.order ? { order: homeOrder(home.order) } : {}) };
}

function sameText(a: Localized | undefined, b: Localized | undefined): boolean {
  return (a?.en ?? "") === (b?.en ?? "") && (a?.tr ?? "") === (b?.tr ?? "");
}

function sameStats(a: readonly StatRecord[], b: readonly StatRecord[]): boolean {
  return a.length === b.length && a.every((stat, index) => stat.id === b[index].id && stat.value === b[index].value && sameText(stat.label, b[index].label));
}

function sameSteps(a: readonly ApproachStepRecord[], b: readonly ApproachStepRecord[]): boolean {
  return a.length === b.length && a.every((step, index) => step.id === b[index].id && sameText(step.title, b[index].title) && sameText(step.body, b[index].body));
}

/** Whether the career lists a section edits differ between two versions. */
function careerChanged(sectionId: string, previous: HomeRecord, next: HomeRecord): boolean {
  const keys: readonly string[] | undefined = (CAREER_SECTIONS as Record<string, readonly string[]>)[sectionId];
  if (!keys) return false;
  const pick = (home: HomeRecord): string => JSON.stringify(keys.map((key) => (home.career as Record<string, unknown> | undefined)?.[key] ?? null));
  return pick(previous) !== pick(next);
}

/** The sections whose copy differs between two versions (every section when there is no earlier version). */
function changedSections(previous: HomeRecord | null, next: HomeRecord): HomeSection[] {
  if (!previous) return HOME_SECTIONS;
  return HOME_SECTIONS.filter((section) => {
    if (section.id === STATS_SECTION && !sameStats(previous.stats ?? [], next.stats)) return true;
    if (section.id === STEPS_SECTION && !sameSteps(previous.approachSteps ?? [], next.approachSteps)) return true;
    if (careerChanged(section.id, previous, next)) return true;
    return section.fields.some((field) => !sameText(previous.sections?.[section.id]?.[field.key], next.sections[section.id][field.key]));
  });
}

/** What the change log names: the sections whose content changed, and the order when they were moved. */
function changedParts(previous: HomeRecord | null, next: HomeRecord): string[] {
  const names = changedSections(previous, next).map((section) => section.label[LOG_LANG]);
  const isMoved = previous !== null && homeOrder(previous.order).join() !== homeOrder(next.order).join();
  return isMoved ? [...names, ORDER_SUBJECT] : names;
}

/**
 * Validate and store the home page document. Returns it as stored, with its version (`updatedAt`).
 * A save that changes nothing writes nothing and leaves the change log alone.
 * `expectedUpdatedAt` is the version the editor started from: when the stored document is newer
 * (saved from another tab), the save is refused instead of overwriting it.
 */
export async function saveHome(store: CmsStore, input: unknown, now: Date = new Date(), expectedUpdatedAt?: string): Promise<StoredDoc<HomeRecord>> {
  assertNoErrors(unknownKeyErrors(input), "Unknown home section or field");
  const parsed = parseInput(homeSchema, input);
  assertNoErrors([...duplicateIdErrors(parsed.stats, "stats"), ...duplicateIdErrors(parsed.approachSteps, "approachSteps")], "Duplicate row id");

  const next = withEveryField(parsed);
  const current = await store.get<HomeRecord>("singletons", SINGLETON.home);
  assertVersion(current, expectedUpdatedAt, "Home page changed since it was opened");
  const changed = changedParts(current ? withNewSections(current.data) : null, next);
  if (current && changed.length === 0) return { ...current, data: next };

  const saved = await store.put("singletons", SINGLETON.home, next);
  await logActivity(store, { area: "home", action: "update", subject: changed.join(", ") }, now);
  return saved;
}
