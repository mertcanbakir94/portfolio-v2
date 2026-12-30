/* ============================================================
   Panel language and theme (the panel's own chrome, not the site
   content). Client-safe.
   ============================================================ */

export const PANEL_LANGS = ["tr", "en"] as const;
export type PanelLang = (typeof PANEL_LANGS)[number];
export const DEFAULT_PANEL_LANG: PanelLang = "tr";
export const PANEL_LANG_COOKIE = "panel_lang";

export const PANEL_THEMES = ["light", "dark"] as const;
export type PanelTheme = (typeof PANEL_THEMES)[number];
export const PANEL_THEME_COOKIE = "panel_theme";

/** Preferences live for a year. */
export const PREFERENCE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** A set of panel strings in both panel languages. */
export type Strings<T> = Record<PanelLang, T>;

export function isPanelLang(value: unknown): value is PanelLang {
  return typeof value === "string" && (PANEL_LANGS as readonly string[]).includes(value);
}

export function isPanelTheme(value: unknown): value is PanelTheme {
  return typeof value === "string" && (PANEL_THEMES as readonly string[]).includes(value);
}

/** Fill "{name}" placeholders: fill("{n} proje", { n: 5 }) → "5 proje". */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
