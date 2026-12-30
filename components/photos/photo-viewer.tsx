"use client";

/* ============================================================
   One photograph, full screen, with its place and year. A native
   modal dialog: it traps focus, closes with Escape and hands focus
   back. The photo grows out of the one that was clicked and returns
   to it, one transform run by the compositor. The small copy already on
   the page stands in until the large file arrives. A finger drags the
   photo along and throws it to the next one.
   ============================================================ */

import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type RefObject, type TouchEvent } from "react";
import type { PhotoView } from "@/lib/photos";
import type { Dict } from "@/lib/i18n/dictionary";
import { lockPageScroll } from "@/lib/scroll-lock";
import { IconArrowLeft, IconArrowRight, IconClose } from "@/components/ui/icons";

const OPEN_MS = 520;
const CLOSE_MS = 380;
/** The photo melts into the one in the row as it lands: that one can be dimmed by the row's faded end. */
const LAND_MS = 90;
/**
 * From one photo to the next: the new one slides in a little while the old one goes. The old one is gone
 * well before that: seen for longer around a narrower photo, it reads as the ground growing darker.
 */
const TURN_MS = 300;
const LEAVE_MS = 90;
const TURN_PX = 56;
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
/** For the photo that grows and shrinks: sets off gently enough to follow, lands without a bounce. */
const EASE_GROW = "cubic-bezier(0.32, 0.72, 0, 1)";
/** px a finger moves before the photo follows it */
const DRAG_START_PX = 8;
/** px the photo has to be headed for, counting the speed it is let go with, to turn to the next one */
const SWIPE_PX = 72;
/** how many ms of its speed a photo that is let go still travels */
const THROW_MS = 120;

interface PhotoViewerProps {
  photos: PhotoView[];
  /** the photo that was clicked */
  start: number;
  /** the rows the photos sit in */
  rowsRef: RefObject<HTMLElement | null>;
  labels: Dict["photos"];
  onClosed: () => void;
}

interface Drag {
  startX: number;
  x: number;
  /** when the finger was last at `x`, and its speed there in px per ms */
  at: number;
  speed: number;
  isMoving: boolean;
}

const fullSizes = ({ width, height }: PhotoView) => `min(100vw, ${Math.round((width / height) * 80)}vh)`;

/** The copy of a photo in the rows that shows the most of itself on screen; null when none is on screen. */
function thumbOf(rows: HTMLElement | null, index: number): HTMLElement | null {
  let best: HTMLElement | null = null;
  let most = 0;
  for (const thumb of rows?.querySelectorAll<HTMLElement>(`[data-photo="${index}"]`) ?? []) {
    const { left, right, top, bottom } = thumb.getBoundingClientRect();
    if (bottom <= 0 || top >= window.innerHeight) continue;
    const shown = Math.min(right, window.innerWidth) - Math.max(left, 0);
    if (shown > most) {
      most = shown;
      best = thumb;
    }
  }
  return best;
}

