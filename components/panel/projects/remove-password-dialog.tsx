"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { ConfirmDialog } from "@/components/panel/ui/overlay";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS } from "@/lib/cms/i18n/projects";

export interface RemovePasswordDialogProps {
  open: boolean;
  /** Name of the project, for the question. */
  projectTitle: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** The question asked before a project's password is removed: its case study opens to everyone at once. */
export function RemovePasswordDialog({ open, projectTitle, loading, onConfirm, onCancel }: RemovePasswordDialogProps) {
  const { t, lang } = usePanel();
  const s = PROJECTS[lang].password.removeDialog;
  return (
    <ConfirmDialog
      open={open}
      title={fill(s.title, { title: projectTitle })}
      text={s.text}
      confirmLabel={s.confirm}
      cancelLabel={t.actions.cancel}
      closeLabel={t.actions.close}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
