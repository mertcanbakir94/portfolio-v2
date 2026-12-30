export const LOCALES = ["en", "tr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

export const LOCALE_NAME: Record<Locale, string> = { en: "English", tr: "Türkçe" };
export const OG_LOCALE: Record<Locale, string> = { en: "en_US", tr: "tr_TR" };

/** A value available in every locale. */
export type L<T = string> = Record<Locale, T>;

export function isLocale(value: string | null | undefined): value is Locale {
  return value != null && (LOCALES as readonly string[]).includes(value);
}

/** Strip a leading /en or /tr from a pathname. */
export function stripLocale(pathname: string): string {
  return pathname.replace(/^\/(en|tr)(?=\/|$)/, "") || "";
}

/** Turkish writes the percent sign first: "~30%" → "~%30". Other locales are unchanged. */
export function localizePercent(value: string, locale: Locale): string {
  if (locale !== "tr") return value;
  return value.replace(/^([~≈+-]?)(\d+(?:[.,]\d+)?)\s?%$/, "$1%$2");
}

/** Same rule for a counter's prefix/suffix pair: {prefix "~", suffix "%"} → {prefix "~%", suffix ""} in Turkish. */
export function localizeAffixes(locale: Locale, prefix = "", suffix = ""): { prefix: string; suffix: string } {
  if (locale === "tr" && suffix === "%") return { prefix: `${prefix}%`, suffix: "" };
  return { prefix, suffix };
}
