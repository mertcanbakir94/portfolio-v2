import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { signPayload, verifyPayload } from "@/lib/cms/auth/session-token";
import { ensureSeeded, getProject, listRoles } from "@/lib/cms/content";
import { buildSeed } from "@/lib/cms/seed";
import { listProjectLocks, setProjectPassword } from "@/lib/cms/services/access";
import { publish } from "@/lib/cms/services/publish";
import { FileStore } from "@/lib/cms/store/file-store";
import { getDict } from "@/lib/i18n/dictionary";
import { careerFromCode, projectChip } from "@/lib/career";
import { saveHome } from "@/lib/cms/services/home";
import { getHomeDoc } from "@/lib/cms/content";
import { careerFromRecord, cardOf, contentFromCode, contentFromRelease, parseStat, roleFromRecord, toPublicContent, withLocks } from "@/lib/site-content/build";
import { applyCopy } from "@/lib/site-content/types";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const LABEL = { en: "Label", tr: "Etiket" };

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-site-"));
  store = new FileStore(dir, (key) => `/files/${key}`);
  await ensureSeeded(store, () => buildSeed(PUBLIC_DIR));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("counters", () => {
  test("splits a stored value into prefix, number and suffix", () => {
    expect(parseStat("7+", LABEL)).toEqual({ value: 7, suffix: "+", label: LABEL });
    expect(parseStat("~30%", LABEL)).toEqual({ value: 30, prefix: "~", suffix: "%", label: LABEL });
    expect(parseStat("5", LABEL)).toEqual({ value: 5, suffix: "", label: LABEL });
    expect(parseStat("2,5+", LABEL).value).toBe(2.5);
  });

  test("shows zero instead of breaking the page when the value is not a number", () => {
    expect(parseStat("many", LABEL)).toEqual({ value: 0, suffix: "", label: LABEL });
  });
});

describe("roles", () => {
  test("writes the months in both languages and says Present for a current role", async () => {
    const [first] = await listRoles(store);
    const role = roleFromRecord(first.data);
    expect(role.start).toEqual({ en: "Sep 2025", tr: "Eyl 2025" });
    expect(role.end).toEqual({ en: "Nov 2026", tr: "Kas 2026" });
    expect(roleFromRecord({ ...first.data, end: null }).end).toEqual({ en: "Present", tr: "Günümüz" });
  });
});

describe("content from the code files", () => {
  test("is what the site shows before anything is published: Tovivu, CareGarden, Uyar Global and Swipix, nothing locked", () => {
    const content = withLocks(contentFromCode(), {});
    expect(content.source).toBe("code");
    expect(content.projects.map((project) => project.slug)).toEqual(["tovivu", "caregarden", "uyar-global", "swipix"]);
    expect(content.roles).toHaveLength(4);
    expect(content.stats.map((stat) => stat.value)).toEqual([7, 10, 5, 30]);
    expect(content.site.url).toBe("https://www.mertcanbakir.com");
    expect(content.locks).toEqual({});
  });
});

