/* ============================================================
   The site's content for the current request.
   Reads the release published in the panel ("Değişiklikleri
   yayınla") and the project locks; falls back to the code files
   in lib/ while nothing is published or the store cannot be read.
   In production both come from Next's data cache: after a quiet
   spell the first query to Supabase takes 0.3 to 1.4 seconds, and
   the visitor looked at a white page meanwhile.
   ============================================================ */
import "server-only";
import { unstable_cache } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import type { ReleaseRecord } from "@/lib/cms/schema";
import { cmsBackend } from "@/lib/cms/env";
import { listProjectLocks } from "@/lib/cms/services/access";
import { CURRENT_RELEASE_ID } from "@/lib/cms/services/publish";
import { getStore } from "@/lib/cms/store";
import type { CmsStore } from "@/lib/cms/store/types";
import type { Locale } from "@/lib/i18n/config";
import { getDict, type Dict } from "@/lib/i18n/dictionary";
import type { Project } from "@/lib/work";
import { SITE_CONTENT_TAG } from "./cache-tag";
import { contentFromCode, contentFromRelease, toPublicContent, withLocks, type BaseContent } from "./build";
import { applyCopy, type PublicSiteContent, type SiteContent } from "./types";

/** Mark used when the locks cannot be read: every project is treated as locked and no grant can match. */
const LOCKS_UNAVAILABLE = "unavailable";

/**
 * How long a cached copy counts as fresh. The panel empties the cache itself (SITE_CONTENT_TAG); this only
 * covers a change made some other way. An older copy is still served at once and renewed in the background.
 */
const CACHE_SECONDS = 60 * 60;

type Locks = Record<string, string>;

async function loadRelease(store: CmsStore): Promise<ReleaseRecord | null> {
  return (await store.get<ReleaseRecord>("releases", CURRENT_RELEASE_ID))?.data ?? null;
}

/** Project id → mark of its password. */
async function loadLocks(store: CmsStore): Promise<Locks> {
  return Object.fromEntries(Object.entries(await listProjectLocks(store)).map(([id, lock]) => [id, lock.fingerprint]));
}

// A read that throws is not cached, so the fallbacks below never outlive the outage that caused them.
const cachedRelease = unstable_cache(() => loadRelease(getStore()), ["site-release"], { tags: [SITE_CONTENT_TAG], revalidate: CACHE_SECONDS });
const cachedLocks = unstable_cache(() => loadLocks(getStore()), ["site-locks"], { tags: [SITE_CONTENT_TAG], revalidate: CACHE_SECONDS });

/** Local files (development, browser tests) are quick to read and may be changed by hand: never cached. */
const isCached = (): boolean => cmsBackend() === "supabase";

async function readBase(): Promise<{ base: BaseContent; isFallback: boolean }> {
  try {
    const release = await (isCached() ? cachedRelease() : loadRelease(getStore()));
    return { base: release ? contentFromRelease(release) : contentFromCode(), isFallback: false };
  } catch (error: unknown) {
    unstable_rethrow(error); // Next's own signals (dynamic rendering, not-found) must pass through
    console.error("[site] could not read the published release; showing the content from the code files", error);
    return { base: contentFromCode(), isFallback: true };
  }
}

/** The locks, or null when they cannot be read. */
async function readLocks(fresh: boolean): Promise<Locks | null> {
  try {
    return await (isCached() && !fresh ? cachedLocks() : loadLocks(getStore()));
  } catch (error: unknown) {
    unstable_rethrow(error); // Next's own signals (dynamic rendering, not-found) must pass through
    console.error("[site] could not read the project locks; keeping every case study locked", error);
    return null;
  }
}

const readBaseOnce = cache(readBase);

async function readContent(freshLocks: boolean): Promise<SiteContent> {
  const [{ base, isFallback }, locks] = await Promise.all([readBaseOnce(), readLocks(freshLocks)]);
  // Fails closed: when the locks cannot be read, everything is locked.
  return withLocks(base, locks ?? Object.fromEntries(Object.values(base.ids).map((id) => [id, LOCKS_UNAVAILABLE])), isFallback || locks === null);
}

/**
 * Everything the site shows. Server only: it includes locked case studies. Read once per request.
 * Its locks may come from the cache: use it to show content, and getGatedContent to decide who may see it.
 */
export const getSiteContent = cache((): Promise<SiteContent> => readContent(false));

/**
 * For pages kept as prerendered copies (home, sitemap). Throws instead of returning the fallback, so a
 * database outage never replaces the copy visitors are getting: Next keeps the last good one and tries again.
 */
export async function getPrerenderContent(): Promise<SiteContent> {
  const content = await getSiteContent();
  if (content.isFallback) throw new Error("[site] the published content could not be read; keeping the last prerendered page");
  return content;
}

/** The same content with the locks read from the store now: for whatever hands out a case study or its images. */
export const getGatedContent = cache((): Promise<SiteContent> => readContent(true));

/** The part of the content that may be handed to client components (through SiteContentProvider). */
export async function getPublicSiteContent(): Promise<PublicSiteContent> {
  return toPublicContent(await getSiteContent());
}

/** Interface strings for a locale, with the home-page copy edited in the panel laid over them. */
export async function getSiteDict(locale: Locale): Promise<Dict> {
  return applyCopy(getDict(locale), (await getSiteContent()).copy, locale);
}

export async function findProject(slug: string | null | undefined): Promise<Project | undefined> {
  if (!slug) return undefined;
  return (await getSiteContent()).projects.find((project) => project.slug === slug);
}

/** The panel id of a published project (locks are stored per id), or undefined. */
export async function projectIdOf(slug: string): Promise<string | undefined> {
  return (await readBaseOnce()).base.ids[slug];
}
