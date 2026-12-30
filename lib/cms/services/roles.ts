/* ============================================================
   "Deneyim": the roles shown in the experience section. The order
   of the collection is the order on the site; a new role goes
   first (the most recent job). Every change is logged.
   ============================================================ */
import { z } from "zod";
import { listRoles } from "@/lib/cms/content";
import { CmsError, parseInput } from "@/lib/cms/result";
import { roleSchema, type RoleRecord } from "@/lib/cms/schema";
import { slugify } from "@/lib/cms/seed";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";
import { logActivity } from "./activity";
import { assertVersion } from "./version";

/** Most project chips a role holds: the same number as in roleSchema. */
export const MAX_SELECTED_PROJECTS = 24;

const MAX_ID_LENGTH = 80;
const MAX_ROLES = 200;
/** Id for a company name without letters or digits. */
const FALLBACK_ID = "role";
/** What a reorder is logged as: the list itself, in the panel's main language. */
const LIST_SUBJECT = "Deneyim";

const orderSchema = z.array(z.string().min(1).max(MAX_ID_LENGTH)).max(MAX_ROLES);

/** An id from the company name: "KAR Design" → "kar-design", then "kar-design-2" when taken. */
function uniqueId(company: string, taken: ReadonlySet<string>): string {
  const base = slugify(company) || FALLBACK_ID;
  if (!taken.has(base)) return base;
  for (let n = 2; n <= taken.size + 2; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, MAX_ID_LENGTH - suffix.length)}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  throw new CmsError("conflict", `No free id for ${base}`);
}

/** The role with only the links of projects it still lists, so a removed chip leaves no link behind. */
function withListedLinks(role: RoleRecord): RoleRecord {
  if (!role.links) return role;
  return { ...role, links: Object.fromEntries(Object.entries(role.links).filter(([key, href]) => role.selected.includes(key) && href !== "")) };
}

function sameLinks(a: RoleRecord["links"], b: RoleRecord["links"]): boolean {
  if (a === undefined || b === undefined) return a === b;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

function sameRole(a: RoleRecord, b: RoleRecord): boolean {
  return (
    a.title.en === b.title.en &&
    a.title.tr === b.title.tr &&
    a.company === b.company &&
    a.start === b.start &&
    a.end === b.end &&
    a.summary.en === b.summary.en &&
    a.summary.tr === b.summary.tr &&
    a.selected.length === b.selected.length &&
    a.selected.every((name, index) => name === b.selected[index]) &&
    sameLinks(a.links, b.links)
  );
}

async function existingRole(store: CmsStore, id: string): Promise<StoredDoc<RoleRecord>> {
  const doc = await store.get<RoleRecord>("roles", id);
  if (!doc) throw new CmsError("notFound", `Missing role: ${id}`);
  return doc;
}

/** Add a role at the top of the list. */
export async function createRole(store: CmsStore, input: unknown, now: Date = new Date()): Promise<StoredDoc<RoleRecord>> {
  const role = withListedLinks(parseInput(roleSchema, input));
  const taken = new Set((await listRoles(store)).map((doc) => doc.id));
  const created = await store.put<RoleRecord>("roles", uniqueId(role.company, taken), role, 0);
  await logActivity(store, { area: "role", action: "create", subject: role.company }, now);
  return created;
}

/**
 * Replace a role's content; its id and place in the list stay. An unchanged role is not logged.
 * `expectedUpdatedAt` is the version the editor started from: when the stored role is newer
 * (saved from another tab), the save is refused instead of overwriting it.
 */
export async function updateRole(store: CmsStore, id: string, input: unknown, now: Date = new Date(), expectedUpdatedAt?: string): Promise<StoredDoc<RoleRecord>> {
  const existing = await existingRole(store, id);
  assertVersion(existing, expectedUpdatedAt, `Role changed since it was opened: ${id}`);
  const role = withListedLinks(parseInput(roleSchema, input));
  if (sameRole(existing.data, role)) return existing;
  const updated = await store.put<RoleRecord>("roles", id, role);
  await logActivity(store, { area: "role", action: "update", subject: role.company }, now);
  return updated;
}

export async function deleteRole(store: CmsStore, id: string, now: Date = new Date()): Promise<void> {
  const existing = await existingRole(store, id);
  await store.remove("roles", id);
  await logActivity(store, { area: "role", action: "delete", subject: existing.data.company }, now);
}

/** Set the order of the roles: `input` lists every role id, first to last. Returns the roles in their new order. */
export async function reorderRoles(store: CmsStore, input: unknown, now: Date = new Date()): Promise<StoredDoc<RoleRecord>[]> {
  const ids = parseInput(orderSchema, input);
  const current = await listRoles(store);
  const isSameOrder = ids.length === current.length && current.every((doc, index) => doc.id === ids[index]);
  if (isSameOrder) return current;
  await store.reorder("roles", ids);
  await logActivity(store, { area: "role", action: "reorder", subject: LIST_SUBJECT }, now);
  return listRoles(store);
}
