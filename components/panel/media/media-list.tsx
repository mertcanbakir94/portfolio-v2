"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { Badge } from "@/components/panel/ui/display";
import { Checkbox } from "@/components/panel/ui/form";
import { formatBytes, formatDay } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import { MediaThumb } from "./media-thumb";
import { TYPE_LABELS, dimensionsOf, type MediaItem } from "./model";

const HEAD_CELL = "px-3 py-3 text-subheading-xs font-medium whitespace-nowrap text-text-soft-400 uppercase";
const CELL = "px-3 py-2.5 text-paragraph-sm whitespace-nowrap text-text-sub-600";

export interface MediaListProps {
  items: readonly MediaItem[];
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
  /** Select every listed file, or clear the selection when all are selected. */
  onToggleAll: () => void;
}

/** The same files as a table: name, type, size, dimensions, project, date. Scrolls sideways on narrow screens. */
export function MediaList({ items, selected, onToggle, onToggleAll }: MediaListProps) {
  const { lang } = usePanel();
  const s = MEDIA[lang];
  const allSelected = items.length > 0 && items.every((item) => selected.has(item.id));

  return (
    <div className="relative overflow-x-auto rounded-16 border border-stroke-soft-200 bg-bg-white-0 shadow-regular-xs">
      <table className="w-full min-w-190 border-collapse text-left">
        <caption className="sr-only">{s.table.caption}</caption>
        <thead>
          <tr className="border-b border-stroke-soft-200">
            <th scope="col" className="w-12 py-3 pr-1 pl-4">
              <Checkbox label={null} ariaLabel={s.table.selectAll} checked={allSelected} onChange={onToggleAll} />
            </th>
            {[s.table.name, s.table.type, s.table.size, s.table.dimensions, s.table.project, s.table.date].map((heading) => (
              <th key={heading} scope="col" className={HEAD_CELL}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const isSelected = selected.has(item.id);
            const dimensions = dimensionsOf(item);
            return (
              <tr key={item.id} className={cx("border-b border-stroke-soft-200 transition-ui last:border-b-0", isSelected ? "bg-primary-alpha-10" : "hover:bg-bg-weak-50")}>
                <td className="py-2.5 pr-1 pl-4">
                  <Checkbox label={null} ariaLabel={fill(s.card.select, { name: item.name })} checked={isSelected} onChange={() => onToggle(item.id)} />
                </td>
                <th scope="row" className="max-w-80 px-3 py-2.5 font-normal">
                  <div className="flex items-center gap-3">
                    <span className="block size-10 shrink-0 overflow-hidden rounded-8 border border-stroke-soft-200 bg-bg-weak-50">
                      <MediaThumb key={item.url} url={item.url} mime={item.mime} placeholderLabel={s.card.noPreview} iconSize={16} />
                    </span>
                    <span className="min-w-0 truncate text-label-sm text-text-strong-950" title={item.name}>
                      {item.name}
                    </span>
                    {item.isSiteFile ? <Badge>{s.card.siteFile}</Badge> : null}
                  </div>
                </th>
                <td className={CELL}>{TYPE_LABELS[item.mime]}</td>
                <td className={cx(CELL, "tabular-nums")}>{formatBytes(item.size, lang)}</td>
                <td className={cx(CELL, "tabular-nums")}>
                  {dimensions ?? (
                    <>
                      <span aria-hidden>—</span>
                      <span className="sr-only">{s.table.unknown}</span>
                    </>
                  )}
                </td>
                <td className={CELL}>
                  {item.projectTitle || s.card.siteWide}
                  {item.isCover ? ` · ${s.card.cover}` : null}
                </td>
                <td className={CELL}>
                  <time dateTime={item.createdAt}>{formatDay(item.createdAt, lang)}</time>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
