/* What the "Bölüm ekle" picker lists: templates grouped by chapter, narrowed by a chip (a chapter, or the UX methods) and the search box. Pure functions only. */
import { CHAPTERS, SECTION_TYPES, type Chapter, type SectionType } from "@/lib/case-study/types";
import { SECTION_META } from "@/lib/case-study/sections";
import { normalise } from "@/components/panel/shell/command-model";
import { TEMPLATE_DESCRIPTIONS } from "@/lib/cms/i18n/section-templates";
import { SECTION_TEMPLATES, type TemplateId } from "@/lib/cms/section-templates";
import type { Localized } from "@/lib/cms/schema";
import type { SectionTypeOption } from "./types";

export type TemplateFilter = Chapter | "all" | "ux";

/** One card of the picker. */
export interface TemplateOption {
  id: TemplateId;
  type: SectionType;
  title: Localized;
  ux: boolean;
}

export interface TemplateGroup {
  chapter: Chapter;
  items: TemplateOption[];
}

export function chapterOf(type: SectionType): Chapter {
  return SECTION_META[type].chapter;
}

/** Every template as a card: a section type is named by its title, an extra template by its label. */
export function templateOptions(sectionTypes: readonly SectionTypeOption[]): TemplateOption[] {
  const titles = new Map(sectionTypes.map((option) => [option.type, option.title]));
  const order = new Map(SECTION_TYPES.map((type, index) => [type, index]));
  // in the template's reading order; the sort is stable, so a section type comes right before its variants
  const sorted = [...SECTION_TEMPLATES].sort((a, b) => (order.get(a.type) ?? 0) - (order.get(b.type) ?? 0));
  return sorted.filter((template) => titles.has(template.type)).map((template) => ({
    id: template.id,
    type: template.type,
    title: template.label ?? titles.get(template.type) ?? { en: template.id, tr: template.id },
    ux: template.ux,
  }));
}

/** Search matches the template's name and description in both languages, ignoring case and Turkish accents. */
function matches(option: TemplateOption, words: string[]): boolean {
  if (words.length === 0) return true;
  const description = TEMPLATE_DESCRIPTIONS[option.id];
  const haystack = normalise([option.title.tr, option.title.en, description.tr, description.en, option.id].join(" "));
  return words.every((word) => haystack.includes(word));
}

function inFilter(option: TemplateOption, filter: TemplateFilter): boolean {
  if (filter === "all") return true;
  if (filter === "ux") return option.ux;
  return chapterOf(option.type) === filter;
}

/** The templates to show, in chapter order (a section type before its variants); chapters left without a match are dropped. */
export function groupTemplates(options: readonly TemplateOption[], filter: TemplateFilter, query: string): TemplateGroup[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  return CHAPTERS.map((chapter) => ({ chapter, items: options.filter((option) => chapterOf(option.type) === chapter && inFilter(option, filter) && matches(option, words)) })).filter(
    (group) => group.items.length > 0,
  );
}

/** How many templates each chip stands for (search not applied, so the chips stay steady while typing). */
export function filterCounts(options: readonly TemplateOption[]): Record<TemplateFilter, number> {
  const byChapter = Object.fromEntries(CHAPTERS.map((chapter) => [chapter, options.filter((option) => chapterOf(option.type) === chapter).length])) as Record<Chapter, number>;
  return { all: options.length, ux: options.filter((option) => option.ux).length, ...byChapter };
}
