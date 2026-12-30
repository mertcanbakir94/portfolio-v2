/* ============================================================
   Password locks on case studies. Each project can have its own
   password; visitors must enter it before the case study opens.
   Only a scrypt hash is stored, in a document of its own that is
   never part of a published release. Locks take effect at once:
   they are not drafts and do not wait for "Değişiklikleri yayınla".
   ============================================================ */
import { hashPassword, passwordFingerprint, verifyPassword } from "@/lib/cms/auth/password";
import { getProject } from "@/lib/cms/content";
import { CmsError } from "@/lib/cms/result";
import { PROJECT_PASSWORD_MAX, PROJECT_PASSWORD_MIN, accessSchema, type AccessRecord } from "@/lib/cms/schema";
import type { CmsStore } from "@/lib/cms/store/types";
import { logActivity } from "./activity";

export const ACCESS_ID = "access";

export interface ProjectLockInfo {
  /** Changes whenever the password changes; visitors' unlock grants are tied to it. */
  fingerprint: string;
  updatedAt: string;
}

const EMPTY: AccessRecord = { projects: {} };

export async function getAccess(store: CmsStore): Promise<AccessRecord> {
  const doc = await store.get<AccessRecord>("singletons", ACCESS_ID);
  return doc?.data ?? EMPTY;
}

/** Project id → lock, for every project that has a password. Hashes stay inside this module. */
export async function listProjectLocks(store: CmsStore): Promise<Record<string, ProjectLockInfo>> {
  const access = await getAccess(store);
  return Object.fromEntries(
    Object.entries(access.projects).map(([id, lock]) => [id, { fingerprint: passwordFingerprint(lock.hash), updatedAt: lock.updatedAt }]),
  );
}

function checkPassword(password: string): void {
  if (password.length < PROJECT_PASSWORD_MIN) throw new CmsError("validation", "Password too short", { password: "passwordTooShort" });
  if (password.length > PROJECT_PASSWORD_MAX) throw new CmsError("validation", "Password too long", { password: "passwordTooLong" });
}

/** Put a password on a project, or replace the one it has. */
export async function setProjectPassword(store: CmsStore, id: string, password: string, now: Date = new Date()): Promise<ProjectLockInfo> {
  checkPassword(password);
  const project = await getProject(store, id);
  if (!project) throw new CmsError("notFound", `Project not found: ${id}`);
  const access = await getAccess(store);
  const lock = { hash: hashPassword(password), updatedAt: now.toISOString() };
  await store.put("singletons", ACCESS_ID, accessSchema.parse({ projects: { ...access.projects, [id]: lock } }));
  await logActivity(store, { area: "project", action: "lock", subject: project.data.title.tr || project.data.title.en }, now);
  return { fingerprint: passwordFingerprint(lock.hash), updatedAt: lock.updatedAt };
}

/** Remove a project's password. Does nothing when it has none. Returns whether a lock was removed. */
export async function clearProjectPassword(store: CmsStore, id: string, now: Date = new Date()): Promise<boolean> {
  const access = await getAccess(store);
  if (!Object.hasOwn(access.projects, id)) return false;
  const { [id]: _removed, ...rest } = access.projects;
  await store.put("singletons", ACCESS_ID, accessSchema.parse({ projects: rest }));
  const project = await getProject(store, id);
  if (project) await logActivity(store, { area: "project", action: "unlock", subject: project.data.title.tr || project.data.title.en }, now);
  return true;
}

/**
 * Drop the locks of projects that no longer exist. Called when a release is published: until then a
 * deleted project is still on the site, so its lock has to stay. Returns the ids whose lock was removed.
 */
export async function pruneProjectLocks(store: CmsStore, existingIds: readonly string[]): Promise<string[]> {
  const access = await getAccess(store);
  const keep = new Set(existingIds);
  const stale = Object.keys(access.projects).filter((id) => !keep.has(id));
  if (stale.length === 0) return [];
  const projects = Object.fromEntries(Object.entries(access.projects).filter(([id]) => keep.has(id)));
  await store.put("singletons", ACCESS_ID, accessSchema.parse({ projects }));
  return stale;
}

export type PasswordCheck = { ok: true; fingerprint: string } | { ok: false };

/** Check a visitor's password for a project. A project without a lock never matches. */
export async function verifyProjectPassword(store: CmsStore, id: string, password: string): Promise<PasswordCheck> {
  const access = await getAccess(store);
  const lock = Object.hasOwn(access.projects, id) ? access.projects[id] : undefined;
  if (!lock || password.length > PROJECT_PASSWORD_MAX) return { ok: false };
  const matches = await verifyPassword(password, lock.hash);
  return matches ? { ok: true, fingerprint: passwordFingerprint(lock.hash) } : { ok: false };
}
