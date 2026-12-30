import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { DEFAULT_FILTERS, SITE_WIDE, dimensionsOf, filterMedia, filtersToQuery, hasActiveFilters, parseFilters, type MediaItem } from "@/components/panel/media/model";
import { ensureSeeded, getProject, listMedia, listProjects } from "@/lib/cms/content";
import { MEDIA_MAX_BYTES, type ProjectRecord } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { listActivity } from "@/lib/cms/services/activity";
import { MediaBlockedError, deleteMedia, detectMedia, isSiteFile, mediaUsage, pruneRetiredFiles, replaceMedia, uploadMedia } from "@/lib/cms/services/media";
import { publish } from "@/lib/cms/services/publish";
import { FileStore } from "@/lib/cms/store/file-store";
import type { StoredDoc } from "@/lib/cms/store/types";

const PUBLIC_DIR = path.join(process.cwd(), "assets");
const PROJECT = "tovivu";
const NOW = new Date("2026-11-22T10:00:00.000Z");

/* ---------- tiny byte fixtures: just the headers a real file starts with ---------- */

type Part = readonly number[] | string;

function bytesOf(...parts: Part[]): Uint8Array {
  return Uint8Array.from(parts.flatMap((part) => (typeof part === "string" ? [...Buffer.from(part, "latin1")] : [...part])));
}

const be16 = (n: number): number[] => [(n >>> 8) & 0xff, n & 0xff];
const be32 = (n: number): number[] => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const le16 = (n: number): number[] => [n & 0xff, (n >>> 8) & 0xff];
const le24 = (n: number): number[] => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff];
const le32 = (n: number): number[] => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Signature + IHDR chunk. */
function png(width: number, height: number): Uint8Array {
  return bytesOf(PNG_SIGNATURE, be32(13), "IHDR", be32(width), be32(height), [8, 6, 0, 0, 0], be32(0));
}

