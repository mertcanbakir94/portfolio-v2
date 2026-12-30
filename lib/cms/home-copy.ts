/* ============================================================
   The home page copy as written in the site dictionary, in the
   shape the panel stores. Fills a new store, and the sections a
   stored document does not have yet because they were added to
   the site after it was saved.
   ============================================================ */
import { HOME_SECTIONS, type HomeSection } from "@/lib/cms/home-config";
import type { HomeRecord, Localized } from "@/lib/cms/schema";
import { DICT } from "@/lib/i18n/dictionary";

type SectionCopy = Record<string, Localized>;

export function sectionCopyFromCode(section: HomeSection): SectionCopy {
  const en = DICT.en[section.id] as Record<string, unknown>;
  const tr = DICT.tr[section.id] as Record<string, unknown>;
  return Object.fromEntries(section.fields.map((field) => [field.key, { en: String(en[field.key] ?? ""), tr: String(tr[field.key] ?? "") }]));
}

/** The document with every section the site has; the ones it lacks hold the copy the site shows for them now. */
export function withNewSections(home: HomeRecord): HomeRecord {
  const missing = HOME_SECTIONS.filter((section) => !home.sections[section.id]);
  if (missing.length === 0) return home;
  return { ...home, sections: { ...home.sections, ...Object.fromEntries(missing.map((section) => [section.id, sectionCopyFromCode(section)])) } };
}
