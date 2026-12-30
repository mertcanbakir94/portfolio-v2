import { describe, expect, test } from "vitest";
import {
  FIXED_LENGTH_KEYS,
  appendBlank,
  blankLike,
  blockItemCount,
  isEditableKey,
  isLanguageNeutral,
  isLocalized,
  isLocalizedText,
  isLongText,
  itemImage,
  itemSubtitle,
  itemTitle,
  moveItem,
  pairItems,
  previewText,
  removeItem,
  replaceItem,
  textPairs,
  withField,
  withImage,
} from "@/lib/cms/block-editor";
import { fieldName, itemName, kindName } from "@/lib/cms/i18n/blocks";
import { projectSchema } from "@/lib/cms/schema";
import { CAREGARDEN } from "@/lib/projects/caregarden";
import { TOVIVU } from "@/lib/projects/tovivu";

describe("isLocalized", () => {
  test("recognises a { en, tr } pair and nothing else", () => {
    expect(isLocalized({ en: "a", tr: "b" })).toBe(true);
    expect(isLocalized({ en: ["a"], tr: [] })).toBe(true);
    expect(isLocalized({ en: "a", tr: "b", x: 1 })).toBe(false);
    expect(isLocalized(["en", "tr"])).toBe(false);
    expect(isLocalizedText({ en: [], tr: [] })).toBe(false);
  });
});

describe("isEditableKey", () => {
  test("leaves layout settings, numbers and switches out", () => {
    expect(isEditableKey("kind", "cards")).toBe(false);
    expect(isEditableKey("ratio", "4 / 3")).toBe(false);
    expect(isEditableKey("span", 6)).toBe(false);
    expect(isEditableKey("numbered", true)).toBe(false);
    expect(isEditableKey("title", { en: "", tr: "" })).toBe(true);
  });
});

describe("isLanguageNeutral", () => {
  test("treats images and records with their own translations as shared", () => {
    expect(isLanguageNeutral({ src: "/a.png", alt: { en: "", tr: "" }, ratio: "1 / 1" })).toBe(true);
    expect(isLanguageNeutral({ title: "Kart", body: "Metin" })).toBe(false);
  });
});

describe("isLongText", () => {
  test("uses a text area for paragraph-like keys and for long text", () => {
    expect(isLongText("body", "kısa")).toBe(true);
    expect(isLongText("title", "kısa")).toBe(false);
    expect(isLongText("title", "x".repeat(80))).toBe(true);
  });
});

describe("blankLike and appendBlank", () => {
  test("empties text and lists, drops images, keeps layout", () => {
    const card = { title: "A", items: ["x"], tone: "brand", media: { src: "/a.png", full: "/b.png", alt: { en: "e", tr: "t" }, ratio: "4 / 3" } };

    expect(blankLike(card)).toEqual({ title: "", items: [], tone: "brand", media: { alt: { en: "", tr: "" }, ratio: "4 / 3" } });
  });

  test("adds an item shaped like the last one, or an empty text to an empty list", () => {
    expect(appendBlank([{ title: "A", body: "B" }])).toEqual([{ title: "A", body: "B" }, { title: "", body: "" }]);
    expect(appendBlank([])).toEqual([""]);
  });
});

describe("list edits", () => {
  test("move, remove and replace return new lists", () => {
    const list = ["a", "b", "c"];

    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(list, 0, 5)).toEqual(list);
    expect(removeItem(list, 1)).toEqual(["a", "c"]);
    expect(replaceItem(list, 2, "z")).toEqual(["a", "b", "z"]);
    expect(list).toEqual(["a", "b", "c"]);
  });

  test("pairs both languages item by item and pads the shorter side", () => {
    expect(pairItems(["a", "b"], ["x"])).toEqual([
      { en: "a", tr: "x" },
      { en: "b", tr: "" },
    ]);
  });
});

describe("withField and withImage", () => {
  test("sets or drops a field", () => {
    expect(withField({ a: 1 }, "b", 2)).toEqual({ a: 1, b: 2 });
    expect(withField({ a: 1, b: 2 }, "b", undefined)).toEqual({ a: 1 });
  });

  test("a new image also replaces the full-screen file, so the viewer shows it", () => {
    expect(withImage({ src: "/old.png", full: "/old-full.png", ratio: "1" }, "/new.png")).toEqual({ src: "/new.png", full: "/new.png", ratio: "1" });
    expect(withImage({ src: "/old.png", ratio: "1" }, undefined)).toEqual({ ratio: "1" });
    // a clip belongs to its still, so another image takes it off
    expect(withImage({ src: "/old.png", video: "/old.mp4", phone: { src: "/p.png" }, cues: [], ratio: "1" }, "/new.png")).toEqual({ src: "/new.png", ratio: "1" });
    // only an image shown at its own proportions follows the new file's size
    const size = { width: 1920, height: 1080 };
    expect(withImage({ ratio: "1", fit: "contain" }, "/new.png", size)).toEqual({ ratio: "1", fit: "contain", src: "/new.png" });
    expect(withImage({ ratio: "1", fit: "natural" }, "/new.png", size)).toEqual({ ratio: "1920 / 1080", fit: "natural", src: "/new.png" });
    expect(withImage({ ratio: "1", frame: "stage" }, "/new.png", size)).toEqual({ ratio: "1920 / 1080", frame: "stage", src: "/new.png" });
    expect(withImage({ ratio: "1", frame: "browser" }, "/new.png", size)).toEqual({ ratio: "1", frame: "browser", src: "/new.png" });
    expect(withImage({ ratio: "1", fit: "natural" }, "/new.png")).toEqual({ ratio: "1", fit: "natural", src: "/new.png" });
  });
});

