"use client";

import { useEffect, useRef, useState } from "react";
import { faImage } from "@fortawesome/free-regular-svg-icons";
import { Icon } from "@/components/panel/ui/icon";
import { CLIP_MIME } from "@/lib/clip-limits";
import type { MediaMime } from "@/lib/cms/schema";

/** Intrinsic size given to the browser so the box never shifts; the image is fitted inside its 4:3 tile. */
const THUMB_WIDTH = 320;
const THUMB_HEIGHT = 240;

export interface MediaThumbProps {
  url: string;
  mime: MediaMime;
  /** Accessible name of the placeholder shown when the image cannot be loaded. */
  placeholderLabel: string;
  /** Icon size of the placeholder. */
  iconSize?: number;
}

/** The first picture of a clip, still. */
export function ClipThumb({ url }: { url: string }) {
  // Safari draws nothing until a moment is asked for
  return <video src={`${url}#t=0.001`} muted playsInline preload="metadata" aria-hidden tabIndex={-1} className="size-full object-contain" />;
}

/**
 * A thumbnail that fills its parent box. Files are always drawn through <img> (an uploaded SVG is
 * never inlined), loaded lazily, and replaced by a neutral tile when they fail to load.
 * Give it `key={url}` so a replaced file starts fresh.
 */
export function MediaThumb({ url, mime, placeholderLabel, iconSize = 24 }: MediaThumbProps) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // An image that broke before React attached `onError` (server-rendered markup) never reports it.
  // SVGs are left out: without intrinsic dimensions some browsers report a natural width of 0.
  useEffect(() => {
    const image = ref.current;
    if (image && mime !== "image/svg+xml" && image.complete && image.naturalWidth === 0) setFailed(true);
  }, [mime]);

  if (mime === CLIP_MIME) return <ClipThumb url={url} />;
  if (failed) {
    return (
      <span className="grid size-full place-items-center text-icon-soft-400">
        <Icon icon={faImage} size={iconSize} title={placeholderLabel} />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- thumbnails of arbitrary uploads (incl. SVG and remote storage) bypass the image optimizer
    <img
      ref={ref}
      src={url}
      alt=""
      width={THUMB_WIDTH}
      height={THUMB_HEIGHT}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="size-full object-contain"
    />
  );
}
