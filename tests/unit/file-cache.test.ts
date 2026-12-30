import { afterEach, describe, expect, test, vi } from "vitest";
import { FileCache, withFileCache, type FileCacheLimits } from "@/lib/cms/store/file-cache";
import type { CmsStore, StoredFile } from "@/lib/cms/store/types";

const LIMITS: FileCacheLimits = { parallelReads: 2, maxBytes: 100, maxAgeMs: 1_000 };
const file = (size = 10): StoredFile => ({ bytes: new Uint8Array(size), contentType: "image/jpeg" });

/** A store whose reads finish when the test says so. */
function slowStore(): { store: CmsStore; reads: string[]; finish: (key: string, result: StoredFile | null | Error) => Promise<void> } {
  const reads: string[] = [];
  const open = new Map<string, (result: StoredFile | null | Error) => void>();
  const store = {
    readFile: (key: string) => {
      reads.push(key);
      return new Promise<StoredFile | null>((resolve, reject) => {
        open.set(key, (result) => (result instanceof Error ? reject(result) : resolve(result)));
      });
    },
    putFile: async (key: string) => key,
    removeFile: async () => undefined,
  } as unknown as CmsStore;
  const finish = async (key: string, result: StoredFile | null | Error): Promise<void> => {
    open.get(key)!(result);
    await new Promise((resolve) => setImmediate(resolve));
  };
  return { store, reads, finish };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("file cache", () => {
  test("requests for the same file share one read, and the file is kept for the next one", async () => {
    const { store, reads, finish } = slowStore();
    const cached = withFileCache(store, new FileCache(LIMITS));
    const both = [cached.readFile("a.jpg"), cached.readFile("a.jpg")];
    await finish("a.jpg", file());
    expect(await Promise.all(both)).toEqual([file(), file()]);
    expect(await cached.readFile("a.jpg")).toEqual(file());
    expect(reads).toEqual(["a.jpg"]);
  });

  test("runs only a few reads at a time; the rest wait, also after one fails", async () => {
    const { store, reads, finish } = slowStore();
    const cached = withFileCache(store, new FileCache(LIMITS));
    const all = ["a", "b", "c", "d"].map((key) => cached.readFile(key).catch(() => "failed"));
    expect(reads).toEqual(["a", "b"]);
    await finish("a", new Error("statement timeout"));
    expect(reads).toEqual(["a", "b", "c"]);
    await finish("b", file());
    await finish("c", file());
    await finish("d", file());
    expect(await Promise.all(all)).toEqual(["failed", file(), file(), file()]);

    // every place is free again
    void cached.readFile("e");
    void cached.readFile("f");
    void cached.readFile("g");
    expect(reads.slice(4)).toEqual(["e", "f"]);
  });

  test("asks again after a failed read and for a file that was not there", async () => {
    const { store, reads, finish } = slowStore();
    const cached = withFileCache(store, new FileCache(LIMITS));
    const failed = cached.readFile("a").catch((error: Error) => error.message);
    await finish("a", new Error("statement timeout"));
    expect(await failed).toBe("statement timeout");
    const missing = cached.readFile("a");
    await finish("a", null);
    expect(await missing).toBeNull();
    void cached.readFile("a");
    expect(reads).toEqual(["a", "a", "a"]);
  });

  test("drops the file used longest ago when the memory is full, and never keeps one that is too big", async () => {
    const { store, reads, finish } = slowStore();
    const cached = withFileCache(store, new FileCache(LIMITS));
    const load = async (key: string, size: number): Promise<void> => {
      const reading = cached.readFile(key);
      await finish(key, file(size));
      await reading;
    };
    await load("a", 40);
    await load("b", 40);
    await cached.readFile("a"); // now b is the one used longest ago
    await load("c", 40);
    await cached.readFile("a");
    await cached.readFile("c");
    expect(reads).toEqual(["a", "b", "c"]);
    await load("b", 40);
    expect(reads).toEqual(["a", "b", "c", "b"]);
    await load("huge", 101);
    await load("huge", 101);
    expect(reads.slice(4)).toEqual(["huge", "huge"]);
  });

  test("a deleted file is gone at once, also when it was being read", async () => {
    const { store, reads, finish } = slowStore();
    const cached = withFileCache(store, new FileCache(LIMITS));
    const reading = cached.readFile("a");
    await cached.removeFile("a");
    await finish("a", file());
    await reading;
    const again = cached.readFile("a");
    await finish("a", file());
    await again;
    await cached.removeFile("a");
    void cached.readFile("a");
    expect(reads).toEqual(["a", "a", "a"]);
  });

  test("reads a file again once it was kept for its time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { store, reads, finish } = slowStore();
    const cached = withFileCache(store, new FileCache(LIMITS));
    const reading = cached.readFile("a");
    await finish("a", file());
    await reading;
    vi.setSystemTime(Date.now() + LIMITS.maxAgeMs);
    void cached.readFile("a");
    expect(reads).toEqual(["a", "a"]);
  });
});
