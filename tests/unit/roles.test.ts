import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { emptyRole, isSameRole, isYearMonth, moveId, projectChoices, projectLabel, rolePeriod, roleTitle, type ProjectOption } from "@/components/panel/experience/role-model";
import { ensureSeeded, listRoles } from "@/lib/cms/content";
import type { RoleRecord } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { listActivity } from "@/lib/cms/services/activity";
import { MAX_SELECTED_PROJECTS, createRole, deleteRole, reorderRoles, updateRole } from "@/lib/cms/services/roles";
import { FileStore } from "@/lib/cms/store/file-store";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const NOW = new Date("2026-03-01T09:00:00.000Z");

const NEW_ROLE: RoleRecord = {
  title: { en: "Design Lead", tr: "Tasarım Lideri" },
  company: "Örnek Şirket",
  start: "2026-01",
  end: null,
  summary: { en: "Leads the design team.", tr: "Tasarım ekibini yönetir." },
  selected: ["Tovivu"],
};

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-roles-test-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function roleIds(): Promise<string[]> {
  return (await listRoles(store)).map((doc) => doc.id);
}

async function activitySubjects(): Promise<string[]> {
  return (await listActivity(store)).map((doc) => `${doc.data.area}:${doc.data.action}:${doc.data.subject}`);
}

describe("createRole", () => {
  test("adds the role first, with an id from the company name, and logs it", async () => {
    // Arrange
    const before = await roleIds();

    // Act
    const created = await createRole(store, NEW_ROLE, NOW);

    // Assert
    expect(created.id).toBe("ornek-sirket");
    expect(created.position).toBe(0);
    expect(created.data).toEqual(NEW_ROLE);
    expect(await roleIds()).toEqual(["ornek-sirket", ...before]);
    expect(await activitySubjects()).toEqual(["role:create:Örnek Şirket"]);
  });

  test("numbers the id when the company already has a role", async () => {
    await createRole(store, NEW_ROLE, NOW);

    const second = await createRole(store, { ...NEW_ROLE, start: "2024-01", end: "2025-12" }, NOW);
    const third = await createRole(store, { ...NEW_ROLE, start: "2022-01", end: "2023-12" }, NOW);

    expect(second.id).toBe("ornek-sirket-2");
    expect(third.id).toBe("ornek-sirket-3");
  });

  test("keeps a numbered id within the id length limit for a very long company name", async () => {
    const company = "a".repeat(100);
    const first = await createRole(store, { ...NEW_ROLE, company }, NOW);

    const second = await createRole(store, { ...NEW_ROLE, company }, NOW);

    expect(first.id).toBe("a".repeat(80));
    expect(second.id).toBe(`${"a".repeat(78)}-2`);
  });

  test("falls back to a plain id when the company name has no letters or digits", async () => {
    const created = await createRole(store, { ...NEW_ROLE, company: "***" }, NOW);

    expect(created.id).toBe("role");
  });

  test("trims the text it stores", async () => {
    const created = await createRole(store, { ...NEW_ROLE, company: "  Örnek Şirket  ", title: { en: " Design Lead ", tr: " Tasarım Lideri " } }, NOW);

    expect(created.data.company).toBe("Örnek Şirket");
    expect(created.data.title).toEqual(NEW_ROLE.title);
  });

  test("rejects a role without a title in one language", async () => {
    const before = await roleIds();

    const attempt = createRole(store, { ...NEW_ROLE, title: { en: "Design Lead", tr: "  " } }, NOW);

    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { "title.tr": "required" } });
    expect(await roleIds()).toEqual(before);
    expect(await listActivity(store)).toEqual([]);
  });

  test("rejects a role without a company", async () => {
    await expect(createRole(store, { ...NEW_ROLE, company: "" }, NOW)).rejects.toMatchObject({ code: "validation", fieldErrors: { company: "required" } });
  });

  test("rejects an end date before the start date", async () => {
    const attempt = createRole(store, { ...NEW_ROLE, start: "2026-05", end: "2026-04" }, NOW);

    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { end: "endBeforeStart" } });
  });

  test("rejects a date that is not a year and month", async () => {
    const attempt = createRole(store, { ...NEW_ROLE, start: "", end: "2026-13" }, NOW);

    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { start: "date", end: "date" } });
  });

  test("accepts the most project chips the editor offers and rejects one more", async () => {
    const chips = (count: number) => Array.from({ length: count }, (_, index) => `Project ${index + 1}`);

    const created = await createRole(store, { ...NEW_ROLE, selected: chips(MAX_SELECTED_PROJECTS) }, NOW);
    const attempt = createRole(store, { ...NEW_ROLE, selected: chips(MAX_SELECTED_PROJECTS + 1) }, NOW);

    expect(created.data.selected).toHaveLength(MAX_SELECTED_PROJECTS);
    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { selected: expect.any(String) } });
  });

  test("accepts a role that ends in the month it starts", async () => {
    const created = await createRole(store, { ...NEW_ROLE, start: "2026-02", end: "2026-02" }, NOW);

    expect(created.data.end).toBe("2026-02");
  });
});

