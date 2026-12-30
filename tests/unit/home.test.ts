import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { localizedErrors, orderByIds, withoutErrors } from "@/components/panel/home/editing";
import { isSameHome, newRowId, sectionsWithErrors, setField, toDraft } from "@/components/panel/home/home-model";
import { ensureSeeded, getHome } from "@/lib/cms/content";
import { HOME_SECTIONS } from "@/lib/cms/home-config";
import { LIMITS, type HomeRecord } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { listActivity } from "@/lib/cms/services/activity";
import { MAX_APPROACH_STEPS, saveHome } from "@/lib/cms/services/home";
import { FileStore } from "@/lib/cms/store/file-store";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const NOW = new Date("2026-03-01T09:00:00.000Z");

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-home-test-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function seededHome(): Promise<HomeRecord> {
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
  return getHome(store);
}

function withHeroLead(home: HomeRecord, tr: string): HomeRecord {
  return { ...home, sections: { ...home.sections, hero: { ...home.sections.hero, lead: { ...home.sections.hero.lead, tr } } } };
}

async function activitySubjects(): Promise<string[]> {
  return (await listActivity(store)).map((doc) => `${doc.data.area}:${doc.data.action}:${doc.data.subject}`);
}

describe("saveHome", () => {
  test("refuses a save from a stale editor and keeps the newer document", async () => {
    // Arrange
    const home = await seededHome();
    const opened = (await store.get<HomeRecord>("singletons", "home"))?.updatedAt ?? "";
    const first = await saveHome(store, withHeroLead(home, "Başka sekmeden."), NOW, opened);

    // Act
    const attempt = saveHome(store, withHeroLead(home, "Eski sekmeden."), NOW, opened);

    // Assert
    await expect(attempt).rejects.toMatchObject({ code: "conflict" });
    expect((await getHome(store)).sections.hero.lead.tr).toBe("Başka sekmeden.");
    const next = await saveHome(store, withHeroLead(home, "Güncel sürümden."), NOW, first.updatedAt);
    expect(next.data.sections.hero.lead.tr).toBe("Güncel sürümden.");
    expect(next.updatedAt).not.toBe(first.updatedAt);
  });

  test("stores the document and logs the section that changed", async () => {
    // Arrange
    const home = await seededHome();
    const edited = withHeroLead(home, "Yeni ana cümle.");

    // Act
    const saved = await saveHome(store, edited, NOW);

    // Assert
    expect(saved.data.sections.hero.lead.tr).toBe("Yeni ana cümle.");
    expect((await getHome(store)).sections.hero.lead.tr).toBe("Yeni ana cümle.");
    expect(await activitySubjects()).toEqual(["home:update:Hero"]);
    expect((await listActivity(store))[0].data.at).toBe(NOW.toISOString());
  });

  test("names every changed section, counting stats and steps as Yaklaşım (where the site shows them)", async () => {
    const home = await seededHome();
    const edited: HomeRecord = {
      ...home,
      sections: { ...home.sections, contact: { ...home.sections.contact, title: { en: "Say hello", tr: "Merhaba de" } } },
      stats: home.stats.slice(0, 2),
      approachSteps: [...home.approachSteps].reverse(),
    };

    await saveHome(store, edited, NOW);

    expect(await activitySubjects()).toEqual(["home:update:Yaklaşım, İletişim"]);
  });

  test("stores a new section order, names it in the change log and refuses a section that cannot be moved", async () => {
    // Arrange
    const home = await seededHome();
    const order: HomeRecord["order"] = ["photos", "work", "experience", "roots", "caps", "approach", "contact"];

    // Act
    const saved = await saveHome(store, { ...home, order }, NOW);
    await saveHome(store, saved.data, NOW); // the same order again: nothing to log

    // Assert
    expect((await getHome(store)).order).toEqual(order);
    expect(await activitySubjects()).toEqual(["home:update:Bölüm sırası"]);
    await expect(saveHome(store, { ...home, order: ["hero", "work"] }, NOW)).rejects.toMatchObject({ code: "validation" });
  });

  test("writes nothing and logs nothing when the document is unchanged", async () => {
    const home = await seededHome();
    const before = await store.get("singletons", "home");

    const saved = await saveHome(store, home, NOW);

    expect(saved.data).toEqual(home);
    expect((await store.get("singletons", "home"))?.updatedAt).toBe(before?.updatedAt);
    expect(await listActivity(store)).toEqual([]);
  });

  test("treats a stored document whose keys are in another order as unchanged", async () => {
    const home = await seededHome();
    const reordered = {
      approachSteps: home.approachSteps.map(({ id, title, body }) => ({ body: { tr: body.tr, en: body.en }, title, id })),
      stats: home.stats.map(({ id, value, label }) => ({ label: { tr: label.tr, en: label.en }, value, id })),
      sections: Object.fromEntries(
        Object.entries(home.sections)
          .reverse()
          .map(([id, fields]) => [id, Object.fromEntries(Object.entries(fields).reverse())]),
      ),
      career: home.career,
    };
    await store.put("singletons", "home", reordered);

    await saveHome(store, home, NOW);

    expect(await listActivity(store)).toEqual([]);
  });

  test("saving the previous version again restores it (undo)", async () => {
    const home = await seededHome();
    await saveHome(store, withHeroLead(home, "Geçici metin."), NOW);

    const restored = await saveHome(store, home, new Date(NOW.getTime() + 1000));

    expect(restored.data).toEqual(home);
    expect(await getHome(store)).toEqual(home);
    expect(await activitySubjects()).toEqual(["home:update:Hero", "home:update:Hero"]);
  });

  test("trims text and fills a left-out field with empty text", async () => {
    const home = await seededHome();
    const { leadMuted: _omitted, ...heroWithoutMuted } = home.sections.hero;
    const edited: HomeRecord = { ...home, sections: { ...home.sections, hero: { ...heroWithoutMuted, lead: { en: "  Lead  ", tr: " Ana cümle " } } } };

    const saved = await saveHome(store, edited, NOW);

    expect(saved.data.sections.hero.lead).toEqual({ en: "Lead", tr: "Ana cümle" });
    expect(saved.data.sections.hero.leadMuted).toEqual({ en: "", tr: "" });
    for (const section of HOME_SECTIONS) expect(Object.keys(saved.data.sections[section.id])).toEqual(section.fields.map((field) => field.key));
  });

  test("writes the first version into an empty store and logs every section", async () => {
    const home = (await buildSeed(PUBLIC_DIR)).home;

    await saveHome(store, home, NOW);

    expect(await getHome(store)).toEqual(home);
    expect(await activitySubjects()).toEqual([`home:update:${HOME_SECTIONS.map((section) => section.label.tr).join(", ")}`]);
  });

  test("rejects a stat value that is not a number with an optional ~, + or %", async () => {
    const home = await seededHome();
    const edited: HomeRecord = { ...home, stats: [{ ...home.stats[0], value: "seven" }, ...home.stats.slice(1)] };

    const attempt = saveHome(store, edited, NOW);

    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { "stats.0.value": "statValue" } });
    expect(await getHome(store)).toEqual(home);
    expect(await listActivity(store)).toEqual([]);
  });

  test.each(["7+", "~30%", "≈12", "2,5", "100%"])("accepts the stat value %s", async (value) => {
    const home = await seededHome();

    const saved = await saveHome(store, { ...home, stats: [{ ...home.stats[0], value }] }, NOW);

    expect(saved.data.stats[0].value).toBe(value);
  });

  test("rejects a field key that is not in the section's configuration, with its path", async () => {
    const home = await seededHome();
    const edited = { ...home, sections: { ...home.sections, hero: { ...home.sections.hero, tagline: { en: "x", tr: "y" } } } };

    const attempt = saveHome(store, edited, NOW);

    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { "sections.hero.tagline": "unknownField" } });
    expect(await getHome(store)).toEqual(home);
  });

  test("rejects a section the panel does not know, with its path", async () => {
    const home = await seededHome();
    const edited = { ...home, sections: { ...home.sections, pricing: { title: { en: "x", tr: "y" } } } };

    await expect(saveHome(store, edited, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { "sections.pricing": "unknownSection" } });
  });

  test("rejects a document with a section missing", async () => {
    const home = await seededHome();
    const { footer: _omitted, ...withoutFooter } = home.sections;

    await expect(saveHome(store, { ...home, sections: withoutFooter }, NOW)).rejects.toMatchObject({ code: "validation" });
  });

  test("rejects more stats than the limit", async () => {
    const home = await seededHome();
    const stats = Array.from({ length: LIMITS.stats + 1 }, (_, index) => ({ id: `stat-x${index}`, value: "1", label: { en: "a", tr: "b" } }));

    await expect(saveHome(store, { ...home, stats }, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { stats: expect.any(String) } });
  });

  test("accepts the most approach steps the editor offers and rejects one more", async () => {
    const home = await seededHome();
    const steps = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `step-x${index}`, title: { en: "t", tr: "b" }, body: { en: "", tr: "" } }));

    const saved = await saveHome(store, { ...home, approachSteps: steps(MAX_APPROACH_STEPS) }, NOW);
    const attempt = saveHome(store, { ...home, approachSteps: steps(MAX_APPROACH_STEPS + 1) }, NOW);

    expect(saved.data.approachSteps).toHaveLength(MAX_APPROACH_STEPS);
    await expect(attempt).rejects.toMatchObject({ code: "validation" });
  });

  test("rejects two rows with the same id", async () => {
    const home = await seededHome();
    const stats = [home.stats[0], { ...home.stats[1], id: home.stats[0].id }];

    await expect(saveHome(store, { ...home, stats }, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { "stats.1.id": "duplicate" } });
  });

  test.each([null, "text", 42, [], {}])("rejects input that is not a home document: %j", async (input) => {
    await expect(saveHome(store, input, NOW)).rejects.toMatchObject({ code: "validation" });
  });
});

