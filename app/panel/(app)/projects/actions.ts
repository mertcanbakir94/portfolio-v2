"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { assertSession } from "@/lib/cms/auth";
import { CmsError, parseInput, toResult, type ActionResult } from "@/lib/cms/result";
import type { ProjectRecord, ProjectStatus } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { clearProjectPassword, setProjectPassword } from "@/lib/cms/services/access";
import { createProject, deleteProject, reorderProjects, setProjectStatus, updateProject } from "@/lib/cms/services/projects";
import { versionSchema } from "@/lib/cms/services/version";
import { isSafeDocId } from "@/lib/cms/store/types";
import { SITE_CONTENT_TAG } from "@/lib/site-content/cache-tag";

const idSchema = z.string().refine(isSafeDocId, "invalid");

export interface SavedProject {
  /** The record as stored (trimmed by the schema), so the editor continues from exactly what was saved. */
  record: ProjectRecord;
  updatedAt: string;
}

export async function createProjectAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    const created = await createProject(store, input);
    return { id: created.id };
  });
}

/** `openedAt` is the `updatedAt` the editor last saw; a project that changed since then is not overwritten. */
export async function updateProjectAction(id: unknown, record: unknown, openedAt: unknown): Promise<ActionResult<SavedProject>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    const saved = await updateProject(store, parseInput(idSchema, id), record, new Date(), parseInput(versionSchema, openedAt));
    return { record: saved.data, updatedAt: saved.updatedAt };
  });
}

export async function setProjectStatusAction(id: unknown, status: unknown): Promise<ActionResult<{ status: ProjectStatus }>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    const saved = await setProjectStatus(store, parseInput(idSchema, id), status);
    return { status: saved.data.status };
  });
}

export async function deleteProjectAction(id: unknown): Promise<ActionResult<null>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    await deleteProject(store, parseInput(idSchema, id));
    return null;
  });
}

export async function reorderProjectsAction(ids: unknown): Promise<ActionResult<null>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    await reorderProjects(store, ids);
    return null;
  });
}

/* ---------- password on the case study ---------- */

/** The password as typed. Its length is checked by the service, which names the field in its error. */
function passwordText(value: unknown): string {
  if (typeof value !== "string") throw new CmsError("validation", "Password must be text", { password: "invalid" });
  return value;
}

/** The public site keeps the locks in its cache: empty it so the change shows at once. */
function refreshSite(): void {
  updateTag(SITE_CONTENT_TAG);
  revalidatePath("/", "layout");
}

/**
 * Put a password on a project's case study, or replace the one it has. It applies at once and is not
 * part of "Değişiklikleri yayınla". Only the time of the change comes back: never the password, its hash or its mark.
 */
export async function setProjectPasswordAction(id: unknown, password: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    const lock = await setProjectPassword(store, parseInput(idSchema, id), passwordText(password));
    refreshSite();
    return { updatedAt: lock.updatedAt };
  });
}

/** Remove a project's password, so its case study is open to everyone again. `removed` is false when it had none. */
export async function clearProjectPasswordAction(id: unknown): Promise<ActionResult<{ removed: boolean }>> {
  return toResult(async () => {
    await assertSession();
    const store = await cms();
    const removed = await clearProjectPassword(store, parseInput(idSchema, id));
    refreshSite();
    return { removed };
  });
}
