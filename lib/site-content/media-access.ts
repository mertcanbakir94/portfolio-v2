/* ============================================================
   Who may load a site image. Images of a locked case study go
   only to visitors who unlocked it and to the signed-in owner;
   the work card's cover images and everything else are public.
   Used by app/work/[slug]/[file]/route.ts (images that ship with
   the site) and app/panel/media/file/[...key]/route.ts (uploads).
   ============================================================ */
import "server-only";
import type { Project } from "@/lib/work";
import { getSession } from "@/lib/cms/auth";
import { coverFiles, mediaProject, referencesMedia } from "./protected-media";
import { getGatedContent } from "./server";
import { hasWorkAccess } from "./work-access";

/** public: anyone, cacheable · unlocked: this visitor only, never shared caches · denied: answer 404. */
export type MediaAccess = "public" | "unlocked" | "denied";

/**
 * The locked project a media path belongs to: the one named by its folder, or, for a folder no
 * current project has (the project was renamed after the upload), a locked project that uses it.
 */
function lockedOwner(path: string, projects: readonly Project[], locks: Readonly<Record<string, string>>): string | null {
  const folder = mediaProject(path);
  if (!folder) return null;
  if (projects.some((project) => project.slug === folder)) return Object.hasOwn(locks, folder) ? folder : null;
  if (folder === "site") return null;
  // Also shown by a project anyone may read: public like that project's own images.
  if (projects.some((project) => !Object.hasOwn(locks, project.slug) && referencesMedia(project, path))) return null;
  return projects.find((project) => Object.hasOwn(locks, project.slug) && referencesMedia(project, path))?.slug ?? null;
}

export async function mediaAccess(path: string): Promise<MediaAccess> {
  if (!mediaProject(path)) return "public";
  const { projects, locks } = await getGatedContent();
  const slug = lockedOwner(path, projects, locks);
  if (!slug) return "public";

  const project = projects.find((entry) => entry.slug === slug);
  if (project && coverFiles(project).has(path)) return "public";
  if (await hasWorkAccess(slug, locks[slug])) return "unlocked";
  if (await getSession()) return "unlocked";
  return "denied";
}

const PUBLIC_MAX_AGE_SECONDS = 60 * 60;
const PRIVATE_MAX_AGE_SECONDS = 60 * 60;

/**
 * Cache policy per access. Public images may sit in the CDN for an hour (a project locked later
 * stops being served from it within that hour); unlocked ones stay in the visitor's browser only.
 * Resized copies of a public image (?w=…) stay in the CDN longer: see resizedCacheControl in
 * resize-image.ts. After locking a project that was public, purge the CDN cache in Vercel to drop them.
 */
export function mediaCacheControl(access: Exclude<MediaAccess, "denied">): string {
  return access === "public"
    ? `public, max-age=${PUBLIC_MAX_AGE_SECONDS}, s-maxage=${PUBLIC_MAX_AGE_SECONDS}`
    : `private, max-age=${PRIVATE_MAX_AGE_SECONDS}`;
}
