/* ============================================================
   View model of "SEO ve ayarlar": the tabs kept in the URL
   (?tab=…) and which tab holds which field of the settings
   document. Pure and client-safe.
   ============================================================ */
import type { SettingsRecord } from "@/lib/cms/schema";

export const SETTINGS_TABS = ["general", "seo", "social", "languages"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
export const DEFAULT_TAB: SettingsTab = "general";

/** Field path ("seoTitle.tr", "socials.linkedin") → message key, as a failed save returns them. */
export type FieldErrors = Record<string, string>;

/** Top-level fields of the settings document, by the tab that edits them. */
const TAB_FIELDS: Record<SettingsTab, readonly (keyof SettingsRecord)[]> = {
  general: ["name", "email", "role", "location", "currentTitle"],
  seo: ["seoTitle", "description", "url", "indexable", "knowsAbout"],
  social: ["socials"],
  languages: ["locales"],
};

export function parseTab(value: string | string[] | undefined): SettingsTab {
  const tab = Array.isArray(value) ? value[0] : value;
  return SETTINGS_TABS.find((entry) => entry === tab) ?? DEFAULT_TAB;
}

/** "?tab=seo"; "" for the default tab. */
export function tabQuery(tab: SettingsTab): string {
  return tab === DEFAULT_TAB ? "" : `?tab=${tab}`;
}

export function tabOfField(path: string): SettingsTab {
  const root = path.split(".")[0];
  return SETTINGS_TABS.find((tab) => (TAB_FIELDS[tab] as readonly string[]).includes(root)) ?? DEFAULT_TAB;
}

export function errorCount(errors: FieldErrors, tab: SettingsTab): number {
  return Object.keys(errors).filter((path) => tabOfField(path) === tab).length;
}

/** The first tab, in screen order, that holds an invalid field. */
export function firstErrorTab(errors: FieldErrors): SettingsTab | null {
  return SETTINGS_TABS.find((tab) => errorCount(errors, tab) > 0) ?? null;
}

/** Drop the errors of the fields that are being edited ("seoTitle" clears "seoTitle.tr" and "seoTitle.en"). */
export function withoutErrors(errors: FieldErrors, fields: readonly string[]): FieldErrors {
  const isEdited = (path: string): boolean => fields.some((field) => path === field || path.startsWith(`${field}.`));
  return Object.fromEntries(Object.entries(errors).filter(([path]) => !isEdited(path)));
}

/** Cut text the way a search result does: at the limit, with an ellipsis. */
export function truncate(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit).trimEnd()}…` : text;
}

/** "https://mertcanbakir.com/" → "mertcanbakir.com"; the text as typed while it is not a valid address. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host || url;
  } catch {
    return url;
  }
}
