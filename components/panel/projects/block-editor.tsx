"use client";

import { useId, useState, type ReactNode } from "react";
import { faArrowDown, faArrowUp, faChevronDown, faPlus } from "@fortawesome/free-solid-svg-icons";
import { faImage, faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { SelectField, TextAreaField, TextField } from "@/components/panel/ui/form";
import { Icon } from "@/components/panel/ui/icon";
import { CONTENT_LOCALES, LocaleColumns, localeCompleteness } from "@/components/panel/ui/localized";
import { Menu, type MenuItem } from "@/components/panel/ui/overlay";
import {
  ENUM_VALUES,
  FIXED_LENGTH_KEYS,
  IMAGE_KEY,
  appendBlank,
  blankLike,
  blockItemCount,
  isEditableKey,
  isLanguageNeutral,
  isLocalized,
  isLocalizedText,
  isLongText,
  isPlainObject,
  itemImage,
  itemSubtitle,
  itemTitle,
  moveItem,
  pairItems,
  previewText,
  removeItem,
  replaceItem,
  textPairs,
  withField,
  withImage,
} from "@/lib/cms/block-editor";
import { isClipRecord, soleClip } from "@/lib/cms/clip-editor";
import { fill } from "@/lib/cms/i18n";
import { BLOCK_EDITOR, ENUM_LABELS, fieldName, itemName, kindName } from "@/lib/cms/i18n/blocks";
import type { Localized } from "@/lib/cms/schema";
import { ClipEditor } from "./clip-editor";
import { ImageField } from "./image-field";
import type { MediaOption } from "./types";

type Plain = Record<string, unknown>;
export type EditableBlock = { kind: string } & Plain;
type Pair = { en: unknown; tr: unknown };

const TEXT_ROWS = 2;
/** Longest preview in a collapsed block. */
const PREVIEW_MAX = 60;
const THUMB_SIZE = 32;

interface Shared {
  /** The block's kind, for the names of its list items. */
  kind: string;
  media: MediaOption[];
}

export interface BlockListProps {
  blocks: EditableBlock[];
  media: MediaOption[];
  onChange: (blocks: EditableBlock[]) => void;
}

/**
 * The section's content blocks. Each block is a card; its list items (cards, columns, personas…)
 * are rows named by their own title that open one at a time.
 */
export function BlockList({ blocks, media, onChange }: BlockListProps) {
  const { lang } = usePanel();
  const w = BLOCK_EDITOR[lang];
  if (blocks.length === 0) return null;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="block-list-heading">
      <h3 id="block-list-heading" className="rounded-8 bg-bg-weak-50 px-5 py-1.5 text-subheading-xs text-text-soft-400 uppercase">
        {w.heading}
      </h3>
      <p className="px-1 text-paragraph-xs text-text-sub-600">{w.intro}</p>
      {blocks.map((block, index) => (
        <BlockCard
          key={`${block.kind}-${index}`}
          block={block}
          index={index}
          startOpen={blocks.length === 1}
          media={media}
          onChange={(next) => onChange(replaceItem(blocks, index, next))}
        />
      ))}
    </section>
  );
}

interface BlockCardProps {
  block: EditableBlock;
  index: number;
  startOpen: boolean;
  media: MediaOption[];
  onChange: (block: EditableBlock) => void;
}

