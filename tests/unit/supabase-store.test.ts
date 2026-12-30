import { describe, expect, test } from "vitest";
import { SupabaseStore } from "@/lib/cms/store/supabase-store";

const CONFIG = { url: "https://example.supabase.co", key: "sb_publishable_x", serverToken: "server-token" };

interface Call {
  url: string;
  body: Record<string, unknown>;
  headers: Record<string, string>;
}

/** A fetch stand-in that records each call and answers from a queue. */
function fakeFetch(responses: { status: number; body: unknown }[]): { fetcher: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const queue = [...responses];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)), headers: init.headers as Record<string, string> });
    const next = queue.shift() ?? { status: 204, body: null };
    const text = next.body === null ? "" : JSON.stringify(next.body);
    return new Response(text || null, { status: next.status });
  }) as unknown as typeof fetch;
  return { fetcher, calls };
}

const ROW = { id: "tovivu", position: 0, updated_at: "2026-11-23T07:49:24.296262+00:00", data: { a: 1 } };

describe("supabase store", () => {
  test("sends the publishable key and the server token with every call", async () => {
    const { fetcher, calls } = fakeFetch([{ status: 200, body: [ROW] }]);
    const store = new SupabaseStore(CONFIG, (key) => `/files/${key}`, fetcher);
    const docs = await store.list("projects");
    expect(calls[0].url).toBe("https://example.supabase.co/rest/v1/rpc/cms_list");
    expect(calls[0].headers.apikey).toBe("sb_publishable_x");
    expect(calls[0].body).toEqual({ p_token: "server-token", p_collection: "projects" });
    expect(docs).toEqual([{ id: "tovivu", position: 0, updatedAt: "2026-11-23T07:49:24.296Z", data: { a: 1 } }]);
  });

  test("returns null for a missing document and the stored one otherwise", async () => {
    const { fetcher } = fakeFetch([{ status: 200, body: [] }, { status: 200, body: [ROW] }]);
    const store = new SupabaseStore(CONFIG, (key) => key, fetcher);
    expect(await store.get("projects", "nope")).toBeNull();
    expect((await store.get("projects", "tovivu"))?.id).toBe("tovivu");
  });

  test("puts a document at a position and refuses unsafe ids without calling the API", async () => {
    const { fetcher, calls } = fakeFetch([{ status: 200, body: [ROW] }]);
    const store = new SupabaseStore(CONFIG, (key) => key, fetcher);
    await store.put("activity", "a-1", { x: 1 }, 0);
    expect(calls[0].body).toMatchObject({ p_collection: "activity", p_id: "a-1", p_data: { x: 1 }, p_position: 0 });
    await expect(store.put("activity", "../x", {})).rejects.toMatchObject({ code: "validation" });
    expect(calls).toHaveLength(1);
  });

  test("turns a changed-list error into a conflict and other errors into a server error", async () => {
    const { fetcher } = fakeFetch([
      { status: 400, body: { code: "40001", message: "cms: the list changed" } },
      { status: 401, body: { code: "42501", message: "cms: not allowed" } },
    ]);
    const store = new SupabaseStore(CONFIG, (key) => key, fetcher);
    await expect(store.reorder("projects", ["a"])).rejects.toMatchObject({ code: "conflict" });
    await expect(store.remove("projects", "a")).rejects.toMatchObject({ code: "server" });
  });

  test("stores files as base64 and reads them back", async () => {
    const bytes = new Uint8Array([137, 80, 78, 71]);
    const { fetcher, calls } = fakeFetch([
      { status: 204, body: null },
      { status: 200, body: [{ content_type: "image/png", base64: Buffer.from(bytes).toString("base64") }] },
      { status: 200, body: [] },
    ]);
    const store = new SupabaseStore(CONFIG, (key) => `/files/${key}`, fetcher);
    expect(await store.putFile("site/a.png", { bytes, contentType: "image/png" })).toBe("/files/site/a.png");
    expect(calls[0].body).toMatchObject({ p_key: "site/a.png", p_content_type: "image/png", p_base64: "iVBORw==" });
    expect(await store.readFile("site/a.png")).toEqual({ bytes, contentType: "image/png" });
    expect(await store.readFile("site/b.png")).toBeNull();
    expect(await store.readFile("../secret")).toBeNull();
    await expect(store.removeFile("../x")).rejects.toMatchObject({ code: "validation" });
  });
});
