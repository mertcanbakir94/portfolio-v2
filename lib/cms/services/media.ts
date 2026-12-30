/* ============================================================
   Media library: upload, replace and delete images and short clips.
   Uploads are untrusted. The type comes from the bytes themselves
   (never from the file name or the browser), the size is capped
   before anything else is read, and storage keys are built only
   from the slugified name and a hash of the content.
   ============================================================ */
import { createHash } from "node:crypto";
import { CLIP_MAX_BYTES, CLIP_MIME } from "@/lib/clip-limits";
import { SINGLETON, getCurrentRelease, listMedia, listPhotos, listProjects } from "@/lib/cms/content";
import { CmsError } from "@/lib/cms/result";
import {
  MEDIA_MAX_BYTES,
  mediaSchema,
  projectSchema,
  retiredFilesSchema,
  type Localized,
  type MediaMime,
  type MediaRecord,
  type ProjectRecord,
  type RetiredFile,
  type RetiredFilesRecord,
} from "@/lib/cms/schema";
import { slugify } from "@/lib/cms/seed";
import { isSafeFileKey, type CmsStore, type StoredDoc } from "@/lib/cms/store/types";
import { photoCopyKeys } from "@/lib/image-sizes";
import { logActivity } from "./activity";
import { mp4Info } from "./mp4";

/* ---------- type and size detection ---------- */

export interface DetectedMedia {
  mime: MediaMime;
  /** File extension that matches the content, without the dot. */
  extension: string;
  width?: number;
  height?: number;
}

interface Size {
  width: number;
  height: number;
}

const EXTENSIONS: Record<MediaMime, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg", "video/mp4": "mp4" };
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** How much of a text file is read to decide whether it is an SVG. */
const SVG_SNIFF_BYTES = 16 * 1024;
const FOURTEEN_BITS = 0x3fff;
/** JPEG markers C0–CF describe the frame (and hold its size), except these three. */
const JPEG_NON_FRAME_MARKERS: readonly number[] = [0xc4, 0xc8, 0xcc];

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return bytes.byteLength >= signature.length && signature.every((byte, index) => bytes[index] === byte);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function dataView(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function sizeOf(width: number, height: number): Size | null {
  return width > 0 && height > 0 ? { width, height } : null;
}

/** PNG: the IHDR chunk comes first and starts with width and height (big-endian). */
function pngSize(bytes: Uint8Array): Size | null {
  if (bytes.byteLength < 24 || ascii(bytes, 12, 4) !== "IHDR") return null;
  const data = dataView(bytes);
  return sizeOf(data.getUint32(16), data.getUint32(20));
}

function isJpegFrameMarker(marker: number): boolean {
  return marker >= 0xc0 && marker <= 0xcf && !JPEG_NON_FRAME_MARKERS.includes(marker);
}

function isJpegStandaloneMarker(marker: number): boolean {
  return marker === 0x01 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7);
}

