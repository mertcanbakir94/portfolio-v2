/* ============================================================
   Images of a locked case study. They are served only to visitors
   who unlocked it (see media-access.ts), so they must load straight
   from their own URL, with the visitor's cookie: Next's image
   optimizer fetches originals without cookies and would get a 404.

   The server tags such URLs with LOCKED_MARK (a URL fragment, which
   browsers never send), and CaseImage renders tagged images
   unoptimized. The card's cover images stay public: they are shown
   on the work card anyway.
   ============================================================ */
import type { Project } from "@/lib/work";

export const LOCKED_MARK = "#locked";

/** /work/<slug>/<file.ext> (site files) and /panel/media/file/<slug>/<file.ext> (uploads); a whole path, nothing around it. */
const MEDIA_PATH = /^\/(?:work|panel\/media\/file)\/([a-z0-9][a-z0-9-]*)\/[^\s/?#]+\.[A-Za-z0-9]+(?:#locked)?$/;

/** The project folder a media path belongs to, or null when it is not a site media path. */
export function mediaProject(path: string): string | null {
  return MEDIA_PATH.exec(path)?.[1] ?? null;
}

/** The images the public work card shows. */
export function coverFiles(project: Project): Set<string> {
  const { src, wideSrc, art } = project.cover;
  return new Set([src, wideSrc, art?.src].filter((value): value is string => typeof value === "string" && value.length > 0));
}

/** Uploads that belong to the whole site, not to a project (lib/cms/services/media.ts). */
const SITE_FOLDER = "site";

/**
 * Whether a media path belongs to the project `slug`: it sits in the project's folder, or in a
 * folder no current project owns (the project was renamed after the upload; `slugs` lists the
 * current ones). Site-wide uploads never belong to one project.
 */
export function ownsMedia(path: string, slug: string, slugs?: ReadonlySet<string>): boolean {
  const folder = mediaProject(path);
  if (folder === null) return false;
  if (folder === slug) return true;
  return slugs !== undefined && folder !== SITE_FOLDER && !slugs.has(folder);
}

/** Whether `path` appears anywhere in the project's content (marked or not). */
export function referencesMedia(project: Project, path: string): boolean {
  const visit = (value: unknown): boolean => {
    if (typeof value === "string") return withoutMark(value) === path;
    if (Array.isArray(value)) return value.some(visit);
    if (typeof value === "object" && value !== null) return Object.values(value).some(visit);
    return false;
  };
  return visit(project);
}

export function isLockedSrc(src: string): boolean {
  return src.endsWith(LOCKED_MARK);
}

export function withoutMark(src: string): string {
  return isLockedSrc(src) ? src.slice(0, -LOCKED_MARK.length) : src;
}

function markValue(value: unknown, slug: string, covers: Set<string>, slugs?: ReadonlySet<string>): unknown {
  if (typeof value === "string") {
    const isOwnMedia = !isLockedSrc(value) && !covers.has(value) && ownsMedia(value, slug, slugs);
    return isOwnMedia ? `${value}${LOCKED_MARK}` : value;
  }
  if (Array.isArray(value)) return value.map((item) => markValue(item, slug, covers, slugs));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, markValue(item, slug, covers, slugs)]));
  }
  return value;
}

/**
 * A copy of a locked project whose own images (not the card covers) carry LOCKED_MARK.
 * With `slugs` (every current project), images left in the folder of the project's earlier slug count as its own too.
 */
export function markLockedMedia(project: Project, slugs?: ReadonlySet<string>): Project {
  const covers = coverFiles(project);
  const { cover, ...rest } = project;
  return { ...(markValue(rest, project.slug, covers, slugs) as Omit<Project, "cover">), cover };
}
