/* ============================================================
   Projects: create, save, publish / archive, delete and reorder,
   plus the query behind the project list (filters, search, pages).
   Every write is validated with the schema first and recorded in
   the change log. Inputs are never changed in place.
   ============================================================ */
import { z } from "zod";
import { listProjects } from "@/lib/cms/content";
import { SEARCH_MAX_LENGTH } from "@/lib/cms/projects-editor";
import { CmsError, parseInput } from "@/lib/cms/result";
import {
  INDUSTRY_IDS,
  PROJECT_STATUSES,
  newProjectSchema,
  projectSchema,
  type ActivityRecord,
  type CmsLocale,
  type Localized,
  type ProjectRecord,
  type ProjectStatus,
} from "@/lib/cms/schema";
import type { CmsStore, StoredDoc } from "@/lib/cms/store/types";
import { analyzeTranslations } from "@/lib/cms/translation";
import { clearProjectPassword } from "./access";
import { logActivity } from "./activity";
import { assertVersion } from "./version";

export const PROJECTS_PER_PAGE = 10;

/** Cover of a project that has no image yet: a grey field with dark text, drawn in code. */
export const NEUTRAL_COVER = { field: "#EBEBEB", ink: "#171717", motif: "orbit" } as const;

/** What the change log calls a change of order (the panel's main language is Turkish). */
const REORDER_SUBJECT = "Projeler";
const SUBJECT_MAX_LENGTH = 200;
const MAX_PROJECTS = 500;

const statusSchema = z.enum(PROJECT_STATUSES);
const orderSchema = z.array(z.string().min(1).max(80)).max(MAX_PROJECTS);

export type ProjectIndustry = (typeof INDUSTRY_IDS)[number];

function emptyText(): Localized {
  return { en: "", tr: "" };
}

function subjectOf(record: ProjectRecord): string {
  return (record.title.tr || record.title.en).slice(0, SUBJECT_MAX_LENGTH);
}

/** A slug is taken when another project uses it as its slug or as its id. */
function assertSlugFree(docs: readonly StoredDoc<ProjectRecord>[], slug: string, ownId?: string): void {
  const taken = docs.some((doc) => doc.id !== ownId && (doc.id === slug || doc.data.slug === slug));
  if (taken) throw new CmsError("conflict", `Slug already in use: ${slug}`, { slug: "slugTaken" });
}

async function requireProject(store: CmsStore, id: string): Promise<{ doc: StoredDoc<ProjectRecord>; docs: StoredDoc<ProjectRecord>[] }> {
  const docs = await listProjects(store);
  const doc = docs.find((entry) => entry.id === id);
  if (!doc) throw new CmsError("notFound", `Unknown project: ${id}`);
  return { doc, docs };
}

function statusAction(from: ProjectStatus, to: ProjectStatus): ActivityRecord["action"] {
  if (from === to) return "update";
  return to === "archived" ? "archive" : "restore";
}

/* ---------- writes ---------- */

/** Add a project from "Proje ekle". It starts in the archive, so it is not on the site until the owner publishes it. */
export async function createProject(store: CmsStore, input: unknown, now: Date = new Date()): Promise<StoredDoc<ProjectRecord>> {
  const fields = parseInput(newProjectSchema, input);
  assertSlugFree(await listProjects(store), fields.slug);
  // A lock left behind by a deleted project with the same id must not pass to the new one.
  await clearProjectPassword(store, fields.slug, now);
  const record = parseInput(projectSchema, {
    slug: fields.slug,
    status: "archived",
    title: fields.title,
    company: fields.company,
    industry: fields.industry,
    platforms: { en: [], tr: [] },
    role: emptyText(),
    summary: emptyText(),
    seo: { title: emptyText(), description: emptyText() },
    glance: { challenge: emptyText(), approach: emptyText(), outcome: emptyText() },
    sections: [],
    tags: { en: [], tr: [] },
    cover: { ...NEUTRAL_COVER },
  });
  const created = await store.put<ProjectRecord>("projects", fields.slug, record);
  await logActivity(store, { area: "project", action: "create", subject: subjectOf(record) }, now);
  return created;
}

/**
 * Save a whole project. The id stays; the slug may change as long as no other project uses it.
 * `expectedUpdatedAt` is the version the editor started from: when the stored project is newer
 * (saved from another tab, archived from the list), the save is refused instead of overwriting it.
 */
export async function updateProject(
  store: CmsStore,
  id: string,
  input: unknown,
  now: Date = new Date(),
  expectedUpdatedAt?: string,
): Promise<StoredDoc<ProjectRecord>> {
  const { doc, docs } = await requireProject(store, id);
  assertVersion(doc, expectedUpdatedAt, `Project changed since it was opened: ${id}`);
  const record = parseInput(projectSchema, input);
  assertSlugFree(docs, record.slug, id);
  const saved = await store.put<ProjectRecord>("projects", id, record);
  await logActivity(store, { area: "project", action: statusAction(doc.data.status, record.status), subject: subjectOf(record) }, now);
  return saved;
}

