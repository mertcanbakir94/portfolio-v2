/* ============================================================
   "Genel bakış": the state of the content, derived from what is
   stored. Counts describe content only (published, archived,
   missing translations, missing images); nothing is estimated.
   ============================================================ */
import { getHome, getSettings, listPhotos, listProjects, listRoles } from "@/lib/cms/content";
import { LIMITS, type ActivityRecord, type CmsLocale, type Localized, type ProjectRecord } from "@/lib/cms/schema";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";
import { analyzeTranslations, coverage, mergeStats, missingCount, type TranslationStats } from "@/lib/cms/translation";
import { listActivity } from "./activity";
import { getPublishState, type PublishState } from "./publish";

/** As many as fit in the card on a large screen; smaller ones show fewer. */
const RECENT_CHANGES = 7;
const MAX_PROJECT_WARNINGS = 3;

export type TranslationArea = "home" | "projects" | "roles" | "photos" | "settings";

export interface AreaCoverage {
  area: TranslationArea;
  percent: Record<CmsLocale, number>;
}

export type ReadinessItem =
  | { kind: "missingCovers"; level: "warning"; count: number }
  | { kind: "projectTranslation"; level: "warning"; projectId: string; title: Localized; missing: Record<CmsLocale, number> }
  | { kind: "homeTranslation"; level: "warning"; missing: Record<CmsLocale, number> }
  | { kind: "seoTooLong"; level: "todo"; field: "seoTitle" | "description"; locale: CmsLocale; length: number; limit: number }
  | { kind: "projectReady"; level: "done"; projectId: string; title: Localized; updatedAt: string };

export interface Overview {
  publishedCount: number;
  archivedCount: number;
  archivedTitles: Localized[];
  /** Fields empty in one language, per language, across all content. */
  missingTranslations: Record<CmsLocale, number>;
  /** Published projects whose cover is still drawn in code (no image set). */
  projectsWithoutCover: number;
  readiness: ReadinessItem[];
  coverage: AreaCoverage[];
  recent: StoredDoc<ActivityRecord>[];
  publish: PublishState;
}

function hasCover(project: ProjectRecord): boolean {
  return Boolean(project.cover.src);
}

function gapsOf(stats: TranslationStats): number {
  return stats.gaps.length;
}

export async function getOverview(store: CmsStore): Promise<Overview> {
  const [projects, roles, photos, home, settings, recent, publish] = await Promise.all([
    listProjects(store),
    listRoles(store),
    listPhotos(store),
    getHome(store),
    getSettings(store),
    listActivity(store, RECENT_CHANGES),
    getPublishState(store),
  ]);

  const published = projects.filter((doc) => doc.data.status === "published");
  const archived = projects.filter((doc) => doc.data.status === "archived");

  const projectStats = projects.map((doc) => ({ doc, stats: analyzeTranslations(doc.data) }));
  const homeStats = analyzeTranslations(home);
  const roleStats = mergeStats(roles.map((doc) => analyzeTranslations(doc.data)));
  const photoStats = mergeStats(photos.map((photo) => analyzeTranslations(photo)));
  const settingsStats = analyzeTranslations(settings);
  const allProjectStats = mergeStats(projectStats.map((entry) => entry.stats));
  const everything = mergeStats([allProjectStats, homeStats, roleStats, photoStats, settingsStats]);

  const withoutCover = published.filter((doc) => !hasCover(doc.data)).length;
  const incomplete = projectStats.filter((entry) => gapsOf(entry.stats) > 0);
  const firstReady = projectStats.find((entry) => entry.doc.data.status === "published" && gapsOf(entry.stats) === 0);

  const seoChecks: { field: "seoTitle" | "description"; limit: number }[] = [
    { field: "seoTitle", limit: LIMITS.seoTitle },
    { field: "description", limit: LIMITS.seoDescription },
  ];
  const seoItems: ReadinessItem[] = seoChecks.flatMap(({ field, limit }) =>
    (["tr", "en"] as const)
      .filter((locale) => settings[field][locale].length > limit)
      .map((locale) => ({ kind: "seoTooLong" as const, level: "todo" as const, field, locale, length: settings[field][locale].length, limit })),
  );

  const readiness: ReadinessItem[] = [
    ...(withoutCover > 0 ? [{ kind: "missingCovers" as const, level: "warning" as const, count: withoutCover }] : []),
    ...incomplete.slice(0, MAX_PROJECT_WARNINGS).map((entry) => ({
      kind: "projectTranslation" as const,
      level: "warning" as const,
      projectId: entry.doc.id,
      title: entry.doc.data.title,
      missing: missingCount(entry.stats),
    })),
    ...(gapsOf(homeStats) > 0 ? [{ kind: "homeTranslation" as const, level: "warning" as const, missing: missingCount(homeStats) }] : []),
    ...seoItems,
    ...(firstReady
      ? [{ kind: "projectReady" as const, level: "done" as const, projectId: firstReady.doc.id, title: firstReady.doc.data.title, updatedAt: firstReady.doc.updatedAt }]
      : []),
  ];

  return {
    publishedCount: published.length,
    archivedCount: archived.length,
    archivedTitles: archived.map((doc) => doc.data.title),
    missingTranslations: missingCount(everything),
    projectsWithoutCover: withoutCover,
    readiness,
    coverage: [
      { area: "home", percent: coverage(homeStats) },
      { area: "projects", percent: coverage(allProjectStats) },
      { area: "roles", percent: coverage(roleStats) },
      ...(photos.length > 0 ? [{ area: "photos" as const, percent: coverage(photoStats) }] : []),
      { area: "settings", percent: coverage(settingsStats) },
    ],
    recent,
    publish,
  };
}
