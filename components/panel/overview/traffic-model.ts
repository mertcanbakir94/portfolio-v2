/* What the visitors card shows, worked out from the numbers. */
import type { Localized } from "@/lib/cms/schema";
import type { PanelLang } from "@/lib/cms/i18n";

/** The smallest round step (1, 2, 5, 10, 20…) with which `lines` steps reach `max`. */
export function axisStep(max: number, lines: number): number {
  const needed = Math.max(1, max / lines);
  const magnitude = 10 ** Math.floor(Math.log10(needed));
  const factor = [1, 2, 5, 10].find((candidate) => candidate * magnitude >= needed) ?? 10;
  return factor * magnitude;
}

/** "/tr/work/swipix" → "Swipix · TR", "/en" → "Home page · EN"; any other path as it is. */
export function pageLabel(path: string, home: string, titles: Record<string, Localized>, lang: PanelLang): string {
  const match = path.match(/^\/(tr|en)(?:\/work\/([^/]+))?\/?$/);
  if (!match) return path;
  const [, locale, slug] = match;
  const title = slug ? titles[slug]?.[lang] || titles[slug]?.en || slug : home;
  return `${title} · ${locale.toUpperCase()}`;
}

/** "TR" → "Türkiye"; a code the browser does not know stays as it is. */
export function countryLabel(code: string, lang: PanelLang): string {
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
