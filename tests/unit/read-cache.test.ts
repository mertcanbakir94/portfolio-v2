// Tests of the per-request read cache over the content store (lib/cms/store/read-cache.ts).
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { FileStore } from "@/lib/cms/store/file-store";
import { withReadCache } from "@/lib/cms/store/read-cache";
import type { CmsStore } from "@/lib/cms/store/types";

let dir: string;
let inner: FileStore;
let reads: string[];

/** The file store, with every read it serves written down. */
function counted(store: CmsStore): CmsStore {
  return {
    list: (collection) => {
      reads.push(`list:${collection}`);
      return store.list(collection);
    },
    get: (collection, id) => {
      reads.push(`get:${collection}/${id}`);
      return store.get(collection, id);
    },
    put: (collection, id, data, position) => store.put(collection, id, data, position),
    remove: (collection, id) => store.remove(collection, id),
    reorder: (collection, ids) => store.reorder(collection, ids),
    putFile: (key, file) => store.putFile(key, file),
    removeFile: (key) => store.removeFile(key),
    readFile: (key) => store.readFile(key),
  };
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-read-cache-"));
  inner = new FileStore(dir, (key) => `/files/${key}`);
  reads = [];
  await inner.put("roles", "kar", { company: "KAR" });
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("withReadCache", () => {
  test("answers the same list and the same document once, however many callers ask at the same time", async () => {
    const store = withReadCache(counted(inner));

    const [first, second, one, two] = await Promise.all([store.list("roles"), store.list("roles"), store.get("roles", "kar"), store.get("roles", "kar")]);

    expect(first).toBe(second);
    expect(one).toBe(two);
    expect(reads).toEqual(["list:roles", "get:roles/kar"]);
  });

  test("reads again after a write, so a caller sees its own change", async () => {
    const store = withReadCache(counted(inner));
    await store.list("roles");

    await store.put("roles", "elratech", { company: "Elratech" });
    const after = await store.list<{ company: string }>("roles");

    expect(after.map((doc) => doc.data.company)).toEqual(["KAR", "Elratech"]);
    expect(reads).toEqual(["list:roles", "list:roles"]);

    await store.remove("roles", "kar");
    expect(await store.get("roles", "kar")).toBeNull();
  });

  test("forgets a read that failed, so the next caller tries again", async () => {
    let offline = true;
    const flaky: CmsStore = { ...counted(inner), list: (collection) => (offline ? Promise.reject(new Error("offline")) : inner.list(collection)) };
    const store = withReadCache(flaky);

    await expect(store.list("roles")).rejects.toThrow("offline");
    offline = false;

    expect(await store.list("roles")).toHaveLength(1);
  });

  test("keeps separate collections and documents apart, and passes files straight through", async () => {
    const store = withReadCache(counted(inner));

    expect(await store.list("projects")).toEqual([]);
    expect(await store.get("roles", "missing")).toBeNull();
    const url = await store.putFile("site/a.png", { bytes: new Uint8Array([1, 2, 3]), contentType: "image/png" });
    expect(url).toBe("/files/site/a.png");
    expect((await store.readFile("site/a.png"))?.bytes).toEqual(new Uint8Array([1, 2, 3]));
    await store.removeFile("site/a.png");
    expect(await store.readFile("site/a.png")).toBeNull();
    await store.reorder("roles", ["kar"]);
    expect(reads).toEqual(["list:projects", "get:roles/missing"]);
  });
});
