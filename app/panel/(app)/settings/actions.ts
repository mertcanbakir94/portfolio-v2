"use server";

import { assertSession } from "@/lib/cms/auth";
import { parseInput, toResult, type ActionResult } from "@/lib/cms/result";
import type { SettingsRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { saveSettings } from "@/lib/cms/services/settings";
import { versionSchema } from "@/lib/cms/services/version";

export interface SavedSettings {
  record: SettingsRecord;
  updatedAt: string;
}

/**
 * Save the whole settings document. Invalid fields come back as `fieldErrors` ("seoTitle.tr" → message key).
 * `openedAt` is the `updatedAt` the editor last saw; settings saved elsewhere since then are not overwritten.
 */
export async function saveSettingsAction(input: unknown, openedAt: unknown): Promise<ActionResult<SavedSettings>> {
  return toResult(async () => {
    await assertSession();
    const saved = await saveSettings(await cms(), input, new Date(), parseInput(versionSchema, openedAt));
    return { record: saved.data, updatedAt: saved.updatedAt };
  });
}
