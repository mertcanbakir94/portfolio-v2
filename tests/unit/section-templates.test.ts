import { describe, expect, test } from "vitest";
import { SECTION_META } from "@/lib/case-study/sections";
import { SECTION_TYPES, type Block, type Section } from "@/lib/case-study/types";
import { isBlockVisible, imageRuns, isSectionVisible, soleImage, visibleBlocks, withoutEmptyParts } from "@/lib/case-study/visibility";
import { appendBlank, withImage } from "@/lib/cms/block-editor";
import { TEMPLATE_DESCRIPTIONS } from "@/lib/cms/i18n/section-templates";
import { starterBlocks } from "@/lib/cms/section-starters";
import { SECTION_TEMPLATE_SAMPLES } from "@/lib/case-study/section-template-samples";
import { EXTRA_TEMPLATE_IDS, SECTION_TEMPLATES, isTemplateUsed, templateById } from "@/lib/cms/section-templates";
import { filterCounts, groupTemplates, templateOptions } from "@/components/panel/projects/section-picker-model";
import { SECTION_SKELETONS, SKELETON_MARKS, SKELETON_SIZE } from "@/components/panel/projects/section-skeletons";
import { CAREGARDEN } from "@/lib/projects/caregarden";
import { TOVIVU } from "@/lib/projects/tovivu";
import { DOPINGER } from "@/lib/projects/archive/dopinger";
import { HOLACON } from "@/lib/projects/archive/holacon";
import { ONLINE_HEALTHCARE_PLATFORM } from "@/lib/projects/archive/online-healthcare-platform";
import { SIPSAK_KURYE } from "@/lib/projects/archive/sipsak-kurye";
import { WORKTIVITY } from "@/lib/projects/archive/worktivity";

const OPTIONS = templateOptions(SECTION_TYPES.map((type) => ({ type, title: SECTION_META[type].title })));
const PROJECTS = [TOVIVU, CAREGARDEN, DOPINGER, HOLACON, ONLINE_HEALTHCARE_PLATFORM, SIPSAK_KURYE, WORKTIVITY];
const idsOf = (groups: ReturnType<typeof groupTemplates>): string[] => groups.flatMap((group) => group.items.map((option) => option.id));
const asBlock = (value: unknown): Block => value as Block;

