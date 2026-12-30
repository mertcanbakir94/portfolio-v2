import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { hashPassword, passwordFingerprint, verifyPassword } from "@/lib/cms/auth/password";
import { RateLimiter, strictest } from "@/lib/cms/auth/rate-limit";
import { signSession, verifySession } from "@/lib/cms/auth/session-token";
import { ensureSeeded, getHome, getProject, getSettings, isSeeded, listMedia, listProjects, listRoles } from "@/lib/cms/content";
import { cmsBackend, dataDir, localAuthConfig, supabaseConfig } from "@/lib/cms/env";
import { HOME_SECTIONS, homeSection } from "@/lib/cms/home-config";
import { CmsError, fail, ok, parseInput, toResult } from "@/lib/cms/result";
import { isPanelHost, isPanelPath, joinPanelPath, panelContentSecurityPolicy, panelPathAllowed } from "@/lib/cms/routing";
import { projectSchema, roleSchema, statSchema } from "@/lib/cms/schema";
import { buildSeed, slugify, toYearMonth } from "@/lib/cms/seed";
import { listActivity, logActivity } from "@/lib/cms/services/activity";
import { getOverview } from "@/lib/cms/services/overview";
import { getPublishState, publish } from "@/lib/cms/services/publish";
import { FileStore } from "@/lib/cms/store/file-store";
import { isSafeDocId, isSafeFileKey } from "@/lib/cms/store/types";
import { analyzeTranslations, coverage, missingCount } from "@/lib/cms/translation";

