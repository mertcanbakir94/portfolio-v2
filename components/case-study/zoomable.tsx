"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { CursorBadge, useCursorBadge } from "@/components/work/cursor-badge";
import { withoutMark } from "@/lib/site-content/protected-media";

interface ZoomableProps {
  /** the large file shown full-screen (a PNG with a transparent ground reads best on the dark backdrop) */
  full: string;
  alt: string;
  /** "Enlarge": names the button and shows in the tag beside the cursor */
  label: string;
  closeLabel: string;
  children: ReactNode;
}

/** Above the project sheet (z-95), which this may sit inside. */
const BADGE_LAYER = "z-[110]";

/**
 * Makes an image open full-screen when it is clicked. On hover a tag with a magnifier
 * follows the cursor. The viewer is a native modal dialog: it traps focus, closes with
 * Escape, and hands focus back to the image.
 */
export function Zoomable({ full, alt, label, closeLabel, children }: ZoomableProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // the large file is only requested once the viewer has been opened
  const [hasOpened, setHasOpened] = useState(false);
  // the tag and the viewer are portalled to <body>, which only exists in the browser
  const [isMounted, setIsMounted] = useState(false);
  const badge = useCursorBadge();

  useEffect(() => setIsMounted(true), []);

  // Keys pressed in the viewer stay in it: the project sheet listens on window for Escape (which
  // would close the sheet too) and for Tab (which would pull focus back into the sheet).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const keepInside = (e: KeyboardEvent) => e.stopPropagation();
    dialog.addEventListener("keydown", keepInside);
    return () => dialog.removeEventListener("keydown", keepInside);
  }, [isMounted]);

  const open = () => {
    setHasOpened(true);
    badge.hide();
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  return (
    <div className="group relative" onPointerEnter={(event) => badge.show(undefined, event)} onPointerLeave={badge.hide} onPointerMove={badge.onPointerMove}>
      <div className="transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.02] motion-reduce:transform-none">{children}</div>
      {/* the button lies over the image, so the image's own markup stays as it is */}
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={`${label}: ${alt}`}
        className="absolute inset-0 cursor-pointer rounded-[36px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg"
      />
      {isMounted &&
        createPortal(
          <>
            <CursorBadge x={badge.x} y={badge.y} visible={badge.visible} tone="ink" label={label} icon={<Search className="h-3.5 w-3.5" strokeWidth={2.5} />} layerClassName={BADGE_LAYER} />
            {/* a click anywhere closes it; data-lenis-prevent keeps the page from scrolling behind */}
            <dialog ref={dialogRef} className="zoom-viewer" aria-label={alt} data-lenis-prevent onClick={close}>
              <button type="button" onClick={close} aria-label={closeLabel} className="zoom-viewer-close">
                <X className="h-5 w-5" strokeWidth={2.25} />
              </button>
              {/* a plain img: the file is shown as it is, not re-encoded */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {hasOpened && <img src={withoutMark(full)} alt={alt} decoding="async" className="zoom-viewer-image" />}
            </dialog>
          </>,
          document.body,
        )}
    </div>
  );
}
