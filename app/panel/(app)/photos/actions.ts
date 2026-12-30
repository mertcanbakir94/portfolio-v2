"use server";

import { z } from "zod";
import { assertSession } from "@/lib/cms/auth";
import { CmsError, parseInput, toResult, type ActionResult } from "@/lib/cms/result";
import { MEDIA_MAX_BYTES, photoShotSchema, type PhotoRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { addPhoto, deletePhoto, updatePhoto } from "@/lib/cms/services/photos";
import { versionSchema } from "@/lib/cms/services/version";
import { isSafeDocId } from "@/lib/cms/store/types";

const photoIdSchema = z.string().max(80).refine(isSafeDocId, "invalid");

function readJson(value: FormDataEntryValue | null): unknown {
  if (typeof value !== "string") return {};
  try {
    return JSON.parse(value);
  } catch {
    return {}; // the photo matters more than what is known about it
  }
}

/** Add one photo. The form holds `file`, already scaled down by the browser, and `shot`: when and how it was taken, as JSON, read from the original. */
export async function addPhotoAction(form: FormData): Promise<ActionResult<PhotoRecord>> {
  return toResult(async () => {
    await assertSession();
    const file = form.get("file");
    if (!(file instanceof File)) throw new CmsError("validation", "No file was sent", { file: "required" });
    if (file.size > MEDIA_MAX_BYTES) throw new CmsError("tooLarge");
    const shot = parseInput(photoShotSchema, readJson(form.get("shot")));
    return addPhoto(await cms(), { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()), ...shot });
  });
}

/** `openedAt` is the `updatedAt` the editor last saw; a photo saved elsewhere since then is not overwritten. */
export async function updatePhotoAction(id: unknown, input: unknown, openedAt: unknown): Promise<ActionResult<PhotoRecord>> {
  return toResult(async () => {
    await assertSession();
    return updatePhoto(await cms(), parseInput(photoIdSchema, id), input, new Date(), parseInput(versionSchema, openedAt));
  });
}

export async function deletePhotoAction(id: unknown): Promise<ActionResult<null>> {
  return toResult(async () => {
    await assertSession();
    await deletePhoto(await cms(), parseInput(photoIdSchema, id));
    return null;
  });
}