const PUBLIC_DIR = path.join(process.cwd(), "assets");

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-test-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("routing", () => {
  test("recognises the panel host in production and in development", () => {
    expect(isPanelHost("panel.mertcanbakir.com")).toBe(true);
    expect(isPanelHost("panel.localhost:3000")).toBe(true);
    expect(isPanelHost("www.mertcanbakir.com")).toBe(false);
    expect(isPanelHost(null)).toBe(false);
  });

  test("accepts only the configured host in production, whatever else starts with panel.", () => {
    const production = { PANEL_HOST: "panel.mertcanbakir.com", NODE_ENV: "production" };
    expect(isPanelHost("panel.mertcanbakir.com", production)).toBe(true);
    expect(isPanelHost("PANEL.mertcanbakir.com:443", production)).toBe(true);
    expect(isPanelHost("panel.attacker.example", production)).toBe(false);
    expect(isPanelHost("panel.localhost:3000", production)).toBe(false);
    expect(isPanelHost("panel.localhost:3000", { PANEL_HOST: "panel.mertcanbakir.com", NODE_ENV: "development" })).toBe(true);
  });

  test("builds a nonce-based policy and allows eval only in development", () => {
    const production = panelContentSecurityPolicy("abc123", false);
    expect(production).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(production).toContain("frame-ancestors 'none'");
    expect(production).toContain("object-src 'none'");
    expect(production).not.toContain("unsafe-eval");
    expect(panelContentSecurityPolicy("abc123", true)).toContain("'unsafe-eval'");
  });

  test("matches /panel and its children but not look-alike paths", () => {
    expect(isPanelPath("/panel")).toBe(true);
    expect(isPanelPath("/panel/projects")).toBe(true);
    expect(isPanelPath("/panels")).toBe(false);
  });

  test("allows the /panel path outside production, or with the override", () => {
    expect(panelPathAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(panelPathAllowed({ NODE_ENV: "production" })).toBe(false);
    expect(panelPathAllowed({ NODE_ENV: "production", PANEL_ALLOW_PATH: "1" })).toBe(true);
  });

  test("joins the base with panel paths", () => {
    expect(joinPanelPath("", "/projects")).toBe("/projects");
    expect(joinPanelPath("", "/")).toBe("/");
    expect(joinPanelPath("/panel", "/")).toBe("/panel");
    expect(joinPanelPath("/panel", "media")).toBe("/panel/media");
  });
});

describe("env", () => {
  test("uses local files when no Supabase keys are set", () => {
    expect(cmsBackend({})).toBe("local");
    expect(supabaseConfig({})).toBeNull();
  });

  test("switches to Supabase when url and key are set", () => {
    const env = { SUPABASE_URL: "https://example.supabase.co/", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x", CMS_SERVER_TOKEN: "t".repeat(43) };
    expect(cmsBackend(env)).toBe("supabase");
    expect(supabaseConfig(env)).toEqual({ url: "https://example.supabase.co", key: "sb_publishable_x", serverToken: "t".repeat(43) });
    // all three are needed: without the server token the database refuses every call
    expect(supabaseConfig({ ...env, CMS_SERVER_TOKEN: undefined })).toBeNull();
  });

  test("returns local sign-in settings only when complete and the secret is long enough", () => {
    const base = { PANEL_ADMIN_EMAIL: " Owner@Example.test ", PANEL_ADMIN_PASSWORD_HASH: "scrypt:aa:bb" };
    expect(localAuthConfig(base)).toBeNull();
    expect(localAuthConfig({ ...base, PANEL_SESSION_SECRET: "short" })).toBeNull();
    expect(localAuthConfig({ ...base, PANEL_SESSION_SECRET: "s".repeat(32) })?.email).toBe("owner@example.test");
  });

  test("resolves the data folder from the environment", () => {
    expect(dataDir({ CMS_DATA_DIR: "/tmp/cms-x" })).toBe("/tmp/cms-x");
    expect(dataDir({})).toBe(path.join(process.cwd(), ".data", "cms"));
  });
});

describe("session token", () => {
  const secret = "s".repeat(40);

  test("verifies a token it signed", () => {
    const token = signSession({ sub: "owner@example.test", exp: 2000 }, secret);
    expect(verifySession(token, secret, 1000)).toEqual({ sub: "owner@example.test", exp: 2000 });
  });

  test("keeps the password mark and rejects a mark that is not text", () => {
    const token = signSession({ sub: "owner@example.test", exp: 2000, ver: "a1b2" }, secret);
    expect(verifySession(token, secret, 1000)?.ver).toBe("a1b2");
    const body = Buffer.from(JSON.stringify({ sub: "owner@example.test", exp: 2000, ver: 7 })).toString("base64url");
    const mac = signSession(JSON.parse(Buffer.from(body, "base64url").toString("utf8")), secret).split(".")[1];
    expect(verifySession(`${body}.${mac}`, secret, 1000)).toBeNull();
  });

  test("rejects an expired token", () => {
    const token = signSession({ sub: "owner@example.test", exp: 2000 }, secret);
    expect(verifySession(token, secret, 2000)).toBeNull();
  });

  test("rejects a token signed with another secret or tampered with", () => {
    const token = signSession({ sub: "owner@example.test", exp: 2000 }, secret);
    const [body, mac] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "attacker@example.test", exp: 9999 })).toString("base64url");
    expect(verifySession(token, "x".repeat(40), 1000)).toBeNull();
    expect(verifySession(`${forged}.${mac}`, secret, 1000)).toBeNull();
    expect(verifySession(body, secret, 1000)).toBeNull();
    expect(verifySession(undefined, secret, 1000)).toBeNull();
  });

  test("rejects a correctly signed token whose payload is not a session", () => {
    const body = Buffer.from(JSON.stringify({ sub: "", exp: "soon" })).toString("base64url");
    const signed = signSession({ sub: "x", exp: 1 }, secret).split(".")[1];
    expect(verifySession(`${body}.${signed}`, secret, 0)).toBeNull();
  });
});

describe("password", () => {
  test("accepts the right password and rejects a wrong one", async () => {
    const stored = hashPassword("correct horse battery");
    expect(stored.startsWith("scrypt:")).toBe(true);
    expect(stored).not.toContain("$");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterx", stored)).toBe(false);
  });

  test("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "bcrypt:aa:bb")).toBe(false);
    expect(await verifyPassword("x", "scrypt:aa:bb")).toBe(false);
  });

  test("marks each stored hash differently without revealing it", () => {
    const first = hashPassword("one password here");
    const second = hashPassword("another password");
    expect(passwordFingerprint(first)).toHaveLength(16);
    expect(passwordFingerprint(first)).toBe(passwordFingerprint(first));
    expect(passwordFingerprint(first)).not.toBe(passwordFingerprint(second));
    expect(first).not.toContain(passwordFingerprint(first));
  });
});