describe("content from a published release", () => {
  test("a release of the untouched seed shows the same projects, roles and counters as the code", async () => {
    const release = await publish(store, new Date("2026-01-01T12:00:00.000Z"));
    const fromRelease = withLocks(contentFromRelease(release), {});
    const fromCode = withLocks(contentFromCode(), {});
    expect(fromRelease.source).toBe("release");
    expect(fromRelease.projects.map((project) => project.slug)).toEqual(fromCode.projects.map((project) => project.slug));
    expect(fromRelease.projects[0].sections).toHaveLength(fromCode.projects[0].sections.length);
    // The seed writes each role's links out (from PROJECT_LINKS); the code roles leave them to PROJECT_LINKS.
    expect(fromRelease.roles.map(({ links: _links, ...role }) => role)).toEqual(fromCode.roles);
    const chips = (content: typeof fromCode) =>
      content.roles.map((role) => role.selected.map((key) => projectChip(key, content.projects, "en", role.links)));
    expect(chips(fromRelease)).toEqual(chips(fromCode));
    expect(fromRelease.stats).toEqual(fromCode.stats);
    expect(fromRelease.approach).toEqual(fromCode.approach);
    expect(fromRelease.site).toEqual(fromCode.site);
  });

  test("leaves archived projects and hidden sections off the site and drops panel-only fields", async () => {
    const tovivu = await getProject(store, "tovivu");
    if (!tovivu) throw new Error("seed is missing tovivu");
    const [firstSection, ...rest] = tovivu.data.sections;
    await store.put("projects", "tovivu", { ...tovivu.data, sections: [{ ...firstSection, hidden: true }, ...rest] });
    const content = contentFromRelease(await publish(store));
    expect(content.projects.map((project) => project.slug)).toEqual(["tovivu", "caregarden", "uyar-global", "swipix"]);
    expect(content.projects[0].sections).toHaveLength(tovivu.data.sections.length - 1);
    expect(content.projects[0]).not.toHaveProperty("status");
    expect(content.projects[0]).not.toHaveProperty("id");
  });

  test("keeps a project's lock when its slug changes, because locks follow the panel id", async () => {
    await setProjectPassword(store, "tovivu", "a-secret-phrase");
    const tovivu = await getProject(store, "tovivu");
    if (!tovivu) throw new Error("seed is missing tovivu");
    await store.put("projects", "tovivu", { ...tovivu.data, slug: "tovivu-app" });
    const locks = await listProjectLocks(store);
    const marks = Object.fromEntries(Object.entries(locks).map(([id, lock]) => [id, lock.fingerprint]));
    const content = withLocks(contentFromRelease(await publish(store)), marks);
    expect(Object.keys(content.locks)).toEqual(["tovivu-app"]);
    expect(content.locks["tovivu-app"]).toBe(locks.tovivu.fingerprint);
  });
});

describe("section order of the home page", () => {
  test("follows the published release, also in what the menus receive", async () => {
    const home = (await getHomeDoc(store)).data;
    expect(contentFromRelease(await publish(store)).order).toEqual(contentFromCode().order);

    await store.put("singletons", "home", { ...home, order: ["contact", "work", "experience", "roots", "caps", "approach", "photos"] });
    const content = withLocks(contentFromRelease(await publish(store)), {});

    expect(content.order[0]).toBe("contact");
    expect(toPublicContent(content).order).toEqual(content.order);
  });
});

describe("career lists (Köklerim, Yetkinlikler)", () => {
  test("the seed stores the lists of lib/career.ts, and a release of it shows them unchanged", async () => {
    const content = contentFromRelease(await publish(store));
    expect(content.career).toEqual(careerFromCode());
    expect(contentFromCode().career.productYears).toBe("7+");
  });

  test("a release whose home document predates the lists falls back to the code", async () => {
    const release = await publish(store);
    const { career: _career, ...home } = release.snapshot.home;
    expect(contentFromRelease({ ...release, snapshot: { ...release.snapshot, home } }).career).toEqual(careerFromCode());
  });

  test("an edit saved in the panel reaches the site once published", async () => {
    const home = (await getHomeDoc(store)).data;
    const career = home.career ?? careerFromCode();
    const awards = [{ year: "2026", title: { en: "New award", tr: "Yeni ödül" }, result: { en: "1st Place", tr: "Birincilik" } }, ...career.awards];
    await saveHome(store, { ...home, career: { ...career, productYears: "8+", awards } });
    const content = contentFromRelease(await publish(store));
    expect(content.career.productYears).toBe("8+");
    expect(content.career.awards[0].title.tr).toBe("Yeni ödül");
  });

  test("rows left empty in the panel are not shown, and a highlight stays only where it is set", () => {
    const code = careerFromCode();
    const career = careerFromRecord({
      ...code,
      carryOver: { en: ["Ergonomics", " "], tr: ["", "Ergonomi"] },
      awards: [{ year: "", title: { en: "", tr: "" }, result: { en: "", tr: "" }, first: true }, { ...code.awards[0], first: false }],
      skills: [{ group: { en: "", tr: "" }, items: { en: ["x"], tr: ["y"] } }, { group: { en: "Tools", tr: "Araçlar" }, items: { en: ["Figma", ""], tr: ["Figma"] } }],
      languages: [{ name: { en: "", tr: "" }, level: { en: "", tr: "" } }, ...code.languages],
    });
    expect(career.carryOver).toEqual({ en: ["Ergonomics"], tr: ["Ergonomi"] });
    expect(career.awards).toEqual([{ year: code.awards[0].year, title: code.awards[0].title, result: code.awards[0].result }]);
    expect(career.skills).toEqual([{ group: { en: "Tools", tr: "Araçlar" }, items: { en: ["Figma"], tr: ["Figma"] } }]);
    expect(career.languages).toEqual(code.languages);
  });
});

