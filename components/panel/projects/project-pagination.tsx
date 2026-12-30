"use client";

import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { projectListPath } from "@/lib/cms/projects-editor";
import type { ProjectPage, ProjectQuery } from "@/lib/cms/services/projects";

/** With more pages than this, only the first, the last and the ones around the current page are listed. */
const MAX_PAGES_LISTED = 7;
const STEP_CLASS = "grid size-8 place-items-center rounded-8 border border-stroke-soft-200 bg-bg-white-0 text-icon-sub-600 shadow-regular-xs";

type PageEntry = { kind: "page"; page: number } | { kind: "gap"; after: number };

function pageEntries(current: number, count: number): PageEntry[] {
  const all = Array.from({ length: count }, (_, index) => index + 1);
  const shown = count <= MAX_PAGES_LISTED ? all : all.filter((page) => page === 1 || page === count || Math.abs(page - current) <= 1);
  return shown.flatMap((page, index): PageEntry[] => {
    const previous = shown[index - 1];
    const entry: PageEntry = { kind: "page", page };
    return previous !== undefined && page - previous > 1 ? [{ kind: "gap", after: previous }, entry] : [entry];
  });
}

interface StepProps {
  label: string;
  icon: IconDefinition;
  /** Target path, or null at the first / last page. */
  href: string | null;
}

function Step({ label, icon, href }: StepProps) {
  if (!href) {
    return (
      <span aria-disabled="true" aria-label={label} role="link" className={cx(STEP_CLASS, "border-transparent bg-bg-weak-50 text-icon-disabled-300 shadow-none")}>
        <Icon icon={icon} />
      </span>
    );
  }
  return (
    <PanelLink href={href} aria-label={label} title={label} scroll={false} className={cx(STEP_CLASS, "transition-ui hover:border-transparent hover:bg-bg-weak-50 hover:text-icon-strong-950 hover:shadow-none")}>
      <Icon icon={icon} />
    </PanelLink>
  );
}

export interface ProjectPaginationProps {
  page: ProjectPage;
  query: ProjectQuery;
}

/** "6 projeden 1–6 arası gösteriliyor" and, with more than one page, the page links. */
export function ProjectPagination({ page, query }: ProjectPaginationProps) {
  const { lang } = usePanel();
  const s = PROJECTS[lang].list;
  const pathFor = (target: number): string => projectListPath({ ...query, page: target });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-paragraph-sm text-text-sub-600" aria-live="polite">
        {fill(s.range, { total: page.total, from: page.from, to: page.to })}
      </p>
      {page.pageCount > 1 ? (
        <nav aria-label={s.pagination.label}>
          <ul className="flex items-center gap-1">
            <li>
              <Step label={s.pagination.previous} icon={faChevronLeft} href={page.page > 1 ? pathFor(page.page - 1) : null} />
            </li>
            {pageEntries(page.page, page.pageCount).map((entry) =>
              entry.kind === "gap" ? (
                <li key={`gap-${entry.after}`} aria-hidden className="grid size-8 place-items-center text-text-soft-400">
                  …
                </li>
              ) : (
                <li key={entry.page}>
                  <PanelLink
                    href={pathFor(entry.page)}
                    scroll={false}
                    aria-label={fill(s.pagination.page, { page: entry.page })}
                    aria-current={entry.page === page.page ? "page" : undefined}
                    className={cx(
                      "grid size-8 place-items-center rounded-8 text-label-sm tabular-nums transition-ui",
                      entry.page === page.page ? "bg-bg-weak-50 text-text-strong-950" : "text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950",
                    )}
                  >
                    {entry.page}
                  </PanelLink>
                </li>
              ),
            )}
            <li>
              <Step label={s.pagination.next} icon={faChevronRight} href={page.page < page.pageCount ? pathFor(page.page + 1) : null} />
            </li>
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