describe("rate limiter", () => {
  test("blocks after the maximum number of failed attempts and recovers after the window", () => {
    let now = 0;
    const limiter = new RateLimiter(3, 1000, () => now);
    for (let i = 0; i < 3; i += 1) {
      expect(limiter.check("ip|mail").allowed).toBe(true);
      limiter.hit("ip|mail");
      now += 100;
    }
    const blocked = limiter.check("ip|mail");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(700);
    now = 1001;
    expect(limiter.check("ip|mail").allowed).toBe(true);
  });

  test("drops keys whose attempts have expired, so the map cannot grow without bound", () => {
    let now = 0;
    const limiter = new RateLimiter(3, 1000, () => now);
    for (let i = 0; i < 600; i += 1) limiter.hit(`spoofed-${i}`);
    expect(limiter.size).toBe(600);
    now = 5000;
    limiter.hit("fresh");
    expect(limiter.size).toBe(1);
  });

  test("combines limits: blocked if any is blocked, waiting for the longest", () => {
    expect(strictest([{ allowed: true, retryAfterMs: 0 }, { allowed: true, retryAfterMs: 0 }])).toEqual({ allowed: true, retryAfterMs: 0 });
    expect(strictest([{ allowed: false, retryAfterMs: 300 }, { allowed: true, retryAfterMs: 0 }, { allowed: false, retryAfterMs: 900 }])).toEqual({ allowed: false, retryAfterMs: 900 });
  });

  test("forgets attempts after a reset and keeps keys apart", () => {
    const limiter = new RateLimiter(1, 1000, () => 0);
    limiter.hit("a");
    expect(limiter.check("a").allowed).toBe(false);
    expect(limiter.check("b").allowed).toBe(true);
    limiter.reset("a");
    expect(limiter.check("a").allowed).toBe(true);
  });
});

describe("result envelope", () => {
  test("wraps success and failure", () => {
    expect(ok(1)).toEqual({ ok: true, data: 1 });
    expect(fail("notFound")).toEqual({ ok: false, code: "notFound" });
  });

  test("parseInput returns parsed data or throws a validation error with field paths", () => {
    expect(parseInput(statSchema, { id: "s", value: "~30%", label: { en: "a", tr: "b" } }).value).toBe("~30%");
    try {
      parseInput(statSchema, { id: "s", value: "many", label: { en: "a", tr: "b" } });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(CmsError);
      expect((error as CmsError).fieldErrors).toEqual({ value: "statValue" });
    }
  });

  test("toResult maps known errors to their code and hides unknown ones", async () => {
    expect(await toResult(async () => 5)).toEqual({ ok: true, data: 5 });
    expect(await toResult(async () => Promise.reject(new CmsError("conflict")))).toEqual({ ok: false, code: "conflict" });
    const original = console.error;
    console.error = () => undefined;
    try {
      expect(await toResult(async () => Promise.reject(new Error("db password leaked")))).toEqual({ ok: false, code: "server" });
    } finally {
      console.error = original;
    }
  });
});

describe("store keys", () => {
  test("accepts plain document ids and rejects unsafe ones", () => {
    expect(isSafeDocId("tovivu")).toBe(true);
    expect(isSafeDocId("../etc")).toBe(false);
    expect(isSafeDocId("")).toBe(false);
  });

  test("accepts nested file keys and rejects traversal", () => {
    expect(isSafeFileKey("tovivu/home-1a2b.png")).toBe(true);
    expect(isSafeFileKey("../secret.png")).toBe(false);
    expect(isSafeFileKey("a/../b.png")).toBe(false);
    expect(isSafeFileKey("/abs.png")).toBe(false);
  });
});