/** JPEG: walk the segments until the start-of-frame marker, which holds height and width. */
function jpegSize(bytes: Uint8Array): Size | null {
  const data = dataView(bytes);
  let offset = 2;
  while (offset + 4 <= bytes.byteLength) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset += 1; // fill byte before a marker
      continue;
    }
    if (isJpegStandaloneMarker(marker)) {
      offset += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null; // end of image, or image data before any frame header
    if (isJpegFrameMarker(marker)) {
      if (offset + 9 > bytes.byteLength) return null;
      return sizeOf(data.getUint16(offset + 7), data.getUint16(offset + 5));
    }
    const length = data.getUint16(offset + 2);
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

function isWebp(bytes: Uint8Array): boolean {
  return bytes.byteLength >= 16 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP";
}

function uint24(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

/** WebP: the first chunk is VP8X (extended), VP8L (lossless) or "VP8 " (lossy); each stores the size differently. */
function webpSize(bytes: Uint8Array): Size | null {
  const data = dataView(bytes);
  const chunk = ascii(bytes, 12, 4);
  if (chunk === "VP8X" && bytes.byteLength >= 30) return sizeOf(uint24(bytes, 24) + 1, uint24(bytes, 27) + 1);
  if (chunk === "VP8L" && bytes.byteLength >= 25 && bytes[20] === 0x2f) {
    const bits = data.getUint32(21, true);
    return sizeOf((bits & FOURTEEN_BITS) + 1, ((bits >>> 14) & FOURTEEN_BITS) + 1);
  }
  if (chunk === "VP8 " && bytes.byteLength >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
    return sizeOf(data.getUint16(26, true) & FOURTEEN_BITS, data.getUint16(28, true) & FOURTEEN_BITS);
  }
  return null;
}

/** Index just past `closer`, searching from `from`; -1 when the construct never closes. */
function endOf(text: string, closer: string, from: number): number {
  const at = text.indexOf(closer, from);
  return at < 0 ? -1 : at + closer.length;
}

/** Skip one XML prolog, comment or doctype at `at`; returns the index after it, `at` when none starts here, -1 when it is unclosed. */
function skipXmlPreamble(text: string, at: number): number {
  if (text.startsWith("<?xml", at)) return endOf(text, "?>", at);
  if (text.startsWith("<!--", at)) return endOf(text, "-->", at + 4);
  if (!text.startsWith("<!DOCTYPE", at)) return at;
  const close = text.indexOf(">", at);
  const subset = text.indexOf("[", at);
  if (subset >= 0 && subset < close) return endOf(text, "]>", subset);
  return close < 0 ? -1 : close + 1;
}

/** SVG: text whose root element is <svg>, after an optional XML prolog, comments and doctype. */
function looksLikeSvg(bytes: Uint8Array): boolean {
  const head = bytes.subarray(0, SVG_SNIFF_BYTES);
  if (head.includes(0)) return false; // binary content
  const text = new TextDecoder("utf-8").decode(head);
  let at = 0;
  for (;;) {
    while (at < text.length && /\s/.test(text[at])) at += 1;
    const next = skipXmlPreamble(text, at);
    if (next < 0) return false;
    if (next === at) break;
    at = next;
  }
  return /^<svg[\s>/]/.test(text.slice(at, at + 5));
}

function detected(mime: MediaMime, size: Size | null = null): DetectedMedia {
  return size ? { mime, extension: EXTENSIONS[mime], ...size } : { mime, extension: EXTENSIONS[mime] };
}

/** The image type, or MP4, the bytes really hold, with pixel size where the header gives it; null for anything else. */
export function detectMedia(bytes: Uint8Array): DetectedMedia | null {
  if (startsWith(bytes, JPEG_SIGNATURE)) return detected("image/jpeg", jpegSize(bytes));
  if (startsWith(bytes, PNG_SIGNATURE)) return detected("image/png", pngSize(bytes));
  if (isWebp(bytes)) return detected("image/webp", webpSize(bytes));
  const clip = mp4Info(bytes);
  if (clip) return detected(CLIP_MIME, sizeOf(clip.width, clip.height));
  if (looksLikeSvg(bytes)) return detected("image/svg+xml");
  return null;
}

/** Size limit first, then the type check. */
function inspect(bytes: Uint8Array): DetectedMedia {
  if (bytes.byteLength > MEDIA_MAX_BYTES) throw new CmsError("tooLarge");
  const media = bytes.byteLength > 0 ? detectMedia(bytes) : null;
  if (!media) throw new CmsError("unsupported");
  if (media.mime === CLIP_MIME && bytes.byteLength > CLIP_MAX_BYTES) throw new CmsError("tooLarge");
  return media;
}

/* ---------- names and keys ---------- */

/** Folder of files that belong to no project. */
const SITE_FOLDER = "site";
const FALLBACK_BASE = "file";
const MAX_KEY_BASE_LENGTH = 60;
const MAX_NAME_BASE_LENGTH = 120;
const HASH_LENGTH = 16;
const DOC_ID_HASH_LENGTH = 20;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/g;

export function sha256(value: Uint8Array | string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** "C:\\shots\\Home Screen.PNG" → "Home Screen" */
function baseName(name: string): string {
  const leaf = name.split(/[\\/]/).pop() ?? "";
  const dot = leaf.lastIndexOf(".");
  return dot > 0 ? leaf.slice(0, dot) : leaf;
}

/** The name shown in the panel: the original base name with the extension the content really has. */
function displayName(name: string, extension: string): string {
  const base = baseName(name).replace(CONTROL_CHARACTERS, "").trim().slice(0, MAX_NAME_BASE_LENGTH) || FALLBACK_BASE;
  return `${base}.${extension}`;
}

/** "<project or site>/<slugified base name>-<8 hex of the content hash>.<ext>" */
export function storageKey(folder: string, name: string, bytes: Uint8Array, extension: string): string {
  const base = slugify(baseName(name)).slice(0, MAX_KEY_BASE_LENGTH).replace(/-+$/, "") || FALLBACK_BASE;
  const key = `${folder}/${base}-${sha256(bytes).slice(0, HASH_LENGTH)}.${extension}`;
  if (!isSafeFileKey(key)) throw new CmsError("validation", `Invalid file key: ${key}`);
  return key;
}

function mediaDocId(key: string): string {
  return `up-${sha256(key).slice(0, DOC_ID_HASH_LENGTH)}`;
}

/** "" stays site-wide; anything else must be the slug of an existing project. */
async function knownProject(store: CmsStore, project: string): Promise<string> {
  if (project === "") return "";
  const projects = await listProjects(store);
  if (!projects.some((doc) => doc.data.slug === project)) throw new CmsError("validation", `Unknown project: ${project}`, { project: "invalid" });
  return project;
}

function recordOf(name: string, url: string, key: string, media: DetectedMedia, bytes: Uint8Array, project: string, createdAt: string): MediaRecord {
  return mediaSchema.parse({
    name: displayName(name, media.extension),
    url,
    key,
    mime: media.mime,
    size: bytes.byteLength,
    ...(media.width && media.height ? { width: media.width, height: media.height } : {}),
    project,
    createdAt,
  });
}

/* ---------- usage ---------- */

export interface MediaUsage {
  projectId: string;
  title: Localized;
  /** The file is the project's cover (standard or wide). */
  isCover: boolean;
}

function mapStrings(value: unknown, map: (text: string) => string): unknown {
  if (typeof value === "string") return map(value);
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, map));
  if (typeof value === "object" && value !== null) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, map)]));
  return value;
}

