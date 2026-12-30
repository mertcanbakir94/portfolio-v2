"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { faCircleInfo, faFolderOpen, faMagnifyingGlass, faPlus } from "@fortawesome/free-solid-svg-icons";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { EmptyState } from "@/components/panel/ui/display";
import { Icon } from "@/components/panel/ui/icon";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { projectListPath } from "@/lib/cms/projects-editor";
import type { ProjectPage, ProjectQuery } from "@/lib/cms/services/projects";
import { NewProjectDialog } from "./new-project-dialog";
import { ProjectFilters } from "./project-filters";
import { ProjectPagination } from "./project-pagination";
import { ProjectTable } from "./project-table";
import type { IndustryOption, ProjectLockState } from "./types";

export interface ProjectsViewProps {
  page: ProjectPage;
  /** Project id → password lock, for the projects that have one. */
  locks: Record<string, ProjectLockState>;
  query: ProjectQuery;
  industries: IndustryOption[];
  siteUrl: string;
  /** The URL asked for the "Proje ekle" dialog (?new=1). */
  openNew: boolean;
}

export function ProjectsView({ page, locks, query, industries, siteUrl, openNew }: ProjectsViewProps) {
  const { t, lang, href } = usePanel();
  const s = PROJECTS[lang].list;
  const router = useRouter();
  const [adding, setAdding] = useState(openNew);

  const closeDialog = (): void => {
    setAdding(false);
    if (openNew) router.replace(href(projectListPath(query)), { scroll: false }); // take ?new=1 out of the URL
  };

  const addButton = (
    <Button variant="primary" icon={faPlus} onClick={() => setAdding(true)}>
      {s.add}
    </Button>
  );

  return (
    <>
      <PageHeader
        icon={faFolderOpen}
        title={s.title}
        description={s.description}
        actions={
          <>
            <ButtonLink href={siteUrl} external externalNote={t.chrome.opensInNewTab}>
              {t.actions.viewOnSite}
            </ButtonLink>
            {addButton}
          </>
        }
      />
      <PageBody className="flex flex-col gap-6">
        {page.totalAll === 0 ? (
          <EmptyState icon={faFolderOpen} title={s.none.title} text={s.none.text} action={addButton} />
        ) : (
          <>
            <ProjectFilters query={query} industries={industries} />
            {page.rows.length === 0 ? (
              <EmptyState
                icon={faMagnifyingGlass}
                title={s.empty.title}
                text={s.empty.text}
                action={<ButtonLink href={projectListPath({})}>{s.empty.clear}</ButtonLink>}
              />
            ) : (
              <>
                <ProjectTable rows={page.rows} locks={locks} allIds={page.allIds} offset={page.from - 1} sortable={!page.isFiltered} industries={industries} />
                <p className="flex items-start gap-1.5 text-paragraph-xs text-text-sub-600">
                  <Icon icon={faCircleInfo} size={16} className="text-icon-soft-400" />
                  <span>{page.isFiltered ? s.hintFiltered : s.hint}</span>
                </p>
                <ProjectPagination page={page} query={query} />
              </>
            )}
          </>
        )}
      </PageBody>
      <NewProjectDialog open={adding} onClose={closeDialog} industries={industries} />
    </>
  );
}
