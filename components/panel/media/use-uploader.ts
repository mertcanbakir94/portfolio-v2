"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { uploadMediaAction, type MediaOutcome } from "@/app/panel/(app)/media/actions";
import { usePanel } from "@/components/panel/shell/panel-context";
import { useToast } from "@/components/panel/ui/toast";
import { CLIP_MAX_BYTES } from "@/lib/clip-limits";
import { fill } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import type { ActionErrorCode } from "@/lib/cms/result";
import { compressClip, isVideoFile, type ClipFailure } from "./clip/compress-clip";

export type UploadStatus = "waiting" | "compressing" | "uploading" | "done" | "failed";

export interface UploadEntry {
  id: number;
  name: string;
  status: UploadStatus;
  /** How far the compression is, 0 to 1. */
  share?: number;
  /** Why the file was not uploaded, in words. */
  error?: string;
}

export interface Uploader {
  entries: UploadEntry[];
  busy: boolean;
  /** Upload the files one after another into a project ("" for site-wide). Ignored while a batch is running. */
  upload: (files: readonly File[], project: string) => void;
  clear: () => void;
}

export type UploadFailure = ActionErrorCode | "network" | ClipFailure;

const CLIP_FAILURES: ReadonlySet<UploadFailure> = new Set<ClipFailure>(["notVideo", "unreadable", "tooLong", "sourceTooLarge", "cancelled"]);

/** Whether a file failed as a video, before anything was sent. */
export function isClipFailure(failure: UploadFailure): failure is ClipFailure {
  return CLIP_FAILURES.has(failure);
}

/** Tells the list what is happening to the file being sent. */
export type ReportStatus = (status: "compressing" | "uploading", share?: number) => void;

export interface UploaderOptions {
  /** Sends one file; null when it arrived. Must be the same function on every render. */
  send: (file: File, project: string, report: ReportStatus) => Promise<UploadFailure | null>;
  /** Words for a failure the panel's common ones do not fit; undefined for the common ones. */
  explain?: (failure: UploadFailure) => string | undefined;
}

export type LibraryResult = { ok: true; data: MediaOutcome } | { ok: false; failure: UploadFailure };

/** Sends a file to the media library. Files over the limit are refused here, before they travel. */
export async function sendToLibrary(file: File, project: string, maxBytes: number): Promise<LibraryResult> {
  if (file.size > maxBytes) return { ok: false, failure: "tooLarge" };
  const form = new FormData();
  form.set("file", file);
  form.set("project", project);
  try {
    const result = await uploadMediaAction(form);
    return result.ok ? result : { ok: false, failure: result.code };
  } catch {
    return { ok: false, failure: "network" };
  }
}

/** Sends any file of the library: a video is compressed into a clip first, everything else goes as it is. */
export async function sendAnyFile(file: File, project: string, maxBytes: number, report: ReportStatus): Promise<UploadFailure | null> {
  let ready = file;
  if (isVideoFile(file)) {
    report("compressing", 0);
    const outcome = await compressClip(file, { maxBytes: CLIP_MAX_BYTES, onProgress: (share) => report("compressing", share) });
    if (!outcome.ok) return outcome.failure;
    ready = outcome.clip;
    report("uploading");
  }
  const result = await sendToLibrary(ready, project, maxBytes);
  return result.ok ? null : result.failure;
}

/** Uploads a batch of files in order and keeps a per-file status list for the screen. */
export function useUploader({ send, explain }: UploaderOptions): Uploader {
  const { t, lang, href } = usePanel();
  const s = MEDIA[lang];
  const { toast } = useToast();
  const router = useRouter();
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const nextId = useRef(1);

  const patch = useCallback((id: number, change: Partial<UploadEntry>) => {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));
  }, []);

  const upload = useCallback(
    (files: readonly File[], project: string) => {
      if (files.length === 0 || running.current) return;
      running.current = true;
      const batch = files.map((file): UploadEntry => {
        const id = nextId.current;
        nextId.current += 1;
        return { id, name: file.name, status: "waiting" };
      });
      setEntries(batch);
      setBusy(true);

      const run = async (): Promise<void> => {
        let done = 0;
        let isSignedOut = false;
        for (const [index, file] of files.entries()) {
          const { id } = batch[index];
          patch(id, { status: "uploading" });
          const failure = await send(file, project, (status, share) => patch(id, { status, share }));
          if (!failure) {
            done += 1;
            patch(id, { status: "done" });
            continue;
          }
          patch(id, { status: "failed", error: explain?.(failure) ?? (isClipFailure(failure) ? s.clip[failure] : failure === "network" ? s.queue.network : t.errors[failure]) });
          if (failure === "unauthorized") {
            isSignedOut = true;
            break;
          }
        }
        // Files after a sign-out were never sent.
        setEntries((current) => current.map((entry) => (entry.status === "waiting" ? { ...entry, status: "failed", error: t.errors.unauthorized } : entry)));
        running.current = false;
        setBusy(false);

        const failed = files.length - done;
        toast(failed === 0 ? { tone: "success", message: fill(s.queue.allDone, { count: done }) } : { tone: "error", message: fill(s.queue.someFailed, { done, failed }) });
        if (isSignedOut) {
          router.push(href("/login"));
          return;
        }
        if (done > 0) router.refresh();
      };
      void run();
    },
    [explain, href, patch, send, router, s, t, toast],
  );

  const clear = useCallback(() => {
    if (!running.current) setEntries([]);
  }, []);

  return { entries, busy, upload, clear };
}
