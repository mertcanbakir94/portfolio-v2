"use client";

import type { ReactNode } from "react";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { faArrowDown, faArrowUp, faBriefcase, faPlus } from "@fortawesome/free-solid-svg-icons";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { EmptyState } from "@/components/panel/ui/display";
import { ConfirmDialog, Menu } from "@/components/panel/ui/overlay";
import { SortableItem, SortableList } from "@/components/panel/ui/sortable";
import { fill } from "@/lib/cms/i18n";
import { EXPERIENCE } from "@/lib/cms/i18n/experience";
import type { RoleRecord } from "@/lib/cms/schema";
import { RoleCard } from "./role-card";
import { RoleForm } from "./role-form";
import { NEW_ROLE_KEY, roleTitle, type ProjectOption, type RoleItem } from "./role-model";
import { roleCardId, useRoleEditor } from "./use-role-editor";

export interface ExperienceViewProps {
  /** Stored roles in site order. */
  roles: RoleItem[];
  siteUrl: string;
  summaryLimit: number;
  selectedLimit: number;
  /** The panel's projects in panel order, for the role form's "Projelerinden seç". */
  projects: readonly ProjectOption[];
}

/** "Deneyim": a sortable list of role cards, one open at a time (?role=<id> names it). Each card saves on its own. */
export function ExperienceView({ roles, siteUrl, summaryLimit, selectedLimit, projects }: ExperienceViewProps) {
  const { t, lang } = usePanel();
  const s = EXPERIENCE[lang];
  const editor = useRoleEditor(roles, s);
  const { items, newDraft, openKey, pending, deleteTarget } = editor;
  const nameOf = (item: RoleItem): string => `${roleTitle(item.data, lang, s.untitled)} · ${item.data.company}`;

  const form = (key: string, role: RoleRecord, isDirty: boolean): ReactNode => (
    <RoleForm
      role={role}
      errors={editor.errorsOf(key)}
      isNew={key === NEW_ROLE_KEY}
      isDirty={isDirty}
      isSaving={editor.isSaving(key)}
      isBusy={pending}
      summaryLimit={summaryLimit}
      selectedLimit={selectedLimit}
      projects={projects}
      onChange={(next, path) => editor.change(key, next, path)}
      onSave={() => editor.save(key)}
      onDiscard={() => editor.discard(key)}
      onDelete={key === NEW_ROLE_KEY ? undefined : () => editor.askDelete(key)}
    />
  );

  const menu = (item: RoleItem, index: number): ReactNode => (
    <Menu
      label={fill(s.actionsFor, { role: nameOf(item) })}
      items={[
        { id: "up", label: t.actions.moveUp, icon: faArrowUp, disabled: pending || index === 0, onSelect: () => editor.move(item.id, -1) },
        { id: "down", label: t.actions.moveDown, icon: faArrowDown, disabled: pending || index === items.length - 1, onSelect: () => editor.move(item.id, 1) },
        { id: "delete", label: t.actions.delete, icon: faTrashCan, tone: "danger", disabled: pending, onSelect: () => editor.askDelete(item.id) },
      ]}
    />
  );

  return (
    <>
      <PageHeader
        icon={faBriefcase}
        title={s.title}
        description={s.description}
        actions={
          <>
            <ButtonLink href={siteUrl} external externalNote={t.chrome.opensInNewTab}>
              {t.actions.viewOnSite}
            </ButtonLink>
            <Button variant="primary" icon={faPlus} disabled={newDraft !== undefined} onClick={editor.addRole}>
              {s.addRole}
            </Button>
          </>
        }
      />
      <PageBody className="flex flex-col gap-6">
        {items.length === 0 && !newDraft ? <EmptyState icon={faBriefcase} title={s.empty.title} text={s.empty.text} /> : null}
        {newDraft ? (
          <RoleCard id={roleCardId(NEW_ROLE_KEY)} stored={null} isOpen={openKey === NEW_ROLE_KEY} isDirty={false} onToggle={() => editor.toggle(NEW_ROLE_KEY)}>
            {form(NEW_ROLE_KEY, newDraft, true)}
          </RoleCard>
        ) : null}
        <SortableList ids={items.map((item) => item.id)} onReorder={editor.reorder}>
          <ul aria-label={s.listLabel} className="flex flex-col gap-6">
            {items.map((item, index) => (
              <SortableItem key={item.id} id={item.id} as="li" handleLabel={fill(s.drag, { role: nameOf(item) })} className="rounded-16">
                {(handle) => (
                  <RoleCard
                    id={roleCardId(item.id)}
                    stored={item.data}
                    isOpen={openKey === item.id}
                    isDirty={editor.isDirty(item)}
                    onToggle={() => editor.toggle(item.id)}
                    handle={handle}
                    menu={menu(item, index)}
                  >
                    {form(item.id, editor.valuesOf(item), editor.isDirty(item))}
                  </RoleCard>
                )}
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      </PageBody>
      <ConfirmDialog
        open={deleteTarget !== undefined}
        title={s.confirmDelete.title}
        text={deleteTarget ? fill(s.confirmDelete.text, { role: nameOf(deleteTarget) }) : ""}
        confirmLabel={s.delete}
        cancelLabel={t.actions.cancel}
        closeLabel={t.actions.close}
        loading={pending}
        onConfirm={editor.confirmDelete}
        onCancel={editor.cancelDelete}
      />
    </>
  );
}
