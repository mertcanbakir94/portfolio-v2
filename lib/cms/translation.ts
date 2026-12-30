/* ============================================================
   Translation state of a piece of content: which fields are filled
   in one language and empty in the other.
   ============================================================ */
import { CMS_LOCALES, type CmsLocale } from "@/lib/cms/schema";

export interface TranslationGap {
  /** Where the field sits, e.g. "sections.5.lead". */
  path: string;
  /** The language that is empty. */
  missing: CmsLocale;
}

export interface TranslationStats {
  /** Fields that have text in at least one language. */
  total: number;
  filled: Record<CmsLocale, number>;
  gaps: TranslationGap[];
}

/** Keys the panel does not edit; their content is left out of the count. */
const DEFAULT_SKIPPED_KEYS: ReadonlySet<string> = new Set(["blocks"]);

type Pair<T> = Record<CmsLocale, T>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyLocaleKeys(value: Record<string, unknown>): boolean {
  const keys = Object.keys(value);
  return keys.length === CMS_LOCALES.length && CMS_LOCALES.every((locale) => locale in value);
}

function isTextPair(value: unknown): value is Pair<string> {
  return isRecord(value) && hasOnlyLocaleKeys(value) && CMS_LOCALES.every((locale) => typeof value[locale] === "string");
}

function isListPair(value: unknown): value is Pair<string[]> {
  return (
    isRecord(value) &&
    hasOnlyLocaleKeys(value) &&
    CMS_LOCALES.every((locale) => Array.isArray(value[locale]) && (value[locale] as unknown[]).every((item) => typeof item === "string"))
  );
}

function emptyStats(): TranslationStats {
  return { total: 0, filled: { en: 0, tr: 0 }, gaps: [] };
}

function merge(a: TranslationStats, b: TranslationStats): TranslationStats {
  return {
    total: a.total + b.total,
    filled: { en: a.filled.en + b.filled.en, tr: a.filled.tr + b.filled.tr },
    gaps: [...a.gaps, ...b.gaps],
  };
}

/** One field: `sizes` is how much each language holds (text length, or number of list items). */
function fieldStats(path: string, sizes: Pair<number>): TranslationStats {
  const largest = Math.max(...CMS_LOCALES.map((locale) => sizes[locale]));
  if (largest === 0) return emptyStats();
  const isFilled = (locale: CmsLocale): boolean => sizes[locale] > 0;
  return {
    total: 1,
    filled: { en: isFilled("en") ? 1 : 0, tr: isFilled("tr") ? 1 : 0 },
    gaps: CMS_LOCALES.filter((locale) => !isFilled(locale)).map((missing) => ({ path, missing })),
  };
}

export function analyzeTranslations(value: unknown, skippedKeys: ReadonlySet<string> = DEFAULT_SKIPPED_KEYS, path = ""): TranslationStats {
  if (isTextPair(value)) return fieldStats(path, { en: value.en.trim().length, tr: value.tr.trim().length });
  if (isListPair(value)) return fieldStats(path, { en: value.en.length, tr: value.tr.length });
  if (Array.isArray(value)) {
    return value.reduce<TranslationStats>(
      (stats, item, index) => merge(stats, analyzeTranslations(item, skippedKeys, path ? `${path}.${index}` : String(index))),
      emptyStats(),
    );
  }
  if (isRecord(value)) {
    return Object.entries(value).reduce<TranslationStats>((stats, [key, child]) => {
      if (skippedKeys.has(key)) return stats;
      return merge(stats, analyzeTranslations(child, skippedKeys, path ? `${path}.${key}` : key));
    }, emptyStats());
  }
  return emptyStats();
}

export function mergeStats(all: readonly TranslationStats[]): TranslationStats {
  return all.reduce(merge, emptyStats());
}

/** Share of fields filled per language, 0–100. Rounded down, so 100 means nothing is missing. */
export function coverage(stats: TranslationStats): Record<CmsLocale, number> {
  const percent = (filled: number): number => (stats.total === 0 ? 100 : Math.floor((filled / stats.total) * 100));
  return { en: percent(stats.filled.en), tr: percent(stats.filled.tr) };
}

export function missingCount(stats: TranslationStats): Record<CmsLocale, number> {
  return {
    en: stats.gaps.filter((gap) => gap.missing === "en").length,
    tr: stats.gaps.filter((gap) => gap.missing === "tr").length,
  };
}
