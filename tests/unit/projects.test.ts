import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { ensureSeeded, getProject, listProjects } from "@/lib/cms/content";
import { COMMON } from "@/lib/cms/i18n/common";
import { PROJECTS, projectFieldMessage } from "@/lib/cms/i18n/projects";
import {
  EDITOR_TABS,
  duplicateSection,
  fileNameOf,
  folderOf,
  insertAt,
  isEditorTab,
  isHexColor,
  liveLinkDraft,
  mimeLabel,
  overviewDraft,
  newSection,
  projectListPath,
  ratioOf,
  removeAt,
  reorderByKeys,
  replaceAt,
  sectionIndexOfField,
  sectionName,
  setField,
  setListField,
  setLiveLink,
  setOverview,
  setPlainListField,
  setTextField,
  slugFromTitle,
  tabOfField,
  validateDraft,
  withAsideImage,
  withoutAsideImage,
  withOverviewImage,
  withoutOverviewImage,
  withHeroArt,
  withoutHeroArt,
} from "@/lib/cms/projects-editor";
import type { ProjectRecord, SectionRecord } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { listProjectLocks, setProjectPassword, verifyProjectPassword } from "@/lib/cms/services/access";
import { listActivity } from "@/lib/cms/services/activity";
import { publish } from "@/lib/cms/services/publish";
import {
  NEUTRAL_COVER,
  PROJECTS_PER_PAGE,
  createProject,
  deleteProject,
  parseProjectQuery,
  queryProjects,
  reorderProjects,
  setProjectStatus,
  updateProject,
} from "@/lib/cms/services/projects";
import { FileStore } from "@/lib/cms/store/file-store";
import type { StoredDoc } from "@/lib/cms/store/types";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const NOW = new Date("2026-11-22T09:00:00.000Z");
const NEW_PROJECT = { title: { en: "New Case", tr: "Yeni Vaka" }, slug: "new-case", industry: "saas", company: "Acme" };
const SEEDED_IDS = ["tovivu", "caregarden", "uyar-global", "swipix", "online-healthcare-platform", "holacon", "sipsak-kurye", "worktivity", "dopinger"];
const LOCK_PASSWORD = "kirmizi-balik-42";

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-projects-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function mustGet(id: string): Promise<StoredDoc<ProjectRecord>> {
  const doc = await getProject(store, id);
  if (!doc) throw new Error(`missing project ${id}`);
  return doc;
}

async function latestActivity(): Promise<{ area: string; action: string; subject: string } | undefined> {
  const [latest] = await listActivity(store, 1);
  return latest ? { area: latest.data.area, action: latest.data.action, subject: latest.data.subject } : undefined;
}

