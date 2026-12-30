"use client";

import { useState } from "react";
import { faCopy, faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { IconButton } from "@/components/panel/ui/button";
import { Alert, Badge, Card } from "@/components/panel/ui/display";
import { SelectField, Switch } from "@/components/panel/ui/form";
import { LocaleColumns, LocalizedTags, LocalizedText, localeCompleteness } from "@/components/panel/ui/localized";
import { ConfirmDialog } from "@/components/panel/ui/overlay";
import { soleClip } from "@/lib/cms/clip-editor";
import { fill } from "@/lib/cms/i18n";
import { FIELD_HINTS, FIELD_LABELS, LIST_LABELS, PROJECTS } from "@/lib/cms/i18n/projects";
import {
  sectionName,
  setField,
  setListField,
  setTextField,
  withAsideImage,
  withoutAsideImage,
  withOverviewImage,
  withoutOverviewImage,
  type OverviewDraft,
} from "@/lib/cms/projects-editor";
import type { Localized, LocalizedList, SectionRecord } from "@/lib/cms/schema";
import { BlockList, DataFields } from "./block-editor";
import { ImageField } from "./image-field";
import { sectionNumber } from "./section-list";
import type { EditorOptions, FieldErrorLookup, MediaOption } from "./types";

const MAX_CHIPS = 40;
const DEFAULT_TONE = "";
const EMPTY_TEXT: Localized = { en: "", tr: "" };
const EMPTY_LIST: LocalizedList = { en: [], tr: [] };

export interface SectionFormProps {
  section: SectionRecord;
  index: number;
  /** Name of the section's type in both languages ("Öne çıkan ekranlar" / "Key screens"). */
  typeTitle: Localized;
  options: Pick<EditorOptions, "limits" | "tones">;
  media: MediaOption[];
  /** Looks up errors by full path; this form asks for "sections.<index>.…". */
  errorAt: FieldErrorLookup;
  onChange: (section: SectionRecord) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /**
   * The project's overview, given only for the section the site shows as the overview band (the "role" section of a
   * "bands" project). Its heading and image then come from the overview, not from the section's own heading and aside.
   */
  overview?: OverviewDraft;
  onOverviewChange?: (overview: OverviewDraft) => void;
}

/** The selected section: its copy in both languages, then how it looks and the image beside it. */
export function SectionForm({ section, index, typeTitle, options, media, errorAt, onChange, onDuplicate, onDelete, overview, onOverviewChange }: SectionFormProps) {
  const { t, lang } = usePanel();
  const c = PROJECTS[lang].editor.case;
  const [isConfirming, setIsConfirming] = useState(false);
  const name = sectionName(section, lang, typeTitle);
  const aside = section.aside;
  const isOverview = overview !== undefined && onOverviewChange !== undefined;
  const overviewMedia = overview?.media;
  const diagram = section.asideDiagram;
  const isDiagram = typeof diagram === "object" && diagram !== null && !Array.isArray(diagram);
  // what the site prints when the heading or the tag is left empty: the name of the section's type
  const typeName = { tr: typeTitle.tr, en: typeTitle.en };
  const blockList = section.blocks?.length ? <BlockList blocks={section.blocks} media={media} onChange={(blocks) => onChange({ ...section, blocks })} /> : null;
  // a clip with steps fills its section: a side image would take its layout away, so none is offered beside it
  const onlyBlock = section.blocks?.length === 1 ? section.blocks[0] : undefined;
  const isClip = Array.isArray(onlyBlock?.items) && soleClip(onlyBlock.items) !== undefined;
  const hidesAside = isClip && !aside?.src;
  // a section made of one image or one clip: picking the file is the main step, so it comes before the optional copy
  const isImageFirst = isClip || section.blocks?.[0]?.kind === "image";
  const hasTitle = Boolean(section.title?.tr.trim() || section.title?.en.trim());
  const errorsFor = (field: string): { tr?: string; en?: string } => ({
    tr: errorAt(`sections.${index}.${field}.tr`),
    en: errorAt(`sections.${index}.${field}.en`),
  });

  return (
    <Card className="flex min-w-0 flex-col gap-5 p-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-stroke-soft-200 pb-4">
        <span className="font-mono text-paragraph-sm text-text-soft-400 tabular-nums" aria-hidden>
          {sectionNumber(index)}
        </span>
        <h2 className="min-w-0 truncate text-label-lg text-text-strong-950">{name}</h2>
        <Badge>{typeTitle[lang]}</Badge>
        <div className="ml-auto flex gap-1">
          <IconButton icon={faCopy} label={c.duplicate} onClick={onDuplicate} />
          <IconButton icon={faTrashCan} label={c.delete} onClick={() => setIsConfirming(true)} />
        </div>
      </header>

      {isImageFirst ? blockList : null}

      {isOverview ? (
        <>
          <Alert icon={faCircleInfo}>{c.overviewNote}</Alert>
          <LocaleColumns complete={localeCompleteness([overview.statement, overview.statementMuted, section.lead, overviewMedia?.alt])} />
          <LocalizedText
            label={FIELD_LABELS.overviewStatement}
            value={overview.statement}
            onChange={(statement) => onOverviewChange({ ...overview, statement })}
            errors={{ tr: errorAt("overview.statement.tr"), en: errorAt("overview.statement.en") }}
          />
          <LocalizedText
            label={FIELD_LABELS.overviewStatementMuted}
            value={overview.statementMuted ?? EMPTY_TEXT}
            onChange={(statementMuted) => onOverviewChange({ ...overview, statementMuted })}
            hint={FIELD_HINTS.sectionTitleMuted}
            errors={{ tr: errorAt("overview.statementMuted.tr"), en: errorAt("overview.statementMuted.en") }}
          />
        </>
      ) : (
        <>
          <LocaleColumns complete={localeCompleteness([section.tag, section.title, section.titleMuted, section.lead, aside?.alt])} />
          <LocalizedText
            label={FIELD_LABELS.sectionTag}
            value={section.tag ?? EMPTY_TEXT}
            onChange={(value) => onChange(setTextField(section, "tag", value))}
            errors={errorsFor("tag")}
            placeholder={hasTitle ? typeName : undefined}
          />
          <LocalizedText
            label={FIELD_LABELS.sectionTitle}
            value={section.title ?? EMPTY_TEXT}
            onChange={(value) => onChange(setTextField(section, "title", value))}
            errors={errorsFor("title")}
            placeholder={typeName}
          />
          <LocalizedText
            label={FIELD_LABELS.sectionTitleMuted}
            value={section.titleMuted ?? EMPTY_TEXT}
            onChange={(value) => onChange(setTextField(section, "titleMuted", value))}
            hint={FIELD_HINTS.sectionTitleMuted}
            errors={errorsFor("titleMuted")}
          />
        </>
      )}
      <LocalizedText
        label={FIELD_LABELS.sectionLead}
        value={section.lead ?? EMPTY_TEXT}
        onChange={(value) => onChange(setTextField(section, "lead", value))}
        errors={errorsFor("lead")}
        limit={options.limits.sectionLead}
        multiline
        rows={6}
      />
      {/* the overview band shows its chips from the list block below, never this field */}
      {isOverview && !section.chips ? null : (
        <LocalizedTags
          label={FIELD_LABELS.chips}
          value={section.chips ?? EMPTY_LIST}
          onChange={(value) => onChange(setListField(section, "chips", value))}
          addLabel={LIST_LABELS.chips.add}
          removeLabel={LIST_LABELS.chips.remove}
          max={MAX_CHIPS}
        />
      )}
      {/* the overview band leaves the section's note out */}
      {isOverview ? null : (
        <LocalizedText
          label={FIELD_LABELS.sectionNote}
          value={section.note ?? EMPTY_TEXT}
          onChange={(value) => onChange(setTextField(section, "note", value))}
          hint={FIELD_HINTS.sectionNote}
          errors={errorsFor("note")}
          multiline
          rows={2}
        />
      )}

      <h3 className="rounded-8 bg-bg-weak-50 px-5 py-1.5 text-subheading-xs text-text-soft-400 uppercase">{c.look}</h3>
      {isOverview ? (
        <>
          <Switch label={c.visible} checked={!section.hidden} onChange={(checked) => onChange(setField(section, "hidden", checked ? undefined : true))} className="min-h-10" />
          <ImageField
            name={c.overviewImage}
            showName
            framed
            src={overviewMedia?.src}
            media={media}
            emptyText={c.asideNone}
            onPick={(item) => onOverviewChange(withOverviewImage(overview, item))}
            onRemove={() => onOverviewChange(withoutOverviewImage(overview))}
          />
          {overviewMedia ? (
            <LocalizedText
              label={FIELD_LABELS.alt}
              value={overviewMedia.alt}
              onChange={(alt) => onOverviewChange({ ...overview, media: { ...overviewMedia, alt } })}
              hint={FIELD_HINTS.alt}
              errors={{ tr: errorAt("overview.media.alt.tr"), en: errorAt("overview.media.alt.en") }}
              limit={options.limits.altText}
              multiline
              rows={3}
            />
          ) : null}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <SelectField
              label={c.tone}
              value={section.tone ?? DEFAULT_TONE}
              onChange={(value) => onChange(setField(section, "tone", options.tones.find((tone) => tone === value)))}
              options={[{ value: DEFAULT_TONE, label: c.toneDefault }, ...options.tones.map((tone) => ({ value: tone, label: c.tones[tone] }))]}
            />
            {hidesAside ? null : (
              <SelectField
                label={c.asideSide}
                value={section.asideSide ?? "end"}
                onChange={(value) => onChange({ ...section, asideSide: value === "start" ? "start" : "end" })}
                options={[
                  { value: "end", label: c.sides.end },
                  { value: "start", label: c.sides.start },
                ]}
              />
            )}
            <Switch label={c.visible} checked={!section.hidden} onChange={(checked) => onChange(setField(section, "hidden", checked ? undefined : true))} className="min-h-10" />
          </div>

          {hidesAside ? null : (
            <ImageField
              name={c.aside}
              showName
              framed
              src={aside?.src}
              media={media}
              emptyText={c.asideNone}
              onPick={(item) => onChange(withAsideImage(section, item))}
              onRemove={() => onChange(withoutAsideImage(section))}
            />
          )}
          {aside ? (
            <LocalizedText
              label={FIELD_LABELS.alt}
              value={aside.alt}
              onChange={(alt) => onChange({ ...section, aside: { ...aside, alt } })}
              hint={FIELD_HINTS.alt}
              errors={errorsFor("aside.alt")}
              limit={options.limits.altText}
              multiline
              rows={3}
            />
          ) : null}
        </>
      )}

      {isDiagram ? (
        <section className="flex flex-col gap-3" aria-labelledby={`diagram-${index}`}>
          <h3 id={`diagram-${index}`} className="rounded-8 bg-bg-weak-50 px-5 py-1.5 text-subheading-xs text-text-soft-400 uppercase">
            {c.diagram}
          </h3>
          <p className="px-1 text-paragraph-xs text-text-sub-600">{c.diagramHint}</p>
          <div className="flex flex-col gap-5 rounded-12 border border-stroke-soft-200 p-3 sm:p-4">
            <DataFields record={diagram as Record<string, unknown>} name="asideDiagram" media={media} onChange={(next) => onChange({ ...section, asideDiagram: next })} />
          </div>
        </section>
      ) : null}

      {isImageFirst ? null : blockList}

      <ConfirmDialog
        open={isConfirming}
        title={c.deleteDialog.title}
        text={fill(c.deleteDialog.text, { name })}
        confirmLabel={c.deleteDialog.confirm}
        cancelLabel={t.actions.cancel}
        closeLabel={t.actions.close}
        onConfirm={() => {
          setIsConfirming(false);
          onDelete();
        }}
        onCancel={() => setIsConfirming(false)}
      />
    </Card>
  );
}