describe("section templates", () => {
  test("there is one template per section type plus the extra ones, with unique ids", () => {
    expect(SECTION_TEMPLATES).toHaveLength(SECTION_TYPES.length + EXTRA_TEMPLATE_IDS.length);
    expect(new Set(SECTION_TEMPLATES.map((template) => template.id)).size).toBe(SECTION_TEMPLATES.length);
    for (const type of SECTION_TYPES) expect(templateById(type)?.type).toBe(type);
    for (const id of EXTRA_TEMPLATE_IDS) expect(templateById(id)?.label?.tr).toBeTruthy();
  });

  test("every template has a drawing, a description and starter blocks", () => {
    for (const { id } of SECTION_TEMPLATES) {
      // a drawing is several shapes, or an image area with a brand mark on it
      expect(SECTION_SKELETONS[id].length, id).toBeGreaterThan(SKELETON_MARKS[id] ? 0 : 2);
      expect(TEMPLATE_DESCRIPTIONS[id].tr, id).not.toBe("");
      expect(TEMPLATE_DESCRIPTIONS[id].en, id).not.toBe("");
      expect(starterBlocks(id).length, id).toBeGreaterThan(0);
    }
  });

  test("the site preview's sample of each template uses the blocks and layout settings its template adds", () => {
    const settings = (block: Record<string, unknown>) => ({ kind: block.kind, layout: block.layout, style: block.style, columns: typeof block.columns === "number" ? block.columns : undefined, numbered: block.numbered, chips: block.chips, stack: block.stack });
    for (const template of SECTION_TEMPLATES) {
      const sample = SECTION_TEMPLATE_SAMPLES[template.id];
      expect(sample.type, template.id).toBe(template.type);
      expect(sample.tag?.tr, template.id).toBe(template.label?.tr);
      expect((sample.blocks ?? []).map((block) => settings(block as unknown as Record<string, unknown>)), template.id).toEqual(starterBlocks(template.id).map(settings));
    }
  });

  test("drawings stay inside the 240 × 150 frame", () => {
    for (const [id, shapes] of Object.entries(SECTION_SKELETONS)) {
      for (const shape of shapes) {
        if (shape[0] !== 0) continue;
        const [, x, y, w, h] = shape;
        expect(x >= 0 && y >= 0 && x + w <= SKELETON_SIZE.width && y + h <= SKELETON_SIZE.height, id).toBe(true);
      }
    }
  });

  test("starter blocks are new objects on every call and the languages never share one", () => {
    const first = starterBlocks("empathy-map")[0] as unknown as { items: { en: object[]; tr: object[] } };
    const second = starterBlocks("empathy-map")[0] as unknown as { items: { en: object[]; tr: object[] } };
    expect(first).not.toBe(second);
    expect(first.items.en[0]).not.toBe(first.items.tr[0]);
  });

  test("named parts come in both languages: MoSCoW columns, table headings", () => {
    const moscow = starterBlocks("moscow")[0] as unknown as { items: { en: { kicker: string }[]; tr: { kicker: string }[] } };
    expect(moscow.items.tr.map((item) => item.kicker)).toEqual(["Olmazsa olmaz", "Olmalı", "Olabilir", "Bu sürümde yok"]);
    expect(moscow.items.en.map((item) => item.kicker)).toEqual(["Must have", "Should have", "Could have", "Won't have"]);
    const findings = starterBlocks("usability-findings")[0] as unknown as { columns: { tr: string[] }; rows: { tr: string[][] } };
    expect(findings.columns.tr).toEqual(["Bulgu", "Önem", "Çözüm"]);
    expect(findings.rows.tr).toEqual([["", "", ""]]);
  });

  test("blank starter blocks stay off the site until they get copy, named parts included", () => {
    for (const { id } of SECTION_TEMPLATES) {
      for (const block of starterBlocks(id)) expect(isBlockVisible(asBlock(block)), `${id} · ${block.kind}`).toBe(false);
    }
    expect(isBlockVisible({ kind: "text", paragraphs: { en: ["Hello"], tr: [""] } })).toBe(true);
    expect(isBlockVisible({ kind: "table", columns: { en: ["A"], tr: ["A"] }, rows: { en: [["1"]], tr: [[""]] } })).toBe(true);
    expect(isBlockVisible({ kind: "columns", items: { en: [{ kicker: "Now", items: ["Ship"] }], tr: [{ kicker: "Şimdi", items: [""] }] } })).toBe(true);
  });

  test("the hidden-when-empty rule leaves every block of the real projects visible", () => {
    const blocks = PROJECTS.flatMap((project) => project.sections ?? []).flatMap((section) => section.blocks ?? []);
    expect(blocks.length).toBeGreaterThan(0);
    const hidden = blocks.filter((block) => block.kind !== "media" && block.kind !== "versions" && !isBlockVisible(block));
    expect(hidden).toEqual([]);
  });

  test("a partly filled template shows only its filled parts: no name-only columns, no blank table rows", () => {
    const moscow = starterBlocks("moscow")[0] as unknown as { items: { en: Record<string, unknown>[]; tr: Record<string, unknown>[] } };
    const filled = asBlock({ ...moscow, items: { en: moscow.items.en.map((item, index) => (index === 0 ? { ...item, items: ["Sign-in"] } : item)), tr: moscow.items.tr } });
    const [shown] = visibleBlocks([filled]) as unknown as [{ items: { en: { kicker: string }[]; tr: unknown[] } }];
    expect(shown.items.en.map((item) => item.kicker)).toEqual(["Must have"]);
    expect(shown.items.tr).toEqual([]);
    const findings = starterBlocks("usability-findings")[0] as unknown as { rows: { en: string[][]; tr: string[][] } };
    const table = asBlock({ ...findings, rows: { en: [["Slow sign-in", "High", "Fewer steps"], ["", "", ""]], tr: findings.rows.tr } });
    expect((withoutEmptyParts(table) as unknown as { rows: { en: string[][] } }).rows.en).toEqual([["Slow sign-in", "High", "Fewer steps"]]);
  });

  test("dropping empty parts changes nothing in the real projects", () => {
    const blocks = PROJECTS.flatMap((project) => project.sections ?? []).flatMap((section) => section.blocks ?? []);
    for (const block of blocks.filter((b) => b.kind === "columns" || b.kind === "table")) expect(withoutEmptyParts(block)).toEqual(block);
  });

  test("adding an item to a starter list copies the blank item's shape", () => {
    const cards = starterBlocks("goals")[0] as unknown as { items: { tr: unknown[] } };
    expect(appendBlank(cards.items.tr)).toEqual([
      { title: "", body: "" },
      { title: "", body: "" },
    ]);
    const empathy = starterBlocks("empathy-map")[0] as unknown as { items: { tr: unknown[] } };
    expect(appendBlank(empathy.items.tr).at(-1)).toEqual({ kicker: "", title: "", items: [] });
  });

  test("a template counts as used by type, and a variant only with its own label", () => {
    const empathy = templateById("empathy-map")!;
    const personas = templateById("personas")!;
    const sections = [{ type: "personas", tag: { tr: "Personalar", en: "Personas" } }];
    expect(isTemplateUsed(personas, sections)).toBe(true);
    expect(isTemplateUsed(empathy, sections)).toBe(false);
    expect(isTemplateUsed(empathy, [{ type: "personas", tag: { tr: "Empati haritası", en: "Empathy map" } }])).toBe(true);
    // a variant does not make its section type's own template look used
    expect(isTemplateUsed(personas, [{ type: "personas", tag: { tr: "Empati haritası", en: "Empathy map" } }])).toBe(false);
    expect(isTemplateUsed(templateById("team")!, [{ type: "team", tag: { tr: "Rakam şeridi", en: "Stats strip" } }])).toBe(false);
  });
});

