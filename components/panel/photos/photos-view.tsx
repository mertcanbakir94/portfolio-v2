"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { faCamera, faCircleInfo, faUpload } from "@fortawesome/free-solid-svg-icons";
import { addPhotoAction, deletePhotoAction, updatePhotoAction } from "@/app/panel/(app)/photos/actions";
import { useUnsavedWarning, withoutErrors, type FieldErrors } from "@/components/panel/home/editing";
import { Dropzone, UploadQueue } from "@/components/panel/media/dropzone";
import { filesOf } from "@/components/panel/media/model";
import { useUploader, type UploadFailure } from "@/components/panel/media/use-uploader";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { Alert, EmptyState, TextLink } from "@/components/panel/ui/display";
import { ConfirmDialog } from "@/components/panel/ui/overlay";
import { useRunAction } from "@/components/panel/ui/toast";
import { fill } from "@/lib/cms/i18n";
import { PHOTOS_PAGE } from "@/lib/cms/i18n/photos";
import type { PhotoDetails } from "@/lib/cms/schema";
import { NO_GEAR } from "@/lib/photos";
import { readShot } from "./camera-info";
import { PhotoCard } from "./photo-card";
import { PhotoDialog } from "./photo-dialog";
import { detailsOf, isSameDetails, photoName, type PhotoItem } from "./photo-model";
import { shrinkPhoto } from "./shrink";

const EMPTY_DETAILS: PhotoDetails = { place: { tr: "", en: "" }, year: "", gear: NO_GEAR, hidden: false };
const PHOTO_PARAM = "photo";
const ACCEPT = "image/jpeg,image/png,image/webp";
/** What the browser is asked to open. What travels is far smaller (shrink.ts). */
const MAX_SOURCE_BYTES = 80 * 1024 * 1024;
/** Nine in each row fill a 2560px screen without a repeat. */
const ENOUGH_PHOTOS = 18;

/** Scale a photo down and add it, with what its file says about when and how it was taken. */
async function sendPhoto(file: File): Promise<UploadFailure | null> {
  if (file.size > MAX_SOURCE_BYTES) return "tooLarge";
  const [photo, shot] = await Promise.all([shrinkPhoto(file), readShot(file)]);
  if (!photo) return "unsupported";
  const form = new FormData();
  form.set("file", photo);
  form.set("shot", JSON.stringify(shot));
  try {
    const result = await addPhotoAction(form);
    return result.ok ? null : result.code;
  } catch {
    return "network";
  }
}

export interface PhotosViewProps {
  /** Newest first. */
  items: PhotoItem[];
  siteUrl: string;
  limits: { photos: number; place: number; gear: number; focal: number };
}