/** SOI, an APP0 segment to skip, a baseline frame header (SOF0), EOI. */
function jpeg(width: number, height: number): Uint8Array {
  const app0 = bytesOf([0xff, 0xe0], be16(16), "JFIF\0", [1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const frame = bytesOf([0xff, 0xc0], be16(17), [8], be16(height), be16(width), [3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  return bytesOf([0xff, 0xd8], [...app0], [...frame], [0xff, 0xd9]);
}

function riff(chunk: Uint8Array): Uint8Array {
  return bytesOf("RIFF", le32(4 + chunk.length), "WEBP", [...chunk]);
}

function webpExtended(width: number, height: number): Uint8Array {
  return riff(bytesOf("VP8X", le32(10), [0, 0, 0, 0], le24(width - 1), le24(height - 1)));
}

function webpLossless(width: number, height: number): Uint8Array {
  return riff(bytesOf("VP8L", le32(5), [0x2f], le32(((height - 1) << 14) | (width - 1))));
}

function webpLossy(width: number, height: number): Uint8Array {
  return riff(bytesOf("VP8 ", le32(10), [0x10, 0, 0], [0x9d, 0x01, 0x2a], le16(width), le16(height)));
}

function text(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

const SVG = text('<?xml version="1.0" encoding="UTF-8"?>\n<!-- exported -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>');

function keyHash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex").slice(0, 16);
}

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-media-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function project(): Promise<StoredDoc<ProjectRecord>> {
  const doc = await getProject(store, PROJECT);
  if (!doc) throw new Error("The seed has no Tovivu project");
  return doc;
}

describe("detectMedia", () => {
  test("recognises a PNG by its signature and reads its size from IHDR", () => {
    expect(detectMedia(png(640, 480))).toEqual({ mime: "image/png", extension: "png", width: 640, height: 480 });
  });

  test("recognises a JPEG and reads its size from the frame header after other segments", () => {
    expect(detectMedia(jpeg(1200, 800))).toEqual({ mime: "image/jpeg", extension: "jpg", width: 1200, height: 800 });
  });

  test("skips fill bytes and markers without a length on the way to the JPEG frame header", () => {
    const frame = [...jpeg(320, 200)].slice(2); // everything after SOI
    const padded = bytesOf([0xff, 0xd8], [0xff, 0x01], [0xff, 0xff, 0xff], frame.slice(1));

    expect(detectMedia(padded)).toMatchObject({ mime: "image/jpeg", width: 320, height: 200 });
  });

  test("reads the size of extended, lossless and lossy WebP files", () => {
    expect(detectMedia(webpExtended(1920, 1080))).toEqual({ mime: "image/webp", extension: "webp", width: 1920, height: 1080 });
    expect(detectMedia(webpLossless(300, 150))).toEqual({ mime: "image/webp", extension: "webp", width: 300, height: 150 });
    expect(detectMedia(webpLossy(64, 48))).toEqual({ mime: "image/webp", extension: "webp", width: 64, height: 48 });
  });

  test("recognises an SVG after an XML prolog and a comment, without a size", () => {
    expect(detectMedia(SVG)).toEqual({ mime: "image/svg+xml", extension: "svg" });
  });

  test("recognises an SVG that starts with a byte-order mark, a doctype or the root element itself", () => {
    expect(detectMedia(text("﻿<svg/>"))?.mime).toBe("image/svg+xml");
    expect(detectMedia(text('<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n<svg></svg>'))?.mime).toBe("image/svg+xml");
    expect(detectMedia(text('  <svg width="1" height="1"></svg>'))?.mime).toBe("image/svg+xml");
  });

  test("leaves the size out when the header is cut short", () => {
    expect(detectMedia(png(640, 480).subarray(0, 12))).toEqual({ mime: "image/png", extension: "png" });
    expect(detectMedia(bytesOf([0xff, 0xd8, 0xff, 0xd9]))).toEqual({ mime: "image/jpeg", extension: "jpg" });
    expect(detectMedia(riff(bytesOf("VP8X", le32(10))))).toEqual({ mime: "image/webp", extension: "webp" });
  });

  test("rejects content that is not an image, whatever it looks like", () => {
    expect(detectMedia(text("<html><body><svg></svg></body></html>"))).toBeNull();
    expect(detectMedia(text("<!-- never closed <svg></svg>"))).toBeNull();
    expect(detectMedia(text("<svgx></svgx>"))).toBeNull();
    expect(detectMedia(text("GIF89a"))).toBeNull();
    expect(detectMedia(bytesOf("<svg>", [0], "</svg>"))).toBeNull();
    expect(detectMedia(new Uint8Array(0))).toBeNull();
  });
});

describe("uploadMedia", () => {
  test("stores the file under <project>/<slug>-<hash>.<ext> and adds it at the start of the library", async () => {
    const bytes = png(640, 480);

    const doc = await uploadMedia(store, { name: "Ana Ekran Görüntüsü.png", bytes, project: PROJECT }, NOW);

    expect(doc.data.key).toBe(`${PROJECT}/ana-ekran-goruntusu-${keyHash(bytes)}.png`);
    expect(doc.data).toMatchObject({
      name: "Ana Ekran Görüntüsü.png",
      url: `/files/${doc.data.key}`,
      mime: "image/png",
      size: bytes.byteLength,
      width: 640,
      height: 480,
      project: PROJECT,
      createdAt: NOW.toISOString(),
    });
    expect((await listMedia(store))[0].id).toBe(doc.id);
    expect(await store.readFile(doc.data.key ?? "")).toEqual({ bytes, contentType: "image/png" });
  });

  test("puts files without a project in the site folder", async () => {
    const doc = await uploadMedia(store, { name: "logo.svg", bytes: SVG, project: "" }, NOW);

    expect(doc.data.key).toMatch(/^site\/logo-[0-9a-f]{16}\.svg$/);
    expect(doc.data.project).toBe("");
    expect(doc.data.width).toBeUndefined();
  });

  test("trusts the content, not the extension: a PNG named .jpg is stored as a PNG", async () => {
    const doc = await uploadMedia(store, { name: "photo.jpg", bytes: png(10, 20), project: "" }, NOW);

    expect(doc.data.mime).toBe("image/png");
    expect(doc.data.name).toBe("photo.png");
    expect(doc.data.key).toMatch(/^site\/photo-[0-9a-f]{16}\.png$/);
  });

  test("refuses a file whose extension claims an image but whose content is something else", async () => {
    const upload = uploadMedia(store, { name: "page.svg", bytes: text("<html><script>alert(1)</script></html>"), project: "" });

    await expect(upload).rejects.toMatchObject({ code: "unsupported" });
    expect((await listMedia(store)).every((doc) => isSiteFile(doc.data))).toBe(true);
  });

  test("refuses a file over the size limit before looking at its type", async () => {
    const bytes = new Uint8Array(MEDIA_MAX_BYTES + 1);
    bytes.set(png(1, 1));

    await expect(uploadMedia(store, { name: "huge.png", bytes, project: "" })).rejects.toMatchObject({ code: "tooLarge" });
  });

  test("builds the key only from safe characters, whatever the file is called", async () => {
    const doc = await uploadMedia(store, { name: "../../etc/passwd<script>.PNG", bytes: png(2, 2), project: "" }, NOW);
    const unnamed = await uploadMedia(store, { name: "…", bytes: png(3, 3), project: "" }, NOW);

    expect(doc.data.key).toMatch(/^site\/passwd-script-[0-9a-f]{16}\.png$/);
    expect(unnamed.data.key).toMatch(/^site\/file-[0-9a-f]{16}\.png$/);
  });

  test("refuses a project that does not exist", async () => {
    const upload = uploadMedia(store, { name: "a.png", bytes: png(1, 1), project: "no-such-project" });

    await expect(upload).rejects.toMatchObject({ code: "validation", fieldErrors: { project: "invalid" } });
  });

  test("keeps one entry when the same file is uploaded twice", async () => {
    const before = (await listMedia(store)).length;

    const first = await uploadMedia(store, { name: "same.png", bytes: png(5, 5), project: PROJECT }, NOW);
    const second = await uploadMedia(store, { name: "same.png", bytes: png(5, 5), project: PROJECT }, NOW);

    expect(second.id).toBe(first.id);
    expect(await listMedia(store)).toHaveLength(before + 1);
  });

  test("records the upload in the change log", async () => {
    await uploadMedia(store, { name: "shot.webp", bytes: webpLossy(64, 48), project: PROJECT }, NOW);

    expect((await listActivity(store))[0].data).toEqual({ at: NOW.toISOString(), area: "media", action: "upload", subject: "shot.webp" });
  });
});

describe("mediaUsage", () => {
  test("finds a file used as a cover, as a wide cover, as a side image and inside blocks", async () => {
    const base = await project();
    const withRefs: ProjectRecord = {
      ...base.data,
      cover: { ...base.data.cover, src: "/files/cover.png", wideSrc: "/files/wide.png" },
      sections: [
        { type: base.data.sections[0].type, aside: { src: "/files/aside.png", alt: { en: "", tr: "" }, ratio: "4/3" } },
        { type: base.data.sections[0].type, blocks: [{ kind: "media", items: [{ src: "/files/block.png" }] }] },
      ],
    };
    const projects = [{ ...base, data: withRefs }];

    expect(mediaUsage(projects, "/files/cover.png")).toEqual([{ projectId: PROJECT, title: base.data.title, isCover: true }]);
    expect(mediaUsage(projects, "/files/wide.png")[0].isCover).toBe(true);
    expect(mediaUsage(projects, "/files/aside.png")).toEqual([{ projectId: PROJECT, title: base.data.title, isCover: false }]);
    expect(mediaUsage(projects, "/files/block.png")).toHaveLength(1);
    expect(mediaUsage(projects, "/files/unused.png")).toEqual([]);
  });

  test("finds a file in fields outside the cover and the sections, such as hero art and the overview", async () => {
    const base = await project();
    const withArt = { ...base.data, heroArt: { src: "/files/hero.png" }, overview: { statement: { en: "", tr: "" }, media: { src: "/files/overview.png", alt: { en: "", tr: "" }, ratio: "4 / 3" } } } as ProjectRecord;
    const projects = [{ ...base, data: withArt }];

    expect(mediaUsage(projects, "/files/hero.png")).toEqual([{ projectId: PROJECT, title: base.data.title, isCover: false }]);
    expect(mediaUsage(projects, "/files/overview.png")).toHaveLength(1);
  });
});

/** Put a file on the Tovivu cover and publish, so the live site shows it. */
async function publishWithCover(url: string): Promise<void> {
  const base = await project();
  await store.put("projects", PROJECT, { ...base.data, status: "published", cover: { ...base.data.cover, src: url } });
  await publish(store, NOW);
}

describe("replaceMedia", () => {
  test("stores the new file under a new key, removes the old one and keeps the entry in place", async () => {
    const original = await uploadMedia(store, { name: "home.png", bytes: png(100, 100), project: PROJECT }, NOW);
    const later = new Date("2026-11-23T09:00:00.000Z");

    const replaced = await replaceMedia(store, original.id, { name: "home-v2.jpg", bytes: jpeg(200, 150) }, later);

    expect(replaced.id).toBe(original.id);
    expect(replaced.position).toBe(original.position);
    expect(replaced.data.key).toMatch(new RegExp(`^${PROJECT}/home-v2-[0-9a-f]{16}\\.jpg$`));
    expect(replaced.data).toMatchObject({ name: "home-v2.jpg", mime: "image/jpeg", width: 200, height: 150, project: PROJECT, createdAt: NOW.toISOString() });
    expect(await store.readFile(original.data.key ?? "")).toBeNull();
    expect(await store.readFile(replaced.data.key ?? "")).not.toBeNull();
    expect((await listActivity(store))[0].data).toMatchObject({ area: "media", action: "replace", subject: "home-v2.jpg" });
  });

  test("points the projects that used the old file at the new one", async () => {
    const original = await uploadMedia(store, { name: "cover.png", bytes: png(100, 100), project: PROJECT }, NOW);
    const base = await project();
    await store.put("projects", PROJECT, { ...base.data, cover: { ...base.data.cover, src: original.data.url } });

    const replaced = await replaceMedia(store, original.id, { name: "cover.png", bytes: png(300, 200) }, NOW);

    expect((await project()).data.cover.src).toBe(replaced.data.url);
    expect(mediaUsage(await listProjects(store), original.data.url)).toEqual([]);
  });

  test("applies the same checks as an upload", async () => {
    const original = await uploadMedia(store, { name: "home.png", bytes: png(100, 100), project: "" }, NOW);
    const tooLarge = new Uint8Array(MEDIA_MAX_BYTES + 1);

    await expect(replaceMedia(store, original.id, { name: "home.png", bytes: text("not an image") })).rejects.toMatchObject({ code: "unsupported" });
    await expect(replaceMedia(store, original.id, { name: "home.png", bytes: tooLarge })).rejects.toMatchObject({ code: "tooLarge" });
    expect(await store.readFile(original.data.key ?? "")).not.toBeNull();
  });

  test("refuses files that ship with the site, files that do not exist and a file already in the library", async () => {
    const siteFile = (await listMedia(store)).find((doc) => isSiteFile(doc.data));
    const first = await uploadMedia(store, { name: "a.png", bytes: png(1, 1), project: "" }, NOW);
    const second = await uploadMedia(store, { name: "b.png", bytes: png(2, 2), project: "" }, NOW);

    await expect(replaceMedia(store, siteFile?.id ?? "", { name: "x.png", bytes: png(1, 1) })).rejects.toMatchObject({ code: "conflict" });
    await expect(replaceMedia(store, "missing", { name: "x.png", bytes: png(1, 1) })).rejects.toMatchObject({ code: "notFound" });
    await expect(replaceMedia(store, second.id, { name: "a.png", bytes: png(1, 1) })).rejects.toMatchObject({ code: "conflict" });
    expect(await store.readFile(first.data.key ?? "")).not.toBeNull();
  });

  test("keeps the old file while the published site still shows it, and deletes it at the next publish", async () => {
    const original = await uploadMedia(store, { name: "cover.png", bytes: png(100, 100), project: PROJECT }, NOW);
    await publishWithCover(original.data.url);

    const replaced = await replaceMedia(store, original.id, { name: "cover-v2.png", bytes: png(300, 200) }, NOW);

    expect(await store.readFile(original.data.key ?? "")).not.toBeNull();
    expect((await project()).data.cover.src).toBe(replaced.data.url);

    await publish(store, new Date("2026-11-23T10:00:00.000Z"));

    expect(await store.readFile(original.data.key ?? "")).toBeNull();
    expect(await store.readFile(replaced.data.key ?? "")).not.toBeNull();
  });
});

describe("deleteMedia", () => {
  test("removes the stored file and the entry, and records it", async () => {
    const doc = await uploadMedia(store, { name: "old.png", bytes: png(10, 10), project: PROJECT }, NOW);

    const deleted = await deleteMedia(store, [doc.id], NOW);

    expect(deleted).toEqual([doc.id]);
    expect(await store.get("media", doc.id)).toBeNull();
    expect(await store.readFile(doc.data.key ?? "")).toBeNull();
    expect((await listActivity(store))[0].data).toMatchObject({ area: "media", action: "delete", subject: "old.png" });
  });

  test("refuses files that ship with the site", async () => {
    const siteFile = (await listMedia(store)).find((doc) => isSiteFile(doc.data));
    if (!siteFile) throw new Error("The seed has no site files");

    const attempt = deleteMedia(store, [siteFile.id]);

    await expect(attempt).rejects.toBeInstanceOf(MediaBlockedError);
    await expect(attempt).rejects.toMatchObject({ code: "conflict", fieldErrors: { [siteFile.id]: "siteFile" } });
    expect(await store.get("media", siteFile.id)).not.toBeNull();
  });

  test("refuses an upload a project still uses, and says which project", async () => {
    const doc = await uploadMedia(store, { name: "cover.png", bytes: png(1200, 900), project: PROJECT }, NOW);
    const base = await project();
    await store.put("projects", PROJECT, { ...base.data, cover: { ...base.data.cover, src: doc.data.url } });

    const attempt = deleteMedia(store, [doc.id]);

    await expect(attempt).rejects.toMatchObject({
      code: "conflict",
      blocked: [{ id: doc.id, name: "cover.png", reason: "inUse", usedBy: [{ projectId: PROJECT, title: base.data.title, isCover: true }] }],
    });
    expect(await store.readFile(doc.data.key ?? "")).not.toBeNull();
  });

  test("deletes nothing when one of several files is refused", async () => {
    const free = await uploadMedia(store, { name: "free.png", bytes: png(4, 4), project: "" }, NOW);
    const siteFile = (await listMedia(store)).find((doc) => isSiteFile(doc.data));

    await expect(deleteMedia(store, [free.id, siteFile?.id ?? ""])).rejects.toMatchObject({ code: "conflict" });

    expect(await store.get("media", free.id)).not.toBeNull();
    expect(await store.readFile(free.data.key ?? "")).not.toBeNull();
  });

  test("deletes several uploads at once and reports unknown ids as not found", async () => {
    const first = await uploadMedia(store, { name: "one.png", bytes: png(6, 6), project: "" }, NOW);
    const second = await uploadMedia(store, { name: "two.png", bytes: png(7, 7), project: "" }, NOW);

    expect(await deleteMedia(store, [first.id, second.id], NOW)).toHaveLength(2);
    await expect(deleteMedia(store, [first.id])).rejects.toMatchObject({ code: "notFound" });
  });

  test("takes a file only the published site shows out of the library, and keeps its bytes until a publish no longer needs them", async () => {
    const doc = await uploadMedia(store, { name: "live.png", bytes: png(8, 8), project: PROJECT }, NOW);
    await publishWithCover(doc.data.url);
    const base = await project();
    await store.put("projects", PROJECT, { ...base.data, cover: { ...base.data.cover, src: "" } });

    expect(await deleteMedia(store, [doc.id], NOW)).toEqual([doc.id]);
    expect(await store.get("media", doc.id)).toBeNull();
    expect(await store.readFile(doc.data.key ?? "")).not.toBeNull();

    await publish(store, new Date("2026-11-23T10:00:00.000Z"));

    expect(await store.readFile(doc.data.key ?? "")).toBeNull();
  });
});

describe("pruneRetiredFiles", () => {
  test("keeps a retired file the release still shows, and forgets one that is back in the library without deleting it", async () => {
    const doc = await uploadMedia(store, { name: "keep.png", bytes: png(9, 9), project: PROJECT }, NOW);
    await publishWithCover(doc.data.url);
    const base = await project();
    await store.put("projects", PROJECT, { ...base.data, cover: { ...base.data.cover, src: "" } });
    await deleteMedia(store, [doc.id], NOW);

    expect(await pruneRetiredFiles(store, { projects: [{ cover: { src: doc.data.url } }] })).toBe(0);
    expect(await store.readFile(doc.data.key ?? "")).not.toBeNull();

    await uploadMedia(store, { name: "keep.png", bytes: png(9, 9), project: PROJECT }, NOW);

    expect(await pruneRetiredFiles(store, {})).toBe(0);
    expect(await store.readFile(doc.data.key ?? "")).not.toBeNull();
    expect(await store.get("singletons", "retired-files")).toMatchObject({ data: { files: [] } });
  });

  test("does nothing when no file is waiting", async () => {
    expect(await pruneRetiredFiles(store, {})).toBe(0);
  });
});

describe("media filters", () => {
  function item(overrides: Partial<MediaItem>): MediaItem {
    return {
      id: "id",
      name: "home.png",
      url: "/files/home.png",
      mime: "image/png",
      size: 1024,
      project: PROJECT,
      projectTitle: "Tovivu",
      createdAt: NOW.toISOString(),
      isSiteFile: false,
      isCover: false,
      usedBy: [],
      ...overrides,
    };
  }

  test("reads the filters from the URL and falls back to the defaults for anything unexpected", () => {
    expect(parseFilters({ q: "home", project: "tovivu", type: "svg", view: "list" })).toEqual({ q: "home", project: "tovivu", type: "svg", view: "list" });
    expect(parseFilters({ project: SITE_WIDE })).toEqual({ ...DEFAULT_FILTERS, project: SITE_WIDE });
    expect(parseFilters({ q: ["a", "b"], project: "../etc", type: "gif", view: "tiles" })).toEqual({ ...DEFAULT_FILTERS, q: "a" });
    expect(parseFilters({})).toEqual(DEFAULT_FILTERS);
  });

  test("writes only the filters that differ from the defaults into the URL", () => {
    expect(filtersToQuery(DEFAULT_FILTERS)).toBe("");
    expect(filtersToQuery({ q: " ana ekran ", project: "tovivu", type: "png", view: "list" })).toBe("?q=ana+ekran&project=tovivu&type=png&view=list");
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, view: "list" })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, type: "svg" })).toBe(true);
  });

  test("filters by file name, project and type", () => {
    const items = [
      item({ id: "a", name: "İkonlar.svg", mime: "image/svg+xml" }),
      item({ id: "b", name: "home.png" }),
      item({ id: "c", name: "logo.png", project: "", projectTitle: "" }),
    ];
    const ids = (filters: Partial<typeof DEFAULT_FILTERS>): string[] => filterMedia(items, { ...DEFAULT_FILTERS, ...filters }).map((entry) => entry.id);

    expect(ids({})).toEqual(["a", "b", "c"]);
    expect(ids({ q: "ikon" })).toEqual(["a"]);
    expect(ids({ project: PROJECT })).toEqual(["a", "b"]);
    expect(ids({ project: SITE_WIDE })).toEqual(["c"]);
    expect(ids({ type: "png", project: PROJECT })).toEqual(["b"]);
    expect(ids({ q: "nothing" })).toEqual([]);
  });

  test("shows the pixel size only when both sides are known", () => {
    expect(dimensionsOf(item({ width: 640, height: 480 }))).toBe("640 × 480");
    expect(dimensionsOf(item({}))).toBeNull();
  });
});
