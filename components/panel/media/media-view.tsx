"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { faImages, faMagnifyingGlass, faUpload } from "@fortawesome/free-solid-svg-icons";
import { deleteMediaAction, replaceMediaAction } from "@/app/panel/(app)/media/actions";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { EmptyState } from "@/components/panel/ui/display";
import { useRunAction, useToast } from "@/components/panel/ui/toast";
import { CLIP_MAX_BYTES, CLIP_MIME } from "@/lib/clip-limits";
import { fill } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import { DeleteDialog } from "./delete-dialog";
import { Dropzone, UploadQueue } from "./dropzone";
import { MediaFiltersBar } from "./media-filters";
import { MediaGrid } from "./media-grid";
import { MediaList } from "./media-list";
import { DEFAULT_FILTERS, filesOf, filterMedia, filtersToQuery, hasActiveFilters, type MediaFilters, type MediaItem, type ProjectOption } from "./model";
import { SelectionBar } from "./selection-bar";
import { compressClip, isVideoFile } from "./clip/compress-clip";
import { sendAnyFile, useUploader, type ReportStatus } from "./use-uploader";

export interface MediaViewProps {
  items: MediaItem[];
  projects: ProjectOption[];
  /** Filters read from the URL on the server. */
  initialFilters: MediaFilters;
  /** Upload limit in bytes and the accepted types, from the content schema. */
  maxBytes: number;
  accept: string;
}

/** Keep the filters in the address bar without a navigation, so a reload or a shared link shows the same list. */
function writeFiltersToUrl(filters: MediaFilters): void {
  window.history.replaceState(null, "", `${window.location.pathname}${filtersToQuery(filters)}`);
}