describe("createProject", () => {
  test("adds an archived project with empty content at the end of the list and logs it", async () => {
    // Act
    const created = await createProject(store, NEW_PROJECT, NOW);

    // Assert
    expect(created.id).toBe("new-case");
    expect(created.position).toBe(9);
    expect(created.data).toMatchObject({
      slug: "new-case",
      status: "archived",
      title: { en: "New Case", tr: "Yeni Vaka" },
      company: "Acme",
      industry: "saas",
      sections: [],
      platforms: { en: [], tr: [] },
      tags: { en: [], tr: [] },
      cover: NEUTRAL_COVER,
    });
    expect((await listProjects(store)).map((doc) => doc.id)).toEqual([...SEEDED_IDS, "new-case"]);
    expect(await latestActivity()).toEqual({ area: "project", action: "create", subject: "Yeni Vaka" });
  });

  test("rejects a missing title and a malformed slug and names the fields", async () => {
    const input = { ...NEW_PROJECT, title: { en: "New Case", tr: "  " }, slug: "Bad Slug" };

    await expect(createProject(store, input, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { "title.tr": "required", slug: "slug" } });
    expect(await listProjects(store)).toHaveLength(9);
  });

  test("rejects input that is not an object", async () => {
    await expect(createProject(store, "new-case", NOW)).rejects.toMatchObject({ code: "validation" });
  });

  test("refuses a slug another project already uses", async () => {
    const input = { ...NEW_PROJECT, slug: "tovivu" };

    await expect(createProject(store, input, NOW)).rejects.toMatchObject({ code: "conflict", fieldErrors: { slug: "slugTaken" } });
    expect(await listActivity(store)).toEqual([]);
  });

  test("refuses a slug that equals the id of a project whose slug was changed later", async () => {
    const holacon = await mustGet("holacon");
    await updateProject(store, "holacon", { ...holacon.data, slug: "holacon-events" }, NOW);

    await expect(createProject(store, { ...NEW_PROJECT, slug: "holacon" }, NOW)).rejects.toMatchObject({ code: "conflict" });
    await expect(createProject(store, { ...NEW_PROJECT, slug: "holacon-events" }, NOW)).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("the image beside the case study's title", () => {
  const alt = { en: "Two phones", tr: "İki telefon" };

  test("takes the ratio of the new file and keeps its alt text", () => {
    expect(withHeroArt({ src: "/a.png", alt, ratio: "560 / 612" }, { url: "/b.png", width: 1400, height: 2063 })).toEqual({ src: "/b.png", alt, ratio: "1400 / 2063" });
    expect(withHeroArt(undefined, { url: "/b.png" })).toEqual({ src: "/b.png", alt: { en: "", tr: "" }, ratio: expect.any(String) });
  });

  test("keeps the old ratio when the file's size is unknown, and its alt text when the file is removed", () => {
    expect(withHeroArt({ src: "/a.png", alt, ratio: "560 / 612" }, { url: "/b.svg" }).ratio).toBe("560 / 612");
    expect(withoutHeroArt({ src: "/a.png", alt, ratio: "1 / 1" })).toEqual({ alt, ratio: "1 / 1" });
    expect(withoutHeroArt(undefined)).toBeUndefined();
  });
});

describe("updateProject", () => {
  test("saves the whole record, keeps its place in the list and leaves blocks untouched", async () => {
    // Arrange
    const before = await mustGet("tovivu");
    const blocksBefore = JSON.stringify(before.data.sections.map((section) => section.blocks));
    const edited = { ...before.data, company: "  Tovivu Ltd  ", summary: { ...before.data.summary, tr: "Yeni özet" } };

    // Act
    const saved = await updateProject(store, "tovivu", edited, NOW);

    // Assert
    const after = await mustGet("tovivu");
    expect(saved.position).toBe(0);
    expect(after.data.company).toBe("Tovivu Ltd");
    expect(after.data.summary.tr).toBe("Yeni özet");
    expect(JSON.stringify(after.data.sections.map((section) => section.blocks))).toBe(blocksBefore);
    expect(after.data.layout).toBe(before.data.layout);
    expect(await latestActivity()).toEqual({ area: "project", action: "update", subject: before.data.title.tr });
  });

  test("saves the hero's figures, people, image and a section's diagram and note edited in the panel", async () => {
    const before = await mustGet("caregarden");
    const stats = [{ value: "214", label: { en: "mobile screens", tr: "mobil ekran" } }];
    const people = [...(before.data.people ?? []), { name: "Ada Lovelace", href: "" }];
    const heroArt = withHeroArt(before.data.heroArt, { url: "/work/caregarden/new-hero.png", width: 1200, height: 1000 });
    const index = before.data.sections.findIndex((section) => section.asideDiagram);
    const diagram = before.data.sections[index].asideDiagram as { edge: { en: string; tr: string } };
    const sections = before.data.sections.map((section, at) =>
      at === index ? { ...section, asideDiagram: { ...diagram, edge: { en: "Books", tr: "Randevu alır" } }, note: { en: "Source: Figma", tr: "Kaynak: Figma" } } : section,
    );

    await updateProject(store, "caregarden", { ...before.data, stats, people, heroArt, sections }, NOW);

    const after = (await mustGet("caregarden")).data;
    expect(after.stats).toEqual(stats);
    expect(after.people?.at(-1)).toEqual({ name: "Ada Lovelace", href: "" });
    expect(after.heroArt).toEqual({ ...before.data.heroArt, src: "/work/caregarden/new-hero.png", ratio: "1200 / 1000" });
    expect((after.sections[index].asideDiagram as typeof diagram).edge.tr).toBe("Randevu alır");
    expect(after.sections[index].note?.tr).toBe("Kaynak: Figma");
  });

  test("refuses more figures than the strip under the hero holds", async () => {
    const before = await mustGet("tovivu");
    const stat = { value: "1", label: { en: "a", tr: "b" } };

    await expect(updateProject(store, "tovivu", { ...before.data, stats: [stat, stat, stat, stat, stat] }, NOW)).rejects.toMatchObject({ fieldErrors: { stats: expect.any(String) } });
  });

  test("does not change the record it is given", async () => {
    const before = await mustGet("tovivu");
    const edited = { ...before.data, company: "  Padded  " };

    await updateProject(store, "tovivu", edited, NOW);

    expect(edited.company).toBe("  Padded  ");
  });

  test("rejects an invalid record with field paths and writes nothing", async () => {
    const before = await mustGet("tovivu");
    const broken = { ...before.data, title: { en: "", tr: "Tovivu" }, sections: [{ type: "not-a-type" }] };

    await expect(updateProject(store, "tovivu", broken, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { "title.en": "required" } });
    expect((await mustGet("tovivu")).updatedAt).toBe(before.updatedAt);
    expect(await listActivity(store)).toEqual([]);
  });

  test("refuses to take the slug of another project", async () => {
    const holacon = await mustGet("holacon");

    await expect(updateProject(store, "holacon", { ...holacon.data, slug: "tovivu" }, NOW)).rejects.toMatchObject({
      code: "conflict",
      fieldErrors: { slug: "slugTaken" },
    });
  });

  test("lets a project change its own slug while its id stays the same", async () => {
    const holacon = await mustGet("holacon");

    const saved = await updateProject(store, "holacon", { ...holacon.data, slug: "holacon-events" }, NOW);

    expect(saved.id).toBe("holacon");
    expect(saved.data.slug).toBe("holacon-events");
  });

  test("fails with notFound for an unknown id", async () => {
    const tovivu = await mustGet("tovivu");

    await expect(updateProject(store, "nope", tovivu.data, NOW)).rejects.toMatchObject({ code: "notFound" });
  });

  test("refuses to overwrite a project that changed after the editor opened it", async () => {
    // Arrange: the editor opened the project, then it was archived from the list
    const opened = await mustGet("tovivu");
    const archived = await setProjectStatus(store, "tovivu", "archived", NOW);
    const stale = { ...opened.data, company: "Stale edit" };

    // Act + Assert: saving the stale copy fails and the archive stays
    await expect(updateProject(store, "tovivu", stale, NOW, "2020-01-01T00:00:00.000Z")).rejects.toMatchObject({ code: "conflict" });
    expect((await mustGet("tovivu")).data).toMatchObject({ status: "archived", company: opened.data.company });

    // A save that names the current version goes through
    const saved = await updateProject(store, "tovivu", { ...archived.data, company: "Fresh edit" }, NOW, archived.updatedAt);
    expect(saved.data.company).toBe("Fresh edit");
  });

  test("logs an archive or a restore when the saved record changes the status", async () => {
    const tovivu = await mustGet("tovivu");

    await updateProject(store, "tovivu", { ...tovivu.data, status: "archived" }, NOW);
    const afterArchive = await latestActivity();
    await updateProject(store, "tovivu", { ...tovivu.data, status: "published" }, new Date(NOW.getTime() + 1000));

    expect(afterArchive?.action).toBe("archive");
    expect((await latestActivity())?.action).toBe("restore");
  });
});

describe("case study header fields", () => {
  test("saves the live link, scope, tools and note, and the site reads them back", async () => {
    const caregarden = await mustGet("caregarden");
    const edited = {
      ...caregarden.data,
      live: { href: " https://caregarden.app ", label: { en: "Visit the website", tr: "Siteyi ziyaret edin" } },
      scope: { en: "Mobile app and booking", tr: "Mobil uygulama ve randevu" },
      tools: ["Figma", "FigJam"],
      note: { en: "Screens are recreated.", tr: "Ekranlar yeniden çizildi." },
    };

    await updateProject(store, "caregarden", edited, NOW);

    const after = (await mustGet("caregarden")).data;
    expect(after.live).toEqual({ href: "https://caregarden.app", label: { en: "Visit the website", tr: "Siteyi ziyaret edin" } });
    expect(after.scope).toEqual({ en: "Mobile app and booking", tr: "Mobil uygulama ve randevu" });
    expect(after.tools).toEqual(["Figma", "FigJam"]);
    expect(after.note?.tr).toBe("Ekranlar yeniden çizildi.");
  });

  test("rejects a live link that is not https or has no button text, with field paths", async () => {
    const tovivu = await mustGet("tovivu");
    const plainHttp = { ...tovivu.data, live: { href: "http://tovivu.com", label: { en: "Open", tr: "Aç" } } };
    const noLabel = { ...tovivu.data, live: { href: "https://tovivu.com", label: { en: "", tr: "Aç" } } };

    await expect(updateProject(store, "tovivu", plainHttp, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { "live.href": "https" } });
    await expect(updateProject(store, "tovivu", noLabel, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { "live.label.en": "required" } });
  });

  test("rejects an empty or too long tool name", async () => {
    const tovivu = await mustGet("tovivu");

    await expect(updateProject(store, "tovivu", { ...tovivu.data, tools: ["Figma", " "] }, NOW)).rejects.toMatchObject({ fieldErrors: { "tools.1": "required" } });
    await expect(updateProject(store, "tovivu", { ...tovivu.data, tools: ["x".repeat(41)] }, NOW)).rejects.toMatchObject({ code: "validation" });
  });

  test("every seeded project's header fields pass the schema", async () => {
    for (const id of SEEDED_IDS) {
      const doc = await mustGet(id);
      await expect(updateProject(store, id, doc.data, NOW)).resolves.toBeDefined();
    }
  });

  test("saves the overview heading and rejects one without its statement", async () => {
    const tovivu = await mustGet("tovivu");
    const overview = { ...tovivu.data.overview, statement: { en: "Exam prep, step by step.", tr: "Sınav hazırlığı, adım adım." } };

    await updateProject(store, "tovivu", { ...tovivu.data, overview }, NOW);

    expect((await mustGet("tovivu")).data.overview?.statement.tr).toBe("Sınav hazırlığı, adım adım.");
    expect((await mustGet("tovivu")).data.overview?.media?.src).toBe(tovivu.data.overview?.media?.src);
    await expect(updateProject(store, "tovivu", { ...tovivu.data, overview: { media: overview.media } } as unknown as ProjectRecord, NOW)).rejects.toMatchObject({
      code: "validation",
    });
  });

  test("has a message for a non-https live link", () => {
    expect(projectFieldMessage(COMMON.tr, PROJECTS.tr, "https")).toBe(PROJECTS.tr.errors.https);
  });
});

describe("setProjectStatus", () => {
  test("archives a published project and publishes it again, logging both", async () => {
    const archived = await setProjectStatus(store, "tovivu", "archived", NOW);
    const afterArchive = await latestActivity();
    const restored = await setProjectStatus(store, "tovivu", "published", new Date(NOW.getTime() + 1000));

    expect(archived.data.status).toBe("archived");
    expect(afterArchive).toMatchObject({ area: "project", action: "archive" });
    expect(restored.data.status).toBe("published");
    expect((await latestActivity())?.action).toBe("restore");
    expect((await mustGet("tovivu")).position).toBe(0);
  });

  test("changes nothing and logs nothing when the status is already set", async () => {
    const before = await mustGet("dopinger");

    const result = await setProjectStatus(store, "dopinger", "archived", NOW);

    expect(result.updatedAt).toBe(before.updatedAt);
    expect(await listActivity(store)).toEqual([]);
  });

  test("rejects an unknown status and an unknown project", async () => {
    await expect(setProjectStatus(store, "tovivu", "draft", NOW)).rejects.toMatchObject({ code: "validation" });
    await expect(setProjectStatus(store, "nope", "archived", NOW)).rejects.toMatchObject({ code: "notFound" });
  });
});

describe("deleteProject", () => {
  test("removes the project, closes the gap in the order and logs it", async () => {
    const title = (await mustGet("holacon")).data.title.tr;

    await deleteProject(store, "holacon", NOW);

    const docs = await listProjects(store);
    expect(docs.map((doc) => doc.id)).toEqual(SEEDED_IDS.filter((id) => id !== "holacon"));
    expect(docs.map((doc) => doc.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(await latestActivity()).toEqual({ area: "project", action: "delete", subject: title });
  });

  test("fails with notFound for an unknown id", async () => {
    await expect(deleteProject(store, "nope", NOW)).rejects.toMatchObject({ code: "notFound" });
  });

  test("keeps the deleted project's lock until the next publish, so the released copy stays locked", async () => {
    const deleted = await setProjectPassword(store, "holacon", LOCK_PASSWORD, NOW);
    const kept = await setProjectPassword(store, "tovivu", LOCK_PASSWORD, NOW);
    const title = (await mustGet("holacon")).data.title.tr;

    await deleteProject(store, "holacon", NOW);

    expect(await listProjectLocks(store)).toEqual({ holacon: deleted, tovivu: kept });
    expect(await latestActivity()).toEqual({ area: "project", action: "delete", subject: title });

    await publish(store, NOW);

    expect(await listProjectLocks(store)).toEqual({ tovivu: kept });
  });

  test("does not hand an old lock to a new project with the same id", async () => {
    await setProjectPassword(store, "holacon", LOCK_PASSWORD, NOW);
    await deleteProject(store, "holacon", NOW);

    await createProject(store, { ...NEW_PROJECT, slug: "holacon" }, NOW);

    expect(await verifyProjectPassword(store, "holacon", LOCK_PASSWORD)).toEqual({ ok: false });
  });
});

describe("reorderProjects", () => {
  test("stores the new order and logs it", async () => {
    const next = ["holacon", "tovivu", "caregarden", "uyar-global", "swipix", "online-healthcare-platform", "sipsak-kurye", "worktivity", "dopinger"];

    await reorderProjects(store, next, NOW);

    expect((await listProjects(store)).map((doc) => doc.id)).toEqual(next);
    expect(await latestActivity()).toMatchObject({ area: "project", action: "reorder" });
  });

  test("refuses a list that leaves a project out or repeats one", async () => {
    await expect(reorderProjects(store, ["tovivu", "holacon"], NOW)).rejects.toMatchObject({ code: "conflict" });
    await expect(reorderProjects(store, [...SEEDED_IDS.slice(0, -1), "tovivu"], NOW)).rejects.toMatchObject({ code: "conflict" });
    expect((await listProjects(store)).map((doc) => doc.id)).toEqual(SEEDED_IDS);
  });

  test("rejects input that is not a list of ids", async () => {
    await expect(reorderProjects(store, "tovivu", NOW)).rejects.toMatchObject({ code: "validation" });
    await expect(reorderProjects(store, [1, 2], NOW)).rejects.toMatchObject({ code: "validation" });
  });
});

describe("project list query", () => {
  test("reads filters from the URL and falls back to defaults for unknown values", () => {
    expect(parseProjectQuery({})).toEqual({ status: "all", q: "", industry: "all", page: 1 });
    expect(parseProjectQuery({ status: "archived", q: "  Tovi ", industry: "saas", page: "3" })).toEqual({ status: "archived", q: "Tovi", industry: "saas", page: 3 });
    expect(parseProjectQuery({ status: "draft", q: ["a", "b"], industry: "space-tourism", page: "-2" })).toEqual({ status: "all", q: "a", industry: "all", page: 1 });
    expect(parseProjectQuery({ page: "abc" }).page).toBe(1);
  });

  test("lists every project with its languages, cover and the featured mark on the first published one", async () => {
    const docs = await listProjects(store);

    const page = queryProjects(docs, parseProjectQuery({}));

    expect(page.rows.map((row) => row.id)).toEqual(SEEDED_IDS);
    expect(page).toMatchObject({ total: 9, totalAll: 9, page: 1, pageCount: 1, from: 1, to: 9, isFiltered: false, allIds: SEEDED_IDS });
    expect(page.rows.filter((row) => row.featured).map((row) => row.id)).toEqual(["tovivu"]);
    expect(page.rows[0]).toMatchObject({ slug: "tovivu", industry: "education", status: "published", cover: { field: "#EAB308", ink: "#181B25" } });
    expect(Object.keys(page.rows[0].complete).sort()).toEqual(["en", "tr"]);
    // The second published project: listed with its image cover and both languages, but not featured.
    expect(page.rows[1]).toMatchObject({
      slug: "caregarden",
      industry: "beauty",
      status: "published",
      cover: { field: "#6172F3", ink: "#ffffff", src: "/work/caregarden/cover-v5.png" },
      complete: { en: true, tr: true },
      featured: false,
    });
  });

  test("marks a language incomplete when one of its fields is empty", async () => {
    const tovivu = await mustGet("tovivu");
    await updateProject(store, "tovivu", { ...tovivu.data, summary: { ...tovivu.data.summary, en: "" } }, NOW);

    const page = queryProjects(await listProjects(store), parseProjectQuery({ q: "tovivu" }));

    expect(page.rows[0].complete.en).toBe(false);
  });

  test("gives the featured mark to the next published project when the first one is archived", async () => {
    // The seed publishes Tovivu, CareGarden, Uyar Global and Swipix; another published project further down shows the mark goes to the next one in order.
    await setProjectStatus(store, "online-healthcare-platform", "published", NOW);
    await setProjectStatus(store, "tovivu", "archived", NOW);

    const page = queryProjects(await listProjects(store), parseProjectQuery({}));

    expect(page.rows.filter((row) => row.featured).map((row) => row.id)).toEqual(["caregarden"]);
  });

  test("filters by status, industry and a search on name or slug", async () => {
    // The seed publishes only Tovivu, CareGarden, Uyar Global and Swipix: publish all but the last one, so both status filters have something to find.
    for (const id of SEEDED_IDS.slice(0, -1)) await setProjectStatus(store, id, "published", NOW);
    const docs = await listProjects(store);
    const ids = (params: Record<string, string>): string[] => queryProjects(docs, parseProjectQuery(params)).rows.map((row) => row.id);

    expect(ids({ status: "archived" })).toEqual(["dopinger"]);
    expect(ids({ status: "published" })).toHaveLength(8);
    expect(ids({ industry: "logistics" })).toEqual(["sipsak-kurye"]);
    expect(ids({ q: "ŞİPŞAK" })).toEqual(["sipsak-kurye"]);
    expect(ids({ q: "healthcare-plat" })).toEqual(["online-healthcare-platform"]);
    expect(ids({ q: "no such project" })).toEqual([]);
    expect(queryProjects(docs, parseProjectQuery({ q: "no such project" }))).toMatchObject({ total: 0, from: 0, to: 0, pageCount: 1, isFiltered: true });
  });

  test("shows ten projects per page and clamps a page past the end", () => {
    const docs = Array.from({ length: 23 }, (_, index): StoredDoc<ProjectRecord> => ({
      id: `p${index}`,
      position: index,
      updatedAt: NOW.toISOString(),
      data: {
        slug: `p${index}`,
        status: "published",
        title: { en: `Project ${index}`, tr: `Proje ${index}` },
        company: "",
        industry: "saas",
        platforms: { en: [], tr: [] },
        role: { en: "", tr: "" },
        summary: { en: "", tr: "" },
        seo: { title: { en: "", tr: "" }, description: { en: "", tr: "" } },
        glance: { challenge: { en: "", tr: "" }, approach: { en: "", tr: "" }, outcome: { en: "", tr: "" } },
        sections: [],
        tags: { en: [], tr: [] },
        cover: { ...NEUTRAL_COVER },
      },
    }));

    const second = queryProjects(docs, parseProjectQuery({ page: "2" }));
    const past = queryProjects(docs, parseProjectQuery({ page: "9" }));

    expect(PROJECTS_PER_PAGE).toBe(10);
    expect(second).toMatchObject({ page: 2, pageCount: 3, from: 11, to: 20, total: 23 });
    expect(second.rows[0].id).toBe("p10");
    expect(past).toMatchObject({ page: 3, from: 21, to: 23 });
    expect(past.rows).toHaveLength(3);
  });
});

describe("editor helpers", () => {
  const typeTitle = { en: "Problem statement", tr: "Problem tanımı" };

  test("builds a slug from a title, including Turkish letters", () => {
    expect(slugFromTitle("Şipşak Kurye / İstanbul")).toBe("sipsak-kurye-istanbul");
    expect(slugFromTitle("  Online Healthcare Platform! ")).toBe("online-healthcare-platform");
    expect(slugFromTitle("x".repeat(120))).toHaveLength(80);
    expect(slugFromTitle("???")).toBe("");
    expect(slugFromTitle("Résumé Café")).toBe("resume-cafe");
  });

  test("starts a new section with its type and gives it an id only when the type is already used", () => {
    const existing: SectionRecord[] = [{ type: "problem" }, { type: "problem", id: "problem-2" }];

    expect(newSection("goals", existing)).toEqual({ type: "goals" });
    expect(newSection("problem", existing)).toEqual({ type: "problem", id: "problem-3" });
  });

  test("duplicates a section as a deep copy with its own id", () => {
    const source: SectionRecord = { type: "key-screens", id: "onboarding", tag: { en: "01", tr: "01" }, blocks: [{ kind: "text", paragraphs: { en: ["a"], tr: ["b"] } }] };

    const copy = duplicateSection(source, [source]);

    expect(copy).toEqual({ ...source, id: "onboarding-2" });
    expect(copy.blocks).not.toBe(source.blocks);
    expect(source.id).toBe("onboarding");
  });

  test("names a section by its tag, then its title, then its type", () => {
    expect(sectionName({ type: "problem", tag: { en: "01 · Onboarding", tr: "" }, title: { en: "T", tr: "B" } }, "en", typeTitle)).toBe("01 · Onboarding");
    expect(sectionName({ type: "problem", tag: { en: "01 · Onboarding", tr: "" }, title: { en: "T", tr: "B" } }, "tr", typeTitle)).toBe("B");
    expect(sectionName({ type: "problem" }, "tr", typeTitle)).toBe("Problem tanımı");
  });

  test("sets an optional text or list and drops the key when both languages are empty", () => {
    const section: SectionRecord = { type: "problem", lead: { en: "Lead", tr: "Giriş" }, chips: { en: ["a"], tr: ["b"] } };

    const edited = setTextField(section, "lead", { en: "New", tr: "Giriş" });
    const cleared = setTextField(section, "lead", { en: " ", tr: "" });
    const chipsCleared = setListField(section, "chips", { en: [], tr: [] });
    const chipsAdded = setListField({ type: "problem" } as SectionRecord, "chips", { en: ["x"], tr: [] });

    expect(edited.lead).toEqual({ en: "New", tr: "Giriş" });
    expect("lead" in cleared).toBe(false);
    expect("chips" in chipsCleared).toBe(false);
    expect(chipsAdded.chips).toEqual({ en: ["x"], tr: [] });
    expect(section.lead).toEqual({ en: "Lead", tr: "Giriş" });
  });

  test("sets the live link and removes it when the address and the button text are both empty", () => {
    const base = { slug: "x" } as Record<string, unknown>;
    const label = { en: "Open", tr: "Aç" };

    const set = setLiveLink(base, { href: " https://x.com ", label });
    const kept = setLiveLink(set, { href: "", label });
    const removed = setLiveLink(set, { href: " ", label: { en: "", tr: " " } });

    expect(set.live).toEqual({ href: "https://x.com", label });
    expect(kept.live).toEqual({ href: "", label });
    expect("live" in removed).toBe(false);
    expect(liveLinkDraft({})).toEqual({ href: "", label: { en: "", tr: "" } });
    expect(liveLinkDraft({ live: { href: "https://x.com", label } }).href).toBe("https://x.com");
  });

  test("sets a plain list and drops the key when it is empty", () => {
    const base = { slug: "x", tools: ["Figma"] } as Record<string, unknown>;
    const input = ["Figma", "Miro"];

    const set = setPlainListField(base, "tools", input);

    expect(set.tools).toEqual(["Figma", "Miro"]);
    expect(set.tools).not.toBe(input);
    expect("tools" in setPlainListField(base, "tools", [])).toBe(false);
  });

  test("sets the overview, drops an empty muted part and removes an overview with nothing in it", () => {
    const base = { slug: "x" } as Record<string, unknown>;
    const statement = { en: "Exam prep.", tr: "Sınav hazırlığı." };

    const set = setOverview(base, { statement, statementMuted: { en: " ", tr: "" } });
    const imageOnly = setOverview(base, { statement: { en: "", tr: "" }, media: { src: "/a.jpg", alt: { en: "", tr: "" }, ratio: "4 / 3" } });
    const cleared = setOverview(set, { statement: { en: "", tr: " " }, media: { alt: { en: "A", tr: "" }, ratio: "4 / 3" } });

    expect(set.overview).toEqual({ statement });
    expect(imageOnly.overview).toBeDefined();
    expect("overview" in cleared).toBe(false);
    expect(overviewDraft({})).toEqual({ statement: { en: "", tr: "" } });
  });

  test("sets and removes the overview image, keeping its alt text and ratio", () => {
    const statement = { en: "S", tr: "S" };
    const added = withOverviewImage({ statement }, { url: "/work/x/a.jpg", width: 560, height: 420 });
    const replaced = withOverviewImage({ statement, media: { src: "/old.jpg", alt: { en: "Old", tr: "Eski" }, ratio: "1 / 1" } }, { url: "/new.jpg" });
    const removed = withoutOverviewImage(replaced);

    expect(added.media).toEqual({ src: "/work/x/a.jpg", alt: { en: "", tr: "" }, ratio: "560 / 420" });
    expect(replaced.media).toEqual({ src: "/new.jpg", alt: { en: "Old", tr: "Eski" }, ratio: "1 / 1" });
    expect(removed.media).toEqual({ alt: { en: "Old", tr: "Eski" }, ratio: "1 / 1" });
    expect(tabOfField("overview.statement.tr")).toBe("case");
    expect(tabOfField("heroArt.alt.tr")).toBe("cover");
    expect(tabOfField("stats.0.value")).toBe("general");
  });

  test("sets the aside image, keeping the rest of an existing aside, and removes only the file", () => {
    const bare: SectionRecord = { type: "problem" };
    const withAside: SectionRecord = { type: "problem", aside: { src: "/work/x/old.jpg", alt: { en: "Old", tr: "Eski" }, ratio: "560 / 600", bleed: { top: 10 } } };

    const added = withAsideImage(bare, { url: "/work/x/new.jpg", width: 560, height: 363 });
    const addedNoSize = withAsideImage(bare, { url: "/work/x/new.jpg" });
    const replaced = withAsideImage(withAside, { url: "/work/x/new.jpg", width: 100, height: 100 });
    const removed = withoutAsideImage(withAside);

    expect(added.aside).toEqual({ src: "/work/x/new.jpg", alt: { en: "", tr: "" }, ratio: "560 / 363" });
    expect(addedNoSize.aside?.ratio).toBe("4 / 3");
    expect(replaced.aside).toEqual({ src: "/work/x/new.jpg", alt: { en: "Old", tr: "Eski" }, ratio: "560 / 600", bleed: { top: 10 } });
    expect(removed.aside).toEqual({ alt: { en: "Old", tr: "Eski" }, ratio: "560 / 600", bleed: { top: 10 } });
    expect(withoutAsideImage(bare)).toBe(bare);
    expect(withAside.aside?.src).toBe("/work/x/old.jpg");
  });

  test("reorders items to follow their keys", () => {
    expect(reorderByKeys(["a", "b", "c"], ["k1", "k2", "k3"], ["k3", "k1", "k2"])).toEqual(["c", "a", "b"]);
    expect(reorderByKeys(["a", "b"], ["k1", "k2"], ["k2", "gone"])).toEqual(["a", "b"]);
  });

  test("replaces, removes and inserts list items without changing the list it is given", () => {
    const items = ["a", "b", "c"];

    expect(replaceAt(items, 1, "x")).toEqual(["a", "x", "c"]);
    expect(removeAt(items, 0)).toEqual(["b", "c"]);
    expect(insertAt(items, 1, "x")).toEqual(["a", "x", "b", "c"]);
    expect(items).toEqual(["a", "b", "c"]);
  });

  test("sets a plain optional value and removes the key for undefined", () => {
    const section: SectionRecord = { type: "problem", tone: "ink" };

    expect(setField(section, "tone", "mist").tone).toBe("mist");
    expect(setField(section, "hidden", true).hidden).toBe(true);
    expect("tone" in setField(section, "tone", undefined)).toBe(false);
    expect(section.tone).toBe("ink");
  });

  test("builds the list URL and leaves defaults out of it", () => {
    expect(projectListPath({})).toBe("/projects");
    expect(projectListPath({ status: "all", q: "", industry: "all", page: 1 })).toBe("/projects");
    expect(projectListPath({ status: "archived", q: "şipşak kurye", industry: "saas", page: 2 })).toBe(
      "/projects?status=archived&q=%C5%9Fip%C5%9Fak+kurye&industry=saas&page=2",
    );
  });

  test("explains a password of the wrong length in both panel languages, with room for the limit", () => {
    for (const lang of ["tr", "en"] as const) {
      const tooShort = projectFieldMessage(COMMON[lang], PROJECTS[lang], "passwordTooShort");
      const tooLong = projectFieldMessage(COMMON[lang], PROJECTS[lang], "passwordTooLong");

      expect(tooShort).toBe(PROJECTS[lang].errors.passwordTooShort);
      expect(tooShort).toContain("{min}");
      expect(tooLong).toBe(PROJECTS[lang].errors.passwordTooLong);
      expect(tooLong).toContain("{max}");
    }
  });

  test("explains a taken slug in the project's own words and falls back to the shared messages", () => {
    const common = COMMON.tr;
    const strings = PROJECTS.tr;

    expect(projectFieldMessage(common, strings, "slugTaken")).toBe(strings.errors.slugTaken);
    expect(projectFieldMessage(common, strings, "required")).toBe(common.fields.required);
    expect(projectFieldMessage(common, strings, "something-else")).toBe(common.fields.invalid);
    expect(projectFieldMessage(common, strings, undefined)).toBeUndefined();
  });

  test("checks the fields a save needs before it is sent", () => {
    const base = { slug: "ok-slug", title: { en: "A", tr: "B" } };

    expect(validateDraft(base)).toEqual({});
    expect(validateDraft({ slug: "Bad Slug", title: { en: " ", tr: "B" } })).toEqual({ slug: "slug", "title.en": "required" });
    expect(validateDraft({ slug: "", title: { en: "A", tr: "" } })).toEqual({ slug: "required", "title.tr": "required" });
  });

  test("maps a field path to the tab and the section it belongs to", () => {
    expect(tabOfField("title.en")).toBe("general");
    expect(tabOfField("slug")).toBe("general");
    expect(tabOfField("sections.3.lead.tr")).toBe("case");
    expect(tabOfField("cover.src")).toBe("cover");
    expect(tabOfField("seo.title.tr")).toBe("seo");
    expect(tabOfField("glance.outcome.en")).toBe("seo");
    expect(sectionIndexOfField("sections.3.lead.tr")).toBe(3);
    expect(sectionIndexOfField("title.en")).toBeNull();
    expect(EDITOR_TABS).toEqual(["general", "case", "cover", "seo"]);
    expect(isEditorTab("cover")).toBe(true);
    expect(isEditorTab("media")).toBe(false);
    expect(isEditorTab(undefined)).toBe(false);
  });

  test("describes a file by name, folder, type and ratio", () => {
    expect(fileNameOf("/work/tovivu/setup-phones.jpg")).toBe("setup-phones.jpg");
    expect(fileNameOf("https://cdn.example.test/a/b/cover%20one.png?v=2")).toBe("cover one.png");
    expect(folderOf("/work/tovivu/setup-phones.jpg")).toBe("/work/tovivu");
    expect(folderOf("file.png")).toBe("");
    expect(mimeLabel("image/jpeg")).toBe("JPEG");
    expect(mimeLabel("image/svg+xml")).toBe("SVG");
    expect(mimeLabel("image/webp")).toBe("WebP");
    expect(mimeLabel("application/pdf")).toBe("PDF");
    expect(ratioOf(1600, 1200)).toBe("1600 / 1200");
    expect(ratioOf(undefined, 1200)).toBe("4 / 3");
  });

  test("accepts only hex colours for inline cover colours", () => {
    expect(isHexColor("#EAB308")).toBe(true);
    expect(isHexColor("#fff")).toBe(true);
    expect(isHexColor("url(https://example.test/x)")).toBe(false);
    expect(isHexColor("red")).toBe(false);
  });
});
