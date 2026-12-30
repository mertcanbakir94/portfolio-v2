"use client";

import { faLink } from "@fortawesome/free-solid-svg-icons";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { Checkbox } from "@/components/panel/ui/form";
import { fill } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import type { MediaItem } from "./model";

export interface SelectionBarProps {
  items: readonly MediaItem[];
  /** A replace or delete is running. */
  pending: boolean;
  onClear: () => void;
  onCopy: (item: MediaItem) => void;
  onReplace: (item: MediaItem) => void;
  onDelete: () => void;
}

/**
 * Actions for the selected files, pinned to the bottom of the screen.
 * Copying a link and replacing a file work on one file; replacing needs an uploaded file.
 */
export function SelectionBar({ items, pending, onClear, onCopy, onReplace, onDelete }: SelectionBarProps) {
  const { lang } = usePanel();
  const s = MEDIA[lang].selection;
  if (items.length === 0) return null;

  const single = items.length === 1 ? items[0] : null;
  const hasSiteFile = items.some((item) => item.isSiteFile);
  const summary = single ? fill(s.single, { name: single.name }) : fill(s.many, { count: items.length });

  return (
    <section
      aria-label={s.region}
      className="sticky bottom-4 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-16 border border-stroke-soft-200 bg-bg-white-0 px-4 py-3 shadow-regular-md"
    >
      <Checkbox label={null} ariaLabel={s.clear} checked onChange={onClear} />
      <p role="status" className="min-w-0 flex-1 basis-48 truncate text-label-sm text-text-strong-950">
        {summary}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" icon={faLink} disabled={!single} onClick={() => single && onCopy(single)}>
          {s.copy}
        </Button>
        <Button size="sm" disabled={!single || single.isSiteFile || pending} onClick={() => single && onReplace(single)}>
          {s.replace}
        </Button>
        <Button variant="dangerStroke" size="sm" icon={faTrashCan} disabled={pending} onClick={onDelete}>
          {s.delete}
        </Button>
      </div>
      {hasSiteFile ? <p className="basis-full text-paragraph-xs text-text-sub-600">{s.siteFileNote}</p> : null}
    </section>
  );
}
