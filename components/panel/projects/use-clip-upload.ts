"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { compressClip } from "@/components/panel/media/clip/compress-clip";
import { isClipFailure, sendToLibrary, type UploadFailure } from "@/components/panel/media/use-uploader";
import { usePanel } from "@/components/panel/shell/panel-context";
import { useToast } from "@/components/panel/ui/toast";
import { CLIP_MAX_BYTES, CLIP_MIME } from "@/lib/clip-limits";
import type { ClipFiles } from "@/lib/cms/clip-editor";
import { formatBytes } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { CLIP_EDITOR } from "@/lib/cms/i18n/clip-editor";
import { MEDIA } from "@/lib/cms/i18n/media";
import { ratioOf } from "@/lib/cms/projects-editor";
import type { MediaOption } from "./types";
import { useUploadGuard } from "./upload-guard";

/** What the slot is busy with; `share` is 0 to 1. */
export type ClipProgress = { stage: "compressing"; share: number } | { stage: "sending" };

export interface ClipUpload {
  progress: ClipProgress | null;
  /** Compress a video, send it with its first frame, and hand both over. */
  upload: (file: File) => void;
  /** Use a clip that is already in the library; its first frame is made if it isn't there yet. */
  pick: (item: MediaOption) => void;
  cancel: () => void;
}

const stemOf = (name: string): string => name.replace(/\.[^.]+$/, "");

/** One video slot of the clip editor. Leaving the section stops a compression that is still running. */
export function useClipUpload({ project, media, onReady }: { project: string; media: readonly MediaOption[]; onReady: (files: ClipFiles) => void }): ClipUpload {
  const { t, lang } = usePanel();
  const { toast } = useToast();
  const router = useRouter();
  const [progress, setProgress] = useState<ClipProgress | null>(null);
  const { begin } = useUploadGuard();
  const running = useRef<AbortController | null>(null);
  // the text may be edited while a video is compressed: the result goes into the newest version
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });
  // closed all the same (another block opened, say): stop, and say so
  const onStopped = useEffectEvent(() => toast({ tone: "error", message: CLIP_EDITOR[lang].stopped }));
  useEffect(
    () => () => {
      if (!running.current) return;
      running.current.abort();
      onStopped();
    },
    [],
  );

  const start = useCallback(
    (work: (signal: AbortSignal) => Promise<UploadFailure | null>) => {
      if (running.current) return;
      const controller = new AbortController();
      running.current = controller;
      const end = begin();
      void work(controller.signal)
        .catch((): UploadFailure => "network")
        .then((failure) => {
          running.current = null;
          end();
          setProgress(null);
          if (!failure || failure === "cancelled" || controller.signal.aborted) return;
          toast({ tone: "error", message: isClipFailure(failure) ? MEDIA[lang].clip[failure] : failure === "network" ? MEDIA[lang].queue.network : t.errors[failure] });
        });
    },
    [begin, lang, t, toast],
  );

  const sendStill = useCallback(
    async (still: File, video: string, signal: AbortSignal): Promise<UploadFailure | null> => {
      const sent = await sendToLibrary(still, project, CLIP_MAX_BYTES);
      if (!sent.ok) return sent.failure;
      if (signal.aborted) return "cancelled";
      ready.current({ video, src: sent.data.url, ratio: ratioOf(sent.data.width, sent.data.height) });
      router.refresh(); // the new files join the pickers; unsaved edits stay
      return null;
    },
    [project, router],
  );

  const upload = useCallback(
    (file: File) =>
      start(async (signal) => {
        setProgress({ stage: "compressing", share: 0 });
        const outcome = await compressClip(file, { maxBytes: CLIP_MAX_BYTES, signal, onProgress: (share) => setProgress({ stage: "compressing", share }) });
        if (!outcome.ok) return outcome.failure;
        setProgress({ stage: "sending" });
        const clip = await sendToLibrary(outcome.clip, project, CLIP_MAX_BYTES);
        if (!clip.ok) return clip.failure;
        const failure = await sendStill(outcome.still, clip.data.url, signal);
        if (!failure) {
          const [before, after] = [file.size, outcome.clip.size].map((size) => formatBytes(size, lang));
          toast({ tone: "success", message: fill(outcome.clip.size < file.size ? CLIP_EDITOR[lang].addedSmaller : CLIP_EDITOR[lang].added, { before, after }) });
        }
        return failure;
      }),
    [lang, project, sendStill, start, toast],
  );

  const pick = useCallback(
    (item: MediaOption) => {
      const still = media.find((entry) => entry.mime !== CLIP_MIME && stemOf(entry.name) === stemOf(item.name) && entry.width === item.width && entry.height === item.height);
      if (still) {
        ready.current({ video: item.url, src: still.url, ratio: ratioOf(still.width, still.height) });
        return;
      }
      start(async (signal) => {
        setProgress({ stage: "sending" });
        const response = await fetch(item.url, { signal });
        if (!response.ok) return "network";
        const file = new File([await response.blob()], item.name, { type: CLIP_MIME });
        const outcome = await compressClip(file, { maxBytes: CLIP_MAX_BYTES, stillOnly: true, signal });
        return outcome.ok ? sendStill(outcome.still, item.url, signal) : outcome.failure;
      });
    },
    [media, sendStill, start],
  );

  const cancel = useCallback(() => running.current?.abort(), []);
  return { progress, upload, pick, cancel };
}
