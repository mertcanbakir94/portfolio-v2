/* ============================================================
   Starter blocks of a new section: what a section template adds
   besides the heading fields (templates: lib/cms/section-templates.ts).
   Each block holds one blank item, so the block editor
   (components/panel/projects/block-editor.tsx) shows its fields and
   "add item" copies that item's shape. A few templates name their
   parts in advance (column kickers, table headings, version labels);
   these alone do not put a block on the site: blocks without copy
   stay off the page (lib/case-study/visibility.ts). The shapes follow
   the `Block` type in lib/case-study/types.ts.
   ============================================================ */
import type { TemplateId } from "@/lib/cms/section-templates";

export type StarterBlock = { kind: string } & Record<string, unknown>;

type Pair<T> = { en: T; tr: T };
type Words = Pair<string>;

/** The same blank value in both languages, built twice so the two sides never share an object. */
const both = <T>(make: () => T): Pair<T> => ({ en: make(), tr: make() });
/** One value per language, built from the words of that language. */
const per = <T>(words: readonly Words[], make: (word: string) => T): Pair<T[]> => ({ en: words.map((w) => make(w.en)), tr: words.map((w) => make(w.tr)) });
const blankText = (): Words => both(() => "");
const w = (tr: string, en: string): Words => ({ tr, en });

/** An empty image slot. Its ratio stays as it is here, so the picked file is shown whole (`contain`) instead of cropped. */
const blankImage = (ratio: string, frame?: string, title?: Words) => ({
  alt: blankText(),
  ratio,
  fit: "contain",
  ...(frame ? { frame } : {}),
  ...(title ? { title: { ...title }, caption: blankText() } : {}),
});

const PHONE = "9 / 19.5";
const SCREEN = "16 / 10";

/* ---------- blocks ---------- */

const text = (): StarterBlock => ({ kind: "text", paragraphs: both(() => [""]) });
const list = (style?: "chips"): StarterBlock => ({ kind: "list", items: both(() => [""]), ...(style ? { style } : {}) });
const cards = (options: { numbered?: boolean; columns: 2 | 3 }): StarterBlock => ({ kind: "cards", items: both(() => [{ title: "", body: "" }]), ...options });
const steps = (): StarterBlock => ({ kind: "steps", steps: both(() => [{ title: "", body: "" }]) });
const quote = (): StarterBlock => ({ kind: "quote", text: blankText(), cite: blankText() });
const callout = (): StarterBlock => ({ kind: "callout", title: blankText(), body: blankText() });
const personas = (): StarterBlock => ({ kind: "personas", items: both(() => [{ name: "", role: "", quote: "", goals: [""], frustrations: [""] }]) });
const journey = (): StarterBlock => ({ kind: "journey", stages: both(() => [{ stage: "", doing: "", sentiment: "neutral", opportunity: "" }]) });
const flow = (): StarterBlock => ({ kind: "flow", nodes: both(() => [""]), style: "steps" });
const decisions = (): StarterBlock => ({ kind: "decisions", items: both(() => [{ decision: "", instead: "", why: "" }]) });
const metrics = (count = 1): StarterBlock => ({ kind: "metrics", items: Array.from({ length: count }, () => ({ value: "", label: blankText() })) });
const swatches = (): StarterBlock => ({ kind: "swatches", items: [{ name: blankText(), value: "" }] });
const media = (layout: "full" | "two" | "three" | "four", ratio: string, frame?: string, count = 1, titles?: readonly Words[]): StarterBlock => ({
  kind: "media",
  items: Array.from({ length: titles?.length ?? count }, (_, index) => blankImage(ratio, frame, titles?.[index])),
  layout,
});
const versions = (labels?: readonly Words[]): StarterBlock => ({
  kind: "versions",
  items: (labels ?? [w("", "")]).map((label) => ({ label: { ...label }, media: blankImage("4 / 3"), note: blankText() })),
});

/** A table with named columns and one blank row. */
const table = (headings: readonly Words[]): StarterBlock => ({
  kind: "table",
  columns: per(headings, (heading) => heading),
  rows: both(() => [headings.map(() => "")]),
});
/** Blank columns with a title and a list (the section type's default). */
const blankColumns = (count = 1, options: { numbered?: boolean; chips?: boolean } = {}): StarterBlock => ({
  kind: "columns",
  items: both(() => Array.from({ length: count }, () => ({ title: "", items: [""] }))),
  ...options,
});
/** Columns named in advance (a kicker each), with a blank list under each name. */
const namedColumns = (kickers: readonly Words[], extra: (index: number) => Record<string, unknown> = () => ({})): StarterBlock => ({
  kind: "columns",
  items: {
    en: kickers.map((kicker, index) => ({ kicker: kicker.en, title: "", items: [""], ...extra(index) })),
    tr: kickers.map((kicker, index) => ({ kicker: kicker.tr, title: "", items: [""], ...extra(index) })),
  },
});

