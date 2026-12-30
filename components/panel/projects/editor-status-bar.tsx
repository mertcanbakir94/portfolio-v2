"use client";

import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { Badge } from "@/components/panel/ui/display";
import { Icon } from "@/components/panel/ui/icon";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import type { ProjectStatus } from "@/lib/cms/schema";

export interface EditorStatusBarProps {
  projectTitle: string;
  /** Name of the open tab: the last step of the breadcrumb. */
  tabLabel: string;
  /** Status as saved (not the unsaved switch on the "Genel" tab). */
  status: ProjectStatus;
  isDirty: boolean;
  /** "Son kayıt: Bugün, 11.20" */
  lastSaved: string;
}

/** The row under the page header: where you are, whether the project is live, and whether there is unsaved work. */
export function EditorStatusBar({ projectTitle, tabLabel, status, isDirty, lastSaved }: EditorStatusBarProps) {
  const { t, lang } = usePanel();
  const s = PROJECTS[lang];
  const separator = <Icon icon={faChevronRight} size={16} className="text-icon-soft-400" />;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <nav aria-label={s.editor.breadcrumb} className="min-w-0">
          <ol className="flex flex-wrap items-center gap-2 text-paragraph-sm text-text-sub-600">
            <li>
              <PanelLink href="/projects" className="rounded-4 transition-ui hover:text-text-strong-950">
                {s.list.title}
              </PanelLink>
            </li>
            <li aria-hidden className="flex">
              {separator}
            </li>
            <li className="max-w-60 truncate">{projectTitle}</li>
            <li aria-hidden className="flex">
              {separator}
            </li>
            <li aria-current="page" className="text-label-sm text-text-strong-950">
              {tabLabel}
            </li>
          </ol>
        </nav>
        <Badge tone={status === "published" ? "success" : "faded"} dot>
          {t.status[status]}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {/* no box of its own, so an empty one leaves no gap */}
        <span role="status" className="contents">
          {isDirty ? (
            <Badge tone="warning" dot>
              {t.status.unsaved}
            </Badge>
          ) : null}
        </span>
        <p className="text-paragraph-xs text-text-soft-400">{lastSaved}</p>
      </div>
    </div>
  );
}
