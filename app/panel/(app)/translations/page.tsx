import type { Metadata } from "next";
import { TranslationsView } from "@/components/panel/translations/translations-view";
import { getHome, getSettings, listPhotos, listProjects, listRoles } from "@/lib/cms/content";
import { TRANSLATIONS } from "@/lib/cms/i18n/translations";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { cms } from "@/lib/cms/server";
import { buildTranslationReport } from "@/lib/cms/translation-report";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: TRANSLATIONS[lang].title };
}

export default async function TranslationsPage() {
  const [{ lang }, store] = await Promise.all([panelPrefs(), cms()]);
  const [home, projects, roles, photos, settings] = await Promise.all([getHome(store), listProjects(store), listRoles(store), listPhotos(store), getSettings(store)]);
  const report = buildTranslationReport({ home, projects, roles, photos, settings }, lang, TRANSLATIONS[lang].report);
  return <TranslationsView report={report} lang={lang} />;
}