describe("file store", () => {
  test("returns an empty list for a collection that was never written", async () => {
    expect(await store.list("projects")).toEqual([]);
    expect(await store.get("projects", "nope")).toBeNull();
  });

  test("appends new documents and keeps the position on update", async () => {
    await store.put("roles", "a", { n: 1 });
    await store.put("roles", "b", { n: 2 });
    const updated = await store.put("roles", "a", { n: 3 });
    expect(updated.position).toBe(0);
    expect((await store.list<{ n: number }>("roles")).map((doc) => [doc.id, doc.position, doc.data.n])).toEqual([
      ["a", 0, 3],
      ["b", 1, 2],
    ]);
  });

  test("inserts at a position and renumbers the rest", async () => {
    await store.put("roles", "a", {});
    await store.put("roles", "b", {});
    await store.put("roles", "first", {}, 0);
    expect((await store.list("roles")).map((doc) => doc.id)).toEqual(["first", "a", "b"]);
    expect((await store.list("roles")).map((doc) => doc.position)).toEqual([0, 1, 2]);
  });

  test("removes a document and closes the gap; removing a missing one is a no-op", async () => {
    await store.put("roles", "a", {});
    await store.put("roles", "b", {});
    await store.put("roles", "c", {});
    await store.remove("roles", "b");
    await store.remove("roles", "missing");
    expect((await store.list("roles")).map((doc) => [doc.id, doc.position])).toEqual([
      ["a", 0],
      ["c", 1],
    ]);
  });

  test("reorders a collection and refuses a list that does not match", async () => {
    await store.put("roles", "a", {});
    await store.put("roles", "b", {});
    await store.put("roles", "c", {});
    await store.reorder("roles", ["c", "a", "b"]);
    expect((await store.list("roles")).map((doc) => doc.id)).toEqual(["c", "a", "b"]);
    await expect(store.reorder("roles", ["c", "a"])).rejects.toMatchObject({ code: "conflict" });
    await expect(store.reorder("roles", ["c", "a", "a"])).rejects.toMatchObject({ code: "conflict" });
    await expect(store.reorder("roles", ["c", "a", "x"])).rejects.toMatchObject({ code: "conflict" });
  });

  test("keeps every document when many writes run at once", async () => {
    await Promise.all(Array.from({ length: 25 }, (_, i) => store.put("media", `m${i}`, { i })));
    const docs = await store.list("media");
    expect(docs).toHaveLength(25);
    expect(new Set(docs.map((doc) => doc.position)).size).toBe(25);
  });

  test("rejects unsafe document ids", async () => {
    await expect(store.put("roles", "../x", {})).rejects.toMatchObject({ code: "validation" });
  });

  test("stores, reads and removes a file, and refuses unsafe keys", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    expect(await store.putFile("tovivu/a.png", { bytes, contentType: "image/png" })).toBe("/files/tovivu/a.png");
    expect(await store.readFile("tovivu/a.png")).toEqual({ bytes, contentType: "image/png" });
    await store.removeFile("tovivu/a.png");
    expect(await store.readFile("tovivu/a.png")).toBeNull();
    await expect(store.putFile("../a.png", { bytes, contentType: "image/png" })).rejects.toMatchObject({ code: "validation" });
  });

  test("fails loudly when a collection file is not a list", async () => {
    await store.put("roles", "a", {});
    const { writeFile } = await import("node:fs/promises");
    await writeFile(path.join(dir, "roles.json"), "{}", "utf8");
    await expect(store.list("roles")).rejects.toBeInstanceOf(CmsError);
  });

  test("writes ISO timestamps from the injected clock", async () => {
    const fixed = new FileStore(dir, (key) => key, () => new Date("2026-01-02T03:04:05.000Z"));
    const doc = await fixed.put("roles", "a", {});
    expect(doc.updatedAt).toBe("2026-01-02T03:04:05.000Z");
    expect(JSON.parse(await readFile(path.join(dir, "roles.json"), "utf8"))[0].updatedAt).toBe("2026-01-02T03:04:05.000Z");
  });
});

describe("translations", () => {
  test("counts a field once and reports the empty language", () => {
    const stats = analyzeTranslations({ title: { en: "Hi", tr: "" }, lead: { en: "A", tr: "B" }, unused: { en: " ", tr: "" } });
    expect(stats.total).toBe(2);
    expect(stats.filled).toEqual({ en: 2, tr: 1 });
    expect(stats.gaps).toEqual([{ path: "title", missing: "tr" }]);
    expect(coverage(stats)).toEqual({ en: 100, tr: 50 });
    expect(missingCount(stats)).toEqual({ en: 0, tr: 1 });
  });

  test("walks lists and nested objects, treats list pairs as one field and skips blocks", () => {
    const stats = analyzeTranslations({
      sections: [{ chips: { en: ["a", "b"], tr: [] }, blocks: [{ text: { en: "x", tr: "" } }] }],
      plain: "text",
      count: 3,
    });
    expect(stats.total).toBe(1);
    expect(stats.gaps).toEqual([{ path: "sections.0.chips", missing: "tr" }]);
  });

  test("reports full coverage for content with nothing to translate", () => {
    expect(coverage(analyzeTranslations({}))).toEqual({ en: 100, tr: 100 });
  });
});

