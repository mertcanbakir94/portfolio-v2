"use client";

import { useId, useRef, type ReactNode } from "react";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { faChartSimple, faPlus } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, IconButton } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Card, CardHeader } from "@/components/panel/ui/display";
import { TextField } from "@/components/panel/ui/form";
import { SortableItem, SortableList } from "@/components/panel/ui/sortable";
import { fill } from "@/lib/cms/i18n";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { HOME, HOME_FIELD_LABELS } from "@/lib/cms/i18n/home";
import type { StatRecord } from "@/lib/cms/schema";
import { orderByIds, type FieldErrors } from "./editing";
import { EMPTY_TEXT, newRowId } from "./home-model";

/** Handle · value · label TR · label EN · delete. On narrow screens the fields stack between handle and delete. */
const ROW_GRID = "grid grid-cols-[28px_minmax(0,1fr)_36px] items-start gap-x-3 gap-y-2 md:grid-cols-[28px_96px_minmax(0,1fr)_minmax(0,1fr)_36px]";
/** From md up the column headers name the fields, so each field's own label is kept for screen readers only. */
const LABEL_IN_HEADER = "md:[&>label]:sr-only";

export interface StatsCardProps {
  stats: StatRecord[];
  /** Most rows the hero shows. */
  limit: number;
  errors: FieldErrors;
  onChange: (stats: StatRecord[]) => void;
}

interface StatRowProps {
  stat: StatRecord;
  index: number;
  errors: FieldErrors;
  handle: ReactNode;
  onChange: (stat: StatRecord) => void;
  onRemove: () => void;
}

function StatRow({ stat, index, errors, handle, onChange, onRemove }: StatRowProps) {
  const { t, lang } = usePanel();
  const s = HOME[lang].stats;
  const errorId = useId();
  const path = `stats.${index}`;
  const keys = { value: errors[`${path}.value`], tr: errors[`${path}.label.tr`], en: errors[`${path}.label.en`] };
  const messages = [...new Set(Object.values(keys).flatMap((key) => fieldMessage(t, key) ?? []))];
  const invalid = (key: string | undefined): { "aria-invalid"?: true; "aria-describedby"?: string } => (key ? { "aria-invalid": true, "aria-describedby": errorId } : {});
  const rowName = fill(s.row, { n: index + 1 });

  return (
    <>
      <span className="mt-8 md:mt-1.5">{handle}</span>
      <TextField
        label={s.value}
        aria-label={`${s.value}, ${rowName}`}
        value={stat.value}
        onChange={(value) => onChange({ ...stat, value })}
        autoComplete="off"
        fieldClassName={LABEL_IN_HEADER}
        {...invalid(keys.value)}
      />
      {(["tr", "en"] as const).map((locale) => (
        <TextField
          key={locale}
          label={HOME_FIELD_LABELS.statLabel[locale]}
          aria-label={`${HOME_FIELD_LABELS.statLabel[locale]}, ${rowName}`}
          lang={locale}
          value={stat.label[locale]}
          onChange={(value) => onChange({ ...stat, label: { ...stat.label, [locale]: value } })}
          fieldClassName={cx("col-start-2 md:col-start-auto", LABEL_IN_HEADER)}
          {...invalid(keys[locale])}
        />
      ))}
      <IconButton icon={faTrashCan} label={fill(s.remove, { n: index + 1 })} onClick={onRemove} className="col-start-3 row-start-1 mt-7 md:col-start-auto md:row-start-auto md:mt-0.5" />
      {messages.length > 0 ? (
        <p id={errorId} role="alert" className="col-start-2 text-paragraph-xs text-error-text md:col-span-3">
          {messages.join(" ")}
        </p>
      ) : null}
    </>
  );
}

/** "Sayılar": the counters in the approach section ("Nasıl çalışırım"). Rows are reordered by dragging; values follow statSchema ("7+", "~30%"). */
export function StatsCard({ stats, limit, errors, onChange }: StatsCardProps) {
  const { lang } = usePanel();
  const s = HOME[lang].stats;
  const listRef = useRef<HTMLDivElement>(null);
  const ids = stats.map((stat) => stat.id);

  const remove = (id: string): void => {
    listRef.current?.focus(); // the row's own button is about to go; keep focus inside the card
    onChange(stats.filter((stat) => stat.id !== id));
  };

  return (
    <Card>
      <CardHeader icon={faChartSimple} title={s.title} />
      <div className="flex flex-col gap-4 p-4">
        <p className="text-paragraph-sm text-text-sub-600">{s.description}</p>
        <div ref={listRef} tabIndex={-1} className="flex flex-col gap-1.5 rounded-8">
          {stats.length === 0 ? <p className="text-paragraph-sm text-text-sub-600">{s.empty}</p> : null}
          {stats.length > 0 ? (
            <div aria-hidden className={cx(ROW_GRID, "hidden text-label-sm text-text-strong-950 md:grid")}>
              <span />
              <span>{s.value}</span>
              <span>{HOME_FIELD_LABELS.statLabel.tr}</span>
              <span>{HOME_FIELD_LABELS.statLabel.en}</span>
            </div>
          ) : null}
          <SortableList ids={ids} onReorder={(next) => onChange(orderByIds(stats, next))}>
            <ol className="flex flex-col gap-3">
              {stats.map((stat, index) => (
                <SortableItem key={stat.id} id={stat.id} as="li" handleLabel={fill(s.drag, { n: index + 1 })} className={cx(ROW_GRID, "rounded-10 bg-bg-white-0")}>
                  {(handle) => (
                    <StatRow
                      stat={stat}
                      index={index}
                      errors={errors}
                      handle={handle}
                      onChange={(next) => onChange(stats.map((entry) => (entry.id === next.id ? next : entry)))}
                      onRemove={() => remove(stat.id)}
                    />
                  )}
                </SortableItem>
              ))}
            </ol>
          </SortableList>
        </div>
        {stats.length < limit ? (
          <Button variant="stroke" size="sm" icon={faPlus} className="self-start" onClick={() => onChange([...stats, { id: newRowId("stat", ids), value: "", label: EMPTY_TEXT }])}>
            {s.add}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
