/* ============================================================
   Change log: what was edited and when. Feeds "Son değişiklikler"
   and the count of unpublished changes.
   ============================================================ */
import { randomBytes } from "node:crypto";
import { activitySchema, type ActivityRecord } from "@/lib/cms/schema";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";

const MAX_ENTRIES = 200;

export type ActivityInput = Omit<ActivityRecord, "at">;

function entryId(at: Date): string {
  return `${at.getTime().toString(36)}-${randomBytes(4).toString("hex")}`;
}

/** Record a change (newest first) and drop entries beyond the cap. */
export async function logActivity(store: CmsStore, input: ActivityInput, now: Date = new Date()): Promise<ActivityRecord> {
  const record = activitySchema.parse({ ...input, at: now.toISOString() });
  await store.put("activity", entryId(now), record, 0);
  const all = await store.list<ActivityRecord>("activity");
  await Promise.all(all.slice(MAX_ENTRIES).map((doc) => store.remove("activity", doc.id)));
  return record;
}

export async function listActivity(store: CmsStore, limit = MAX_ENTRIES): Promise<StoredDoc<ActivityRecord>[]> {
  const all = await store.list<ActivityRecord>("activity");
  return all.slice(0, limit);
}