/** The transform that lays `frame` over `thumb`: same shape, so one scale fits both ways. */
function overThumb(frame: HTMLElement, thumb: HTMLElement): string {
  const from = thumb.getBoundingClientRect();
  const to = frame.getBoundingClientRect();
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  return `translate(${x}px, ${y}px) scale(${from.width / to.width})`;
}

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PhotoViewer({ photos, start, rowsRef, labels, onClosed }: PhotoViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const isClosing = useRef(false);
  const drag = useRef<Drag | null>(null);
  const turned = useRef<1 | -1 | null>(null);
  const [index, setIndex] = useState(start);
  const photo = photos[index];
  const preview = previewOf(rowsRef.current, index);

  // Layout effect: its cleanup runs while the dialog is still in the page, so closing it can give focus back.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const frame = frameRef.current;
    if (!dialog || !frame) return;
    const rows = rowsRef.current;
    const unlock = lockPageScroll();
    const byKeyboard = document.activeElement?.matches(":focus-visible");
    dialog.showModal(); // puts focus on the close button
    // Safari draws the focus ring there after a click too: a mouse or a finger doesn't need it
    if (!byKeyboard) dialog.focus();
    const thumb = thumbOf(rows, start);
    if (thumb && !prefersStill()) {
      frame.animate([{ transform: overThumb(frame, thumb) }, { transform: "translate(0px, 0px) scale(1)" }], { duration: OPEN_MS, easing: EASE_GROW });
    }
    return () => {
      dialog.close();
      unlock();
      // a click can land on a copy that assistive technology doesn't see: focus belongs on the main one
      if (document.activeElement?.closest(".photo-set[aria-hidden]")) {
        rows?.querySelector<HTMLElement>(`.photo-set:not([aria-hidden]) [data-photo="${start}"]`)?.focus({ preventScroll: true });
      }
    };
  }, [rowsRef, start]);

  const close = useCallback(async () => {
    const dialog = dialogRef.current;
    const frame = frameRef.current;
    if (!dialog || !frame || isClosing.current) return;
    isClosing.current = true;
    if (!prefersStill()) {
      dialog.dataset.closing = "true"; // fades the backdrop and the controls
      const thumb = thumbOf(rowsRef.current, index);
      // no start given: it sets off from wherever the photo is, also when it is still opening
      const end = thumb ? { transform: overThumb(frame, thumb) } : { transform: "scale(0.94)" };
      const fade = thumb ? { duration: LAND_MS, delay: CLOSE_MS - LAND_MS } : { duration: CLOSE_MS / 2 };
      frame.animate({ opacity: 0 }, { ...fade, fill: "forwards" });
      await frame.animate(end, { duration: CLOSE_MS, easing: EASE_GROW, fill: "forwards" }).finished.catch(() => undefined);
    }
    onClosed();
  }, [index, onClosed, rowsRef]);

  /** `from`: how far a finger has already moved the photo that leaves. */
  const turn = (step: 1 | -1, from = 0) => {
    const frame = frameRef.current;
    if (isClosing.current || photos.length < 2 || !frame) return;
    fadeOutCopy(frame, step, from);
    frame.style.transform = "";
    turned.current = step;
    setIndex((current) => (current + step + photos.length) % photos.length);
  };

  useLayoutEffect(() => {
    const step = turned.current;
    const frame = frameRef.current;
    if (step === null || !frame) return;
    turned.current = null;
    for (const running of frame.getAnimations()) running.cancel(); // turned again, or while still opening
    frame.animate([{ opacity: 0, transform: slide(step) }, { opacity: 1, transform: "translateX(0px)" }], { duration: TURN_MS, easing: EASE_OUT });
  }, [index]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") turn(1);
    if (event.key === "ArrowLeft") turn(-1);
  };
  // anywhere but the photo and the buttons
  const onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest("button, [data-frame]")) void close();
  };
  const onTouchStart = (event: TouchEvent) => {
    letGo(); // a second finger is not a swipe
    if (event.touches.length !== 1 || photos.length < 2) return;
    const x = event.touches[0].clientX;
    drag.current = { startX: x, x, at: event.timeStamp, speed: 0, isMoving: false };
  };
  const onTouchMove = (event: TouchEvent) => {
    const frame = frameRef.current;
    const now = drag.current;
    if (!now || !frame || isClosing.current) return;
    const { clientX: x } = event.touches[0];
    if (!now.isMoving && Math.abs(x - now.startX) < DRAG_START_PX) return;
    if (!now.isMoving) {
      now.isMoving = true;
      now.startX = x; // follows from here, without a jump
      for (const running of frame.getAnimations()) running.finish();
    }
    const elapsed = event.timeStamp - now.at;
    if (elapsed > 0) now.speed = 0.6 * ((x - now.x) / elapsed) + 0.4 * now.speed;
    now.x = x;
    now.at = event.timeStamp;
    frame.style.transform = `translateX(${x - now.startX}px)`;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const now = drag.current;
    if (!now?.isMoving) return letGo();
    const moved = now.x - now.startX;
    const isStill = event.timeStamp - now.at > 80; // held in place before it was let go
    const heading = moved + (isStill ? 0 : now.speed * THROW_MS);
    if (Math.abs(heading) < SWIPE_PX || heading * moved < 0) return letGo();
    drag.current = null;
    turn(heading < 0 ? 1 : -1, moved);
  };
  /** Ends a drag that doesn't turn the page: the photo glides back. */
  const letGo = () => {
    const frame = frameRef.current;
    const now = drag.current;
    drag.current = null;
    if (!frame || !now?.isMoving) return;
    frame.style.transform = "";
    frame.animate([{ transform: `translateX(${now.x - now.startX}px)` }, { transform: "translateX(0px)" }], { duration: TURN_MS, easing: EASE_OUT });
  };

  const ahead = photos.length > 1 ? [...new Set([photos[(index + 1) % photos.length], photos.at(index - 1)!])] : [];

  return (
    <dialog
      ref={dialogRef}
      className="photo-viewer"
      tabIndex={-1}
      aria-label={labels.viewer}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onKeyDown={onKeyDown}
      onClick={onClick}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={letGo}
    >
      <div className="photo-viewer-bar">
        <p className="photo-viewer-tag tabular">
          {index + 1} / {photos.length}
        </p>
        <button type="button" onClick={() => void close()} aria-label={labels.close} className="photo-viewer-btn">
          <IconClose aria-hidden className="h-5 w-5" />
        </button>
      </div>

      <div className="photo-viewer-stage">
        <div
          ref={frameRef}
          data-frame
          className="photo-viewer-frame"
          style={{ aspectRatio: `${photo.width} / ${photo.height}`, "--ratio": photo.width / photo.height, backgroundImage: preview && `url("${preview}")` } as CSSProperties}
        >
          <Image key={photo.src} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes={fullSizes(photo)} loading="eager" />
        </div>
        {/* the photos on either side, ready before they are asked for */}
        <div className="photo-viewer-ahead">
          {ahead.map((next) => (
            <Image key={next.src} src={next.src} alt="" width={next.width} height={next.height} sizes={fullSizes(next)} loading="eager" fetchPriority="low" />
          ))}
        </div>
      </div>

      <div className="photo-viewer-bar">
        <p className="photo-viewer-tag" data-empty={photo.caption || photo.gear.length ? undefined : ""} aria-live="polite">
          <span key={index} className="photo-viewer-caption">
            {photo.caption && <span className="photo-viewer-place">{photo.caption}</span>}
            {photo.gear.map((line) => (
              <span key={line} className="photo-viewer-gear">
                {line}
              </span>
            ))}
          </span>
        </p>
        {photos.length > 1 && (
          <div className="photo-viewer-turns">
            <button type="button" onClick={() => turn(-1)} aria-label={labels.prev} className="photo-viewer-btn">
              <IconArrowLeft aria-hidden className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => turn(1)} aria-label={labels.next} className="photo-viewer-btn">
              <IconArrowRight aria-hidden className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

const slide = (step: number) => `translateX(${prefersStill() ? 0 : step * TURN_PX}px)`;

/** Leaves a copy of the photo in place that fades away while the next one comes in. */
function fadeOutCopy(frame: HTMLElement, step: number, from: number): void {
  const stage = frame.parentElement;
  stage?.querySelector("[data-leaving]")?.remove();
  const copy = frame.cloneNode(true) as HTMLElement;
  copy.dataset.leaving = "";
  copy.inert = true;
  frame.before(copy);
  const leaving = copy.animate([{ opacity: 1, transform: `translateX(${from}px)` }, { opacity: 0, transform: `translateX(${from}px) ${slide(-step)}` }], { duration: LEAVE_MS, easing: "ease-out", fill: "forwards" });
  leaving.finished.finally(() => copy.remove()).catch(() => undefined);
}

/** The file the rows already loaded for this photo. */
function previewOf(rows: HTMLElement | null, index: number): string | undefined {
  return rows?.querySelector<HTMLImageElement>(`[data-photo="${index}"] img`)?.currentSrc || undefined;
}
