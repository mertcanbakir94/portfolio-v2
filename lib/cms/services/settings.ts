/* ============================================================
   "SEO ve ayarlar": the site's identity, search appearance,
   social links and default language, saved as one document.
   ============================================================ */
import { SINGLETON } from "@/lib/cms/content";
import { parseInput } from "@/lib/cms/result";
import { settingsSchema, type SettingsRecord } from "@/lib/cms/schema";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";
import { logActivity } from "./activity";
import { assertVersion } from "./version";

/** How the change is named in "Son değişiklikler". */
export const SETTINGS_ACTIVITY_SUBJECT = "SEO ve ayarlar";

function isSame(a: SettingsRecord, b: SettingsRecord): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Validate and store the settings. Returns them as stored, with their version (`updatedAt`).
 * Saving without a change writes nothing and logs nothing. `expectedUpdatedAt` is the version the
 * editor started from: when the stored settings are newer (saved from another tab), the save is refused.
 */
export async function saveSettings(store: CmsStore, input: unknown, now: Date = new Date(), expectedUpdatedAt?: string): Promise<StoredDoc<SettingsRecord>> {
  const parsed = parseInput(settingsSchema, input);
  const settings: SettingsRecord = { ...parsed, knowsAbout: [...new Set(parsed.knowsAbout)] };
  const current = await store.get<SettingsRecord>("singletons", SINGLETON.settings);
  assertVersion(current, expectedUpdatedAt, "Settings changed since they were opened");
  if (current && isSame(current.data, settings)) return { ...current, data: settings };
  const saved = await store.put("singletons", SINGLETON.settings, settings);
  await logActivity(store, { area: "settings", action: "update", subject: SETTINGS_ACTIVITY_SUBJECT }, now);
  return saved;
}
