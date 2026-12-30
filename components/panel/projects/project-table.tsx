"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, type ReactNode } from "react";
import { faBoxArchive, faLock, faLockOpen, faPen, faRotateLeft } from "@fortawesome/free-solid-svg-icons";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { clearProjectPasswordAction, deleteProjectAction, reorderProjectsAction, setProjectStatusAction } from "@/app/panel/(app)/projects/actions";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { buttonClass } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Badge, LocaleBadges } from "@/components/panel/ui/display";
import { Icon } from "@/components/panel/ui/icon";
import { ConfirmDialog, Menu, type MenuItem } from "@/components/panel/ui/overlay";
import { SortableItem, SortableList } from "@/components/panel/ui/sortable";
import { useRunAction } from "@/components/panel/ui/toast";
import { formatDay } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import type { Localized } from "@/lib/cms/schema";
import type { ProjectRow } from "@/lib/cms/services/projects";
import { PASSWORD_CARD_ID } from "./password-card";
import { ProjectThumb } from "./project-cover";
import { RemovePasswordDialog } from "./remove-password-dialog";
import type { IndustryOption, ProjectLockState } from "./types";

/** With this many rows or fewer, every row menu opens downwards and the scroll area leaves room for it (the menu has up to five entries). */
const FEW_ROWS = 5;
/** Row lines sit on the cells: the table keeps separate borders so the header can have round corners. */
const ROW_CLASS = "bg-bg-white-0";
const CELL_CLASS = "border-b border-stroke-soft-200 py-3";
const HEAD_CELL_CLASS = "bg-bg-weak-50 px-3 py-2.5 text-left text-paragraph-sm font-normal text-text-sub-600 first:rounded-l-10 last:rounded-r-10";

function ProjectTableHead() {
  const { lang } = usePanel();
  const columns = PROJECTS[lang].list.columns;
  return (
    <thead>
      <tr>
        <th scope="col" className={HEAD_CELL_CLASS}>
          <span className="sr-only">{columns.order}</span>
        </th>
        <th scope="col" className={cx(HEAD_CELL_CLASS, "pl-1")}>
          {columns.project}
        </th>
        {[columns.industry, columns.languages, columns.status, columns.updated].map((label) => (
          <th key={label} scope="col" className={HEAD_CELL_CLASS}>
            {label}
          </th>
        ))}
        <th scope="col" className={HEAD_CELL_CLASS}>
          <span className="sr-only">{columns.actions}</span>
        </th>
      </tr>
    </thead>
  );
}

/** Mark of a project whose case study asks for a password: a lock with the word, and the date of the last change on hover. */
function LockBadge({ lock }: { lock: ProjectLockState }) {
  const { lang } = usePanel();
  const s = PROJECTS[lang].password;
  return (
    <span className="inline-flex" title={fill(s.lockedSince, { date: formatDay(lock.updatedAt, lang) })}>
      <Badge tone="information">
        <Icon icon={faLock} size={16} />
        {s.locked}
      </Badge>
    </span>
  );
}

interface ProjectRowCellsProps {
  row: ProjectRow;
  /** The password lock on the case study, when it has one. */
  lock: ProjectLockState | undefined;
  title: string;
  industry: string;
  /** The drag handle, or null while the list cannot be reordered. */
  handle: ReactNode;
  menuItems: MenuItem[];
  /** Open the row menu above the button (rows in the lower half of the table). */
  opensUp: boolean;
}

