/* ============================================================
   Content blocks in the panel: a section's blocks (cards, steps,
   personas, images…) are edited by walking their data instead of
   with one form per block kind. Copy in both languages, images and
   list items can change; the layout settings (kind, ratio, span,
   style…) stay as the code set them, so an edit cannot break a
   block's shape.
   Pure functions only: the form lives in
   components/panel/projects/block-editor.tsx.
   ============================================================ */
import type { Localized } from "@/lib/cms/schema";

type Plain = Record<string, unknown>;
type Lang = "en" | "tr";

/** Layout settings and technical values the panel shows nowhere. Numbers and on/off values are left out as well. */
export const HIDDEN_KEYS: ReadonlySet<string> = new Set([
  "kind",
  "type",
  "id",
  "ratio",
  "frame",
  "field",
  "fit",
  "pan",
  "bleed",
  "placeholder",
  "slot",
  "full",
  "video",
  "phone",
  "style",
  "layout",
  "captions",
  "tone",
  "colors",
]);

/** Fields with a fixed set of values: shown as a select. */
export const ENUM_VALUES: Readonly<Record<string, readonly string[]>> = {
  sentiment: ["positive", "neutral", "negative"],
};

/**
 * Lists whose length the site's drawing depends on: their items can be edited, but not added,
 * moved or removed (the two entry points of a product-structure diagram, the moments of a clip).
 */
export const FIXED_LENGTH_KEYS: ReadonlySet<string> = new Set(["sources", "cues"]);

/** The key whose value is an image file. */
export const IMAGE_KEY = "src";

/** Text longer than this, or under these keys, gets a text area instead of a single line. */
const LONG_TEXT = 70;
const LONG_KEYS: ReadonlySet<string> = new Set(["paragraphs", "body", "text", "why", "quote", "caption", "doing", "opportunity", "instead", "note"]);

export function isPlainObject(value: unknown): value is Plain {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A `{ en, tr }` pair: the same value in both site languages. */
export function isLocalized(value: unknown): value is { en: unknown; tr: unknown } {
  return isPlainObject(value) && Object.keys(value).length === 2 && "en" in value && "tr" in value;
}

export function isLocalizedText(value: unknown): value is Localized {
  return isLocalized(value) && typeof value.en === "string" && typeof value.tr === "string";
}

/** Whether a field is something the panel lets the owner edit. */
export function isEditableKey(key: string, value: unknown): boolean {
  if (HIDDEN_KEYS.has(key)) return false;
  return typeof value !== "number" && typeof value !== "boolean" && value !== undefined && value !== null;
}

/**
 * Inside a list kept per language, a record that is not written per language: an image (it has a
 * `ratio`) or anything that holds its own `{ en, tr }` text. It is edited once and both lists get it.
 */
export function isLanguageNeutral(record: Plain): boolean {
  return "ratio" in record || Object.values(record).some(isLocalized);
}

export function isLongText(key: string, ...values: string[]): boolean {
  return LONG_KEYS.has(key) || values.some((value) => value.length > LONG_TEXT);
}

/**
 * An empty copy of a value, used as a new list item: text is emptied, lists are emptied,
 * images are left out (the slot stays empty until one is picked) and layout settings stay.
 */
export function blankLike(value: unknown): unknown {
  if (typeof value === "string") return "";
  if (Array.isArray(value)) return [];
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== IMAGE_KEY && key !== "full" && key !== "video" && key !== "phone" && key !== "cues")
      .map(([key, item]) => [key, HIDDEN_KEYS.has(key) ? item : blankLike(item)]),
  );
}

/* ---------- immutable list edits ---------- */

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function removeItem<T>(list: readonly T[], index: number): T[] {
  return list.filter((_, position) => position !== index);
}

export function replaceItem<T>(list: readonly T[], index: number, item: T): T[] {
  return list.map((current, position) => (position === index ? item : current));
}

/** A new, empty item shaped like the last one (or an empty text when the list is empty). */
export function appendBlank(list: readonly unknown[]): unknown[] {
  const template = list.at(-1);
  return [...list, template === undefined ? "" : blankLike(template)];
}

/**
 * Both language versions of a list, item by item. Lists written in code can differ in length;
 * the shorter side is padded with an empty copy of the other side's item.
 */
export function pairItems(en: readonly unknown[], tr: readonly unknown[]): { en: unknown; tr: unknown }[] {
  const length = Math.max(en.length, tr.length);
  return Array.from({ length }, (_, index) => ({
    en: index < en.length ? en[index] : blankLike(tr[index]),
    tr: index < tr.length ? tr[index] : blankLike(en[index]),
  }));
}

/** Set one field of a record, dropping it when the new value is undefined. */
export function withField(record: Plain, key: string, value: unknown): Plain {
  if (value === undefined) return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
  return { ...record, [key]: value };
}

