/* ============================================================
   Typed access to the panel's content on top of the store, plus
   the first-run seed. Functions take the store, so they run the
   same against local files, Supabase or a test folder.
   Documents are validated when they are written (see the
   services); reads trust what the panel itself stored.
   ============================================================ */
import { CmsError } from "@/lib/cms/result";
import { withNewSections } from "@/lib/cms/home-copy";
import type { HomeRecord, MediaRecord, PhotoGear, PhotoRecord, PhotosRecord, ProjectRecord, ReleaseRecord, RoleRecord, SettingsRecord } from "@/lib/cms/schema";
import type { SeedContent } from "@/lib/cms/seed";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";
import { NO_GEAR } from "@/lib/photos";

export const SINGLETON = { home: "home", settings: "settings", seed: "seed", retiredFiles: "retired-files", photos: "photos" } as const;

/** The one release the public site reads. */
export const CURRENT_RELEASE_ID = "current";

interface SeedMark {
  seededAt: string;
}

/** Whether the store already holds content. */
export async function isSeeded(store: CmsStore): Promise<boolean> {
  return (await store.get<SeedMark>("singletons", SINGLETON.seed)) !== null;
}

/** Fill an empty store with the site's current content. Does nothing when content exists. */
export async function ensureSeeded(store: CmsStore, loadSeed: () => Promise<SeedContent>, now: Date = new Date()): Promise<boolean> {
  if (await isSeeded(store)) return false;
  const seed = await loadSeed();
  for (const project of seed.projects) await store.put("projects", project.id, project.data);
  for (const role of seed.roles) await store.put("roles", role.id, role.data);
  for (const item of seed.media) await store.put("media", item.id, item.data);
  await store.put("singletons", SINGLETON.home, seed.home);
  await store.put("singletons", SINGLETON.settings, seed.settings);
  await store.put<SeedMark>("singletons", SINGLETON.seed, { seededAt: now.toISOString() });
  return true;
}

export function listProjects(store: CmsStore): Promise<StoredDoc<ProjectRecord>[]> {
  return store.list<ProjectRecord>("projects");
}

export function getProject(store: CmsStore, id: string): Promise<StoredDoc<ProjectRecord> | null> {
  return store.get<ProjectRecord>("projects", id);
}

export function listRoles(store: CmsStore): Promise<StoredDoc<RoleRecord>[]> {
  return store.list<RoleRecord>("roles");
}

export function listMedia(store: CmsStore): Promise<StoredDoc<MediaRecord>[]> {
  return store.list<MediaRecord>("media");
}

/** A stored photo in today's shape: older ones have no `gear`, or still hold an `alt` text, which the panel no longer keeps. */
export function currentPhoto(stored: PhotoRecord): PhotoRecord {
  const { alt: _alt, gear, ...photo } = stored as Omit<PhotoRecord, "gear"> & { gear?: PhotoGear; alt?: unknown };
  return { ...photo, gear: { ...NO_GEAR, ...gear } };
}

/** The photographs, newest first. None until the first one is added in the panel. */
export async function listPhotos(store: CmsStore): Promise<PhotoRecord[]> {
  const photos = (await store.get<PhotosRecord>("singletons", SINGLETON.photos))?.data.photos ?? [];
  return photos.map(currentPhoto);
}

async function singletonDoc<T>(store: CmsStore, id: string): Promise<StoredDoc<T>> {
  const doc = await store.get<T>("singletons", id);
  if (!doc) throw new CmsError("notFound", `Missing content: ${id}`);
  return doc;
}

export async function getHome(store: CmsStore): Promise<HomeRecord> {
  return (await getHomeDoc(store)).data;
}

/** The home page document with its version (`updatedAt`), for the panel editor. */
export async function getHomeDoc(store: CmsStore): Promise<StoredDoc<HomeRecord>> {
  const doc = await singletonDoc<HomeRecord>(store, SINGLETON.home);
  return { ...doc, data: withNewSections(doc.data) };
}

export async function getSettings(store: CmsStore): Promise<SettingsRecord> {
  return (await getSettingsDoc(store)).data;
}

/** The settings document with its version (`updatedAt`), for the panel editor. */
export function getSettingsDoc(store: CmsStore): Promise<StoredDoc<SettingsRecord>> {
  return singletonDoc<SettingsRecord>(store, SINGLETON.settings);
}

/** What the public site shows right now, or null while nothing has been published. */
export function getCurrentRelease(store: CmsStore): Promise<StoredDoc<ReleaseRecord> | null> {
  return store.get<ReleaseRecord>("releases", CURRENT_RELEASE_ID);
}
