/* ============================================================
   Optimistic concurrency for panel saves: an editor sends the
   `updatedAt` it started from, and a document that was saved
   elsewhere since then is not overwritten.
   ============================================================ */
import { z } from "zod";
import { CmsError } from "@/lib/cms/result";
import type { StoredDoc } from "@/lib/cms/store/types";

/** A stored `updatedAt` as an action receives it, compared as text (each store writes its own timestamp format). */
export const versionSchema = z.string().min(1).max(64);

/** Refuse the save ("conflict") when `expected` is given and the stored document is not that version. */
export function assertVersion(current: StoredDoc<unknown> | null, expected: string | undefined, message: string): void {
  if (expected === undefined) return;
  if (current?.updatedAt !== expected) throw new CmsError("conflict", message);
}
