/* ============================================================
   View model of "Medya": what the page hands to the client, and
   the filters kept in the URL (?q=&project=&type=&view=).
   Pure and client-safe: no content or server imports.
   ============================================================ */
import type { ChangeEvent } from "react";
import type { MediaMime } from "@/lib/cms/schema";

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  mime: MediaMime;
  size: number;
  width?: number;
  height?: number;
  /** Project slug, or "" for a site-wide file. */
  project: string;
  /** Project title in the panel language; "" for a site-wide file. */
  projectTitle: string;
  /** ISO 8601. */
  createdAt: string;
  /** Ships with the site (public/work/…): listed, but not replaced or deleted from the panel. */
  isSiteFile: boolean;
  /** Used as a project's cover. */
  isCover: boolean;
  /** Titles of the projects that show the file. */
  usedBy: string[];
}

export interface ProjectOption {
  slug: string;
  title: string;
  /** False for a folder that holds files but is not a project in the panel: it can be filtered by, not uploaded to. */
  isProject: boolean;
}

export const MEDIA_VIEWS = ["grid", "list"] as const;
export type MediaViewMode = (typeof MEDIA_VIEWS)[number];

export const MEDIA_TYPE_FILTERS = ["jpeg", "png", "webp", "svg", "mp4"] as const;
export type MediaTypeFilter = (typeof MEDIA_TYPE_FILTERS)[number];

/** Value of the project filter for files that belong to no project (a slug can never start with "_"). */
export const SITE_WIDE = "_site";

export interface MediaFilters {
  /** Search in the file name. */
  q: string;
  /** "" for every project, SITE_WIDE, or a project slug. */
  project: string;
  /** "" for every type. */
  type: MediaTypeFilter | "";
  view: MediaViewMode;
}

export const DEFAULT_FILTERS: MediaFilters = { q: "", project: "", type: "", view: "grid" };

export const TYPE_LABELS: Record<MediaMime, string> = { "image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WebP", "image/svg+xml": "SVG", "video/mp4": "MP4" };

export const TYPE_FILTER_MIME: Record<MediaTypeFilter, MediaMime> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml", mp4: "video/mp4" };

const MAX_QUERY_LENGTH = 100;
const PROJECT_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

/** Read the filters from the URL; anything unexpected falls back to the default. */
export function parseFilters(params: SearchParams): MediaFilters {
  const project = first(params.project);
  const type = first(params.type);
  const view = first(params.view);
  return {
    q: first(params.q).slice(0, MAX_QUERY_LENGTH),
    project: project === SITE_WIDE || PROJECT_PATTERN.test(project) ? project : DEFAULT_FILTERS.project,
    type: isOneOf(MEDIA_TYPE_FILTERS, type) ? type : DEFAULT_FILTERS.type,
    view: isOneOf(MEDIA_VIEWS, view) ? view : DEFAULT_FILTERS.view,
  };
}

/** "?q=home&project=tovivu", leaving defaults out; "" when every filter is at its default. */
export function filtersToQuery(filters: MediaFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.project) params.set("project", filters.project);
  if (filters.type) params.set("type", filters.type);
  if (filters.view !== DEFAULT_FILTERS.view) params.set("view", filters.view);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function hasActiveFilters(filters: MediaFilters): boolean {
  return Boolean(filters.q.trim() || filters.project || filters.type);
}

function fold(value: string): string {
  return value.toLocaleLowerCase("tr");
}

function matchesProject(item: MediaItem, project: string): boolean {
  if (project === "") return true;
  return project === SITE_WIDE ? item.project === "" : item.project === project;
}

export function filterMedia(items: readonly MediaItem[], filters: MediaFilters): MediaItem[] {
  const query = fold(filters.q.trim());
  const mime = filters.type ? TYPE_FILTER_MIME[filters.type] : null;
  return items.filter((item) => matchesProject(item, filters.project) && (!mime || item.mime === mime) && (!query || fold(item.name).includes(query)));
}

/** "640 × 480", or null when the size is not known (SVG, unreadable header, files that ship with the site). */
export function dimensionsOf(item: MediaItem): string | null {
  return item.width && item.height ? `${item.width} × ${item.height}` : null;
}

/** The files just chosen in a file input. */
export function filesOf(event: ChangeEvent<HTMLInputElement>): File[] {
  const files = Array.from(event.target.files ?? []);
  event.target.value = ""; // choosing the same file again must fire a change
  return files;
}
