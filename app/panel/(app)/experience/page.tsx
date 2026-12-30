import type { Metadata } from "next";
import { Suspense } from "react";
import { ExperienceView } from "@/components/panel/experience/experience-view";
import { getSettings, listProjects, listRoles } from "@/lib/cms/content";
import { linksFor } from "@/lib/career";
import { EXPERIENCE } from "@/lib/cms/i18n/experience";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { LIMITS } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { MAX_SELECTED_PROJECTS } from "@/lib/cms/services/roles";

/** The experience section of the public home page. */
const SITE_ANCHOR = "#experience";

function siteLink(siteUrl: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/${SITE_ANCHOR}`;
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: EXPERIENCE[lang].title };
}

export default async function ExperiencePage() {
  const store = await cms();
  const [roles, settings, projects] = await Promise.all([listRoles(store), getSettings(store), listProjects(store)]);
  // The view reads ?role=<id> itself (useSearchParams), so opening a card never waits for the server.
  return (
    <Suspense>
      <ExperienceView
        // A role saved before the panel edited links shows the links the site uses for it (lib/career.ts).
        roles={roles.map(({ id, data, updatedAt }) => ({ id, data: data.links ? data : { ...data, links: linksFor(data.selected) }, updatedAt }))}
        siteUrl={siteLink(settings.url)}
        summaryLimit={LIMITS.roleSummary}
        selectedLimit={MAX_SELECTED_PROJECTS}
        projects={projects.map(({ data }) => ({ slug: data.slug, title: data.title, isPublished: data.status === "published" }))}
      />
    </Suspense>
  );
}
