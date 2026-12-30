"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { Badge } from "@/components/panel/ui/display";
import { Checkbox } from "@/components/panel/ui/form";
import { fill } from "@/lib/cms/i18n";
import { MEDIA, type MediaStrings } from "@/lib/cms/i18n/media";
import { MediaThumb } from "./media-thumb";
import { TYPE_LABELS, type MediaItem } from "./model";

/** "PNG · Tovivu · kapak" */
export function metaLine(item: MediaItem, s: MediaStrings): string {
  const parts = [TYPE_LABELS[item.mime], item.projectTitle || s.card.siteWide, item.isCover ? s.card.cover : null];
  return parts.filter(Boolean).join(" · ");
}

interface MediaCardProps {
  item: MediaItem;
  selected: boolean;
  /** Something is selected: every card shows its checkbox, not only the hovered one. */
  selecting: boolean;
  onToggle: (id: string) => void;
}

function MediaCard({ item, selected, selecting, onToggle }: MediaCardProps) {
  const { lang } = usePanel();
  const s = MEDIA[lang];
  return (
    <li className="group relative flex min-w-0 flex-col gap-3">
      {/* Clicking the picture is a shortcut for the mouse; the checkbox is the control. */}
      <div
        onClick={() => onToggle(item.id)}
        className={cx(
          "relative aspect-[4/3] cursor-pointer overflow-hidden rounded-12 border bg-bg-weak-50 transition-ui",
          selected ? "border-primary-base shadow-[0_0_0_1px_var(--primary-base)]" : "border-stroke-soft-200 group-hover:border-stroke-sub-300",
        )}
      >
        <MediaThumb key={item.url} url={item.url} mime={item.mime} placeholderLabel={s.card.noPreview} />
        {item.isSiteFile ? <Badge className="absolute right-2.5 bottom-2.5 shadow-regular-xs">{s.card.siteFile}</Badge> : null}
      </div>
      <Checkbox
        label={null}
        ariaLabel={fill(s.card.select, { name: item.name })}
        checked={selected}
        onChange={() => onToggle(item.id)}
        className={cx(
          "absolute top-2.5 left-2.5 transition-ui focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
          selected || selecting ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="min-w-0">
        <p className="truncate text-label-sm text-text-strong-950" title={item.name}>
          {item.name}
        </p>
        <p className="truncate text-paragraph-xs text-text-sub-600">{metaLine(item, s)}</p>
      </div>
    </li>
  );
}

export interface MediaGridProps {
  items: readonly MediaItem[];
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

/** Thumbnails in four columns (two on tablets, one on phones). */
export function MediaGrid({ items, selected, onToggle }: MediaGridProps) {
  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <MediaCard key={item.id} item={item} selected={selected.has(item.id)} selecting={selected.size > 0} onToggle={onToggle} />
      ))}
    </ul>
  );
}