/** Seconds between the steps of a blank clip, until a video says how long there is. */
const STEP_SECONDS = 3;
/** One blank clip with three timed steps (components/panel/projects/clip-editor.tsx). `mockup` sets the steps beside a phone, `none` above a wide clip. */
const clip = (frame: "mockup" | "none", ratio: string): StarterBlock => ({
  kind: "media",
  items: [{ alt: blankText(), ratio, frame, cues: [0, 1, 2].map((index) => ({ at: index * STEP_SECONDS, title: blankText(), caption: blankText() })) }],
  layout: "full",
});

/* ---------- templates ---------- */

const STARTERS: Record<TemplateId, () => StarterBlock[]> = {
  // one per section type
  role: () => [text(), list()],
  team: () => [cards({ columns: 3 })],
  background: () => [text()],
  problem: () => [text(), callout()],
  goals: () => [cards({ numbered: true, columns: 3 })],
  research: () => [cards({ columns: 2 })],
  "user-research": () => [quote(), list()],
  competitors: () => [table([w("", ""), w("", "")])],
  personas: () => [personas()],
  journey: () => [journey()],
  process: () => [steps()],
  ia: () => [blankColumns()],
  flows: () => [flow(), text()],
  wireframes: () => [media("three", PHONE, "phone")],
  exploration: () => [versions()],
  testing: () => [metrics(), list()],
  iterations: () => [versions()],
  decisions: () => [decisions()],
  solution: () => [text(), media("full", SCREEN, "browser")],
  "key-screens": () => [media("three", PHONE, "phone")],
  "ui-design": () => [media("two", SCREEN, "browser")],
  "visual-design": () => [swatches()],
  prototyping: () => [media("two", PHONE, "phone"), text()],
  outcomes: () => [metrics()],
  learnings: () => [list(), callout()],

  // extra templates: general layouts
  "stat-strip": () => [metrics(4)],
  "problem-solution": () => [namedColumns([w("Problem", "Problem"), w("Çözüm", "Solution")], (index) => ({ text: "", tone: index === 0 ? "ink" : "brand" }))],
  phases: () => [blankColumns(3, { numbered: true })],
  "single-image": () => [{ kind: "image", media: { alt: blankText(), ratio: "16 / 9", fit: "natural" } }],
  "annotated-screen": () => [{ kind: "columns", items: both(() => [{ title: "", text: "" }]), numbered: true, stack: true }],
  "feature-story": () => [text(), media("two", PHONE, "phone", 2, [w("", ""), w("", "")])],
  "clip-beside": () => [clip("mockup", PHONE)],
  "clip-above": () => [clip("none", "16 / 9")],
  "theme-compare": () => [media("two", SCREEN, "browser", 2, [w("Açık tema", "Light theme"), w("Koyu tema", "Dark theme")])],
  foundations: () => [swatches(), list("chips"), metrics(3)],
  gallery: () => [media("four", PHONE, "phone", 4)],
  "before-after": () => [table([w("Ölçüt", "Measure"), w("Önce", "Before"), w("Sonra", "After")])],
  testimonial: () => [quote()],
  roadmap: () => [namedColumns([w("Şimdi", "Now"), w("Sonra", "Next"), w("İleride", "Later")])],

  // extra templates: UX methods
  hmw: () => [callout(), list()],
  assumptions: () => [table([w("Varsayım", "Assumption"), w("Nasıl sınandı", "How it was tested"), w("Sonuç", "Result")])],
  survey: () => [metrics(3), list()],
  interviews: () => [quote(), cards({ columns: 3 })],
  affinity: () => [blankColumns(3, { chips: true })],
  "empathy-map": () => [namedColumns([w("Söylüyor", "Says"), w("Düşünüyor", "Thinks"), w("Yapıyor", "Does"), w("Hissediyor", "Feels")])],
  heuristic: () => [table([w("İlke", "Heuristic"), w("Sorun", "Issue"), w("Önem", "Severity")])],
  "user-stories": () => [cards({ columns: 2 })],
  principles: () => [cards({ numbered: true, columns: 2 })],
  moscow: () => [namedColumns([w("Olmazsa olmaz", "Must have"), w("Olmalı", "Should have"), w("Olabilir", "Could have"), w("Bu sürümde yok", "Won't have")])],
  "usability-findings": () => [table([w("Bulgu", "Finding"), w("Önem", "Severity"), w("Çözüm", "Fix")])],
  "ab-test": () => [versions([w("A", "A"), w("B", "B")]), metrics(2)],
  accessibility: () => [list(), table([w("Ölçüt", "Criterion"), w("Durum", "Status")])],
  retro: () => [namedColumns([w("İyi gidenler", "What went well"), w("Gelişecekler", "What to improve")])],
};

/** Fresh blocks for a new section made from this template (a new copy on every call). */
export function starterBlocks(id: TemplateId): StarterBlock[] {
  return STARTERS[id]();
}
