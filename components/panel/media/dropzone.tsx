"use client";

import { useRef, useState, type DragEvent } from "react";
import { faCircleCheck, faCircleExclamation, faCloudArrowUp, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { faClock } from "@fortawesome/free-regular-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Progress } from "@/components/panel/ui/display";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { fill } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import type { UploadEntry, UploadStatus } from "./use-uploader";

function carriesFiles(event: DragEvent<HTMLElement>): boolean {
  return Array.from(event.dataTransfer.types).includes("Files");
}

export interface DropzoneProps {
  /** Title and accepted files, where the media library's own words do not fit. */
  title?: string;
  hint?: string;
  /** Where the files will go, in words ("Dosyalar Tovivu projesine eklenir."). */
  targetNote: string;
  busy: boolean;
  /** Opens the file picker. */
  onBrowse: () => void;
  onFiles: (files: File[]) => void;
}

/** The dashed upload area: drop files on it, or use its button (mouse or keyboard) to open the file picker. */
export function Dropzone({ title, hint, targetNote, busy, onBrowse, onFiles }: DropzoneProps) {
  const { lang } = usePanel();
  const s = MEDIA[lang];
  const [dragging, setDragging] = useState(false);
  /** Enter/leave fire for every child element; the counter says when the pointer really left. */
  const depth = useRef(0);

  const onDragEnter = (event: DragEvent<HTMLElement>): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };

  const onDragOver = (event: DragEvent<HTMLElement>): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault(); // without this the browser refuses the drop
    event.dataTransfer.dropEffect = busy ? "none" : "copy";
  };

  const onDragLeave = (): void => {
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };

  const onDrop = (event: DragEvent<HTMLElement>): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (!busy) onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <section
      aria-label={s.dropzone.region}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cx(
        "flex flex-col items-center rounded-16 border border-dashed px-6 py-9 text-center transition-ui",
        dragging ? "border-primary-base bg-primary-alpha-10" : "border-stroke-sub-300 bg-bg-white-0",
      )}
    >
      <Icon icon={faCloudArrowUp} size={24} className={dragging ? "text-primary-base" : "text-icon-sub-600"} />
      <h2 className="mt-3 text-label-sm text-text-strong-950">{dragging ? s.dropzone.release : (title ?? s.dropzone.title)}</h2>
      <p className="mt-1 text-paragraph-xs text-text-sub-600">{hint ?? s.dropzone.hint}</p>
      <Button size="sm" className="mt-3" loading={busy} onClick={onBrowse}>
        {s.dropzone.browse}
      </Button>
      <p className="mt-3 max-w-md text-paragraph-xs text-text-soft-400">{targetNote}</p>
    </section>
  );
}

const STATUS_ICON: Record<UploadStatus, { icon: IconDefinition; className: string }> = {
  waiting: { icon: faClock, className: "text-icon-soft-400" },
  compressing: { icon: faSpinner, className: "animate-spin text-icon-sub-600" },
  uploading: { icon: faSpinner, className: "animate-spin text-icon-sub-600" },
  done: { icon: faCircleCheck, className: "text-success-base" },
  failed: { icon: faCircleExclamation, className: "text-error-base" },
};

export interface UploadQueueProps {
  entries: readonly UploadEntry[];
  busy: boolean;
  onClear: () => void;
}

/** Progress of the running batch and what happened to each file, in words. Changes are announced. */
export function UploadQueue({ entries, busy, onClear }: UploadQueueProps) {
  const { lang } = usePanel();
  const s = MEDIA[lang];
  if (entries.length === 0) return null;

  const finished = entries.filter((entry) => entry.status === "done" || entry.status === "failed").length;
  const hasFailure = entries.some((entry) => entry.status === "failed");
  const progress = fill(s.queue.progress, { done: finished, total: entries.length });

  return (
    <section aria-label={s.queue.title} className="rounded-16 border border-stroke-soft-200 bg-bg-white-0 p-4 shadow-regular-xs">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-label-sm text-text-strong-950">{s.queue.title}</h2>
        <p role="status" className="text-paragraph-xs text-text-sub-600 tabular-nums">
          {progress}
        </p>
      </div>
      <div className="mt-3">
        <Progress value={(finished / entries.length) * 100} tone={hasFailure ? "warning" : "success"} label={progress} />
      </div>
      <ul aria-live="polite" className="mt-3 flex flex-col">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-start gap-3 border-b border-stroke-soft-200 py-2 last:border-b-0">
            <Icon icon={STATUS_ICON[entry.status].icon} className={STATUS_ICON[entry.status].className} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-paragraph-sm text-text-strong-950">{entry.name}</p>
              <p className={cx("text-paragraph-xs", entry.status === "failed" ? "text-error-text" : "text-text-sub-600")}>
                {entry.status === "compressing" ? fill(s.queue.compressing, { percent: Math.round((entry.share ?? 0) * 100) }) : s.queue[entry.status]}
                {entry.error ? `: ${entry.error}` : null}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {busy ? null : (
        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="xs" onClick={onClear}>
            {s.queue.clear}
          </Button>
        </div>
      )}
    </section>
  );
}