function BlockCard({ block, index, startOpen, media, onChange }: BlockCardProps) {
  const { lang } = usePanel();
  const w = BLOCK_EDITOR[lang];
  const [isOpen, setIsOpen] = useState(startOpen);
  const count = blockItemCount(block);
  const bodyId = `block-${index}-body`;
  const summary = [count === null ? null : fill(w.itemCount, { count }), clip(previewText(block, lang))].filter(Boolean).join(" · ");

  return (
    <div className="rounded-12 border border-stroke-soft-200">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-3 rounded-12 px-4 py-3 text-left transition-ui hover:bg-bg-weak-50"
      >
        <span className="font-mono text-paragraph-xs text-text-soft-400 tabular-nums" aria-hidden>
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-label-sm text-text-strong-950">{Array.isArray(block.items) && soleClip(block.items) ? w.clip : kindName(block.kind)[lang]}</span>
          {summary ? <span className="block truncate text-paragraph-xs text-text-sub-600">{summary}</span> : null}
        </span>
        <Icon icon={faChevronDown} size={16} className={cx("text-icon-sub-600 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>
      {isOpen ? (
        <div id={bodyId} className="flex flex-col gap-5 border-t border-stroke-soft-200 p-3 sm:p-4">
          <LocaleColumns complete={localeCompleteness(textPairs(block))} />
          <RecordFields record={block} kind={block.kind} media={media} onChange={(next) => onChange({ ...next, kind: block.kind })} />
        </div>
      ) : null}
    </div>
  );
}

/* ---------- one record (a block, a card, an image…) ---------- */

function RecordFields({ record, kind, media, onChange }: Shared & { record: Plain; onChange: (record: Plain) => void }) {
  const { lang } = usePanel();
  const w = BLOCK_EDITOR[lang];
  const isClip = isClipRecord(record);
  const isImage = "ratio" in record && !isClip;
  const fields = Object.entries(record).filter(([key, value]) => key !== IMAGE_KEY && !(isClip && key === "cues") && isEditableKey(key, value));

  return (
    <>
      {isClip ? <ClipEditor record={record} media={media} onChange={onChange} /> : null}
      {isImage ? (
        <ImageField
          name={w.image}
          showName
          framed
          src={typeof record.src === "string" ? record.src : undefined}
          media={media}
          emptyText={w.imageNone}
          onPick={(item) => onChange(withImage(record, item.url, item))}
          onRemove={() => onChange(withImage(record, undefined))}
        />
      ) : null}
      {fields.map(([key, value]) => (
        <ValueField key={key} name={key} value={value} kind={kind} media={media} onChange={(next) => onChange(withField(record, key, next))} />
      ))}
    </>
  );
}

/** One field written once for both languages (or a `{ en, tr }` pair). */
function ValueField({ name, value, kind, media, onChange }: Shared & { name: string; value: unknown; onChange: (value: unknown) => void }) {
  const { lang } = usePanel();

  if (isLocalizedText(value)) return <LocalizedRow label={fieldName(name)[lang]} value={value} long={isLongText(name, value.en, value.tr)} onChange={onChange} />;
  if (isLocalized(value)) return <PairValue name={name} en={value.en} tr={value.tr} kind={kind} media={media} onChange={(en, tr) => onChange({ en, tr })} />;
  if (typeof value === "string") {
    const choices = ENUM_VALUES[name];
    if (choices) return <EnumField name={name} value={value} choices={choices} onChange={onChange} />;
    return <TextField label={fieldName(name)[lang]} value={value} onChange={onChange} />;
  }
  if (Array.isArray(value)) return <SingleList name={name} list={value} kind={kind} media={media} onChange={onChange} />;
  if (isPlainObject(value)) {
    return (
      <SubGroup title={fieldName(name)[lang]}>
        <RecordFields record={value} kind={kind} media={media} onChange={onChange} />
      </SubGroup>
    );
  }
  return null;
}

/* ---------- values written separately in each language ---------- */

interface PairProps extends Shared {
  name: string;
  en: unknown;
  tr: unknown;
  onChange: (en: unknown, tr: unknown) => void;
}

function PairValue({ name, en, tr, kind, media, onChange }: PairProps) {
  const { lang } = usePanel();
  if (typeof en === "string" && typeof tr === "string") {
    return <LocalizedRow label={fieldName(name)[lang]} value={{ en, tr }} long={isLongText(name, en, tr)} onChange={(value) => onChange(value.en, value.tr)} />;
  }
  if (Array.isArray(en) && Array.isArray(tr)) return <PairList name={name} en={en} tr={tr} kind={kind} media={media} onChange={onChange} />;
  if (isPlainObject(en) && isPlainObject(tr)) {
    // An image (or anything else with its own `{ en, tr }` text) is the same in both lists: edit it once.
    if (isLanguageNeutral(en)) return <ValueField name={name} value={en} kind={kind} media={media} onChange={(value) => onChange(value, value)} />;
    return <PairFields en={en} tr={tr} kind={kind} media={media} onChange={onChange} />;
  }
  return null;
}

function PairFields({ en, tr, kind, media, onChange }: Shared & { en: Plain; tr: Plain; onChange: (en: Plain, tr: Plain) => void }) {
  const keys = [...new Set([...Object.keys(en), ...Object.keys(tr)])];
  return (
    <>
      {keys.map((key) => {
        const enValue = en[key];
        const trValue = tr[key];
        if (key === IMAGE_KEY || !isEditableKey(key, enValue ?? trValue)) return null;
        const choices = ENUM_VALUES[key];
        if (choices) {
          return (
            <EnumField
              key={key}
              name={key}
              value={String(enValue ?? trValue ?? "")}
              choices={choices}
              onChange={(value) => onChange(withField(en, key, value), withField(tr, key, value))}
            />
          );
        }
        return (
          <PairValue
            key={key}
            name={key}
            en={enValue ?? blankLike(trValue)}
            tr={trValue ?? blankLike(enValue)}
            kind={kind}
            media={media}
            onChange={(nextEn, nextTr) => onChange(withField(en, key, nextEn), withField(tr, key, nextTr))}
          />
        );
      })}
    </>
  );
}

/** A list kept in both languages (`{ en: [...], tr: [...] }`): items are added, moved and deleted in both at once. */
function PairList({ name, en, tr, kind, media, onChange }: Omit<PairProps, "en" | "tr"> & { en: unknown[]; tr: unknown[] }) {
  const { lang } = usePanel();
  const pairs = pairItems(en, tr);
  const noun = itemName(name, kind);
  /** Rows of a table are lists themselves; their items are cells. */
  const innerName = name === "rows" ? "cells" : name;
  const commit = (next: Pair[]): void => onChange(next.map((pair) => pair.en), next.map((pair) => pair.tr));
  const add = (): void => onChange(appendBlank(pairs.map((pair) => pair.en)), appendBlank(pairs.map((pair) => pair.tr)));
  const isTextList = pairs.every((pair) => typeof pair.en === "string" && typeof pair.tr === "string");

  if (isTextList) {
    return (
      <EntryList noun={noun} heading={fieldName(name)[lang]} onAdd={add}>
        {pairs.map((pair, index) => (
          <LocalizedRow
            key={index}
            label={`${noun[lang]} ${index + 1}`}
            value={{ en: String(pair.en), tr: String(pair.tr) }}
            long={isLongText(name, String(pair.en), String(pair.tr))}
            onChange={(value) => commit(replaceItem(pairs, index, { en: value.en, tr: value.tr }))}
            action={<ItemMenu noun={noun} index={index} count={pairs.length} onMove={(to) => commit(moveItem(pairs, index, to))} onRemove={() => commit(removeItem(pairs, index))} />}
          />
        ))}
      </EntryList>
    );
  }

  return (
    <RowList
      noun={noun}
      items={pairs}
      onAdd={add}
      onMove={(index, to) => commit(moveItem(pairs, index, to))}
      onRemove={(index) => commit(removeItem(pairs, index))}
      renderItem={(pair, index) => (
        <PairValue name={innerName} en={pair.en} tr={pair.tr} kind={NESTED} media={media} onChange={(nextEn, nextTr) => commit(replaceItem(pairs, index, { en: nextEn, tr: nextTr }))} />
      )}
    />
  );
}

/**
 * The kind passed to the fields of a list item. A block names its own items after its kind ("Sütun" in
 * a columns block); a list inside one of those items (a column's entries) uses its own name ("Öğe").
 */
const NESTED = "";

interface ListRules {
  /** The shape of a new item while the list is empty (an empty list cannot show one). */
  template?: unknown;
  /** Most items the list may hold: "Ekle" disappears at the limit. */
  max?: number;
  /** Items can be edited, but not added, moved or removed. */
  fixed?: boolean;
}

/** A list that is the same in both languages (images, bento cells, colours…); its items carry their own `{ en, tr }` text. */
function SingleList({ name, list, kind, media, onChange, template, max, fixed = FIXED_LENGTH_KEYS.has(name) }: Shared & ListRules & { name: string; list: unknown[]; onChange: (list: unknown[]) => void }) {
  const { lang } = usePanel();
  const noun = itemName(name, kind);
  const canAdd = !fixed && (max === undefined || list.length < max);
  const add = (): void => onChange(list.length === 0 && template !== undefined ? [blankLike(template)] : appendBlank(list));
  // a clip with steps is the block's only item: its fields are shown at once, and nothing can be put beside it
  const clipItem = soleClip(list);
  if (clipItem) return <RecordFields record={clipItem} kind={NESTED} media={media} onChange={(next) => onChange([next])} />;

  const isTextList = list.length > 0 ? list.every((item) => typeof item === "string") : template === undefined || typeof template === "string";

  if (isTextList) {
    return (
      <EntryList noun={noun} heading={fieldName(name)[lang]} onAdd={canAdd ? add : undefined}>
        {list.map((item, index) => (
          <div key={index} className="flex items-end gap-2">
            <TextField label={`${noun[lang]} ${index + 1}`} value={String(item)} onChange={(next) => onChange(replaceItem(list, index, next))} fieldClassName="flex-1" />
            {fixed ? null : (
              <ItemMenu noun={noun} index={index} count={list.length} onMove={(to) => onChange(moveItem(list, index, to))} onRemove={() => onChange(removeItem(list, index))} />
            )}
          </div>
        ))}
      </EntryList>
    );
  }

  return (
    <RowList
      noun={noun}
      items={list}
      onAdd={canAdd ? add : undefined}
      onMove={fixed ? undefined : (index, to) => onChange(moveItem(list, index, to))}
      onRemove={fixed ? undefined : (index) => onChange(removeItem(list, index))}
      renderItem={(item, index) =>
        isPlainObject(item) ? <RecordFields record={item} kind={NESTED} media={media} onChange={(next) => onChange(replaceItem(list, index, next))} /> : null
      }
    />
  );
}

export interface DataFieldProps extends ListRules {
  /** The field's key: it names the field ("stats" → "Rakamlar") and the items of a list. */
  name: string;
  value: unknown;
  /** Images the fields inside may pick from; none by default. */
  media?: MediaOption[];
  onChange: (value: unknown) => void;
}

/**
 * Any piece of structured content outside a section's blocks (the stats of a project, the diagram
 * beside a section, the awards on the home page), edited the same way as a block: copy in both
 * languages, images and list items change, layout values stay as they are.
 */
export function DataField({ name, value, media = [], onChange, template, max, fixed }: DataFieldProps) {
  if (Array.isArray(value)) return <SingleList name={name} list={value} kind={name} media={media} onChange={onChange} template={template} max={max} fixed={fixed} />;
  return <ValueField name={name} value={value} kind={name} media={media} onChange={onChange} />;
}

/** The fields of one record (a diagram, an education entry) without a group heading around them. */
export function DataFields({ record, name, media = [], onChange }: { record: Record<string, unknown>; name: string; media?: MediaOption[]; onChange: (record: Record<string, unknown>) => void }) {
  return <RecordFields record={record} kind={name} media={media} onChange={onChange} />;
}

/* ---------- lists ---------- */

interface RowListProps<T> {
  noun: Localized;
  items: T[];
  /** Left out when no item may be added (a fixed list, or one at its limit). */
  onAdd?: () => void;
  /** Left out, with `onRemove`, for a list whose items stay where they are. */
  onMove?: (index: number, to: number) => void;
  onRemove?: (index: number) => void;
  renderItem: (item: T, index: number) => ReactNode;
}

/** Items that hold several fields: one row each, named by the item's own title, opened one at a time. */
function RowList<T>({ noun, items, onAdd, onMove, onRemove, renderItem }: RowListProps<T>) {
  const { lang } = usePanel();
  const w = BLOCK_EDITOR[lang];
  const listId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const move = (index: number, to: number): void => {
    onMove?.(index, to);
    if (openIndex === index) setOpenIndex(to);
    else if (openIndex === to) setOpenIndex(index);
  };
  const remove = (index: number): void => {
    onRemove?.(index);
    setOpenIndex(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <ul className={cx("divide-y divide-stroke-soft-200 rounded-12 border border-stroke-soft-200", items.length === 0 && "hidden")}>
        {items.map((item, index) => {
          const isOpen = openIndex === index;
          const bodyId = `${listId}-${index}`;
          const title = itemTitle(item, lang);
          const subtitle = itemSubtitle(item, lang);
          const image = itemImage(item);
          return (
            <li key={index}>
              <div className="flex items-center gap-1 pr-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left sm:pl-4"
                >
                  <span className="font-mono text-paragraph-xs text-text-soft-400 tabular-nums" aria-hidden>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {image !== undefined ? (
                    <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-6 bg-bg-weak-50 text-icon-soft-400">
                      {image ? <img src={image} alt="" width={THUMB_SIZE} height={THUMB_SIZE} loading="lazy" decoding="async" className="size-full object-cover" /> : <Icon icon={faImage} size={16} />}
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className={cx("block truncate text-label-sm", title ? "text-text-strong-950" : "text-text-soft-400")}>
                      <span className="sr-only">{`${noun[lang]} ${index + 1}: `}</span>
                      {title || w.untitled}
                    </span>
                    {subtitle ? <span className="block truncate text-paragraph-xs text-text-sub-600">{subtitle}</span> : null}
                  </span>
                  <Icon icon={faChevronDown} size={16} className={cx("shrink-0 text-icon-sub-600 transition-transform duration-200", isOpen && "rotate-180")} />
                </button>
                {onMove && onRemove ? <ItemMenu noun={noun} index={index} count={items.length} onMove={(to) => move(index, to)} onRemove={() => remove(index)} /> : null}
              </div>
              {isOpen ? (
                <div id={bodyId} className="flex flex-col gap-5 border-t border-stroke-soft-200 bg-bg-weak-50/50 p-3 sm:p-4">
                  {renderItem(item, index)}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {onAdd ? (
        <AddButton
          noun={noun}
          onClick={() => {
            onAdd();
            setOpenIndex(items.length);
          }}
        />
      ) : null}
    </div>
  );
}

/** Short entries (paragraphs, goals, list items): one line each, with its own menu. */
function EntryList({ noun, heading, onAdd, children }: { noun: Localized; heading: string; onAdd?: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={heading}>
      {children}
      {onAdd ? <AddButton noun={noun} onClick={onAdd} /> : null}
    </div>
  );
}

/* ---------- pieces ---------- */

function clip(text: string): string {
  return text.length > PREVIEW_MAX ? `${text.slice(0, PREVIEW_MAX - 1).trimEnd()}…` : text;
}

function AddButton({ noun, onClick }: { noun: Localized; onClick: () => void }) {
  const { lang } = usePanel();
  const name = lang === "en" ? noun.en.toLowerCase() : noun.tr;
  return (
    <Button size="sm" variant="ghost" icon={faPlus} className="self-start" onClick={onClick}>
      {fill(BLOCK_EDITOR[lang].add, { item: name })}
    </Button>
  );
}

function ItemMenu({ noun, index, count, onMove, onRemove }: { noun: Localized; index: number; count: number; onMove: (to: number) => void; onRemove: () => void }) {
  const { lang } = usePanel();
  const w = BLOCK_EDITOR[lang];
  const items: MenuItem[] = [
    { id: "up", label: w.moveUp, icon: faArrowUp, disabled: index === 0, onSelect: () => onMove(index - 1) },
    { id: "down", label: w.moveDown, icon: faArrowDown, disabled: index === count - 1, onSelect: () => onMove(index + 1) },
    { id: "remove", label: w.remove, icon: faTrashCan, tone: "danger", onSelect: onRemove },
  ];
  return <Menu label={fill(w.actions, { item: noun[lang], n: index + 1 })} items={items} />;
}

interface LocalizedRowProps {
  label: string;
  value: Localized;
  long: boolean;
  onChange: (value: Localized) => void;
  /** Shown at the end of the label line, e.g. the item's menu. */
  action?: ReactNode;
}

/** One piece of copy: its name once, then the Turkish and the English text side by side. */
function LocalizedRow({ label, value, long, onChange, action }: LocalizedRowProps) {
  const { t } = usePanel();
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <div className="flex min-h-5 items-center justify-between gap-2">
        <span id={labelId} className="text-label-sm text-text-strong-950">
          {label}
        </span>
        {action}
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-4">
        {CONTENT_LOCALES.map((locale) => {
          const shared = {
            label: `${label} (${t.langs[locale]})`,
            hideLabel: true,
            value: value[locale],
            lang: locale,
            onChange: (next: string) => onChange({ ...value, [locale]: next }),
          };
          return (
            <div key={locale} className="flex items-start gap-2">
              <span className="w-5 shrink-0 pt-2.5 font-mono text-paragraph-xs text-text-soft-400 uppercase md:hidden" aria-hidden>
                {locale}
              </span>
              <div className="min-w-0 flex-1">{long ? <TextAreaField rows={TEXT_ROWS} {...shared} /> : <TextField {...shared} />}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SubGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-stroke-soft-200 pt-4">
      <p className="text-subheading-xs text-text-soft-400 uppercase">{title}</p>
      {children}
    </div>
  );
}

function EnumField({ name, value, choices, onChange }: { name: string; value: string; choices: readonly string[]; onChange: (value: string) => void }) {
  const { lang } = usePanel();
  const labels = ENUM_LABELS[name] ?? {};
  return <SelectField label={fieldName(name)[lang]} value={value} onChange={onChange} options={choices.map((choice) => ({ value: choice, label: labels[choice]?.[lang] ?? choice }))} />;
}
