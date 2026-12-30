/* ============================================================
   What the public site shows, as data. The site reads it from the
   release published in the panel; until something is published it
   comes from the code files in lib/ (same shape either way).
   Client-safe: types and one pure helper, no content imports.
   ============================================================ */
import type { Career, Role } from "@/lib/career";
import type { MovableSectionId } from "@/lib/home-order";
import type { L, Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dictionary";
import type { Photo } from "@/lib/photos";
import type { Cover, Industry, Project } from "@/lib/work";

export interface SiteIdentity {
  name: string;
  url: string;
  email: string;
  linkedin: string;
  dribbble: string;
  timeZone: string;
  role: L;
  location: L;
  /** The line above the hero title: the role only, with no employer. */
  currentTitle: L;
  seoTitle: L;
  description: L;
  knowsAbout: string[];
  /** False asks search engines not to index the site. */
  indexable: boolean;
  defaultLocale: Locale;
}

export interface SiteStat {
  value: number;
  prefix?: string;
  suffix: string;
  label: L;
}

export interface ApproachStep {
  title: L;
  body: L;
}

/** Home-page copy edited in the panel: dictionary section → key → text. Empty text falls back to the dictionary. */
export type CopyOverrides = Partial<Record<string, Record<string, L>>>;

/** What a project card needs. Carries no case-study content, so it is safe for locked projects. */
export interface ProjectCard {
  slug: string;
  title: L;
  company: string;
  summary: L;
  /** Where the product runs, shown on the card in place of the mixed company/kind label. */
  platforms: L<string[]>;
  /** The product is out in the world (it has a live link): the card shows a "Live" badge. */
  live: boolean;
  industry: Industry;
  cover: Cover;
  /** The case study opens only after its password is entered. */
  locked: boolean;
}

/**
 * Everything the site shows, read on the server. It holds full case studies, including locked
 * ones: never pass it (or `projects`) to a client component. Use `PublicSiteContent` for that.
 */
export interface SiteContent {
  /** The release or the locks could not be read: this is a stand-in, never to be kept as a prerendered page. */
  isFallback: boolean;
  /** Where the content came from: the published release, or the code files while nothing is published. */
  source: "release" | "code";
  site: SiteIdentity;
  copy: CopyOverrides;
  stats: SiteStat[];
  approach: ApproachStep[];
  roles: Role[];
  /** The lists of "Köklerim" and "Yetkinlikler". */
  career: Career;
  /** The sections between the hero and the footer, top to bottom. */
  order: MovableSectionId[];
  /** Published projects, in the order shown; the first one gets the wide, featured card. */
  projects: Project[];
  /** The photographs of the home page, in no particular order: the page shuffles them. */
  photos: readonly Photo[];
  /** Locked projects: slug → mark of the current password (an unlock grant must carry the same mark). */
  locks: Record<string, string>;
}

/** The part of the content that client components may receive. */
export interface PublicSiteContent {
  site: SiteIdentity;
  copy: CopyOverrides;
  stats: SiteStat[];
  approach: ApproachStep[];
  cards: ProjectCard[];
  /** Section order of the home page: the menus follow it. */
  order: MovableSectionId[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** The dictionary with the panel's home-page copy laid over it. Only existing text keys are replaced. */
export function applyCopy(dict: Dict, copy: CopyOverrides, locale: Locale): Dict {
  const base = dict as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = { ...base };
  for (const [section, fields] of Object.entries(copy)) {
    const current = base[section];
    if (!fields || !isRecord(current)) continue;
    const replacements = Object.entries(fields)
      .filter(([key, value]) => typeof current[key] === "string" && value[locale].trim() !== "")
      .map(([key, value]): [string, string] => [key, value[locale]]);
    next[section] = { ...current, ...Object.fromEntries(replacements) };
  }
  return next as unknown as Dict;
}