describe("home editor helpers", () => {
  test("builds the same draft whatever order the stored keys are in, with every configured field and nothing else", async () => {
    const home = (await buildSeed(PUBLIC_DIR)).home;
    const { leadMuted: _omitted, ...heroWithoutMuted } = home.sections.hero;
    const stored = {
      stats: home.stats.map(({ id, value, label }) => ({ label: { tr: label.tr, en: label.en }, value, id })),
      approachSteps: home.approachSteps,
      sections: { ...home.sections, hero: { extra: { en: "x", tr: "y" }, ...heroWithoutMuted } },
      career: home.career,
    } as HomeRecord;

    const draft = toDraft(stored, HOME_SECTIONS);

    expect(Object.keys(draft.sections.hero)).toEqual(["lead", "leadMuted", "ctaWork", "ctaEmail"]);
    expect(draft.sections.hero.leadMuted).toEqual({ en: "", tr: "" });
    expect(isSameHome(draft, toDraft({ ...home, sections: { ...home.sections, hero: { ...home.sections.hero, leadMuted: { en: "", tr: "" } } } }, HOME_SECTIONS))).toBe(true);
  });

  test("sets one field without touching the document it was given", async () => {
    const home = toDraft((await buildSeed(PUBLIC_DIR)).home, HOME_SECTIONS);
    const before = JSON.stringify(home);

    const next = setField(home, "contact", "title", { en: "Hello", tr: "Merhaba" });

    expect(next.sections.contact.title).toEqual({ en: "Hello", tr: "Merhaba" });
    expect(next.sections.hero).toBe(home.sections.hero);
    expect(JSON.stringify(home)).toBe(before);
    expect(isSameHome(home, next)).toBe(false);
  });

  test("finds the sections that hold a field error, counting stats and steps as approach (where the site shows them)", () => {
    const sections = sectionsWithErrors({ "sections.contact.title.tr": "invalid", "stats.0.value": "statValue", "approachSteps.2.body.en": "invalid", other: "x" });

    expect([...sections].sort()).toEqual(["approach", "contact"]);
    expect([...sectionsWithErrors({ "career.awards.1.year": "invalid", "career.languages": "tooMany" })].sort()).toEqual(["caps", "roots"]);
  });

  test("drops the errors at a path and below it, and keeps the rest", () => {
    const errors = { "stats.0.value": "statValue", "stats.1.label.tr": "invalid", statsExtra: "x", "sections.hero.lead.tr": "invalid" };

    expect(withoutErrors(errors, "stats")).toEqual({ statsExtra: "x", "sections.hero.lead.tr": "invalid" });
    expect(withoutErrors(errors, "sections.hero.lead")).toEqual({ "stats.0.value": "statValue", "stats.1.label.tr": "invalid", statsExtra: "x" });
    expect(withoutErrors(errors, "sections.work")).toBe(errors);
  });

  test("maps the errors of a two-language field onto its languages", () => {
    const messageFor = (key: string | undefined) => (key ? `message:${key}` : undefined);

    expect(localizedErrors({ "title.tr": "required" }, "title", messageFor)).toEqual({ tr: "message:required", en: undefined });
  });

  test("orders rows by id and skips ids without a row", () => {
    const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];

    expect(orderByIds(rows, ["c", "x", "a", "b"]).map((row) => row.id)).toEqual(["c", "a", "b"]);
  });

  test("makes a row id that no other row uses", () => {
    const random = vi.spyOn(Math, "random").mockReturnValueOnce(0.5).mockReturnValueOnce(0.25);
    const taken = `stat-${(0.5).toString(36).slice(2, 10)}`;

    const id = newRowId("stat", [taken]);

    expect(id).toBe(`stat-${(0.25).toString(36).slice(2, 10)}`);
    random.mockRestore();
  });
});