/** "Fotoğraflar": upload, describe, hide and delete the photographs of the home page. Each photo saves on its own. */
export function PhotosView({ items, siteUrl, limits }: PhotosViewProps) {
  const { t, lang } = usePanel();
  const s = PHOTOS_PAGE[lang];
  const { pending, run } = useRunAction();
  const input = useRef<HTMLInputElement>(null);
  const [openId, setOpenId] = useState<string | null>(useSearchParams()?.get(PHOTO_PARAM) ?? null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<string, PhotoDetails>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});

  const explain = useCallback(
    (failure: UploadFailure): string | undefined => {
      if (failure === "tooLarge" || failure === "unsupported") return s.failures[failure];
      return failure === "conflict" ? fill(s.failures.full, { limit: limits.photos }) : undefined;
    },
    [limits.photos, s],
  );
  const uploader = useUploader({ send: sendPhoto, explain });

  const isDirty = (item: PhotoItem): boolean => {
    const draft = drafts[item.photo.id];
    return draft !== undefined && !isSameDetails(draft, item.photo);
  };
  useUnsavedWarning(items.some(isDirty));

  const index = items.findIndex((item) => item.photo.id === openId);
  const opened = index < 0 ? undefined : items[index];
  const next = opened ? items[index + 1] : undefined;
  const deleting = items.find((item) => item.photo.id === deleteId)?.photo;

  const open = (id: string | null): void => {
    setOpenId(id);
    setErrors({});
  };

  const forget = (id: string): void => setDrafts(({ [id]: _dropped, ...rest }) => rest);

  const save = (after: string | null): void => {
    if (!opened || pending) return;
    const { photo } = opened;
    const draft = drafts[photo.id];
    if (!draft || !isDirty(opened)) return open(after);
    run(() => updatePhotoAction(photo.id, draft, photo.updatedAt), {
      success: s.editor.saved,
      onSuccess: () => {
        forget(photo.id);
        open(after);
      },
      onFailure: (failure) => setErrors(failure.fieldErrors ?? {}),
    });
  };

  const confirmDelete = (): void => {
    if (!deleting) return;
    run(() => deletePhotoAction(deleting.id), {
      success: s.remove.deleted,
      onSuccess: () => {
        forget(deleting.id);
        setDeleteId(null);
      },
      onFailure: () => setDeleteId(null),
    });
  };

  const browse = (): void => input.current?.click();

  return (
    <>
      <PageHeader
        icon={faCamera}
        title={s.title}
        description={s.description}
        actions={
          <>
            <ButtonLink href={siteUrl} external externalNote={t.chrome.opensInNewTab}>
              {t.actions.viewOnSite}
            </ButtonLink>
            <Button variant="primary" icon={faUpload} loading={uploader.busy} onClick={browse}>
              {s.upload}
            </Button>
          </>
        }
      />
      <PageBody className="flex flex-col gap-6">
        <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(event) => uploader.upload(filesOf(event), "")} />
        <Dropzone title={s.dropzone.title} hint={s.dropzone.hint} targetNote={s.dropzone.note} busy={uploader.busy} onBrowse={browse} onFiles={(files) => uploader.upload(files, "")} />
        <UploadQueue entries={uploader.entries} busy={uploader.busy} onClear={uploader.clear} />
        <Alert icon={faCircleInfo} action={<TextLink href="/home?section=photos">{s.copyLink}</TextLink>}>
          {s.copyNote}
        </Alert>

        {items.length === 0 ? (
          <EmptyState icon={faCamera} title={s.empty.title} text={s.empty.text} />
        ) : (
          <section aria-label={s.list} className="flex flex-col gap-4">
            <p role="status" className="text-paragraph-sm text-text-sub-600 tabular-nums">
              {fill(s.count, { count: items.length })}
              {items.length < ENOUGH_PHOTOS ? ` · ${fill(s.fewHint, { enough: ENOUGH_PHOTOS })}` : null}
            </p>
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {items.map((item) => (
                <PhotoCard key={item.photo.id} item={item} isDirty={isDirty(item)} onOpen={() => open(item.photo.id)} />
              ))}
            </ul>
          </section>
        )}
      </PageBody>

      <PhotoDialog
        photo={opened?.photo}
        position={{ n: index + 1, total: items.length }}
        values={opened ? (drafts[opened.photo.id] ?? detailsOf(opened.photo)) : EMPTY_DETAILS}
        errors={errors}
        limits={limits}
        isDirty={opened !== undefined && isDirty(opened)}
        pending={pending}
        onChange={(values, path) => {
          if (!opened) return;
          setDrafts((current) => ({ ...current, [opened.photo.id]: values }));
          setErrors((current) => withoutErrors(current, path));
        }}
        onClose={() => open(null)}
        onDiscard={() => {
          if (opened) forget(opened.photo.id);
          open(null);
        }}
        onSave={() => save(null)}
        onSaveNext={next ? () => save(next.photo.id) : undefined}
        onDelete={() => {
          setDeleteId(openId);
          open(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== undefined}
        title={s.remove.title}
        text={fill(s.remove.text, { name: (deleting && photoName(deleting, lang)) || s.card.untitled })}
        confirmLabel={s.remove.button}
        cancelLabel={t.actions.cancel}
        closeLabel={t.actions.close}
        loading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
