import type { Metadata } from "next";
import { Suspense } from "react";
import { OverviewView } from "@/components/panel/overview/overview-view";
import { TrafficCard, TrafficSkeleton } from "@/components/panel/overview/traffic-card";
import { getSettings, listProjects } from "@/lib/cms/content";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { OVERVIEW } from "@/lib/cms/i18n/screens";
import { cms } from "@/lib/cms/server";
import { getOverview } from "@/lib/cms/services/overview";
import { SITE_READS_RELEASE } from "@/lib/cms/services/publish";
import { getTraffic } from "@/lib/cms/services/traffic";
import type { CmsStore } from "@/lib/cms/store/types";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: OVERVIEW[lang].title };
}

async function TrafficSection({ store }: { store: CmsStore }) {
  const [traffic, projects] = await Promise.all([getTraffic(), listProjects(store)]);
  return <TrafficCard traffic={traffic} titles={Object.fromEntries(projects.map((doc) => [doc.data.slug, doc.data.title]))} />;
}

export default async function OverviewPage() {
  const store = await cms();
  const [overview, settings] = await Promise.all([getOverview(store), getSettings(store)]);
  return (
    <OverviewView
      overview={overview}
      siteUrl={settings.url}
      siteReadsRelease={SITE_READS_RELEASE}
      nowIso={new Date().toISOString()}
      traffic={
        <Suspense fallback={<TrafficSkeleton />}>
          <TrafficSection store={store} />
        </Suspense>
      }
    />
  );
}
