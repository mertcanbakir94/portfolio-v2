"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { faArrowUpRightFromSquare, faArrowsRotate, faImages } from "@fortawesome/free-solid-svg-icons";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { Button, buttonClass } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Badge, EmptyState } from "@/components/panel/ui/display";
import { Icon } from "@/components/panel/ui/icon";
import { Dialog } from "@/components/panel/ui/overlay";
import { ClipThumb } from "@/components/panel/media/media-thumb";
import { CLIP_MIME } from "@/lib/clip-limits";
import { formatBytes } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import type { MediaOption } from "./types";

const TILE_WIDTH = 160;
const TILE_HEIGHT = 120;

export interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  /** The project's files from the Media page. */
  media: MediaOption[];
  /** URL of the file in use now, to mark it in the grid. */
  selectedUrl?: string;
  onPick: (item: MediaOption) => void;
  /** What may be picked; images by default. */
  kind?: "image" | "clip";
}

/**
 * Pick one of the project's files. Uploading happens on the Media page, which opens in a
 * new tab so unsaved edits here are not lost; "Listeyi yenile" then reads the new files.
 */
export function MediaPicker({ open, onClose, media, selectedUrl, onPick, kind = "image" }: MediaPickerProps) {
  const { t, lang } = usePanel();
  const p = PROJECTS[lang].editor.picker;
  const files = media.filter((item) => (item.mime === CLIP_MIME) === (kind === "clip"));
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={kind === "clip" ? p.clipTitle : p.title}
      description={p.description}
      closeLabel={t.actions.close}
      size="lg"
      footer={
        <>
          <Button size="sm" variant="ghost" icon={faArrowsRotate} loading={refreshing} onClick={() => startTransition(() => router.refresh())}>
            {p.refresh}
          </Button>
          <PanelLink href="/media" target="_blank" rel="noopener noreferrer" className={buttonClass("stroke", "sm")}>
            {p.openMedia}
            <Icon icon={faArrowUpRightFromSquare} />
            <span className="sr-only"> {t.chrome.opensInNewTab}</span>
          </PanelLink>
        </>
      }
    >
      {files.length === 0 ? (
        <EmptyState icon={faImages} title={kind === "clip" ? p.empty.clipTitle : p.empty.title} text={p.empty.text} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {files.map((item) => {
            const selected = item.url === selectedUrl;
            const size = item.width && item.height ? `${item.width} × ${item.height} · ` : "";
            return (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  aria-label={fill(p.select, { name: item.name })}
                  aria-pressed={selected}
                  onClick={() => onPick(item)}
                  className={cx(
                    "flex w-full flex-col gap-1.5 rounded-12 border p-2 text-left transition-ui",
                    selected ? "border-stroke-strong-950 bg-bg-weak-50" : "border-stroke-soft-200 hover:border-stroke-sub-300 hover:bg-bg-weak-50",
                  )}
                >
                  <span className="relative grid aspect-4/3 w-full place-items-center overflow-hidden rounded-8 bg-bg-weak-50">
                    {kind === "clip" ? <ClipThumb url={item.url} /> : <img src={item.url} alt="" width={TILE_WIDTH} height={TILE_HEIGHT} loading="lazy" decoding="async" className="size-full object-contain" />}
                    {selected ? <Badge tone="primary" className="absolute top-1.5 left-1.5">{p.current}</Badge> : null}
                  </span>
                  <span className="w-full truncate text-label-xs text-text-strong-950">{item.name}</span>
                  <span className="w-full truncate text-paragraph-xs text-text-sub-600">
                    {size}
                    {formatBytes(item.size, lang)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
