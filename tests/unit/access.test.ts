// Tests of the password locks on case studies (lib/cms/services/access.ts).
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { ensureSeeded } from "@/lib/cms/content";
import { PROJECT_PASSWORD_MAX, PROJECT_PASSWORD_MIN } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { ACCESS_ID, clearProjectPassword, getAccess, listProjectLocks, setProjectPassword, verifyProjectPassword } from "@/lib/cms/services/access";
import { listActivity } from "@/lib/cms/services/activity";
import { FileStore } from "@/lib/cms/store/file-store";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const NOW = new Date("2026-11-22T09:00:00.000Z");
const LATER = new Date("2026-11-23T10:30:00.000Z");
const PROJECT = "tovivu";
const OTHER_PROJECT = "holacon";
const PASSWORD = "kirmizi-balik-42";
const NEW_PASSWORD = "mavi-kaplumbaga-7";

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-access-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** Everything the store wrote to disk, as one text. */
async function everythingOnDisk(): Promise<string> {
  const names = (await readdir(dir)).filter((name) => name.endsWith(".json"));
  const texts = await Promise.all(names.map((name) => readFile(path.join(dir, name), "utf8")));
  return texts.join("\n");
}

describe("setProjectPassword", () => {
  test("logs setting and removing a password as their own kind of change", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);
    await clearProjectPassword(store, PROJECT, LATER);

    expect((await listActivity(store)).slice(0, 2).map((doc) => doc.data.action)).toEqual(["unlock", "lock"]);
  });

  test("locks the project so the same password opens it", async () => {
    const lock = await setProjectPassword(store, PROJECT, PASSWORD, NOW);

    const check = await verifyProjectPassword(store, PROJECT, PASSWORD);

    expect(lock.updatedAt).toBe(NOW.toISOString());
    expect(check).toEqual({ ok: true, fingerprint: lock.fingerprint });
    expect(await listProjectLocks(store)).toEqual({ [PROJECT]: lock });
  });

  test("refuses a wrong password", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);

    expect(await verifyProjectPassword(store, PROJECT, `${PASSWORD}x`)).toEqual({ ok: false });
    expect(await verifyProjectPassword(store, PROJECT, "")).toEqual({ ok: false });
    expect(await verifyProjectPassword(store, PROJECT, "x".repeat(PROJECT_PASSWORD_MAX + 1))).toEqual({ ok: false });
  });

  test("rejects a password that is too short and names the field", async () => {
    const tooShort = "x".repeat(PROJECT_PASSWORD_MIN - 1);

    await expect(setProjectPassword(store, PROJECT, tooShort, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { password: "passwordTooShort" } });

    expect(await listProjectLocks(store)).toEqual({});
  });

  test("rejects a password that is too long and names the field", async () => {
    const tooLong = "x".repeat(PROJECT_PASSWORD_MAX + 1);

    await expect(setProjectPassword(store, PROJECT, tooLong, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { password: "passwordTooLong" } });

    expect(await listProjectLocks(store)).toEqual({});
  });

  test("accepts the shortest and the longest password allowed", async () => {
    const shortest = "x".repeat(PROJECT_PASSWORD_MIN);
    const longest = "y".repeat(PROJECT_PASSWORD_MAX);

    await setProjectPassword(store, PROJECT, shortest, NOW);
    await setProjectPassword(store, OTHER_PROJECT, longest, NOW);

    expect((await verifyProjectPassword(store, PROJECT, shortest)).ok).toBe(true);
    expect((await verifyProjectPassword(store, OTHER_PROJECT, longest)).ok).toBe(true);
  });

  test("fails with notFound for an unknown project and stores nothing", async () => {
    await expect(setProjectPassword(store, "nope", PASSWORD, NOW)).rejects.toMatchObject({ code: "notFound" });

    expect(await listProjectLocks(store)).toEqual({});
  });

  test("changing the password changes the fingerprint and the old password stops working", async () => {
    const first = await setProjectPassword(store, PROJECT, PASSWORD, NOW);

    const second = await setProjectPassword(store, PROJECT, NEW_PASSWORD, LATER);

    expect(second.fingerprint).not.toBe(first.fingerprint);
    expect(second.updatedAt).toBe(LATER.toISOString());
    expect(await verifyProjectPassword(store, PROJECT, PASSWORD)).toEqual({ ok: false });
    expect(await verifyProjectPassword(store, PROJECT, NEW_PASSWORD)).toEqual({ ok: true, fingerprint: second.fingerprint });
  });

  test("keeps each project's lock apart", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);
    await setProjectPassword(store, OTHER_PROJECT, NEW_PASSWORD, NOW);

    expect((await verifyProjectPassword(store, PROJECT, NEW_PASSWORD)).ok).toBe(false);
    expect((await verifyProjectPassword(store, OTHER_PROJECT, PASSWORD)).ok).toBe(false);
    expect(Object.keys(await listProjectLocks(store)).sort()).toEqual([OTHER_PROJECT, PROJECT].sort());
  });

  test("never writes the password itself, only a hash", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);

    const stored = await store.get("singletons", ACCESS_ID);
    const access = await getAccess(store);

    expect(JSON.stringify(stored)).not.toContain(PASSWORD);
    expect(access.projects[PROJECT].hash).not.toBe(PASSWORD);
    expect(await everythingOnDisk()).not.toContain(PASSWORD);
    expect(JSON.stringify(await listActivity(store))).not.toContain(PASSWORD);
  });

  test("lists locks without their hashes", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);

    const locks = await listProjectLocks(store);
    const { hash } = (await getAccess(store)).projects[PROJECT];

    expect(Object.keys(locks[PROJECT]).sort()).toEqual(["fingerprint", "updatedAt"]);
    expect(JSON.stringify(locks)).not.toContain(hash);
  });
});

describe("clearProjectPassword", () => {
  test("removes the lock, so no password opens the project any more", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);

    const removed = await clearProjectPassword(store, PROJECT, LATER);

    expect(removed).toBe(true);
    expect(await listProjectLocks(store)).toEqual({});
    expect(await verifyProjectPassword(store, PROJECT, PASSWORD)).toEqual({ ok: false });
  });

  test("returns false and writes nothing when the project has no lock", async () => {
    const before = await listActivity(store);

    const removed = await clearProjectPassword(store, PROJECT, NOW);

    expect(removed).toBe(false);
    expect(await store.get("singletons", ACCESS_ID)).toBeNull();
    expect(await listActivity(store)).toEqual(before);
  });

  test("leaves the locks of other projects in place", async () => {
    await setProjectPassword(store, PROJECT, PASSWORD, NOW);
    const other = await setProjectPassword(store, OTHER_PROJECT, NEW_PASSWORD, NOW);

    await clearProjectPassword(store, PROJECT, LATER);

    expect(await listProjectLocks(store)).toEqual({ [OTHER_PROJECT]: other });
  });
});

describe("verifyProjectPassword", () => {
  test("never matches a project without a lock", async () => {
    expect(await verifyProjectPassword(store, PROJECT, PASSWORD)).toEqual({ ok: false });
    expect(await verifyProjectPassword(store, PROJECT, "")).toEqual({ ok: false });
    expect(await verifyProjectPassword(store, "nope", PASSWORD)).toEqual({ ok: false });
  });
});
