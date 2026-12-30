/* ============================================================
   Publishing: edits are drafts until "Değişiklikleri yayınla"
   copies the current content into a release, which is what the
   public site reads (lib/site-content/server.ts).
   ============================================================ */
import { CURRENT_RELEASE_ID, getCurrentRelease, getHome, getSettings, listPhotos, listProjects, listRoles } from "@/lib/cms/content";
import { releaseSchema, type ActivityRecord, type ReleaseRecord } from "@/lib/cms/schema";
import type { CmsStore } from "@/lib/cms/store/types";
import { pruneProjectLocks } from "./access";
import { listActivity, logActivity } from "./activity";
import { pruneRetiredFiles } from "./media";

export { CURRENT_RELEASE_ID };

/** Whether the public site reads the published release (lib/site-content/server.ts). */
export const SITE_READS_RELEASE = true;

export interface PublishState {
  /** Edits made since the last release (all edits when nothing was published yet). */
  pendingChanges: number;
  /** ISO time of the last release, or null. */
  lastPublishedAt: string | null;
  /** The unpublished edits themselves, newest first (at most PENDING_LIST_MAX), for "what will go live". */
  pending: ActivityRecord[];
}

/** Longest list of unpublished edits handed to the panel; the count above stays exact. */
export const PENDING_LIST_MAX = 50;

/**
 * Whether a logged change waits for the next publish. Uploading or deleting a file and setting a
 * project password act at once; a replaced file re-points the draft projects, so it waits.
 */
export function waitsForPublish(entry: ActivityRecord): boolean {
  if (entry.area === "release") return false;
  if (entry.area === "media") return entry.action === "replace";
  return entry.action !== "lock" && entry.action !== "unlock";
}

export async function getPublishState(store: CmsStore): Promise<PublishState> {
  const [release, activity] = await Promise.all([getCurrentRelease(store), listActivity(store)]);
  const lastPublishedAt = release?.data.publishedAt ?? null;
  const edits = activity.map((doc) => doc.data).filter(waitsForPublish);
  const unpublished = lastPublishedAt ? edits.filter((entry) => entry.at > lastPublishedAt) : edits;
  return { pendingChanges: unpublished.length, lastPublishedAt, pending: unpublished.slice(0, PENDING_LIST_MAX) };
}

/** Snapshot the current content as the live release. */
export async function publish(store: CmsStore, now: Date = new Date()): Promise<ReleaseRecord> {
  const [state, projects, roles, home, settings, photos] = await Promise.all([
    getPublishState(store),
    listProjects(store),
    listRoles(store),
    getHome(store),
    getSettings(store),
    listPhotos(store),
  ]);
  const release = releaseSchema.parse({
    publishedAt: now.toISOString(),
    changeCount: state.pendingChanges,
    snapshot: {
      // `id` is the panel document id: project locks are stored per id, and the slug may change.
      projects: projects.filter((doc) => doc.data.status === "published").map((doc) => ({ ...doc.data, id: doc.id })),
      roles: roles.map((doc) => doc.data),
      home,
      settings,
      photos: photos.filter((photo) => !photo.hidden),
    },
  });
  await store.put("releases", CURRENT_RELEASE_ID, release);
  // Deleted projects have now left the site; their locks are no longer needed.
  await pruneProjectLocks(store, projects.map((doc) => doc.id));
  // Replaced or deleted files the site no longer shows can go now.
  await pruneRetiredFiles(store, release.snapshot);
  await logActivity(store, { area: "release", action: "publish", subject: String(state.pendingChanges) }, now);
  return release;
}
