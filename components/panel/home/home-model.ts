/* ============================================================
   Pure helpers of the home page editor: the draft document, its
   immutable updates and where a field error belongs.
   Client-safe: types only from the content model.
   ============================================================ */
import { STATS_SECTION, STEPS_SECTION, careerSectionOf, type HomeSection } from "@/lib/cms/home-config";
import type { CareerRecord, HomeRecord, HomeSectionId, Localized } from "@/lib/cms/schema";
import { homeOrder } from "@/lib/home-order";
import type { FieldErrors } from "./editing";

export const EMPTY_TEXT: Localized = { en: "", tr: "" };

/** The sections that show the stats and the approach steps (as on the site). */
export { STATS_SECTION, STEPS_SECTION };

const ID_RADIX = 36;
const ID_SUFFIX_LENGTH = 8;

function text(value: Localized | undefined): Localized {
  return { en: value?.en ?? "", tr: value?.tr ?? "" };
}

/**
 * The document the editor works on: every configured field, nothing else, keys in a fixed
 * order (so two drafts can be compared as text whatever order the store returned them in).
 */
export function toDraft(home: HomeRecord, sections: readonly HomeSection[]): HomeRecord {
  const entries = sections.map((section) => [section.id, Object.fromEntries(section.fields.map((field) => [field.key, text(home.sections[section.id]?.[field.key])]))]);
  return {
    sections: Object.fromEntries(entries) as HomeRecord["sections"],
    stats: home.stats.map((stat) => ({ id: stat.id, value: stat.value, label: text(stat.label) })),
    approachSteps: home.approachSteps.map((step) => ({ id: step.id, title: text(step.title), body: text(step.body) })),
    ...(home.career ? { career: careerDraft(home.career) } : {}),
    order: homeOrder(home.order),
  };
}

const list = (value: { en: string[]; tr: string[] }): { en: string[]; tr: string[] } => ({ en: [...value.en], tr: [...value.tr] });

/** The career lists with their keys in a fixed order, as `toDraft` does for the rest. */
function careerDraft(career: CareerRecord): CareerRecord {
  return {
    productYears: career.productYears,
    carryOver: list(career.carryOver),
    awards: career.awards.map((award) => ({ year: award.year, title: text(award.title), result: text(award.result), ...(award.first ? { first: true } : {}) })),
    education: { degree: text(career.education.degree), school: text(career.education.school), period: career.education.period },
    skills: career.skills.map((skill) => ({ group: text(skill.group), items: list(skill.items) })),
    languages: career.languages.map((language) => ({ name: text(language.name), level: text(language.level) })),
  };
}


export function isSameHome(a: HomeRecord, b: HomeRecord): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function setField(home: HomeRecord, sectionId: HomeSectionId, key: string, value: Localized): HomeRecord {
  return { ...home, sections: { ...home.sections, [sectionId]: { ...home.sections[sectionId], [key]: value } } };
}

/** An id for a new row ("stat-k3x9a0pq") that no other row uses. */
export function newRowId(prefix: string, taken: readonly string[]): string {
  const id = `${prefix}-${Math.random().toString(ID_RADIX).slice(2, 2 + ID_SUFFIX_LENGTH)}`;
  return taken.includes(id) ? newRowId(prefix, taken) : id;
}

/** The sections that hold at least one field error, so the list can mark them. */
export function sectionsWithErrors(errors: FieldErrors): ReadonlySet<HomeSectionId> {
  const ids = Object.keys(errors).flatMap((path): HomeSectionId[] => {
    const [root, sectionId] = path.split(".");
    if (root === "stats") return [STATS_SECTION];
    if (root === "approachSteps") return [STEPS_SECTION];
    if (root === "career") {
      const section = careerSectionOf(sectionId);
      return section ? [section] : [];
    }
    return root === "sections" && sectionId ? [sectionId as HomeSectionId] : [];
  });
  return new Set(ids);
}