describe("seed", () => {
  test("converts career dates and slugs Turkish names", () => {
    expect(toYearMonth("Sep 2025")).toBe("2025-09");
    expect(() => toYearMonth("Eyl 2025")).toThrow();
    expect(slugify("Şipşak Kurye / İstanbul")).toBe("sipsak-kurye-istanbul");
  });

  test("builds valid content from the site: nine projects, four roles, every home field", async () => {
    const seed = await buildSeed(PUBLIC_DIR);
    expect(seed.projects.map((project) => project.id)).toEqual(["tovivu", "caregarden", "uyar-global", "swipix", "online-healthcare-platform", "holacon", "sipsak-kurye", "worktivity", "dopinger"]);
    // As on the site today: Tovivu, CareGarden, Uyar Global and Swipix are published, the parked case studies start in the archive.
    expect(seed.projects.filter((project) => project.data.status === "published").map((project) => project.id)).toEqual(["tovivu", "caregarden", "uyar-global", "swipix"]);
    for (const project of seed.projects) expect(projectSchema.safeParse(project.data).success).toBe(true);
    expect(seed.roles).toHaveLength(4);
    for (const role of seed.roles) expect(roleSchema.safeParse(role.data).success).toBe(true);
    for (const section of HOME_SECTIONS) {
      for (const field of section.fields) {
        expect(seed.home.sections[section.id]?.[field.key]?.en, `${section.id}.${field.key}`).toBeTruthy();
        expect(seed.home.sections[section.id]?.[field.key]?.tr, `${section.id}.${field.key}`).toBeTruthy();
      }
    }
    expect(seed.home.stats.map((stat) => stat.value)).toEqual(["7+", "10+", "5", "~30%"]);
    expect(seed.settings.url).toBe("https://www.mertcanbakir.com");
    expect(seed.media.length).toBeGreaterThan(0);
    expect(seed.media.every((item) => item.data.url.startsWith("/work/"))).toBe(true);
  });

  test("returns no media when the public folder has no work images", async () => {
    expect((await buildSeed(dir)).media).toEqual([]);
  });

  test("looks up a home section and rejects an unknown id", () => {
    expect(homeSection("hero").fields[0].key).toBe("lead");
    expect(() => homeSection("nope" as never)).toThrow();
  });
});