describe("what client components receive", () => {
  test("cards carry no case-study content, locked or not", async () => {
    const content = withLocks(contentFromCode(), { tovivu: "mark" });
    const publicContent = toPublicContent(content);
    expect(publicContent.cards).toEqual([cardOf(content.projects[0], true), cardOf(content.projects[1], false), cardOf(content.projects[2], false), cardOf(content.projects[3], false)]);
    expect(publicContent.cards[0].locked).toBe(true);
    expect(publicContent.cards[1].locked).toBe(false);
    expect(publicContent).not.toHaveProperty("projects");
    expect(publicContent).not.toHaveProperty("locks");
    const serialised = JSON.stringify(publicContent);
    expect(serialised).not.toContain("sections");
    for (const project of content.projects) expect(serialised).not.toContain(project.glance.challenge.en);
  });
});

describe("home-page copy from the panel", () => {
  test("replaces dictionary text, keeps functions and other sections", () => {
    const dict = applyCopy(getDict("tr"), { hero: { lead: { en: "New lead", tr: "Yeni ana cümle" } } }, "tr");
    expect(dict.hero.lead).toBe("Yeni ana cümle");
    expect(dict.hero.ctaWork).toBe(getDict("tr").hero.ctaWork);
    expect(dict.work.showing(2)).toBe(getDict("tr").work.showing(2));
  });

  test("falls back to the dictionary for empty text and ignores keys the dictionary does not have", () => {
    const base = getDict("en");
    const dict = applyCopy(base, { hero: { lead: { en: "  ", tr: "x" }, madeUp: { en: "y", tr: "y" } }, nowhere: { a: { en: "b", tr: "b" } } }, "en");
    expect(dict.hero.lead).toBe(base.hero.lead);
    expect(dict.hero).not.toHaveProperty("madeUp");
    expect(dict).not.toHaveProperty("nowhere");
  });

  test("does not change the dictionary it was given", () => {
    const base = getDict("en");
    const before = base.hero.lead;
    applyCopy(base, { hero: { lead: { en: "Changed", tr: "Değişti" } } }, "en");
    expect(base.hero.lead).toBe(before);
  });
});

describe("signed payloads", () => {
  const secret = "s".repeat(40);

  test("round-trips a value and rejects tampering or another secret", () => {
    const token = signPayload({ g: { tovivu: "mark" }, exp: 99 }, secret, "work-access");
    expect(verifyPayload(token, secret, "work-access")).toEqual({ g: { tovivu: "mark" }, exp: 99 });
    expect(verifyPayload(token, "x".repeat(40), "work-access")).toBeNull();
    expect(verifyPayload(`${token}x`, secret, "work-access")).toBeNull();
    expect(verifyPayload("not-a-token", secret, "work-access")).toBeNull();
    expect(verifyPayload(undefined, secret, "work-access")).toBeNull();
  });

  test("a token signed for one purpose does not pass for another", () => {
    const grant = signPayload({ sub: "owner@example.test", exp: 9_999_999_999 }, secret, "work-access");
    expect(verifyPayload(grant, secret, "panel-session")).toBeNull();
  });
});
