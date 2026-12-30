/* ============================================================
   Local adapter: one JSON file per collection under the data
   folder, uploads under <data>/files. For development and tests.
   Writes are serialised per collection and replace the file
   atomically (temp file + rename).
   ============================================================ */
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { CmsError } from "@/lib/cms/result";
import { isSafeDocId, isSafeFileKey, type CmsStore, type Collection, type StoredDoc, type StoredFile } from "./types";

const FILES_DIR = "files";
const CONTENT_TYPE_SUFFIX = ".type";

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === "ENOENT";
}

function byPosition<T>(docs: readonly StoredDoc<T>[]): StoredDoc<T>[] {
  return [...docs].sort((a, b) => a.position - b.position);
}

/** Positions become 0…n-1 in the given order. */
function renumber<T>(docs: readonly StoredDoc<T>[]): StoredDoc<T>[] {
  return docs.map((doc, position) => (doc.position === position ? doc : { ...doc, position }));
}

/**
 * The time a replaced document is stamped with: now, but always later than its previous stamp, so two
 * saves within one millisecond still leave different versions (editors compare `updatedAt` to spot a stale save).
 */
function nextStamp(now: Date, previous: string): string {
  const after = new Date(previous).getTime() + 1;
  return new Date(Number.isNaN(after) ? now.getTime() : Math.max(now.getTime(), after)).toISOString();
}

export class FileStore implements CmsStore {
  private readonly queues = new Map<Collection, Promise<unknown>>();

  constructor(
    private readonly dir: string,
    private readonly fileUrl: (key: string) => string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private file(collection: Collection): string {
    return path.join(this.dir, `${collection}.json`);
  }

  private async read<T>(collection: Collection): Promise<StoredDoc<T>[]> {
    try {
      const raw = await readFile(this.file(collection), "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new CmsError("server", `${collection}.json is not a list`);
      return byPosition(parsed as StoredDoc<T>[]);
    } catch (error: unknown) {
      if (isMissing(error)) return [];
      throw error;
    }
  }

  private async write<T>(collection: Collection, docs: readonly StoredDoc<T>[]): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const target = this.file(collection);
    const temp = `${target}.${process.pid}.tmp`;
    await writeFile(temp, `${JSON.stringify(docs, null, 2)}\n`, "utf8");
    await rename(temp, target);
  }

  /** Run read-modify-write steps of one collection one after another. */
  private enqueue<R>(collection: Collection, task: () => Promise<R>): Promise<R> {
    const previous = this.queues.get(collection) ?? Promise.resolve();
    const next = previous.then(task, task);
    this.queues.set(
      collection,
      next.catch(() => undefined),
    );
    return next;
  }

  list<T>(collection: Collection): Promise<StoredDoc<T>[]> {
    return this.read<T>(collection);
  }

  async get<T>(collection: Collection, id: string): Promise<StoredDoc<T> | null> {
    const docs = await this.read<T>(collection);
    return docs.find((doc) => doc.id === id) ?? null;
  }

  put<T>(collection: Collection, id: string, data: T, position?: number): Promise<StoredDoc<T>> {
    if (!isSafeDocId(id)) return Promise.reject(new CmsError("validation", `Invalid document id: ${id}`));
    return this.enqueue(collection, async () => {
      const docs = await this.read<T>(collection);
      const existing = docs.find((doc) => doc.id === id);
      const now = this.now();
      if (existing) {
        const updated: StoredDoc<T> = { ...existing, data, updatedAt: nextStamp(now, existing.updatedAt) };
        await this.write(collection, docs.map((doc) => (doc.id === id ? updated : doc)));
        return updated;
      }
      const at = position === undefined ? docs.length : Math.max(0, Math.min(position, docs.length));
      const created: StoredDoc<T> = { id, position: at, updatedAt: now.toISOString(), data };
      const next = renumber([...docs.slice(0, at), created, ...docs.slice(at)]);
      await this.write(collection, next);
      return next[at];
    });
  }

  remove(collection: Collection, id: string): Promise<void> {
    return this.enqueue(collection, async () => {
      const docs = await this.read<unknown>(collection);
      const next = docs.filter((doc) => doc.id !== id);
      if (next.length === docs.length) return;
      await this.write(collection, renumber(next));
    });
  }

  reorder(collection: Collection, ids: readonly string[]): Promise<void> {
    return this.enqueue(collection, async () => {
      const docs = await this.read<unknown>(collection);
      const known = new Map(docs.map((doc) => [doc.id, doc]));
      const unique = new Set(ids);
      if (unique.size !== ids.length || ids.length !== docs.length || ids.some((id) => !known.has(id))) {
        throw new CmsError("conflict", "The list changed while it was being reordered");
      }
      const next = ids.map((id) => known.get(id) as StoredDoc<unknown>);
      await this.write(collection, renumber(next));
    });
  }

  private filePath(key: string): string {
    if (!isSafeFileKey(key)) throw new CmsError("validation", `Invalid file key: ${key}`);
    return path.join(this.dir, FILES_DIR, key);
  }

  async putFile(key: string, file: StoredFile): Promise<string> {
    const target = this.filePath(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.bytes);
    await writeFile(`${target}${CONTENT_TYPE_SUFFIX}`, file.contentType, "utf8");
    return this.fileUrl(key);
  }

  async removeFile(key: string): Promise<void> {
    const target = this.filePath(key);
    await rm(target, { force: true });
    await rm(`${target}${CONTENT_TYPE_SUFFIX}`, { force: true });
  }

  async readFile(key: string): Promise<StoredFile | null> {
    const target = this.filePath(key);
    try {
      const [bytes, contentType] = await Promise.all([readFile(target), readFile(`${target}${CONTENT_TYPE_SUFFIX}`, "utf8")]);
      return { bytes: new Uint8Array(bytes), contentType };
    } catch (error: unknown) {
      if (isMissing(error)) return null;
      throw error;
    }
  }
}
