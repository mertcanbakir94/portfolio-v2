import { describe, expect, it, vi } from "vitest";
import { MemoryAttempts, SupabaseAttempts } from "@/lib/cms/auth/attempts";

const config = { url: "https://db.example", key: "pk", serverToken: "server-token" };

function fakeFetch(reply: (body: Record<string, unknown>) => Response) {
  const calls: Record<string, unknown>[] = [];
  const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    calls.push(body);
    return reply(body);
  });
  return { fetcher: fetcher as unknown as typeof fetch, calls };
}

describe("MemoryAttempts", () => {
  it("blocks after the limit and allows again after reset", async () => {
    const attempts = new MemoryAttempts("login", 2, 60_000);
    await attempts.hit("a");
    expect((await attempts.check("a")).allowed).toBe(true);
    await attempts.hit("a");
    expect((await attempts.check("a")).allowed).toBe(false);
    await attempts.reset("a");
    expect((await attempts.check("a")).allowed).toBe(true);
  });
});

describe("SupabaseAttempts", () => {
  it("sends a hashed key, never the raw one, with the server token", async () => {
    const { fetcher, calls } = fakeFetch(() => new Response("0", { status: 200 }));
    const attempts = new SupabaseAttempts(config, "unlock-client", 5, 15 * 60_000, fetcher);
    await attempts.hit("203.0.113.7|tovivu");
    expect(calls[0]).toMatchObject({ p_token: "server-token", p_action: "hit", p_bucket: "unlock-client", p_max: 5, p_window_seconds: 900 });
    expect(calls[0].p_key_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(calls[0])).not.toContain("203.0.113.7");
  });

  it("reads the wait time the database returns", async () => {
    const { fetcher } = fakeFetch(() => new Response("42000", { status: 200 }));
    const attempts = new SupabaseAttempts(config, "login-email", 20, 60_000, fetcher);
    expect(await attempts.check("owner")).toEqual({ allowed: false, retryAfterMs: 42000 });
  });

  it("falls back to counting in memory when the database cannot be reached", async () => {
    const { fetcher } = fakeFetch(() => new Response("{}", { status: 500 }));
    const attempts = new SupabaseAttempts(config, "login-client", 1, 60_000, fetcher);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await attempts.check("x")).allowed).toBe(true);
    await attempts.hit("x");
    expect((await attempts.check("x")).allowed).toBe(false);
  });
});