function isCoverOf(project: ProjectRecord, url: string): boolean {
  return project.cover.src === url || project.cover.wideSrc === url;
}

/** Every string of a document as one text, so a plain search finds a file wherever it is used. */
function textOf(value: unknown): string {
  return JSON.stringify(value) ?? "";
}

/**
 * Finds the projects that show a file: as a cover, a side image, in blocks, hero art, overview, anywhere.
 * Each project is turned into text once, so a page can check its whole library cheaply.
 */
export function mediaUsageIndex(projects: readonly StoredDoc<ProjectRecord>[]): (url: string) => MediaUsage[] {
  const texts = projects.map((doc) => ({ doc, text: textOf(doc.data) }));
  return (url) => texts.flatMap(({ doc, text }) => (text.includes(url) ? [{ projectId: doc.id, title: doc.data.title, isCover: isCoverOf(doc.data, url) }] : []));
}

/** The projects that show the file, wherever they use it. */
export function mediaUsage(projects: readonly StoredDoc<ProjectRecord>[], url: string): MediaUsage[] {
  return mediaUsageIndex(projects)(url);
}

/** A copy of the project with every reference to `from` pointing at `to`, in every field. */
function repoint(project: ProjectRecord, from: string, to: string): ProjectRecord {
  return mapStrings(project, (text) => text.split(from).join(to)) as ProjectRecord;
}

