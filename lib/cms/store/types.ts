/* ============================================================
   Storage port of the panel. Content is kept as ordered documents
   per collection; files (uploads) live beside them. Two adapters:
   local files (development, tests) and Supabase (production).
   ============================================================ */

export const COLLECTIONS = ["projects", "roles", "singletons", "media", "activity", "releases"] as const;
export type Collection = (typeof COLLECTIONS)[number];

export interface StoredDoc<T> {
  id: string;
  /** Order within the collection, 0-based. */
  position: number;
  /** ISO 8601, UTC. */
  updatedAt: string;
  data: T;
}

export interface StoredFile {
  bytes: Uint8Array;
  contentType: string;
}

export interface CmsStore {
  /** Documents of a collection, ordered by position. */
  list<T>(collection: Collection): Promise<StoredDoc<T>[]>;
  get<T>(collection: Collection, id: string): Promise<StoredDoc<T> | null>;
  /** Create or replace a document. A new document goes to the end unless `position` is given. */
  put<T>(collection: Collection, id: string, data: T, position?: number): Promise<StoredDoc<T>>;
  remove(collection: Collection, id: string): Promise<void>;
  /** Set the order of a collection: `ids` lists every document, first to last. */
  reorder(collection: Collection, ids: readonly string[]): Promise<void>;
  /** Store a file and return the URL it can be loaded from. */
  putFile(key: string, file: StoredFile): Promise<string>;
  removeFile(key: string): Promise<void>;
  /** Read a file back (the local adapter serves uploads through a route handler). */
  readFile(key: string): Promise<StoredFile | null>;
}

/** Keys are "folder/name.ext": lowercase letters, digits, dot, dash, underscore; no "..". */
const FILE_KEY_PATTERN = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/;

export function isSafeFileKey(key: string): boolean {
  return key.length <= 300 && FILE_KEY_PATTERN.test(key) && !key.includes("..");
}

const DOC_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,79}$/;

export function isSafeDocId(id: string): boolean {
  return DOC_ID_PATTERN.test(id);
}