function ProjectRowCells({ row, lock, title, industry, handle, menuItems, opensUp }: ProjectRowCellsProps) {
  const { t, lang } = usePanel();
  const s = PROJECTS[lang].list;
  const editLabel = fill(s.editLabel, { title });
  return (
    <>
      <td className={cx(CELL_CLASS, "w-12 pl-2")}>{handle}</td>
      <th scope="row" className={cx(CELL_CLASS, "pr-4 pl-1 text-left font-normal")}>
        <div className="flex items-center gap-3">
          <ProjectThumb cover={row.cover} title={title} wide={row.featured} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PanelLink href={`/projects/${row.id}`} className="truncate rounded-4 text-label-sm text-text-strong-950 underline-offset-2 hover:underline">
                {title}
              </PanelLink>
              {row.featured ? <Badge tone="primary">{s.featured}</Badge> : null}
            </div>
            <p className="truncate text-paragraph-xs text-text-sub-600">/work/{row.slug}</p>
          </div>
        </div>
      </th>
      <td className={cx(CELL_CLASS, "px-3 text-paragraph-sm text-text-sub-600")}>{industry}</td>
      <td className={cx(CELL_CLASS, "px-3")}>
        <LocaleBadges complete={row.complete} labels={{ complete: t.status.complete, missing: t.status.missing }} />
      </td>
      <td className={cx(CELL_CLASS, "px-3")}>
        <div className="flex items-center gap-1.5">
          <Badge tone={row.status === "published" ? "success" : "faded"} dot>
            {t.status[row.status]}
          </Badge>
          {lock ? <LockBadge lock={lock} /> : null}
        </div>
      </td>
      <td className={cx(CELL_CLASS, "px-3 text-paragraph-sm whitespace-nowrap text-text-sub-600")}>
        <time dateTime={row.updatedAt}>{formatDay(row.updatedAt, lang)}</time>
      </td>
      <td className={cx(CELL_CLASS, "pr-1 pl-3")}>
        <div className="flex justify-end gap-1">
          <PanelLink href={`/projects/${row.id}`} aria-label={editLabel} title={editLabel} className={buttonClass("ghost", "sm", true)}>
            <Icon icon={faPen} />
          </PanelLink>
          <Menu label={fill(s.menuLabel, { title })} items={menuItems} placement={opensUp ? "top" : "bottom"} />
        </div>
      </td>
    </>
  );
}

export interface ProjectTableProps {
  rows: ProjectRow[];
  /** Project id → password lock, for the projects that have one. */
  locks: Record<string, ProjectLockState>;
  /** Every project id in order; the rows are the part of it that starts at `offset`. */
  allIds: string[];
  offset: number;
  /** Rows can be dragged only while no filter or search narrows the list. */
  sortable: boolean;
  industries: IndustryOption[];
}

