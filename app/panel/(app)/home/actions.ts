"use server";

import { assertSession } from "@/lib/cms/auth";
import { parseInput, toResult, type ActionResult } from "@/lib/cms/result";
import type { HomeRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { saveHome } from "@/lib/cms/services/home";
import { versionSchema } from "@/lib/cms/services/version";

export interface SavedHome {
  record: HomeRecord;
  updatedAt: string;
}

/**
 * Save the whole home page document. Also used by "Geri al", which sends the previous version.
 * `openedAt` is the `updatedAt` the editor last saw; a document saved elsewhere since then is not overwritten.
 */
export async function saveHomeAction(input: unknown, openedAt: unknown): Promise<ActionResult<SavedHome>> {
  return toResult(async () => {
    await assertSession();
    const saved = await saveHome(await cms(), input, new Date(), parseInput(versionSchema, openedAt));
    return { record: saved.data, updatedAt: saved.updatedAt };
  });
}