/** Publish or archive a project. Setting the status it already has does nothing. */
export async function setProjectStatus(store: CmsStore, id: string, input: unknown, now: Date = new Date()): Promise<StoredDoc<ProjectRecord>> {
  const status = parseInput(statusSchema, input);
  const { doc } = await requireProject(store, id);
  if (doc.data.status === status) return doc;
  const saved = await store.put<ProjectRecord>("projects", id, { ...doc.data, status });
  await logActivity(store, { area: "project", action: statusAction(doc.data.status, status), subject: subjectOf(doc.data) }, now);
  return saved;
}

/**
 * Delete a project. Its password lock stays until the next publish (the project is still on the
 * live site until then); publish() removes the locks of projects that are gone.
 */
export async function deleteProject(store: CmsStore, id: string, now: Date = new Date()): Promise<void> {
  const { doc } = await requireProject(store, id);
  // The lock is left in place on purpose: the project stays on the site until the next publish,
  // and must stay locked until then. publish() removes the locks of projects that are gone.
  await store.remove("projects", id);
  await logActivity(store, { area: "project", action: "delete", subject: subjectOf(doc.data) }, now);
}

/** Set the order of the project list: `input` names every project once, first to last. */
export async function reorderProjects(store: CmsStore, input: unknown, now: Date = new Date()): Promise<void> {
  const ids = parseInput(orderSchema, input);
  await store.reorder("projects", ids);
  await logActivity(store, { area: "project", action: "reorder", subject: REORDER_SUBJECT }, now);
}

/* ---------- the project list ---------- */

export interface ProjectQuery {
  status: "all" | ProjectStatus;
  /** Search on the name (either language) or the slug. */
  q: string;
  industry: "all" | ProjectIndustry;
  /** 1-based. */
  page: number;
}

export interface ProjectRow {
  id: string;
  slug: string;
  title: Localized;
  industry: ProjectIndustry;
  status: ProjectStatus;
  updatedAt: string;
  cover: { field: string; ink: string; src?: string };
  /** Whether no field is left empty in that language. */
  complete: Record<CmsLocale, boolean>;
  /** The first published project: it gets the wide card on the home page. */
  featured: boolean;
}

export interface ProjectPage {
  rows: ProjectRow[];
  /** Projects that match the filters. */
  total: number;
  /** Projects in all. */
  totalAll: number;
  page: number;
  pageCount: number;
  /** 1-based range shown on this page; both 0 when nothing matches. */
  from: number;
  to: number;
  isFiltered: boolean;
  /** Every project id in order, for reordering. */
  allIds: string[];
}

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function oneOf<T extends string>(value: string, allowed: readonly T[]): T | "all" {
  return (allowed as readonly string[]).includes(value) ? (value as T) : "all";
}

/** Read the list filters from the URL; anything unknown falls back to "show everything". */
export function parseProjectQuery(params: SearchParams): ProjectQuery {
  const page = Number.parseInt(firstValue(params.page), 10);
  return {
    status: oneOf(firstValue(params.status), PROJECT_STATUSES),
    q: firstValue(params.q).trim().slice(0, SEARCH_MAX_LENGTH),
    industry: oneOf(firstValue(params.industry), INDUSTRY_IDS),
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** Lowercase without accents, so "ŞİPŞAK" finds "Şipşak". */
function normalise(value: string): string {
  return value.toLocaleLowerCase("tr").normalize("NFKD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
}

function toRow(doc: StoredDoc<ProjectRecord>, featuredId: string | undefined): ProjectRow {
  const { data } = doc;
  const gaps = analyzeTranslations(data).gaps;
  return {
    id: doc.id,
    slug: data.slug,
    title: data.title,
    industry: data.industry,
    status: data.status,
    updatedAt: doc.updatedAt,
    cover: { field: data.cover.field, ink: data.cover.ink, ...(data.cover.src ? { src: data.cover.src } : {}) },
    complete: { en: !gaps.some((gap) => gap.missing === "en"), tr: !gaps.some((gap) => gap.missing === "tr") },
    featured: doc.id === featuredId,
  };
}

function matches(doc: StoredDoc<ProjectRecord>, query: ProjectQuery, needle: string): boolean {
  const { data } = doc;
  if (query.status !== "all" && data.status !== query.status) return false;
  if (query.industry !== "all" && data.industry !== query.industry) return false;
  return needle === "" || normalise(`${data.title.en} ${data.title.tr} ${data.slug}`).includes(needle);
}

/** One page of the project list for the given filters. */
export function queryProjects(docs: readonly StoredDoc<ProjectRecord>[], query: ProjectQuery): ProjectPage {
  const needle = normalise(query.q);
  const featuredId = docs.find((doc) => doc.data.status === "published")?.id;
  const matching = docs.filter((doc) => matches(doc, query, needle));
  const pageCount = Math.max(1, Math.ceil(matching.length / PROJECTS_PER_PAGE));
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * PROJECTS_PER_PAGE;
  const rows = matching.slice(start, start + PROJECTS_PER_PAGE).map((doc) => toRow(doc, featuredId));
  return {
    rows,
    total: matching.length,
    totalAll: docs.length,
    page,
    pageCount,
    from: rows.length === 0 ? 0 : start + 1,
    to: start + rows.length,
    isFiltered: query.status !== "all" || query.industry !== "all" || needle !== "",
    allIds: docs.map((doc) => doc.id),
  };
}
