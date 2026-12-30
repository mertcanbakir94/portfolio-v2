/* ============================================================
   Keeps file reads from flooding the database (production). Every
   size of an uploaded image is made from its original, so a visitor
   whose sizes are not in the CDN yet asks for many originals at once.
   Here requests for the same file share one read, only a few reads
   run at a time (the rest wait their turn), and the files read last
   stay in memory for the next size. Lives as long as the server
   instance; keys carry a hash of the content, so a kept file is
   never an outdated one.
   ============================================================ */
import type { CmsStore, StoredFile } from "./types";

export interface FileCacheLimits {
  /** Reads that may run at the same time. */
  parallelReads: number;
  /** Memory for kept files, in bytes. */
  maxBytes: number;
  /** How long a file is kept: one deleted through another instance is gone after this. */
  maxAgeMs: number;
}

const DEFAULT_LIMITS: FileCacheLimits = { parallelReads: 4, maxBytes: 64 * 1024 * 1024, maxAgeMs: 60 * 60 * 1000 };

interface Kept {
  file: StoredFile;
  readAt: number;
}

export class FileCache {
  /** Oldest use first (a Map keeps insertion order). */
  private readonly kept = new Map<string, Kept>();
  private readonly pending = new Map<string, Promise<StoredFile | null>>();
  private readonly waiting: (() => void)[] = [];
  private keptBytes = 0;
  private running = 0;

  constructor(private readonly limits: FileCacheLimits = DEFAULT_LIMITS) {}

  read(key: string, load: () => Promise<StoredFile | null>): Promise<StoredFile | null> {
    const known = this.kept.get(key);
    if (known && Date.now() - known.readAt < this.limits.maxAgeMs) {
      this.kept.delete(key);
      this.kept.set(key, known);
      return Promise.resolve(known.file);
    }
    const shared = this.pending.get(key);
    if (shared) return shared;

    const reading: Promise<StoredFile | null> = this.inTurn(load)
      .then((file) => {
        // Deleted or replaced while it was being read: hand it out, but do not keep it.
        if (file && this.pending.get(key) === reading) this.keep(key, file);
        return file;
      })
      .finally(() => {
        if (this.pending.get(key) === reading) this.pending.delete(key);
      });
    this.pending.set(key, reading);
    return reading;
  }

  forget(key: string): void {
    this.pending.delete(key);
    const known = this.kept.get(key);
    if (!known) return;
    this.kept.delete(key);
    this.keptBytes -= known.file.bytes.byteLength;
  }

  private async inTurn<T>(run: () => Promise<T>): Promise<T> {
    if (this.running < this.limits.parallelReads) this.running += 1;
    else await new Promise<void>((resolve) => this.waiting.push(resolve)); // takes over the place of a finished read
    try {
      return await run();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.running -= 1;
    }
  }

  private keep(key: string, file: StoredFile): void {
    const known = this.kept.get(key);
    if (known) this.keptBytes -= known.file.bytes.byteLength;
    this.kept.delete(key);
    this.kept.set(key, { file, readAt: Date.now() });
    this.keptBytes += file.bytes.byteLength;
    for (const [oldest, { file: old }] of this.kept) {
      if (this.keptBytes <= this.limits.maxBytes) break;
      this.kept.delete(oldest);
      this.keptBytes -= old.bytes.byteLength;
    }
  }
}

/** `store` with its file reads going through `cache`. */
export function withFileCache(store: CmsStore, cache: FileCache): CmsStore {
  const forgetAround = async <T>(key: string, write: () => Promise<T>): Promise<T> => {
    cache.forget(key);
    try {
      return await write();
    } finally {
      cache.forget(key);
    }
  };
  return {
    list: (collection) => store.list(collection),
    get: (collection, id) => store.get(collection, id),
    put: (collection, id, data, position) => store.put(collection, id, data, position),
    remove: (collection, id) => store.remove(collection, id),
    reorder: (collection, ids) => store.reorder(collection, ids),
    putFile: (key, file) => forgetAround(key, () => store.putFile(key, file)),
    removeFile: (key) => forgetAround(key, () => store.removeFile(key)),
    readFile: (key) => cache.read(key, () => store.readFile(key)),
  };
}
