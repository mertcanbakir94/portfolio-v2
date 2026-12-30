import type { Metadata } from "next";
import { parseTab } from "@/components/panel/settings/model";
import { SettingsView } from "@/components/panel/settings/settings-view";
import { getSettingsDoc } from "@/lib/cms/content";
import { SETTINGS } from "@/lib/cms/i18n/settings";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { LIMITS } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";

/** The cap `settingsSchema` puts on `knowsAbout`; the tag input stops offering "+" there. */
const MAX_TOPICS = 30;

interface SettingsPageProps {
  searchParams: Promise<{ tab?: string | string[] }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: SETTINGS[lang].title };
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const [{ tab }, store] = await Promise.all([searchParams, cms()]);
  const settings = await getSettingsDoc(store);
  return <SettingsView settings={settings.data} updatedAt={settings.updatedAt} initialTab={parseTab(tab)} limits={{ title: LIMITS.seoTitle, description: LIMITS.seoDescription, topics: MAX_TOPICS }} />;
}
