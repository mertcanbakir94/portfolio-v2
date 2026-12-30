/* ============================================================
   Section templates of the "Bölüm ekle" picker. A template is a
   section type plus what a new section starts with: a label in the
   "Etiket" field and blank blocks (lib/cms/section-starters.ts).
   Every section type is a template of its own (id = type); the
   extra templates are variants of a type: UX methods (empathy map,
   heuristic evaluation…) and general layouts seen in the reviewed
   Behance case studies (stats strip, annotated screen…).
   Drawings: components/panel/projects/section-skeletons.ts; Figma:
   Admin Panel page, "Panel / Bölüm şablonları · …" sheets.
   ============================================================ */
import { SECTION_TYPES, type SectionType } from "@/lib/case-study/types";
import type { Localized } from "@/lib/cms/schema";

export const EXTRA_TEMPLATE_IDS = [
  "stat-strip",
  "problem-solution",
  "hmw",
  "assumptions",
  "survey",
  "interviews",
  "affinity",
  "empathy-map",
  "heuristic",
  "phases",
  "user-stories",
  "principles",
  "moscow",
  "usability-findings",
  "ab-test",
  "single-image",
  "annotated-screen",
  "feature-story",
  "clip-beside",
  "clip-above",
  "theme-compare",
  "foundations",
  "accessibility",
  "gallery",
  "before-after",
  "testimonial",
  "retro",
  "roadmap",
] as const;

export type ExtraTemplateId = (typeof EXTRA_TEMPLATE_IDS)[number];
export type TemplateId = SectionType | ExtraTemplateId;

export interface SectionTemplate {
  id: TemplateId;
  type: SectionType;
  /** Put in the new section's "Etiket" field, so the list and the page name the template. Extra templates only. */
  label?: Localized;
  /** A UX research or testing method (the picker's "UX yöntemleri" filter). */
  ux: boolean;
}

const extra = (id: ExtraTemplateId, type: SectionType, label: Localized, ux = false): SectionTemplate => ({ id, type, label, ux });

const EXTRA_TEMPLATES: readonly SectionTemplate[] = [
  extra("stat-strip", "team", { tr: "Rakam şeridi", en: "Stats strip" }),
  extra("problem-solution", "problem", { tr: "Problem ve çözüm", en: "Problem and solution" }),
  extra("hmw", "goals", { tr: "Nasıl yapabiliriz?", en: "How might we" }, true),
  extra("assumptions", "goals", { tr: "Varsayımlar ve hipotezler", en: "Assumptions and hypotheses" }, true),
  extra("survey", "user-research", { tr: "Anket sonuçları", en: "Survey results" }, true),
  extra("interviews", "user-research", { tr: "Görüşme içgörüleri", en: "Interview insights" }, true),
  extra("affinity", "research", { tr: "Benzeşim haritası", en: "Affinity map" }, true),
  extra("empathy-map", "personas", { tr: "Empati haritası", en: "Empathy map" }, true),
  extra("heuristic", "research", { tr: "Sezgisel değerlendirme", en: "Heuristic evaluation" }, true),
  extra("phases", "process", { tr: "Fazlar ve teslimler", en: "Phases and deliverables" }),
  extra("user-stories", "flows", { tr: "Kullanıcı hikâyeleri", en: "User stories" }, true),
  extra("principles", "decisions", { tr: "Tasarım ilkeleri", en: "Design principles" }, true),
  extra("moscow", "decisions", { tr: "Önceliklendirme (MoSCoW)", en: "Prioritisation (MoSCoW)" }, true),
  extra("usability-findings", "testing", { tr: "Test bulguları", en: "Usability findings" }, true),
  extra("ab-test", "testing", { tr: "A/B testi", en: "A/B test" }, true),
  extra("single-image", "solution", { tr: "Tek görsel", en: "Single image" }),
  extra("annotated-screen", "key-screens", { tr: "Açıklamalı ekran", en: "Annotated screen" }),
  extra("feature-story", "key-screens", { tr: "Özellik anlatımı", en: "Feature story" }),
  extra("clip-beside", "key-screens", { tr: "Telefon videosu ve adımlar", en: "Phone video with steps" }),
  extra("clip-above", "key-screens", { tr: "Geniş video ve adımlar", en: "Wide video with steps" }),
  extra("theme-compare", "ui-design", { tr: "Açık ve koyu tema", en: "Light and dark theme" }),
  extra("foundations", "visual-design", { tr: "Tasarım temelleri", en: "Design foundations" }),
  extra("accessibility", "ui-design", { tr: "Erişilebilirlik", en: "Accessibility" }, true),
  extra("gallery", "ui-design", { tr: "Ekran galerisi", en: "Screen gallery" }),
  extra("before-after", "outcomes", { tr: "Önce ve sonra rakamları", en: "Before and after figures" }),
  extra("testimonial", "outcomes", { tr: "Paydaş görüşü", en: "Stakeholder quote" }),
  extra("retro", "learnings", { tr: "İyi gidenler, gelişecekler", en: "What went well, what to improve" }, true),
  extra("roadmap", "learnings", { tr: "Yol haritası", en: "Roadmap" }),
];

/** Every template: the section types first, then the extra ones (the picker sorts them by chapter). */
export const SECTION_TEMPLATES: readonly SectionTemplate[] = [...SECTION_TYPES.map((type) => ({ id: type, type, ux: false })), ...EXTRA_TEMPLATES];

const BY_ID = new Map<string, SectionTemplate>(SECTION_TEMPLATES.map((template) => [template.id, template]));

export function templateById(id: string): SectionTemplate | undefined {
  return BY_ID.get(id);
}

/**
 * Whether the project already has a section made from this template: same type, and the label an
 * extra template gives. A section type's own template does not count a section that carries one of
 * its variants' labels (a "Rakam şeridi" section does not make "Ekip ve iş birliği" used).
 */
export function isTemplateUsed(template: SectionTemplate, sections: readonly { type: string; tag?: Localized }[]): boolean {
  const variantLabels = new Set(EXTRA_TEMPLATES.filter((extra) => extra.type === template.type).map((extra) => extra.label?.tr));
  return sections.some((section) => {
    if (section.type !== template.type) return false;
    const tag = section.tag?.tr.trim() ?? "";
    return template.label ? tag === template.label.tr : !variantLabels.has(tag);
  });
}