/**
 * Picking a new image: the zoomed file follows it, so the viewer never opens the old picture, a clip
 * of the old picture (`video`, `phone`, `cues`) goes with it, and an
 * image shown at its own proportions (`fit: "natural"`, or standing on a stage) takes the new file's ratio when
 * its size is known, so the new picture is not cropped to the shape of the old one.
 */
export function withImage(record: Plain, src: string | undefined, size: { width?: number; height?: number } = {}): Plain {
  const keepsOwnShape = record.fit === "natural" || record.frame === "stage";
  const sized = keepsOwnShape && size.width && size.height ? { ...record, ratio: `${size.width} / ${size.height}` } : record;
  const next = withField(["video", "phone", "cues"].reduce((rest, key) => withField(rest, key, undefined), sized), IMAGE_KEY, src);
  return "full" in record ? withField(next, "full", src) : next;
}

/* ---------- what the block list shows ---------- */

/** The first piece of text inside a value, for item headers and collapsed blocks. */
export function previewText(value: unknown, lang: Lang): string {
  if (typeof value === "string") return value.trim();
  if (isLocalized(value)) return previewText(value[lang], lang) || previewText(value[lang === "tr" ? "en" : "tr"], lang);
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = previewText(item, lang);
      if (text) return text;
    }
    return "";
  }
  if (!isPlainObject(value)) return "";
  for (const [key, item] of Object.entries(value)) {
    if (!isEditableKey(key, item) || key === IMAGE_KEY) continue;
    const text = previewText(item, lang);
    if (text) return text;
  }
  return "";
}

/** How many items the block's main list holds (cards, steps, images…), or null for a single-value block. */
export function blockItemCount(block: Plain): number | null {
  for (const [key, value] of Object.entries(block)) {
    if (!isEditableKey(key, value)) continue;
    if (Array.isArray(value)) return value.length;
    if (isLocalized(value) && Array.isArray(value.en) && Array.isArray(value.tr)) return Math.max(value.en.length, value.tr.length);
  }
  return null;
}

/* ---------- list rows: what a collapsed item shows ---------- */

/** Fields that name an item, in the order they are tried. */
const TITLE_KEYS = ["title", "name", "label", "group", "stage", "decision"] as const;
/** Fields that say a little more under the name. */
const SUBTITLE_KEYS = ["kicker", "role", "caption", "result", "level", "value"] as const;

/** One side of a `{ en, tr }` pair in the panel's language, or the value itself. */
function side(value: unknown, lang: Lang): unknown {
  return isLocalized(value) ? value[lang] : value;
}

function firstOf(record: Plain, keys: readonly string[], lang: Lang): string {
  for (const key of keys) {
    const text = previewText(record[key], lang);
    if (text) return text;
  }
  return "";
}

/** The name shown on an item's row: its title (or name, label…), else its first text. */
export function itemTitle(item: unknown, lang: Lang): string {
  const value = side(item, lang);
  if (isPlainObject(value)) return firstOf(value, TITLE_KEYS, lang) || previewText(value, lang);
  return previewText(item, lang);
}

/** A second line for the row (a kicker, a role, a caption), when it differs from the title. */
export function itemSubtitle(item: unknown, lang: Lang): string {
  const value = side(item, lang);
  if (!isPlainObject(value)) return "";
  const text = firstOf(value, SUBTITLE_KEYS, lang);
  return text === itemTitle(item, lang) ? "" : text;
}

/** The image an item shows (its own, or the one of the media inside it), for a thumbnail on its row. */
export function itemImage(item: unknown): string | undefined {
  const value = isLocalized(item) ? item.en : item;
  if (!isPlainObject(value)) return undefined;
  if (typeof value.src === "string") return value.src;
  for (const nested of Object.values(value)) {
    if (isPlainObject(nested) && typeof nested.src === "string") return nested.src;
  }
  return undefined;
}

/** Every piece of copy in a value as `{ en, tr }` pairs, for the "Tamam" / "Eksik" badges. */
export function textPairs(value: unknown): Localized[] {
  if (isLocalizedText(value)) return [value];
  if (isLocalized(value)) {
    if (Array.isArray(value.en) && Array.isArray(value.tr)) return pairItems(value.en, value.tr).flatMap((pair) => textPairs(pair));
    if (typeof value.en === "string" || typeof value.tr === "string") return [{ en: String(value.en ?? ""), tr: String(value.tr ?? "") }];
    if (isPlainObject(value.en) && isPlainObject(value.tr)) {
      const en = value.en;
      const tr = value.tr;
      if (isLanguageNeutral(en)) return textPairs(en);
      return Object.keys(en)
        .filter((key) => isEditableKey(key, en[key]) && key !== IMAGE_KEY)
        .flatMap((key) => textPairs({ en: en[key], tr: tr[key] ?? blankLike(en[key]) }));
    }
    return [];
  }
  if (Array.isArray(value)) return value.flatMap(textPairs);
  if (!isPlainObject(value)) return [];
  return Object.entries(value)
    .filter(([key, item]) => isEditableKey(key, item))
    .flatMap(([, item]) => textPairs(item));
}
