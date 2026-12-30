import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { errorCount, firstErrorTab, hostOf, parseTab, tabOfField, tabQuery, truncate, withoutErrors } from "@/components/panel/settings/model";
import { ensureSeeded, getSettings } from "@/lib/cms/content";
import type { SettingsRecord } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { listActivity } from "@/lib/cms/services/activity";
import { SETTINGS_ACTIVITY_SUBJECT, saveSettings } from "@/lib/cms/services/settings";
import { FileStore } from "@/lib/cms/store/file-store";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const NOW = new Date("2026-11-22T10:00:00.000Z");

let dir: string;
let store: FileStore;
let seeded: SettingsRecord;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-settings-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
  seeded = await getSettings(store);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("saveSettings", () => {
  test("refuses a save from a stale editor and keeps the newer settings", async () => {
    const opened = (await store.get<SettingsRecord>("singletons", "settings"))?.updatedAt ?? "";
    const first = await saveSettings(store, { ...seeded, name: "Başka sekme" }, NOW, opened);

    const attempt = saveSettings(store, { ...seeded, name: "Eski sekme" }, NOW, opened);

    await expect(attempt).rejects.toMatchObject({ code: "conflict" });
    expect((await getSettings(store)).name).toBe("Başka sekme");
    expect((await saveSettings(store, { ...seeded, name: "Güncel" }, NOW, first.updatedAt)).data.name).toBe("Güncel");
  });

  test("stores the changed settings and records the change", async () => {
    const input: SettingsRecord = { ...seeded, indexable: false, seoTitle: { ...seeded.seoTitle, en: "A new title" }, locales: { default: "tr" } };

    const saved = await saveSettings(store, input, NOW);

    expect(saved.data).toEqual(input);
    expect(await getSettings(store)).toEqual(input);
    expect((await listActivity(store))[0].data).toEqual({ at: NOW.toISOString(), area: "settings", action: "update", subject: SETTINGS_ACTIVITY_SUBJECT });
  });

  test("writes nothing and logs nothing when nothing changed", async () => {
    await saveSettings(store, seeded, NOW);

    expect(await listActivity(store)).toHaveLength(0);
  });

  test("trims text and drops repeated topics", async () => {
    const input = { ...seeded, name: "  Mert Can Bakır  ", knowsAbout: ["UX design", " UX design ", "Figma"] };

    const saved = await saveSettings(store, input, NOW);

    expect(saved.data.name).toBe("Mert Can Bakır");
    expect(saved.data.knowsAbout).toEqual(["UX design", "Figma"]);
  });

  test("allows empty social addresses", async () => {
    const saved = await saveSettings(store, { ...seeded, socials: { linkedin: "", dribbble: "" } }, NOW);

    expect(saved.data.socials).toEqual({ linkedin: "", dribbble: "" });
  });

  test("reports each invalid field by its path and keeps the stored settings", async () => {
    const input = {
      ...seeded,
      name: " ",
      email: "not-an-email",
      url: "mertcanbakir.com",
      socials: { linkedin: "javascript:alert(1)", dribbble: "" },
      locales: { default: "de" },
    };

    const attempt = saveSettings(store, input, NOW);

    await expect(attempt).rejects.toMatchObject({
      code: "validation",
      fieldErrors: { name: "required", email: "email", url: "url", "socials.linkedin": "url" },
    });
    await expect(attempt).rejects.toHaveProperty(["fieldErrors", "locales.default"]);
    expect(await getSettings(store)).toEqual(seeded);
    expect(await listActivity(store)).toHaveLength(0);
  });

  test("refuses input that is not a settings document", async () => {
    await expect(saveSettings(store, null)).rejects.toMatchObject({ code: "validation" });
    await expect(saveSettings(store, { ...seeded, knowsAbout: "UX design" })).rejects.toMatchObject({ code: "validation" });
  });
});

describe("settings tabs", () => {
  test("reads the tab from the URL and falls back to the first one", () => {
    expect(parseTab("seo")).toBe("seo");
    expect(parseTab(["languages", "seo"])).toBe("languages");
    expect(parseTab("billing")).toBe("general");
    expect(parseTab(undefined)).toBe("general");
    expect(tabQuery("general")).toBe("");
    expect(tabQuery("social")).toBe("?tab=social");
  });

  test("finds the tab that holds an invalid field", () => {
    expect(tabOfField("name")).toBe("general");
    expect(tabOfField("currentTitle.en")).toBe("general");
    expect(tabOfField("seoTitle.tr")).toBe("seo");
    expect(tabOfField("knowsAbout.3")).toBe("seo");
    expect(tabOfField("socials.linkedin")).toBe("social");
    expect(tabOfField("locales.default")).toBe("languages");
  });

  test("opens the first tab, in screen order, that has an error", () => {
    const errors = { "socials.dribbble": "url", url: "url", "seoTitle.tr": "invalid" };

    expect(firstErrorTab(errors)).toBe("seo");
    expect(errorCount(errors, "seo")).toBe(2);
    expect(errorCount(errors, "general")).toBe(0);
    expect(firstErrorTab({})).toBeNull();
  });

  test("clears the errors of a field once it is edited", () => {
    const errors = { "seoTitle.tr": "invalid", "seoTitle.en": "invalid", url: "url" };

    expect(withoutErrors(errors, ["seoTitle"])).toEqual({ url: "url" });
    expect(withoutErrors(errors, ["url", "name"])).toEqual({ "seoTitle.tr": "invalid", "seoTitle.en": "invalid" });
  });

  test("cuts preview text at the limit and shows the host of the site address", () => {
    expect(truncate("Kısa başlık", 60)).toBe("Kısa başlık");
    expect(truncate("one two three", 8)).toBe("one two…");
    expect(hostOf("https://mertcanbakir.com/")).toBe("mertcanbakir.com");
    expect(hostOf("not an address")).toBe("not an address");
  });
});
