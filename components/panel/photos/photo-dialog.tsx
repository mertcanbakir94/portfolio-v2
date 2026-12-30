"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { localizedErrors, type FieldErrors } from "@/components/panel/home/editing";
import { MediaThumb } from "@/components/panel/media/media-thumb";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { Switch, TextField } from "@/components/panel/ui/form";
import { LocaleColumns, LocalizedText } from "@/components/panel/ui/localized";
import { Dialog } from "@/components/panel/ui/overlay";
import { fill } from "@/lib/cms/i18n";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { PHOTOS_PAGE, PHOTO_FIELD_LABELS } from "@/lib/cms/i18n/photos";
import type { CmsLocale, PhotoDetails, PhotoGear, PhotoRecord } from "@/lib/cms/schema";
import { sizedImageUrl } from "@/lib/image-sizes";

const FORM_ID = "photo-form";
const PREVIEW_WIDTH = 1200;
const YEAR_LENGTH = 4;

/** An untouched photo is not "complete" in both languages: nothing is written in either. */
function isWritten({ place }: PhotoDetails, locale: CmsLocale): boolean {
  return place[locale].trim() !== "";
}

interface PhotoFormProps {
  photo: PhotoRecord;
  values: PhotoDetails;
  errors: FieldErrors;
  limits: { place: number; gear: number; focal: number };
  /** `path` names the field that changed, so its error message can be cleared. */
  onChange: (values: PhotoDetails, path: string) => void;
  onSubmit: () => void;
}

/** Rendered with the photo's id as its key: the next photo starts at the top, with the cursor in its first field. */
function PhotoForm({ photo, values, errors, limits, onChange, onSubmit }: PhotoFormProps) {
  const { t, lang } = usePanel();
  const s = PHOTOS_PAGE[lang];
  const ref = useRef<HTMLFormElement>(null);
  const messageFor = (key: string | undefined): string | undefined => fieldMessage(t, key);

  useEffect(() => ref.current?.querySelector("input")?.focus(), []);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit();
  };

  const gearField = (field: keyof PhotoGear, maxLength: number) => (
    <TextField
      key={field}
      label={s.gear[field]}
      maxLength={maxLength}
      autoComplete="off"
      value={values.gear[field]}
      onChange={(value) => onChange({ ...values, gear: { ...values.gear, [field]: value } }, `gear.${field}`)}
      error={messageFor(errors[`gear.${field}`])}
    />
  );

  return (
    <form ref={ref} id={FORM_ID} noValidate onSubmit={submit} className="flex flex-col gap-5" data-save-shortcut>
      <div className="h-[min(30dvh,20rem)] overflow-hidden rounded-12 bg-bg-weak-50">
        <MediaThumb url={sizedImageUrl(photo.src, PREVIEW_WIDTH)} mime="image/jpeg" placeholderLabel={s.card.noPreview} />
      </div>
      <LocaleColumns complete={{ tr: isWritten(values, "tr"), en: isWritten(values, "en") }} />
      <LocalizedText
        label={PHOTO_FIELD_LABELS.place}
        limit={limits.place}
        value={values.place}
        onChange={(place) => onChange({ ...values, place }, "place")}
        errors={localizedErrors(errors, "place", messageFor)}
      />
      <TextField
        label={s.editor.year}
        hint={s.editor.yearHint}
        inputMode="numeric"
        maxLength={YEAR_LENGTH}
        autoComplete="off"
        value={values.year}
        onChange={(year) => onChange({ ...values, year }, "year")}
        error={messageFor(errors.year)}
      />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-label-sm text-text-strong-950">{s.gear.title}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {gearField("camera", limits.gear)}
          {gearField("lens", limits.gear)}
        </div>
        {gearField("focalLength", limits.focal)}
        <p className="text-paragraph-xs text-text-sub-600">{s.gear.hint}</p>
      </fieldset>
      <div className="flex flex-col gap-1">
        <Switch label={s.editor.show} checked={!values.hidden} onChange={(isShown) => onChange({ ...values, hidden: !isShown }, "hidden")} />
        <p className="text-paragraph-xs text-text-sub-600">{s.editor.showHint}</p>
      </div>
    </form>
  );
}

export interface PhotoDialogProps extends Omit<PhotoFormProps, "photo" | "onSubmit"> {
  /** The photo being edited, or undefined while the dialog is closed. */
  photo: PhotoRecord | undefined;
  /** Its place in the list, from 1, and how many there are. */
  position: { n: number; total: number };
  isDirty: boolean;
  pending: boolean;
  /** Closing keeps what was typed; "Vazgeç" (`onDiscard`) does not. */
  onClose: () => void;
  onDiscard: () => void;
  onSave: () => void;
  /** Missing on the last photo. */
  onSaveNext?: () => void;
  onDelete: () => void;
}

export function PhotoDialog({ photo, position, isDirty, pending, onClose, onDiscard, onSave, onSaveNext, onDelete, ...form }: PhotoDialogProps) {
  const { t, lang } = usePanel();
  const s = PHOTOS_PAGE[lang];
  return (
    <Dialog
      open={photo !== undefined}
      onClose={onClose}
      title={s.editor.title}
      description={fill(s.editor.position, position)}
      closeLabel={t.actions.close}
      size="lg"
      footer={
        <>
          <Button variant="dangerGhost" icon={faTrashCan} disabled={pending} onClick={onDelete} className="mr-auto">
            {s.remove.button}
          </Button>
          <Button disabled={pending} onClick={onDiscard}>
            {t.actions.cancel}
          </Button>
          {onSaveNext ? (
            <Button disabled={pending} onClick={onSaveNext}>
              {s.editor.saveNext}
            </Button>
          ) : null}
          <Button type="submit" form={FORM_ID} variant="primary" loading={pending} disabled={!isDirty}>
            {t.actions.save}
          </Button>
        </>
      }
    >
      {photo ? <PhotoForm key={photo.id} photo={photo} onSubmit={onSave} {...form} /> : null}
    </Dialog>
  );
}