export function ProjectTable({ rows, locks, allIds, offset, sortable, industries }: ProjectTableProps) {
  const { t, lang, href } = usePanel();
  const s = PROJECTS[lang].list;
  const router = useRouter();
  const { pending, run } = useRunAction();
  const [shown, setShown] = useOptimistic(rows);
  const [deleting, setDeleting] = useState<ProjectRow | null>(null);
  const [unlocking, setUnlocking] = useState<ProjectRow | null>(null);

  const titleOf = (title: Localized): string => title[lang] || title.en || title.tr;
  const lockOf = (row: ProjectRow): ProjectLockState | undefined => (Object.hasOwn(locks, row.id) ? locks[row.id] : undefined);

  const reorder = (ids: string[]): void => {
    const byId = new Map(shown.map((row) => [row.id, row]));
    const nextRows = ids.flatMap((id) => byId.get(id) ?? []);
    const nextOrder = [...allIds.slice(0, offset), ...ids, ...allIds.slice(offset + ids.length)];
    run(
      () => {
        setShown(nextRows); // shown at once; React drops it when the server answers
        return reorderProjectsAction(nextOrder);
      },
      { success: s.toast.reordered },
    );
  };

  const setStatus = (row: ProjectRow): void => {
    const next = row.status === "published" ? "archived" : "published";
    const message = fill(next === "archived" ? s.toast.archived : s.toast.published, { title: titleOf(row.title) });
    run(() => setProjectStatusAction(row.id, next), { success: message });
  };

  const confirmDelete = (): void => {
    if (!deleting) return;
    const row = deleting;
    run(() => deleteProjectAction(row.id), { success: fill(s.toast.deleted, { title: titleOf(row.title) }), onSuccess: () => setDeleting(null) });
  };

  const confirmUnlock = (): void => {
    if (!unlocking) return;
    const row = unlocking;
    run(() => clearProjectPasswordAction(row.id), { success: PROJECTS[lang].password.removed, onSuccess: () => setUnlocking(null) });
  };

  /** The password is set and changed in the editor, on the card at the end of the "Genel" tab. */
  const passwordItems = (row: ProjectRow): MenuItem[] => {
    const isLocked = lockOf(row) !== undefined;
    const open = (): void => router.push(href(`/projects/${row.id}?tab=general#${PASSWORD_CARD_ID}`));
    const edit: MenuItem = { id: "password", label: isLocked ? s.menu.changePassword : s.menu.setPassword, icon: faLock, onSelect: open };
    return isLocked ? [edit, { id: "removePassword", label: s.menu.removePassword, icon: faLockOpen, disabled: pending, onSelect: () => setUnlocking(row) }] : [edit];
  };

  const menuItems = (row: ProjectRow): MenuItem[] => [
    { id: "edit", label: s.menu.edit, icon: faPen, onSelect: () => router.push(href(`/projects/${row.id}`)) },
    row.status === "published"
      ? { id: "archive", label: s.menu.archive, icon: faBoxArchive, disabled: pending, onSelect: () => setStatus(row) }
      : { id: "publish", label: s.menu.publish, icon: faRotateLeft, disabled: pending, onSelect: () => setStatus(row) },
    ...passwordItems(row),
    { id: "delete", label: s.menu.delete, icon: faTrashCan, tone: "danger", onSelect: () => setDeleting(row) },
  ];

  const cells = (row: ProjectRow, index: number, handle: ReactNode): ReactNode => (
    <ProjectRowCells
      row={row}
      lock={lockOf(row)}
      title={titleOf(row.title)}
      industry={industries.find((option) => option.id === row.industry)?.label[lang] ?? row.industry}
      handle={handle}
      menuItems={menuItems(row)}
      opensUp={shown.length > FEW_ROWS && index >= shown.length / 2}
    />
  );

  const table = (
    <table className="w-full min-w-220 border-separate border-spacing-0">
      <caption className="sr-only">{s.title}</caption>
      <ProjectTableHead />
      <tbody>
        {shown.map((row, index) =>
          sortable ? (
            <SortableItem key={row.id} id={row.id} as="tr" handleLabel={fill(s.dragHandle, { title: titleOf(row.title) })} className={ROW_CLASS}>
              {(handle) => cells(row, index, handle)}
            </SortableItem>
          ) : (
            <tr key={row.id} className={ROW_CLASS}>
              {cells(row, index, null)}
            </tr>
          ),
        )}
      </tbody>
    </table>
  );

  return (
    <>
      {/* Below 1280px the table scrolls sideways inside this box; a short list gets room under it for the open row menu. */}
      {/* relative: keeps visually hidden (absolute) labels inside the scroll box, so they cannot widen the page */}
      <div className={cx("relative max-xl:overflow-x-auto", shown.length <= FEW_ROWS && "max-xl:pb-52")}>
        {sortable ? (
          <SortableList ids={shown.map((row) => row.id)} onReorder={reorder}>
            {table}
          </SortableList>
        ) : (
          table
        )}
      </div>
      <ConfirmDialog
        open={deleting !== null}
        title={fill(s.deleteDialog.title, { title: deleting ? titleOf(deleting.title) : "" })}
        text={deleting && lockOf(deleting) ? `${s.deleteDialog.text} ${s.deleteDialog.lockedNote}` : s.deleteDialog.text}
        confirmLabel={s.deleteDialog.confirm}
        cancelLabel={t.actions.cancel}
        closeLabel={t.actions.close}
        loading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
      <RemovePasswordDialog
        open={unlocking !== null}
        projectTitle={unlocking ? titleOf(unlocking.title) : ""}
        loading={pending}
        onConfirm={confirmUnlock}
        onCancel={() => setUnlocking(null)}
      />
    </>
  );
}