describe("updateRole", () => {
  test("refuses a save from a stale card and keeps the newer role", async () => {
    const [first] = await listRoles(store);
    const newer = await updateRole(store, first.id, { ...first.data, company: "Başka sekme" }, NOW, first.updatedAt);

    const attempt = updateRole(store, first.id, { ...first.data, company: "Eski sekme" }, NOW, first.updatedAt);

    await expect(attempt).rejects.toMatchObject({ code: "conflict" });
    expect((await listRoles(store))[0].data.company).toBe("Başka sekme");
    expect((await updateRole(store, first.id, { ...first.data, company: "Güncel" }, NOW, newer.updatedAt)).data.company).toBe("Güncel");
  });

  test("replaces the content, keeps the id and the position, and logs it", async () => {
    const [first, second] = await listRoles(store);
    const edited: RoleRecord = { ...second.data, company: "Yeni Ad", end: null };

    const updated = await updateRole(store, second.id, edited, NOW);

    expect(updated.id).toBe(second.id);
    expect(updated.position).toBe(1);
    expect(updated.data).toEqual(edited);
    expect((await listRoles(store))[0].id).toBe(first.id);
    expect(await activitySubjects()).toEqual(["role:update:Yeni Ad"]);
  });

  test("does not log a save that changes nothing", async () => {
    const [first] = await listRoles(store);

    const updated = await updateRole(store, first.id, first.data, NOW);

    expect(updated.updatedAt).toBe(first.updatedAt);
    expect(await listActivity(store)).toEqual([]);
  });

  test("fails with notFound for a role that does not exist", async () => {
    await expect(updateRole(store, "no-such-role", NEW_ROLE, NOW)).rejects.toMatchObject({ code: "notFound" });
  });

  test("rejects invalid content and leaves the stored role alone", async () => {
    const [first] = await listRoles(store);

    const attempt = updateRole(store, first.id, { ...first.data, title: { en: "", tr: "" } }, NOW);

    await expect(attempt).rejects.toMatchObject({ code: "validation", fieldErrors: { "title.en": "required", "title.tr": "required" } });
    expect((await listRoles(store))[0].data).toEqual(first.data);
  });
});

describe("deleteRole", () => {
  test("removes the role, closes the gap and logs the company", async () => {
    const before = await listRoles(store);

    await deleteRole(store, before[1].id, NOW);

    const after = await listRoles(store);
    expect(after.map((doc) => doc.id)).toEqual(before.filter((doc) => doc.id !== before[1].id).map((doc) => doc.id));
    expect(after.map((doc) => doc.position)).toEqual(after.map((_, index) => index));
    expect(await activitySubjects()).toEqual([`role:delete:${before[1].data.company}`]);
  });

  test("fails with notFound for a role that does not exist", async () => {
    await expect(deleteRole(store, "no-such-role", NOW)).rejects.toMatchObject({ code: "notFound" });
    expect(await listActivity(store)).toEqual([]);
  });
});

