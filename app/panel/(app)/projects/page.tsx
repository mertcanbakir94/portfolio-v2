import type { Metadata } from "next";
import { ProjectsView } from "@/components/panel/projects/projects-view";
import type { ProjectLockState } from "@/components/panel/projects/types";
import { requireSession } from "@/lib/cms/auth";
import { getSettings, listProjects } from "@/lib/cms/content";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { INDUSTRY_IDS } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { listProjectLocks, type ProjectLockInfo } from "@/lib/cms/services/access";
import { parseProjectQuery, queryProjects } from "@/lib/cms/services/projects";
import { INDUSTRY_LABEL } from "@/lib/work";

interface ProjectsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Which projects have a password and when it last changed. Nothing derived from the password leaves the server. */
function toLockStates(locks: Record<string, ProjectLockInfo>): Record<string, ProjectLockState> {
  return Object.fromEntries(Object.entries(locks).map(([id, lock]) => [id, { updatedAt: lock.updatedAt }]));
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: PROJECTS[lang].list.title };
}

/** The project list. Filters, search and the page number live in the URL (?status=&q=&industry=&page=). */
export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  await requireSession();
  const params = await searchParams;
  const store = await cms();
  const [docs, settings, locks] = await Promise.all([listProjects(store), getSettings(store), listProjectLocks(store)]);
  const query = parseProjectQuery(params);
  const page = queryProjects(docs, query);

  return (
    <ProjectsView
      page={page}
      locks={toLockStates(locks)}
      query={{ ...query, page: page.page }}
      industries={INDUSTRY_IDS.map((id) => ({ id, label: INDUSTRY_LABEL[id] }))}
      siteUrl={settings.url}
      openNew={params.new === "1"}
    />
  );
}
