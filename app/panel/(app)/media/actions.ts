"use server";

import { assertSession } from "@/lib/cms/auth";
import { CmsError, toResult, type ActionResult } from "@/lib/cms/result";
import { MEDIA_MAX_BYTES, type MediaRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { deleteMedia, replaceMedia, uploadMedia, type ReplaceInput } from "@/lib/cms/services/media";
import { isSafeDocId, type StoredDoc } from "@/lib/cms/store/types";

/** Upper bound of one delete request; the library itself is far smaller. */
const MAX_DELETE_IDS = 500;

export interface MediaOutcome {
  id: string;
  name: string;
  url: string;
  width?: number;
  height?: number;
}

function outcomeOf({ id, data }: StoredDoc<MediaRecord>): MediaOutcome {
  return { id, name: data.name, url: data.url, ...(data.width && data.height ? { width: data.width, height: data.height } : {}) };
}

/** The uploaded file of a form: checked for presence and size before a single byte is read. */
async function fileOf(form: FormData): Promise<ReplaceInput> {
  const file = form.get("file");
  if (!(file instanceof File)) throw new CmsError("validation", "No file was sent", { file: "required" });
  if (file.size > MEDIA_MAX_BYTES) throw new CmsError("tooLarge");
  return { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
}

/** Upload one image or clip. The form holds `file` and `project` (a project slug, or "" for a site-wide file). */
export async function uploadMediaAction(form: FormData): Promise<ActionResult<MediaOutcome>> {
  return toResult(async () => {
    await assertSession();
    const project = form.get("project");
    if (typeof project !== "string") throw new CmsError("validation", "No project was sent", { project: "invalid" });
    const store = await cms();
    const doc = await uploadMedia(store, { ...(await fileOf(form)), project });
    return outcomeOf(doc);
  });
}

/** Swap the file behind an upload. The form holds `file`. */
export async function replaceMediaAction(id: unknown, form: FormData): Promise<ActionResult<MediaOutcome>> {
  return toResult(async () => {
    await assertSession();
    if (typeof id !== "string" || !isSafeDocId(id)) throw new CmsError("validation", "Invalid media id");
    const store = await cms();
    const doc = await replaceMedia(store, id, await fileOf(form));
    return outcomeOf(doc);
  });
}

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.length <= MAX_DELETE_IDS && value.every((id) => typeof id === "string" && isSafeDocId(id));
}

/** Delete uploads. Refused as a whole ("conflict") when a file ships with the site or a project still uses it. */
export async function deleteMediaAction(ids: unknown): Promise<ActionResult<{ deleted: number }>> {
  return toResult(async () => {
    await assertSession();
    if (!isIdList(ids)) throw new CmsError("validation", "Invalid media ids");
    const store = await cms();
    const deleted = await deleteMedia(store, ids);
    return { deleted: deleted.length };
  });
}