describe("content, activity, publish and overview", () => {
  const seed = () => buildSeed(PUBLIC_DIR);

  test("seeds an empty store once", async () => {
    expect(await isSeeded(store)).toBe(false);
    expect(await ensureSeeded(store, seed)).toBe(true);
    expect(await ensureSeeded(store, seed)).toBe(false);
    expect(await listProjects(store)).toHaveLength(9);
    expect(await listRoles(store)).toHaveLength(4);
    expect((await getProject(store, "tovivu"))?.data.title.en).toBe("Tovivu");
    expect((await getSettings(store)).name).toBe("Mert Can Bakır");
    expect((await getHome(store)).stats).toHaveLength(4);
    expect((await listMedia(store)).length).toBeGreaterThan(0);
  });

  test("fails with notFound when a singleton is missing", async () => {
    await expect(getHome(store)).rejects.toMatchObject({ code: "notFound" });
  });

  test("logs changes newest first", async () => {
    await logActivity(store, { area: "project", action: "update", subject: "Tovivu" }, new Date("2026-01-01T10:00:00.000Z"));
    await logActivity(store, { area: "home", action: "update", subject: "Hero" }, new Date("2026-01-01T11:00:00.000Z"));
    expect((await listActivity(store)).map((doc) => doc.data.subject)).toEqual(["Hero", "Tovivu"]);
    expect(await listActivity(store, 1)).toHaveLength(1);
  });

  test("counts edits as pending until a release, then only the edits made after it", async () => {
    await ensureSeeded(store, seed);
    expect(await getPublishState(store)).toEqual({ pendingChanges: 0, lastPublishedAt: null, pending: [] });
    await logActivity(store, { area: "project", action: "update", subject: "Tovivu" }, new Date("2026-01-01T10:00:00.000Z"));
    await logActivity(store, { area: "home", action: "update", subject: "Hero" }, new Date("2026-01-01T10:05:00.000Z"));
    const before = await getPublishState(store);
    expect(before.pendingChanges).toBe(2);
    // the unpublished edits themselves, newest first, for the "what will go live" list
    expect(before.pending.map((entry) => entry.subject)).toEqual(["Hero", "Tovivu"]);

    const release = await publish(store, new Date("2026-01-01T12:00:00.000Z"));
    expect(release.changeCount).toBe(2);
    expect(release.snapshot.projects.map((project) => project.slug)).toEqual(["tovivu", "caregarden", "uyar-global", "swipix"]);
    expect(release.snapshot.projects[0]).toMatchObject({ id: "tovivu" });
    expect(release.snapshot.projects[1]).toMatchObject({ id: "caregarden" });
    expect(await getPublishState(store)).toEqual({ pendingChanges: 0, lastPublishedAt: "2026-01-01T12:00:00.000Z", pending: [] });

    await logActivity(store, { area: "role", action: "update", subject: "KAR Design" }, new Date("2026-01-01T13:00:00.000Z"));
    const after = await getPublishState(store);
    expect(after.pendingChanges).toBe(1);
    expect(after.pending.map((entry) => entry.subject)).toEqual(["KAR Design"]);
  });

  test("does not count changes that act at once: uploads, file deletes and project passwords", async () => {
    await ensureSeeded(store, seed);
    const at = (minute: number): Date => new Date(`2026-01-01T10:${String(minute).padStart(2, "0")}:00.000Z`);
    await logActivity(store, { area: "media", action: "upload", subject: "cover.png" }, at(1));
    await logActivity(store, { area: "media", action: "delete", subject: "old.png" }, at(2));
    await logActivity(store, { area: "project", action: "lock", subject: "Tovivu" }, at(3));
    await logActivity(store, { area: "project", action: "unlock", subject: "Tovivu" }, at(4));
    expect((await getPublishState(store)).pendingChanges).toBe(0);

    // a replaced file re-points the draft projects, so it waits for the publish
    await logActivity(store, { area: "media", action: "replace", subject: "cover-v2.png" }, at(5));
    expect((await getPublishState(store)).pending.map((entry) => entry.subject)).toEqual(["cover-v2.png"]);
  });

  test("describes the seeded content: counts, missing covers and coverage per area", async () => {
    await ensureSeeded(store, seed);
    const overview = await getOverview(store);
    expect(overview.publishedCount).toBe(4);
    expect(overview.archivedCount).toBe(5);
    expect(overview.archivedTitles.map((title) => title.en)).toContain("Dopinger");
    // every published project ships with a designed image cover, so nothing is flagged
    expect(overview.projectsWithoutCover).toBe(0);
    expect(overview.readiness.map((item) => item.kind)).not.toContain("missingCovers");
    expect(overview.coverage.map((entry) => entry.area)).toEqual(["home", "projects", "roles", "settings"]);
    expect(overview.coverage.find((entry) => entry.area === "home")?.percent).toEqual({ en: 100, tr: 100 });
    expect(overview.recent).toEqual([]);
  });

  test("flags a project with a missing translation, a home gap and an over-long SEO title", async () => {
    await ensureSeeded(store, seed);
    const tovivu = await getProject(store, "tovivu");
    if (!tovivu) throw new Error("seed is missing tovivu");
    await store.put("projects", "tovivu", { ...tovivu.data, summary: { ...tovivu.data.summary, en: "" } });
    const home = await getHome(store);
    await store.put("singletons", "home", { ...home, sections: { ...home.sections, hero: { ...home.sections.hero, lead: { en: "Lead", tr: "" } } } });
    const settings = await getSettings(store);
    await store.put("singletons", "settings", { ...settings, seoTitle: { ...settings.seoTitle, tr: "x".repeat(61) } });

    const overview = await getOverview(store);
    const kinds = overview.readiness.map((item) => item.kind);
    expect(kinds).toContain("projectTranslation");
    expect(kinds).toContain("homeTranslation");
    expect(overview.readiness.find((item) => item.kind === "seoTooLong")).toMatchObject({ field: "seoTitle", locale: "tr", length: 61, limit: 60 });
    expect(overview.missingTranslations.en).toBeGreaterThanOrEqual(1);
    expect(overview.missingTranslations.tr).toBeGreaterThanOrEqual(1);
  });
});
