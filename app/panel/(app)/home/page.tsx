import type { Metadata } from "next";
import { HomeView } from "@/components/panel/home/home-view";
import { careerFromCode } from "@/lib/career";
import { getHomeDoc, getSettings } from "@/lib/cms/content";
import { HOME_SECTIONS } from "@/lib/cms/home-config";
import { HOME } from "@/lib/cms/i18n/home";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { HOME_SECTION_IDS, LIMITS, type HomeSectionId } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { MAX_APPROACH_STEPS } from "@/lib/cms/services/home";

const DEFAULT_SECTION: HomeSectionId = "hero";

interface HomePageProps {
  searchParams: Promise<{ section?: string | string[] }>;
}

/** The section named in the URL (?section=contact), or the first one. */
function sectionFrom(value: string | string[] | undefined): HomeSectionId {
  const id = Array.isArray(value) ? value[0] : value;
  return HOME_SECTION_IDS.find((entry) => entry === id) ?? DEFAULT_SECTION;
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: HOME[lang].title };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [{ section }, store] = await Promise.all([searchParams, cms()]);
  const [home, settings] = await Promise.all([getHomeDoc(store), getSettings(store)]);
  return (
    <HomeView
      // a document saved before the panel edited the career lists has none: start from the lists the site shows
      home={home.data.career ? home.data : { ...home.data, career: careerFromCode() }}
      updatedAt={home.updatedAt}
      sections={HOME_SECTIONS}
      activeSection={sectionFrom(section)}
      siteUrl={settings.url}
      statLimit={LIMITS.stats}
      stepLimit={MAX_APPROACH_STEPS}
      careerLimit={LIMITS.careerRows}
    />
  );
}
