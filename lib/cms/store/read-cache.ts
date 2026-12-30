/* ============================================================
   A read-through cache over a store, for the life of one request.
   The panel layout and the page under it ask for the same
   documents (projects, settings, the change log…), and in
   production every read is a round trip to Supabase. Any write
   empties the cache, so a server action that reads after it
   writes always sees its own change. Files are never cached.
   ============================================================ */
import type { CmsStore, Collection, StoredDoc } from "./types";

type Pending<V> = Map<string, Promise<V>>;

/** Remember a read; a read that fails is forgotten, so the next caller tries again. */
function remember<V>(cache: Pending<V>, key: string, load: () => Promise<V>): Promise<V> {
  const known = cache.get(key);
  if (known) return known;
  const loading = load();
  cache.set(key, loading);
  loading.catch(() => {
    if (cache.get(key) === loading) cache.delete(key);
  });
  return loading;
}

export function withReadCache(store: CmsStore): CmsStore {
  let lists: Pending<StoredDoc<unknown>[]> = new Map();
  let docs: Pending<StoredDoc<unknown> | null> = new Map();
  const forget = (): void => {
    lists = new Map();
    docs = new Map();
  };

  /** Empty the cache before the write (no read may start from the old state) and after it. */
  async function write<T>(run: () => Promise<T>): Promise<T> {
    forget();
    try {
      return await run();
    } finally {
      forget();
    }
  }

  return {
    list: <T>(collection: Collection) => remember(lists, collection, () => store.list<unknown>(collection)) as Promise<StoredDoc<T>[]>,
    get: <T>(collection: Collection, id: string) => remember(docs, `${collection}/${id}`, () => store.get<unknown>(collection, id)) as Promise<StoredDoc<T> | null>,
    put: <T>(collection: Collection, id: string, data: T, position?: number) => write(() => store.put(collection, id, data, position)),
    remove: (collection, id) => write(() => store.remove(collection, id)),
    reorder: (collection, ids) => write(() => store.reorder(collection, ids)),
    putFile: (key, file) => store.putFile(key, file),
    removeFile: (key) => store.removeFile(key),
    readFile: (key) => store.readFile(key),
  };
}