describe("previewText and blockItemCount", () => {
  const block = { kind: "cards", items: { en: [{ title: "First", body: "" }], tr: [{ title: "İlk", body: "" }, { title: "İkinci", body: "" }] } };

  test("shows the first text in the panel's language", () => {
    expect(previewText(block, "tr")).toBe("İlk");
    expect(previewText(block, "en")).toBe("First");
  });

  test("counts the longer side of the main list", () => {
    expect(blockItemCount(block)).toBe(2);
    expect(blockItemCount({ kind: "quote", text: { en: "a", tr: "b" } })).toBeNull();
  });
});

describe("item rows", () => {
  const column = { en: { kicker: "Finding 01", title: "No trust", rows: [] }, tr: { kicker: "Bulgu 01", title: "Güven yok", rows: [] } };

  test("are named by the item's title, with its kicker under it, in the panel's language", () => {
    expect(itemTitle(column, "tr")).toBe("Güven yok");
    expect(itemSubtitle(column, "tr")).toBe("Bulgu 01");
    expect(itemTitle({ alt: { en: "A phone", tr: "Bir telefon" }, ratio: "1" }, "tr")).toBe("Bir telefon");
  });

  test("name the home page's career rows and a project's figures by their own fields", () => {
    expect(itemTitle({ group: { en: "Tools", tr: "Araçlar" }, items: { en: [], tr: [] } }, "tr")).toBe("Araçlar");
    expect(itemSubtitle({ year: "2017", title: { en: "DesignNow", tr: "DesignNow" }, result: { en: "1st Place", tr: "Birincilik" } }, "tr")).toBe("Birincilik");
    expect(itemTitle({ value: "191", label: { en: "phone screens", tr: "telefon ekranı" } }, "tr")).toBe("telefon ekranı");
    expect(itemSubtitle({ value: "191", label: { en: "phone screens", tr: "telefon ekranı" } }, "tr")).toBe("191");
  });

  test("show the item's image, its own or the one inside it", () => {
    expect(itemImage({ src: "/a.png", ratio: "1" })).toBe("/a.png");
    expect(itemImage({ label: { en: "", tr: "" }, media: { src: "/b.png" } })).toBe("/b.png");
    expect(itemImage(column)).toBeUndefined();
  });
});

describe("textPairs", () => {
  test("collects every piece of copy as a pair, for the completeness badges", () => {
    const block = { kind: "cards", items: { en: [{ title: "A", body: "" }], tr: [{ title: "", body: "" }] }, numbered: true };

    expect(textPairs(block)).toEqual([
      { en: "A", tr: "" },
      { en: "", tr: "" },
    ]);
  });
});

describe("names", () => {
  test("every block kind used on the site has a name, and unknown keys fall back to the key", () => {
    const kinds = [...TOVIVU.sections, ...CAREGARDEN.sections].flatMap((section) => (section.blocks ?? []).map((block) => block.kind));
    for (const kind of kinds) expect(kindName(kind).tr, kind).not.toBe(kind);
    expect(itemName("items", "cards")).toEqual({ tr: "Kart", en: "Card" });
    expect(fieldName("whatever")).toEqual({ tr: "whatever", en: "whatever" });
  });

  test("every editable field of the diagrams beside a section has a name", () => {
    const diagrams = [...TOVIVU.sections, ...CAREGARDEN.sections].flatMap((section) => (section.asideDiagram ? [section.asideDiagram] : []));
    expect(diagrams).toHaveLength(2);
    const keys = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) return value.forEach(walk);
      if (!value || typeof value !== "object" || isLocalized(value)) return;
      for (const [key, item] of Object.entries(value)) {
        if (!isEditableKey(key, item) || key === "src") continue;
        keys.add(key);
        walk(item);
      }
    };
    diagrams.forEach(walk);
    for (const key of keys) expect(fieldName(key).tr, key).not.toBe(key);
  });
});

/** Every text in a value replaced, the way typing into each field would. */
function retype(value: unknown): unknown {
  if (typeof value === "string") return value.startsWith("/") || value.startsWith("#") ? value : `${value} ·`;
  if (Array.isArray(value)) return value.map(retype);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, isEditableKey(key, item) ? retype(item) : item]));
  return value;
}

/** The block with one more (empty) item in its main list, the way "… ekle" adds one. */
function grow(block: Record<string, unknown>): Record<string, unknown> {
  for (const [key, value] of Object.entries(block)) {
    if (!isEditableKey(key, value)) continue;
    if (Array.isArray(value)) return { ...block, [key]: appendBlank(value) };
    if (isLocalized(value) && Array.isArray(value.en) && Array.isArray(value.tr)) return { ...block, [key]: { en: appendBlank(value.en), tr: appendBlank(value.tr) } };
  }
  return block;
}

describe("fixed lists", () => {
  test("the two entry points of a product-structure diagram cannot be added to or removed", () => {
    expect(FIXED_LENGTH_KEYS.has("sources")).toBe(true);
    expect(FIXED_LENGTH_KEYS.has("items")).toBe(false);
  });
});

describe("edits keep the record valid", () => {
  test.each([TOVIVU, CAREGARDEN])("$slug: retyped copy and an added item in every block still pass the panel schema", (project) => {
    const sections = project.sections.map((section) => ({
      ...section,
      blocks: section.blocks?.map((block) => grow(retype(block) as Record<string, unknown>)),
    }));
    const parsed = projectSchema.safeParse(JSON.parse(JSON.stringify({ ...project, sections, status: "published" })));

    expect(parsed.success ? [] : parsed.error.issues).toEqual([]);
  });
});
