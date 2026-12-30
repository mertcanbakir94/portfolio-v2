import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/i18n/config";
import { getPrerenderContent } from "@/lib/site-content/server";

const LAST_MODIFIED = new Date("2026-11-10");

/** Every URL lists all of its language versions, itself included, plus x-default. */
function entry(base: string, path: string, priority: number): MetadataRoute.Sitemap {
  const languages = {
    ...Object.fromEntries(LOCALES.map((l) => [l, `${base}/${l}${path}`])),
    "x-default": `${base}/en${path}`,
  };
  return LOCALES.map((locale) => ({
    url: `${base}/${locale}${path}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: "monthly" as const,
    priority,
    alternates: { languages },
  }));
}

/**
 * The home page and every published project that anyone can open, under the address set in the
 * site identity. Password-locked case studies are left out: their pages are noindex.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { site, projects, locks } = await getPrerenderContent();
  const open = projects.filter((p) => !Object.hasOwn(locks, p.slug));
  return [...entry(site.url, "", 1), ...open.flatMap((p) => entry(site.url, `/work/${p.slug}`, 0.8))];
}
