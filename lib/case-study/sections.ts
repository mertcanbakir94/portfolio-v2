/* Section registry: default titles (EN/TR) and the chapter each section belongs to. */
import type { L } from "@/lib/i18n/config";
import { CHAPTERS, SECTION_TYPES, type Chapter, type Section, type SectionType } from "@/lib/case-study/types";

export const SECTION_META: Record<SectionType, { chapter: Chapter; title: L }> = {
  role: { chapter: "overview", title: { en: "My role & responsibilities", tr: "Rolüm ve sorumluluklarım" } },
  team: { chapter: "overview", title: { en: "Team & collaboration", tr: "Ekip ve iş birliği" } },
  background: { chapter: "problem", title: { en: "Background", tr: "Proje arka planı" } },
  problem: { chapter: "problem", title: { en: "Problem statement", tr: "Problem tanımı" } },
  goals: { chapter: "problem", title: { en: "Goals & objectives", tr: "Hedefler" } },
  research: { chapter: "discovery", title: { en: "Research & discovery", tr: "Araştırma ve keşif" } },
  "user-research": { chapter: "discovery", title: { en: "User research", tr: "Kullanıcı araştırması" } },
  competitors: { chapter: "discovery", title: { en: "Competitor analysis", tr: "Rakip analizi" } },
  personas: { chapter: "discovery", title: { en: "User personas", tr: "Kullanıcı personaları" } },
  journey: { chapter: "discovery", title: { en: "User journey", tr: "Kullanıcı yolculuğu" } },
  process: { chapter: "approach", title: { en: "Process at a glance", tr: "Süreç özeti" } },
  ia: { chapter: "approach", title: { en: "Information architecture", tr: "Bilgi mimarisi" } },
  flows: { chapter: "approach", title: { en: "User flows", tr: "Kullanıcı akışları" } },
  wireframes: { chapter: "approach", title: { en: "Wireframes", tr: "Wireframe'ler" } },
  exploration: { chapter: "approach", title: { en: "Design exploration", tr: "Tasarım keşfi" } },
  testing: { chapter: "approach", title: { en: "Usability testing", tr: "Kullanılabilirlik testleri" } },
  iterations: { chapter: "approach", title: { en: "Iterations & improvements", tr: "İterasyonlar ve iyileştirmeler" } },
  decisions: { chapter: "approach", title: { en: "Design decisions", tr: "Tasarım kararları" } },
  solution: { chapter: "solution", title: { en: "Final solution", tr: "Nihai çözüm" } },
  "key-screens": { chapter: "solution", title: { en: "Key screens & features", tr: "Öne çıkan ekranlar ve özellikler" } },
  "ui-design": { chapter: "solution", title: { en: "UI design", tr: "Arayüz tasarımı" } },
  "visual-design": { chapter: "solution", title: { en: "Visual design & design system", tr: "Görsel tasarım ve tasarım sistemi" } },
  prototyping: { chapter: "solution", title: { en: "Prototyping & interactions", tr: "Prototip ve etkileşimler" } },
  outcomes: { chapter: "impact", title: { en: "Outcomes & results", tr: "Sonuçlar" } },
  learnings: { chapter: "reflection", title: { en: "Learnings & next steps", tr: "Öğrenimler ve sonraki adımlar" } },
};

export const CHAPTER_LABEL: Record<Chapter, L> = {
  overview: { en: "Overview", tr: "Genel bakış" },
  problem: { en: "Problem", tr: "Problem" },
  discovery: { en: "Discovery", tr: "Keşif" },
  approach: { en: "Approach", tr: "Yaklaşım" },
  solution: { en: "Solution", tr: "Çözüm" },
  impact: { en: "Impact", tr: "Etki" },
  reflection: { en: "Reflection", tr: "Değerlendirme" },
};

export interface ChapterGroup {
  chapter: Chapter;
  /** 1-based position among the chapters this case study actually uses */
  index: number;
  sections: Section[];
}

const TYPE_ORDER = new Map<SectionType, number>(SECTION_TYPES.map((t, i) => [t, i]));

/**
 * Groups sections into chapters, always in the template's reading order
 * (so content files can list sections in any order). The overview chapter
 * is always present because it holds the at-a-glance summary.
 */
export function groupByChapter(sections: readonly Section[]): ChapterGroup[] {
  const sorted = [...sections].sort((a, b) => (TYPE_ORDER.get(a.type) ?? 0) - (TYPE_ORDER.get(b.type) ?? 0));
  const used = CHAPTERS.filter((c) => c === "overview" || sorted.some((s) => SECTION_META[s.type].chapter === c));
  return used.map((chapter, i) => ({
    chapter,
    index: i + 1,
    sections: sorted.filter((s) => SECTION_META[s.type].chapter === chapter),
  }));
}

export function chapterId(chapter: Chapter): string {
  return `cs-${chapter}`;
}

export function sectionId(type: SectionType): string {
  return `cs-${type}`;
}
