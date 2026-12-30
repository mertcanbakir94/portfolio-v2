import { describe, expect, test } from "vitest";
import {
  MAX_RECENT,
  MAX_RESULTS,
  buildSections,
  flatten,
  move,
  normalise,
  parseRecent,
  pushRecent,
  type SearchEntry,
} from "@/components/panel/shell/command-model";

const page = (label: string, href: string): SearchEntry => ({ group: "pages", label, href });
const project = (label: string, href: string, keywords?: string): SearchEntry => ({ group: "projects", label, href, keywords });

const INDEX: SearchEntry[] = [
  page("Genel bakış", "/"),
  page("Projeler", "/projects"),
  project("Şipşak Kurye", "/projects/sipsak-kurye", "sipsak-kurye"),
  project("Tovivu", "/projects/tovivu", "tovivu education"),
  { group: "roles", label: "Elratech", href: "/experience#elratech" },
];

describe("normalise", () => {
  test("folds Turkish letters and accents", () => {
    expect(normalise("ŞİPŞAK Işık")).toBe("sipsak isik");
  });
});

describe("buildSections", () => {
  test("shows recent items then pages when the query is empty", () => {
    const sections = buildSections(INDEX, [INDEX[3]], "");
    expect(sections.map((section) => section.group)).toEqual(["recent", "pages"]);
    expect(sections[0].items[0].entry.label).toBe("Tovivu");
    expect(sections[1].items).toHaveLength(2);
  });

  test("drops recent items that are no longer in the index", () => {
    const sections = buildSections(INDEX, [project("Silinmiş", "/projects/gone")], "");
    expect(sections.map((section) => section.group)).toEqual(["pages"]);
  });

  test("matches labels and keywords across groups, without accents", () => {
    const sections = buildSections(INDEX, [], "sipsak");
    expect(flatten(sections).map((item) => item.entry.label)).toEqual(["Şipşak Kurye"]);
    expect(flatten(buildSections(INDEX, [], "education"))[0].entry.label).toBe("Tovivu");
  });

  test("orders groups and gives each item a unique id", () => {
    const items = flatten(buildSections(INDEX, [], "e"));
    expect(items.map((item) => item.group)).toEqual(["pages", "pages", "projects", "projects", "roles"]);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
  });

  test("caps the number of results", () => {
    const many = Array.from({ length: 30 }, (_, n) => project(`Proje ${n}`, `/projects/p${n}`));
    expect(flatten(buildSections(many, [], "proje"))).toHaveLength(MAX_RESULTS);
  });

  test("returns nothing when nothing matches", () => {
    expect(buildSections(INDEX, [], "zzzz")).toEqual([]);
  });
});

describe("move", () => {
  test("walks down and up with wrap-around", () => {
    expect(move(-1, 3, "ArrowDown")).toBe(0);
    expect(move(2, 3, "ArrowDown")).toBe(0);
    expect(move(0, 3, "ArrowUp")).toBe(2);
    expect(move(-1, 3, "ArrowUp")).toBe(2);
  });

  test("jumps to the ends and handles an empty list", () => {
    expect(move(1, 3, "Home")).toBe(0);
    expect(move(0, 3, "End")).toBe(2);
    expect(move(0, 0, "ArrowDown")).toBe(-1);
  });
});

describe("recent list", () => {
  test("puts the newest first, removes duplicates and keeps a fixed length", () => {
    let recent: SearchEntry[] = [];
    for (const entry of INDEX) recent = pushRecent(recent, entry);
    recent = pushRecent(recent, INDEX[0]);
    expect(recent[0].href).toBe("/");
    expect(recent).toHaveLength(MAX_RECENT);
    expect(new Set(recent.map((item) => item.href)).size).toBe(recent.length);
  });

  test("does not mutate the list it is given", () => {
    const before: SearchEntry[] = [INDEX[1]];
    pushRecent(before, INDEX[2]);
    expect(before).toEqual([INDEX[1]]);
  });

  test("stores no keywords", () => {
    expect(pushRecent([], INDEX[2])[0]).toEqual({ group: "projects", label: "Şipşak Kurye", href: "/projects/sipsak-kurye" });
  });

  test("parses only well-formed stored entries", () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent("not json")).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    const raw = JSON.stringify([
      { group: "projects", label: "Tovivu", href: "/projects/tovivu" },
      { group: "evil", label: "x", href: "/x" },
      { group: "pages", label: "Dış", href: "https://example.com" },
      { group: "pages", label: "Dış", href: "//example.com" },
      { group: "pages", label: 3, href: "/" },
    ]);
    expect(parseRecent(raw)).toEqual([{ group: "projects", label: "Tovivu", href: "/projects/tovivu" }]);
  });
});