describe("reorderRoles", () => {
  test("stores the new order and logs it once", async () => {
    const reversed = [...(await roleIds())].reverse();

    const result = await reorderRoles(store, reversed, NOW);

    expect(result.map((doc) => doc.id)).toEqual(reversed);
    expect(await roleIds()).toEqual(reversed);
    expect(await activitySubjects()).toEqual(["role:reorder:Deneyim"]);
  });

  test("does nothing when the order is already the stored one", async () => {
    const ids = await roleIds();

    await reorderRoles(store, ids, NOW);

    expect(await listActivity(store)).toEqual([]);
  });

  test("fails with conflict when the list does not match the stored roles", async () => {
    const ids = await roleIds();

    await expect(reorderRoles(store, ids.slice(1), NOW)).rejects.toMatchObject({ code: "conflict" });
    await expect(reorderRoles(store, [...ids.slice(1), "no-such-role"], NOW)).rejects.toMatchObject({ code: "conflict" });
    expect(await roleIds()).toEqual(ids);
  });

  test.each([null, "kar-design", [1, 2], [""]])("rejects input that is not a list of ids: %j", async (input) => {
    await expect(reorderRoles(store, input, NOW)).rejects.toMatchObject({ code: "validation" });
  });
});

describe("role editor helpers", () => {
  const PERIOD = { period: "{start} – {end}", present: "Present" };

  test("moves an id one place up or down and leaves the ends alone", () => {
    const ids = ["a", "b", "c"];

    expect(moveId(ids, "b", -1)).toEqual(["b", "a", "c"]);
    expect(moveId(ids, "b", 1)).toEqual(["a", "c", "b"]);
    expect(moveId(ids, "a", -1)).toEqual(ids);
    expect(moveId(ids, "c", 1)).toEqual(ids);
    expect(moveId(ids, "x", 1)).toEqual(ids);
    expect(ids).toEqual(["a", "b", "c"]);
  });

  test("compares roles by content, including the order of the project chips", () => {
    const role: RoleRecord = { ...NEW_ROLE, selected: ["A", "B"] };

    expect(isSameRole(role, { ...role, selected: ["A", "B"] })).toBe(true);
    expect(isSameRole(role, { ...role, selected: ["B", "A"] })).toBe(false);
    expect(isSameRole(role, { ...role, end: "2026-05" })).toBe(false);
    expect(isSameRole(role, { ...role, summary: { ...role.summary, tr: "" } })).toBe(false);
  });

  test("shows the title in the panel language, then the other language, then the fallback", () => {
    expect(roleTitle(NEW_ROLE, "tr", "Untitled")).toBe("Tasarım Lideri");
    expect(roleTitle({ ...NEW_ROLE, title: { en: "Design Lead", tr: " " } }, "tr", "Untitled")).toBe("Design Lead");
    expect(roleTitle(emptyRole(), "en", "Untitled")).toBe("Untitled");
  });

  test("writes the period with the present label for a current role, and nothing without a start", () => {
    expect(rolePeriod({ ...NEW_ROLE, start: "2025-09", end: null }, "en", PERIOD)).toBe("Sep 2025 – Present");
    expect(rolePeriod({ ...NEW_ROLE, start: "2024-01", end: "2025-04" }, "tr", PERIOD)).toBe("Oca 2024 – Nis 2025");
    expect(rolePeriod(emptyRole(), "en", PERIOD)).toBe("");
  });

  test("recognises a year and month", () => {
    expect(isYearMonth("2025-09")).toBe(true);
    expect(isYearMonth("2025-13")).toBe(false);
    expect(isYearMonth("")).toBe(false);
    expect(isYearMonth(null)).toBe(false);
  });
});