export function MediaView({ items, projects, initialFilters, maxBytes, accept }: MediaViewProps) {
  const { t, lang } = usePanel();
  const s = MEDIA[lang];
  const { toast } = useToast();
  const { pending, run } = useRunAction();
  const uploader = useUploader({ send: useCallback((file: File, project: string, report: ReportStatus) => sendAnyFile(file, project, maxBytes, report), [maxBytes]) });

  const [filters, setFilters] = useState(initialFilters);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [deleteItems, setDeleteItems] = useState<MediaItem[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState<MediaItem | null>(null);
  /** A replacement video is being compressed. */
  const [preparing, setPreparing] = useState(false);
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);

  const visible = useMemo(() => filterMedia(items, filters), [items, filters]);
  const selectedItems = useMemo(() => visible.filter((item) => selectedIds.has(item.id)), [visible, selectedIds]);
  const selected = useMemo(() => new Set(selectedItems.map((item) => item.id)), [selectedItems]);

  /** Uploads go to the project chosen in the filter; with no project chosen they are site-wide. */
  const targetProject = projects.find((project) => project.isProject && project.slug === filters.project);
  const targetNote = targetProject ? fill(s.dropzone.targetProject, { project: targetProject.title }) : s.dropzone.targetSite;

  const changeFilters = (change: Partial<MediaFilters>): void => {
    const next = { ...filters, ...change };
    setFilters(next);
    writeFiltersToUrl(next);
  };

  const toggle = (id: string): void => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const toggleAll = (): void => {
    setSelectedIds(selected.size === visible.length ? new Set() : new Set(visible.map((item) => item.id)));
  };

  const copyLink = async (item: MediaItem): Promise<void> => {
    try {
      await navigator.clipboard.writeText(item.url);
      toast({ tone: "success", message: t.toast.copied });
    } catch {
      toast({ tone: "error", message: fill(s.selection.copyFailed, { url: item.url }) });
    }
  };

  const startReplace = (item: MediaItem): void => {
    setReplaceTarget(item);
    replaceInput.current?.click();
  };

  const replaceWith = async (chosen: File | undefined): Promise<void> => {
    if (!chosen || !replaceTarget) return;
    let file = chosen;
    // a picture can't take a clip's place, nor the other way round: the server refuses it too
    if (isVideoFile(chosen) !== (replaceTarget.mime === CLIP_MIME)) {
      toast({ tone: "error", message: s.clip.otherKind });
      return;
    }
    if (isVideoFile(chosen)) {
      setPreparing(true);
      const outcome = await compressClip(chosen, { maxBytes: CLIP_MAX_BYTES });
      setPreparing(false);
      if (!outcome.ok) {
        toast({ tone: "error", message: s.clip[outcome.failure] });
        return;
      }
      file = outcome.clip;
    }
    if (file.size > maxBytes) {
      toast({ tone: "error", message: t.errors.tooLarge });
      return;
    }
    const form = new FormData();
    form.set("file", file);
    run(() => replaceMediaAction(replaceTarget.id, form), { success: s.selection.replaced });
  };

  const openDelete = (): void => {
    setDeleteItems(selectedItems);
    setDeleteOpen(true);
  };

  const confirmDelete = (deletable: MediaItem[]): void => {
    run(() => deleteMediaAction(deletable.map((item) => item.id)), {
      success: fill(s.remove.deleted, { count: deletable.length }),
      onSuccess: () => {
        setSelectedIds(new Set());
        setDeleteOpen(false);
      },
      onFailure: () => setDeleteOpen(false),
    });
  };

  const isFiltered = hasActiveFilters(filters);

  return (
    <>
      <PageHeader
        icon={faImages}
        title={s.title}
        description={s.description}
        actions={
          <Button variant="primary" icon={faUpload} loading={uploader.busy} onClick={() => uploadInput.current?.click()}>
            {s.upload}
          </Button>
        }
      />
      <PageBody className="flex flex-col gap-6">
        <input ref={uploadInput} type="file" multiple accept={accept} hidden onChange={(event) => uploader.upload(filesOf(event), targetProject?.slug ?? "")} />
        <input ref={replaceInput} type="file" accept={accept} hidden onChange={(event) => void replaceWith(filesOf(event)[0])} />

        <Dropzone
          targetNote={targetNote}
          busy={uploader.busy}
          onBrowse={() => uploadInput.current?.click()}
          onFiles={(files) => uploader.upload(files, targetProject?.slug ?? "")}
        />
        <UploadQueue entries={uploader.entries} busy={uploader.busy} onClear={uploader.clear} />

        <MediaFiltersBar filters={filters} projects={projects} onChange={changeFilters} />
        <p role="status" className="sr-only">
          {fill(s.filters.count, { count: visible.length })}
        </p>

        {visible.length === 0 ? (
          <EmptyState
            icon={isFiltered ? faMagnifyingGlass : faImages}
            title={isFiltered ? s.empty.title : s.empty.noneTitle}
            text={isFiltered ? s.empty.text : s.empty.noneText}
            action={
              isFiltered ? (
                <Button size="sm" onClick={() => changeFilters({ q: DEFAULT_FILTERS.q, project: DEFAULT_FILTERS.project, type: DEFAULT_FILTERS.type })}>
                  {s.filters.clear}
                </Button>
              ) : null
            }
          />
        ) : filters.view === "grid" ? (
          <MediaGrid items={visible} selected={selected} onToggle={toggle} />
        ) : (
          <MediaList items={visible} selected={selected} onToggle={toggle} onToggleAll={toggleAll} />
        )}

        {preparing ? <p role="status" className="text-paragraph-sm text-text-sub-600">{s.clip.preparing}</p> : null}

        <SelectionBar items={selectedItems} pending={pending || preparing} onClear={() => setSelectedIds(new Set())} onCopy={(item) => void copyLink(item)} onReplace={startReplace} onDelete={openDelete} />
      </PageBody>

      <DeleteDialog open={deleteOpen} items={deleteItems} loading={pending} onConfirm={confirmDelete} onClose={() => setDeleteOpen(false)} />
    </>
  );
}
