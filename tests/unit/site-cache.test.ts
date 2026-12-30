// Tests of the site content's cache (lib/site-content/server.ts): shown content may come from it, access decisions may not.
import { beforeEach, describe, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  kept: new Map<string, unknown>(),
  tags: [] as string[],
  locked: {} as Record<string, { fingerprint: string; updatedAt: string }>,
  failing: false,
  releaseReads: 0,
}));

vi.mock("next/cache", () => ({
  unstable_cache: (load: () => Promise<unknown>, keys: string[], options: { tags: string[] }) => {
    state.tags.push(...options.tags);
    return async () => {
      const key = keys.join("/");
      if (!state.kept.has(key)) state.kept.set(key, await load());
      return state.kept.get(key);
    };
  },
}));
vi.mock("next/navigation", () => ({ unstable_rethrow: () => undefined }));
vi.mock("@/lib/cms/env", () => ({ cmsBackend: () => "supabase" }));
vi.mock("@/lib/cms/store", () => ({
  getStore: () => ({
    get: async () => {
      state.releaseReads += 1;
      if (state.failing) throw new Error("database away");
      return null; // nothing published: the content of the code files
    },
  }),
}));
vi.mock("@/lib/cms/services/access", () => ({
  listProjectLocks: async () => {
    if (state.failing) throw new Error("database away");
    return state.locked;
  },
}));

const { getGatedContent, getPrerenderContent, getSiteContent } = await import("@/lib/site-content/server");

const LOCK = { fingerprint: "mark-1", updatedAt: "2026-12-29T10:00:00.000Z" };

beforeEach(() => {
  state.kept.clear();
  state.locked = {};
  state.failing = false;
  state.releaseReads = 0;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("the site's cached content", () => {
  test("a second visit reads nothing from the database", async () => {
    await getSiteContent();
    await getSiteContent();

    expect(state.releaseReads).toBe(1);
    expect(new Set(state.tags)).toEqual(new Set(["site-content"]));
  });

  test("a new password holds for access at once, even while the cache still says open", async () => {
    const { projects } = await getSiteContent();
    state.locked = { [projects[0].slug]: LOCK };

    expect((await getSiteContent()).locks).toEqual({});
    expect((await getGatedContent()).locks).toEqual({ [projects[0].slug]: "mark-1" });
  });

  test("with the database away everything is locked, and that answer is not kept", async () => {
    state.failing = true;
    const { projects, locks } = await getGatedContent();
    expect(Object.keys(locks)).toHaveLength(projects.length);
    expect(Object.keys((await getSiteContent()).locks)).toHaveLength(projects.length);

    state.failing = false;
    expect((await getSiteContent()).locks).toEqual({});
  });

  test("a prerendered page is never made from the fallback", async () => {
    state.failing = true;
    await expect(getPrerenderContent()).rejects.toThrow("keeping the last prerendered page");

    state.failing = false;
    expect((await getPrerenderContent()).projects.length).toBeGreaterThan(0);
  });
});