describe("single image section", () => {
  const [blank] = starterBlocks("single-image") as unknown as [{ kind: "image"; media: Record<string, unknown> }];
  const filled = asBlock({ ...blank, media: withImage(blank.media, "/work/x/scene.png", { width: 1920, height: 3200 }) });

  test("stays off the page until an image is picked, then shows it at the file's own proportions", () => {
    expect(isSectionVisible({ type: "solution", blocks: [asBlock(blank)] })).toBe(false);
    expect(isSectionVisible({ type: "solution", blocks: [filled] })).toBe(true);
    expect(soleImage({ type: "solution", blocks: [filled] })).toMatchObject({ src: "/work/x/scene.png", ratio: "1920 / 3200" });
  });

  test("the label alone does not add a heading; any copy or a second block does", () => {
    const tag = { tr: "Tek görsel", en: "Single image" };
    expect(soleImage({ type: "solution", tag, blocks: [filled] })).toBeDefined();
    expect(soleImage({ type: "solution", title: tag, blocks: [filled] })).toBeUndefined();
    expect(soleImage({ type: "solution", lead: tag, blocks: [filled] })).toBeUndefined();
    expect(soleImage({ type: "solution", blocks: [filled, filled] })).toBeUndefined();
  });

  test("image sections in a row form one run; any other section breaks it", () => {
    const image = (id: string): Section => ({ type: "solution", id, blocks: [filled] });
    const text: Section = { type: "goals", id: "text", title: { tr: "Hedef", en: "Goal" } };
    const runs = imageRuns([text, image("a"), image("b"), image("c"), text, text, image("d")]);
    expect(runs.map((run) => run.map((section) => section.id))).toEqual([["text"], ["a", "b", "c"], ["text"], ["text"], ["d"]]);
  });
});

describe("section picker model", () => {
  test("lists every template, grouped in chapter order, a section type before its variants", () => {
    const groups = groupTemplates(OPTIONS, "all", "");
    expect(groups.map((group) => group.chapter)).toEqual(["overview", "problem", "discovery", "approach", "solution", "impact", "reflection"]);
    expect(idsOf(groups)).toHaveLength(SECTION_TEMPLATES.length);
    expect(groups[1].items.map((option) => option.id)).toEqual(["background", "problem", "problem-solution", "goals", "hmw", "assumptions"]);
    expect(OPTIONS.find((option) => option.id === "empathy-map")?.title.tr).toBe("Empati haritası");
  });

  test("counts each chip: all, the UX methods and every chapter", () => {
    const counts = filterCounts(OPTIONS);
    expect(counts.all).toBe(53);
    expect(counts.ux).toBe(14);
    expect(counts.discovery).toBe(10);
  });

  test("a chip keeps only its chapter, or only the UX methods", () => {
    expect(idsOf(groupTemplates(OPTIONS, "impact", ""))).toEqual(["outcomes", "before-after", "testimonial"]);
    const ux = groupTemplates(OPTIONS, "ux", "");
    expect(idsOf(ux)).toHaveLength(14);
    expect(ux.flatMap((group) => group.items).every((option) => option.ux)).toBe(true);
  });

  test("search ignores case and Turkish letters and reads both languages", () => {
    expect(idsOf(groupTemplates(OPTIONS, "all", "KULLANICI YOLCULUGU"))).toEqual(["journey"]);
    expect(idsOf(groupTemplates(OPTIONS, "all", "empati"))).toEqual(["empathy-map"]);
    expect(idsOf(groupTemplates(OPTIONS, "all", "heuristic"))).toEqual(["heuristic"]);
    expect(idsOf(groupTemplates(OPTIONS, "ux", "tablo"))).toEqual(expect.arrayContaining(["assumptions", "heuristic", "usability-findings"]));
    expect(groupTemplates(OPTIONS, "all", "zzz")).toEqual([]);
  });
});
