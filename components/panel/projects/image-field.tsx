"use client";

import { useState } from "react";
import { faImage } from "@fortawesome/free-regular-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Icon } from "@/components/panel/ui/icon";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { fileNameOf, folderOf, mimeLabel } from "@/lib/cms/projects-editor";
import { MediaPicker } from "./media-picker";
import type { MediaOption } from "./types";

const THUMB_WIDTH = 96;
const THUMB_HEIGHT = 64;

/** "560 × 363 · JPEG · /work/tovivu": what is known about the file behind a URL. */
function describeFile(src: string, media: readonly MediaOption[]): string {
  const item = media.find((entry) => entry.url === src);
  const size = item?.width && item.height ? `${item.width} × ${item.height}` : null;
  return [size, item ? mimeLabel(item.mime) : null, folderOf(src)].filter(Boolean).join(" · ");
}

export interface ImageFieldProps {
  /** What the image is, e.g. "Yan görsel". Names the buttons for screen readers. */
  name: string;
  /** Show `name` above the file name. */
  showName?: boolean;
  /** Show a small preview and draw a frame around the row. */
  framed?: boolean;
  src?: string;
  media: MediaOption[];
  /** Shown instead of the file name and its details while no image is set. */
  emptyText: string;
  emptyNote?: string;
  onPick: (item: MediaOption) => void;
  onRemove: () => void;
}

/** One image slot: the file in use, "Değiştir" (opens the media picker) and "Kaldır". */
export function ImageField({ name, showName = false, framed = false, src, media, emptyText, emptyNote, onPick, onRemove }: ImageFieldProps) {
  const { t, lang } = usePanel();
  const c = PROJECTS[lang].editor.case;
  const [picking, setPicking] = useState(false);
  const chooseLabel = src ? t.actions.change : c.choose;
  const details = src ? describeFile(src, media) : emptyNote;

  return (
    <div className={cx("flex flex-wrap items-center gap-3", framed && "rounded-12 border border-stroke-soft-200 p-3")}>
      {framed ? (
        <span className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-8 bg-bg-weak-50 text-icon-soft-400">
          {src ? <img src={src} alt="" width={THUMB_WIDTH} height={THUMB_HEIGHT} loading="lazy" decoding="async" className="size-full object-cover" /> : <Icon icon={faImage} />}
        </span>
      ) : null}
      <div className="min-w-0 flex-1 basis-40">
        {showName ? <p className="text-paragraph-xs text-text-sub-600">{name}</p> : null}
        <p className={cx("truncate text-label-sm", src ? "text-text-strong-950" : "text-text-sub-600")}>{src ? fileNameOf(src) : emptyText}</p>
        {details ? <p className="truncate text-paragraph-xs text-text-sub-600">{details}</p> : null}
      </div>
      <div className="flex gap-1">
        <Button size="sm" aria-label={`${name}: ${chooseLabel}`} onClick={() => setPicking(true)}>
          {chooseLabel}
        </Button>
        {src ? (
          <Button size="sm" variant="ghost" aria-label={`${name}: ${t.actions.remove}`} onClick={onRemove}>
            {t.actions.remove}
          </Button>
        ) : null}
      </div>
      <MediaPicker
        open={picking}
        onClose={() => setPicking(false)}
        media={media}
        selectedUrl={src}
        onPick={(item) => {
          onPick(item);
          setPicking(false);
        }}
      />
    </div>
  );
}
