"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { ConfirmDialog, Dialog } from "@/components/panel/ui/overlay";
import { fill } from "@/lib/cms/i18n";
import { MEDIA, type MediaStrings } from "@/lib/cms/i18n/media";
import type { MediaItem } from "./model";

/** How many "in use" files are named one by one before the rest is summed up. */
const MAX_NAMED_FILES = 3;

export function isDeletable(item: MediaItem): boolean {
  return !item.isSiteFile && item.usedBy.length === 0;
}

/** Why some of the chosen files stay, one sentence per reason. */
export function blockedReasons(items: readonly MediaItem[], s: MediaStrings["remove"]): string[] {
  const siteFiles = items.filter((item) => item.isSiteFile);
  const inUse = items.filter((item) => !item.isSiteFile && item.usedBy.length > 0);
  const named = inUse.slice(0, MAX_NAMED_FILES).map((item) => fill(s.inUse, { name: item.name, projects: item.usedBy.join(", ") }));
  return [
    ...named,
    ...(inUse.length > MAX_NAMED_FILES ? [fill(s.inUseMore, { count: inUse.length - MAX_NAMED_FILES })] : []),
    ...(siteFiles.length > 0 ? [fill(s.siteFiles, { count: siteFiles.length })] : []),
  ];
}

export interface DeleteDialogProps {
  open: boolean;
  /** The selected files. */
  items: readonly MediaItem[];
  loading: boolean;
  /** Called with the files that can be deleted. */
  onConfirm: (deletable: MediaItem[]) => void;
  onClose: () => void;
}

/**
 * Asks before deleting. Files that ship with the site or are still used by a project are left
 * out and the dialog says why; when none of the chosen files can be deleted it only explains.
 */
export function DeleteDialog({ open, items, loading, onConfirm, onClose }: DeleteDialogProps) {
  const { t, lang } = usePanel();
  const s = MEDIA[lang].remove;
  const deletable = items.filter(isDeletable);
  const reasons = blockedReasons(items, s);

  if (deletable.length === 0) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        title={s.blockedTitle}
        closeLabel={t.actions.close}
        size="sm"
        footer={
          <Button variant="stroke" size="sm" onClick={onClose}>
            {t.actions.close}
          </Button>
        }
      >
        <ul className="flex flex-col gap-2 text-paragraph-sm text-text-sub-600">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </Dialog>
    );
  }

  const title = deletable.length === 1 ? fill(s.titleOne, { name: deletable[0].name }) : fill(s.titleMany, { count: deletable.length });
  const consequence = deletable.length === 1 ? s.textOne : fill(s.textMany, { count: deletable.length });
  const text = reasons.length > 0 ? [consequence, s.skipped, ...reasons].join(" ") : consequence;

  return (
    <ConfirmDialog
      open={open}
      title={title}
      text={text}
      confirmLabel={s.confirm}
      cancelLabel={t.actions.cancel}
      closeLabel={t.actions.close}
      loading={loading}
      onConfirm={() => onConfirm(deletable)}
      onCancel={onClose}
    />
  );
}
