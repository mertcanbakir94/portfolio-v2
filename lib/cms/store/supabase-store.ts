/* ============================================================
   Supabase adapter (production). Talks to the database functions
   in supabase/migrations/0001_cms.sql over the REST API. Every call
   carries the server token (CMS_SERVER_TOKEN), which only this
   server knows; the tables themselves are closed to the API.
   Uploaded files are kept in the database and served by the app
   (app/panel/media/file/[...key]/route.ts).
   ============================================================ */
import type { SupabaseConfig } from "@/lib/cms/env";
import { CmsError } from "@/lib/cms/result";
import { isSafeDocId, isSafeFileKey, type CmsStore, type Collection, type StoredDoc, type StoredFile } from "./types";

type Fetch = typeof fetch;

interface Row {
  id: string;
  position: number;
  updated_at: string;
  data: unknown;
}

interface FileRow {
  content_type: string;
  base64: string;
}

/** Postgres error code raised by cms_reorder when the list changed meanwhile. */
const SERIALIZATION_FAILURE = "40001";

function toDoc<T>(row: Row): StoredDoc<T> {
  return { id: row.id, position: row.position, updatedAt: new Date(row.updated_at).toISOString(), data: row.data as T };
}

function errorCode(text: string): string | undefined {
  try {
    return (JSON.parse(text) as { code?: string }).code;
  } catch {
    return undefined;
  }
}

export class SupabaseStore implements CmsStore {
  constructor(
    private readonly config: SupabaseConfig,
    private readonly fileUrl: (key: string) => string,
    private readonly fetcher: Fetch = fetch,
  ) {}

  /** Call a cms_* function. Returns the parsed JSON body (null for functions that return nothing). */
  private async rpc<R>(fn: string, args: Record<string, unknown>): Promise<R> {
    const response = await this.fetcher(`${this.config.url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: this.config.key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: this.config.serverToken, ...args }),
      cache: "no-store",
    });
    const text = await response.text();
    if (!response.ok) {
      const code = errorCode(text) === SERIALIZATION_FAILURE ? "conflict" : "server";
      throw new CmsError(code, `${fn} failed (${response.status}): ${text.slice(0, 200)}`);
    }
    return (text ? JSON.parse(text) : null) as R;
  }

  async list<T>(collection: Collection): Promise<StoredDoc<T>[]> {
    const rows = await this.rpc<Row[]>("cms_list", { p_collection: collection });
    return rows.map((row) => toDoc<T>(row));
  }

  async get<T>(collection: Collection, id: string): Promise<StoredDoc<T> | null> {
    const rows = await this.rpc<Row[]>("cms_get", { p_collection: collection, p_id: id });
    return rows[0] ? toDoc<T>(rows[0]) : null;
  }

  async put<T>(collection: Collection, id: string, data: T, position?: number): Promise<StoredDoc<T>> {
    if (!isSafeDocId(id)) throw new CmsError("validation", `Invalid document id: ${id}`);
    const rows = await this.rpc<Row[]>("cms_put", { p_collection: collection, p_id: id, p_data: data, p_position: position ?? null });
    if (!rows[0]) throw new CmsError("server", "cms_put returned nothing");
    return toDoc<T>(rows[0]);
  }

  async remove(collection: Collection, id: string): Promise<void> {
    await this.rpc("cms_remove", { p_collection: collection, p_id: id });
  }

  async reorder(collection: Collection, ids: readonly string[]): Promise<void> {
    await this.rpc("cms_reorder", { p_collection: collection, p_ids: [...ids] });
  }

  async putFile(key: string, file: StoredFile): Promise<string> {
    if (!isSafeFileKey(key)) throw new CmsError("validation", `Invalid file key: ${key}`);
    await this.rpc("cms_file_put", { p_key: key, p_content_type: file.contentType, p_base64: Buffer.from(file.bytes).toString("base64") });
    return this.fileUrl(key);
  }

  async removeFile(key: string): Promise<void> {
    if (!isSafeFileKey(key)) throw new CmsError("validation", `Invalid file key: ${key}`);
    await this.rpc("cms_file_remove", { p_key: key });
  }

  async readFile(key: string): Promise<StoredFile | null> {
    if (!isSafeFileKey(key)) return null;
    const rows = await this.rpc<FileRow[]>("cms_file_get", { p_key: key });
    const row = rows[0];
    return row ? { bytes: new Uint8Array(Buffer.from(row.base64, "base64")), contentType: row.content_type } : null;
  }
}