/** After a file is replaced its URL changes; keep the projects that show it pointing at the new file. */
async function repointProjects(store: CmsStore, from: string, to: string): Promise<void> {
  const projects = await listProjects(store);
  for (const doc of projects) {
    if (mediaUsage([doc], from).length === 0) continue;
    await store.put("projects", doc.id, projectSchema.parse(repoint(doc.data, from, to)));
  }
}

/* ---------- files the live site still shows ---------- */

/** A photograph goes together with its small sizes. */
async function removeStored(store: CmsStore, key: string): Promise<void> {
  for (const stored of [key, ...photoCopyKeys(key)]) await store.removeFile(stored);
}

async function listRetired(store: CmsStore): Promise<RetiredFile[]> {
  return (await store.get<RetiredFilesRecord>("singletons", SINGLETON.retiredFiles))?.data.files ?? [];
}

/**
 * Let go of stored files that left the library. A file the published release still shows keeps its
 * bytes (the live site would break otherwise) and waits in the retired list; the rest is deleted now.
 */
export async function letGo(store: CmsStore, files: readonly RetiredFile[]): Promise<void> {
  if (files.length === 0) return;
  const release = await getCurrentRelease(store);
  const live = release ? textOf(release.data.snapshot) : "";
  const shown = files.filter((file) => live.includes(file.url));
  for (const file of files.filter((entry) => !live.includes(entry.url))) await removeStored(store, file.key);
  if (shown.length === 0) return;
  const retired = await listRetired(store);
  const known = new Set(retired.map((file) => file.key));
  const added = shown.filter((file) => !known.has(file.key));
  if (added.length > 0) await store.put("singletons", SINGLETON.retiredFiles, retiredFilesSchema.parse({ files: [...retired, ...added] }));
}

/**
 * After a publish: delete the retired files the new release no longer shows. A file that is back in
 * the library or among the photographs (uploaded again under the same key) only leaves the list. Returns how many were deleted.
 */
export async function pruneRetiredFiles(store: CmsStore, snapshot: unknown): Promise<number> {
  const retired = await listRetired(store);
  if (retired.length === 0) return 0;
  const live = textOf(snapshot);
  const [media, photos] = await Promise.all([listMedia(store), listPhotos(store)]);
  const inLibrary = new Set([...media.map((doc) => doc.data.key), ...photos.map((photo) => photo.key)]);
  const gone = retired.filter((file) => !inLibrary.has(file.key) && !live.includes(file.url));
  const kept = retired.filter((file) => !inLibrary.has(file.key) && live.includes(file.url));
  for (const file of gone) await removeStored(store, file.key);
  if (kept.length !== retired.length) await store.put("singletons", SINGLETON.retiredFiles, retiredFilesSchema.parse({ files: kept }));
  return gone.length;
}

/* ---------- upload, replace, delete ---------- */

export interface UploadInput {
  /** The file name as the browser sent it; used for the display name and the key only. */
  name: string;
  bytes: Uint8Array;
  /** Project slug, or "" for a site-wide file. */
  project: string;
}

export type ReplaceInput = Omit<UploadInput, "project">;

/** Files that ship with the site (public/work/…) have no storage key; the panel can list them but not change them. */
export function isSiteFile(record: MediaRecord): boolean {
  return !record.key;
}

/** Store an uploaded file and add it at the start of the library. */
export async function uploadMedia(store: CmsStore, input: UploadInput, now: Date = new Date()): Promise<StoredDoc<MediaRecord>> {
  const media = inspect(input.bytes);
  const project = await knownProject(store, input.project);
  const key = storageKey(project || SITE_FOLDER, input.name, input.bytes, media.extension);
  const sameFile = (await listMedia(store)).filter((doc) => doc.data.key === key);

  const url = await store.putFile(key, { bytes: input.bytes, contentType: media.mime });
  const record = recordOf(input.name, url, key, media, input.bytes, project, now.toISOString());
  // The same file uploaded again replaces its entry instead of adding a second one.
  for (const doc of sameFile) await store.remove("media", doc.id);
  const doc = await store.put("media", mediaDocId(key), record, 0);
  await logActivity(store, { area: "media", action: "upload", subject: record.name }, now);
  return doc;
}