describe("project choices of the role form", () => {
  const PROJECTS: ProjectOption[] = [
    { slug: "tovivu", title: { en: "Tovivu", tr: "Tovivu" }, isPublished: true },
    { slug: "uyar-global", title: { en: "Uyar Global", tr: "Uyar Global" }, isPublished: true },
    { slug: "online-healthcare-platform", title: { en: "Online Healthcare Platform", tr: "Online Sağlık Platformu" }, isPublished: false },
    { slug: "untitled-draft", title: { en: "", tr: "" }, isPublished: true },
  ];

  test("a chip shows the project's name in the panel language for its slug", () => {
    expect(projectLabel("online-healthcare-platform", PROJECTS, "tr")).toBe("Online Sağlık Platformu");
    expect(projectLabel("online-healthcare-platform", PROJECTS, "en")).toBe("Online Healthcare Platform");
  });

  test("a chip keeps a typed name that is no project's slug", () => {
    expect(projectLabel("Mednjoy", PROJECTS, "tr")).toBe("Mednjoy");
    expect(projectLabel("Uyar Global", PROJECTS, "tr")).toBe("Uyar Global");
  });

  test("a project without a title in either language shows its slug", () => {
    expect(projectLabel("untitled-draft", PROJECTS, "tr")).toBe("untitled-draft");
  });

  test("lists only published projects, in panel order, and marks the ones the role already holds", () => {
    expect(projectChoices(PROJECTS, ["uyar-global", "Mednjoy"], "tr")).toEqual([
      { slug: "tovivu", label: "Tovivu", isAdded: false },
      { slug: "uyar-global", label: "Uyar Global", isAdded: true },
      { slug: "untitled-draft", label: "untitled-draft", isAdded: false },
    ]);
  });

  test("lists nothing when no project is published", () => {
    expect(projectChoices(PROJECTS.filter((project) => !project.isPublished), [], "tr")).toEqual([]);
  });
});

describe("project links", () => {
  test("the seed gives each role the public pages of its projects from lib/career.ts", async () => {
    const kar = (await listRoles(store)).find((doc) => doc.id === "kar-design");
    expect(kar?.data.links?.Robee).toBe("https://www.tekhnelogos.com/urunlerimiz/robee");
    expect(Object.keys(kar?.data.links ?? {}).every((key) => kar?.data.selected.includes(key))).toBe(true);
  });

  test("saves a changed link and logs it", async () => {
    const [first] = await listRoles(store);
    const entry = first.data.selected[0];
    const saved = await updateRole(store, first.id, { ...first.data, links: { ...first.data.links, [entry]: "https://example.com/project" } }, NOW);
    expect(saved.data.links?.[entry]).toBe("https://example.com/project");
    expect((await listActivity(store))[0].data).toMatchObject({ area: "role", action: "update" });
  });

  test("drops links of projects the role no longer lists, and empty ones", async () => {
    const created = await createRole(store, { ...NEW_ROLE, links: { Tovivu: "https://tovivu.example", Gone: "https://gone.example", Empty: "" } }, NOW).catch((error) => error);
    // An empty link is not an address: the schema refuses it, so the editor never sends one.
    expect(created).toBeInstanceOf(Error);
    const saved = await createRole(store, { ...NEW_ROLE, links: { Tovivu: "https://tovivu.example", Gone: "https://gone.example" } }, NOW);
    expect(saved.data.links).toEqual({ Tovivu: "https://tovivu.example" });
  });

  test("refuses a link that is not https", async () => {
    await expect(createRole(store, { ...NEW_ROLE, links: { Tovivu: "http://tovivu.example" } }, NOW)).rejects.toMatchObject({ fieldErrors: { "links.Tovivu": "url" } });
  });

  test("a role with the same links is unchanged, a different link is not", () => {
    const role = { ...NEW_ROLE, links: { Tovivu: "https://a.example" } };
    expect(isSameRole(role, { ...role, links: { Tovivu: "https://a.example" } })).toBe(true);
    expect(isSameRole(role, { ...role, links: { Tovivu: "https://b.example" } })).toBe(false);
    expect(isSameRole({ ...NEW_ROLE, links: {} }, NEW_ROLE)).toBe(true);
  });
});