/**
 * Swap the file behind an upload. The entry keeps its place and project; draft projects that show it
 * follow the new file. The old file stays as long as the published site shows it (until the next publish).
 */
export async function replaceMedia(store: CmsStore, id: string, input: ReplaceInput, now: Date = new Date()): Promise<StoredDoc<MediaRecord>> {
  const current = await store.get<MediaRecord>("media", id);
  if (!current) throw new CmsError("notFound");
  const oldKey = current.data.key;
  if (!oldKey) throw new CmsError("conflict", "Files that ship with the site cannot be replaced");

  const media = inspect(input.bytes);
  // a picture where a clip plays (or the other way round) would leave its section blank
  if ((media.mime === CLIP_MIME) !== (current.data.mime === CLIP_MIME)) throw new CmsError("unsupported");
  const key = storageKey(current.data.project || SITE_FOLDER, input.name, input.bytes, media.extension);
  const others = (await listMedia(store)).filter((doc) => doc.id !== id);
  if (others.some((doc) => doc.data.key === key)) throw new CmsError("conflict", "This file is already in the library");

  const url = await store.putFile(key, { bytes: input.bytes, contentType: media.mime });
  const record = recordOf(input.name, url, key, media, input.bytes, current.data.project, current.data.createdAt);
  const doc = await store.put("media", id, record);
  if (url !== current.data.url) await repointProjects(store, current.data.url, url);
  if (key !== oldKey) await letGo(store, [{ key: oldKey, url: current.data.url }]);
  await logActivity(store, { area: "media", action: "replace", subject: record.name }, now);
  return doc;
}

export type MediaBlockReason = "siteFile" | "inUse";

export interface MediaBlock {
  id: string;
  name: string;
  reason: MediaBlockReason;
  /** The projects that still show the file (empty for site files that nothing uses). */
  usedBy: MediaUsage[];
}

/** A refused delete. `blocked` says which files and why; `fieldErrors` carries the same as media id → reason. */
export class MediaBlockedError extends CmsError {
  constructor(public readonly blocked: readonly MediaBlock[]) {
    super("conflict", "Some files cannot be deleted", Object.fromEntries(blocked.map((block) => [block.id, block.reason])));
    this.name = "MediaBlockedError";
  }
}

function blockOf(doc: StoredDoc<MediaRecord>, projects: readonly StoredDoc<ProjectRecord>[]): MediaBlock | null {
  const usedBy = mediaUsage(projects, doc.data.url);
  if (isSiteFile(doc.data)) return { id: doc.id, name: doc.data.name, reason: "siteFile", usedBy };
  if (usedBy.length > 0) return { id: doc.id, name: doc.data.name, reason: "inUse", usedBy };
  return null;
}

/**
 * Delete uploads. Nothing is deleted when any of the files ships with the site or is still
 * shown by a draft project: the call fails with a MediaBlockedError ("conflict") that names them.
 * A file only the published site still shows leaves the library now and its bytes at the next publish.
 */
export async function deleteMedia(store: CmsStore, ids: readonly string[], now: Date = new Date()): Promise<string[]> {
  const wanted = new Set(ids);
  const [media, projects] = await Promise.all([listMedia(store), listProjects(store)]);
  const targets = media.filter((doc) => wanted.has(doc.id));
  if (targets.length === 0) throw new CmsError("notFound");

  const blocked = targets.flatMap((doc) => blockOf(doc, projects) ?? []);
  if (blocked.length > 0) throw new MediaBlockedError(blocked);

  for (const doc of targets) {
    await store.remove("media", doc.id);
    await logActivity(store, { area: "media", action: "delete", subject: doc.data.name }, now);
  }
  await letGo(store, targets.flatMap((doc) => (doc.data.key ? [{ key: doc.data.key, url: doc.data.url }] : [])));
  return targets.map((doc) => doc.id);
}
