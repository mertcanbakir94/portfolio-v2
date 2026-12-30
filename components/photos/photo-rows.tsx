"use client";

/* ============================================================
   Two rows of photographs that drift in opposite directions: the
   upper one to the right, the lower one to the left. A click opens
   the photo full screen (photo-viewer.tsx).

   What keeps it light:
   · the drift is one CSS transform animation per row, run by the
     compositor; script only changes its speed (drift.ts)
   · it runs only while the rows are on screen, and rests while the
     viewer is open
   · the photos are requested only when the section comes near
   ============================================================ */

import Image from "next/image";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type FocusEvent, type PointerEvent } from "react";
import { Pause, Play, Search } from "lucide-react";
import { MIN_COPIES, copiesFor, shuffleForRows, splitRows, type PhotoView } from "@/lib/photos";
import type { Dict } from "@/lib/i18n/dictionary";
import { Reveal } from "@/components/ui/reveal";
import { TextReveal } from "@/components/ui/text-reveal";
import { CursorBadge, useCursorBadge } from "@/components/work/cursor-badge";
import { createDrift, type Drift } from "@/components/photos/drift";
import { PhotoViewer } from "@/components/photos/photo-viewer";

/** How far ahead of the screen the photos start to load. */
const LOAD_AHEAD = "600px 0px";
/** Seconds a row takes to move by its own height: about 30px a second on a laptop. */
const SECONDS_PER_HEIGHT = 8;
/** How long a row takes to come to rest or to pick up speed again. */
const GLIDE_MS = 600;
/** Shorter when a photo opens or the keyboard lands on one: the row has to be still for that. */
const SETTLE_MS = 200;
/** The copy of each set that keyboards and screen readers use. Not the first: a row that drifts to
    the right starts with that one off to the left, where the browser can't scroll to a focused photo. */
const MAIN_COPY = 1;

interface PhotoRowsProps {
  photos: PhotoView[];
  labels: Dict["photos"];
}

export function PhotoRows({ photos: listed, labels }: PhotoRowsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [opened, setOpened] = useState<number | null>(null);
  const [order, setOrder] = useState<number[] | null>(null);
  const photos = useMemo(() => order?.map((index) => listed[index]) ?? listed, [listed, order]);

  // A new order on every visit. Here and not on the server, whose page is the same for everyone;
  // the rows are far below the first screen and their photos haven't been asked for yet.
  useEffect(() => setOrder(shuffleForRows(listed)), [listed]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setIsNear(true);
        near.disconnect();
      },
      { rootMargin: LOAD_AHEAD },
    );
    const visible = new IntersectionObserver((entries) => setIsVisible(entries[entries.length - 1].isIntersecting)); // the last one is the latest
    near.observe(root);
    visible.observe(root);
    return () => {
      near.disconnect();
      visible.disconnect();
    };
  }, []);

  // the tag beside the cursor, as over the project cards; a click takes it away with the photo it names
  const badge = useCursorBadge();
  const { show, hide } = badge;
  const enter = useCallback((event: PointerEvent) => show(undefined, event), [show]);
  const open = useCallback(
    (index: number) => {
      hide();
      setOpened(index);
    },
    [hide],
  );
  const closed = useCallback(() => setOpened(null), []);
  const rows = useMemo(() => splitRows(photos), [photos]);
  const PlayIcon = isPaused ? Play : Pause;

  return (
    <>
      <div className="contain frame">
        {/* the same heading as the other sections; the button takes the last column of the lead's line */}
        <div className="grid grid-cols-6 items-end gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12 lg:gap-y-10">
          <div id="photos-title" className="col-span-6 lg:col-span-12">
            <TextReveal as="h2" text={labels.title} className="display text-display font-semibold" />
          </div>
          <Reveal as="p" className="col-span-5 max-w-xl text-lead text-fg/75 lg:col-span-4 lg:col-start-8" delay={0.1}>
            {labels.lead}
          </Reveal>
          <button
            type="button"
            onClick={() => setIsPaused((paused) => !paused)}
            aria-label={isPaused ? labels.play : labels.pause}
            className="photo-pause grid h-11 w-11 place-items-center justify-self-end rounded-full bg-surface text-fg transition-transform duration-300 active:scale-90"
          >
            <PlayIcon key={String(isPaused)} aria-hidden className="photo-pause-icon h-4 w-4 fill-current" strokeWidth={0} />
          </button>
        </div>
      </div>

      {/* out of the shell's frame: the rows run to the edges of the screen */}
      <div ref={rootRef} className="photo-rows -mx-[var(--frame)] mt-10 lg:mt-14" data-visible={isVisible || undefined} onPointerMove={badge.onPointerMove}>
        {rows.map((row, i) => (
          <Reveal key={i} delay={i * 0.12} y={40}>
            <Row photos={row} offset={i === 0 ? 0 : rows[0].length} toRight={i === 0} eager={isNear} isVisible={isVisible} isPaused={isPaused} isCovered={opened !== null} openLabel={labels.open} onOpen={open} onEnter={enter} onLeave={hide} />
          </Reveal>
        ))}
      </div>

      <CursorBadge x={badge.x} y={badge.y} visible={badge.visible && opened === null} tone={badge.tone} label={labels.open} icon={<Search className="h-3.5 w-3.5" strokeWidth={2.5} />} />

      {opened !== null && <PhotoViewer photos={photos} start={opened} rowsRef={rootRef} labels={labels} onClosed={closed} />}
    </>
  );
}

interface RowProps {
  photos: PhotoView[];
  /** index of the row's first photo among all photos */
  offset: number;
  toRight: boolean;
  eager: boolean;
  isVisible: boolean;
  isPaused: boolean;
  /** the viewer is open over the rows */
  isCovered: boolean;
  openLabel: string;
  onOpen: (index: number) => void;
  onEnter: (event: PointerEvent) => void;
  onLeave: () => void;
}

/** Memoised: the tag beside the cursor changes on every photo the pointer crosses, the rows don't. */
const Row = memo(function Row({ photos, offset, toRight, eager, isVisible, isPaused, isCovered, openLabel, onOpen, onEnter, onLeave }: RowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const drift = useRef<Drift | null>(null);
  const isHovered = useRef(false);
  const isHeld = useRef(false);
  const [copies, setCopies] = useState(MIN_COPIES);

  // Very wide screens need more than two copies to stay full.
  useEffect(() => {
    const row = rowRef.current;
    const set = row?.querySelector("ul");
    if (!row || !set) return;
    const observer = new ResizeObserver(() => setCopies(copiesFor(row.clientWidth, set.offsetWidth)));
    observer.observe(row);
    observer.observe(set); // another order can make it a little longer or shorter
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!trackRef.current) return;
    const created = createDrift(trackRef.current);
    drift.current = created;
    return () => created.rest();
  }, []);

  const settle = useCallback(
    (ms: number) => {
      if (!isVisible) drift.current?.rest();
      else drift.current?.glide(isPaused || isCovered || isHovered.current || isHeld.current ? 0 : 1, ms);
    },
    [isVisible, isPaused, isCovered],
  );
  useEffect(() => settle(isCovered ? SETTLE_MS : GLIDE_MS), [settle, isCovered]);

  const onHover = (hovered: boolean) => (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    isHovered.current = hovered;
    settle(GLIDE_MS);
  };
  // A photo reached with the keyboard holds its row still; the browser scrolls the row to show it.
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key !== "Tab") return;
    isHeld.current = true;
    settle(SETTLE_MS);
  };
  const onBlur = (event: FocusEvent) => {
    const row = rowRef.current;
    if (!row || row.contains(event.relatedTarget)) return;
    row.scrollLeft = 0;
    if (!isHeld.current) return;
    isHeld.current = false;
    settle(GLIDE_MS);
  };

  const seconds = photos.reduce((sum, photo) => sum + photo.width / photo.height, 0) * SECONDS_PER_HEIGHT;
  const style = { "--copies": copies, "--seconds": `${seconds.toFixed(1)}s` } as CSSProperties;

  return (
    <div ref={rowRef} className="photo-row no-bar" data-to-right={toRight || undefined} style={style} onPointerEnter={onHover(true)} onPointerLeave={onHover(false)} onKeyUp={onKeyUp} onBlur={onBlur}>
      <div ref={trackRef} className="photo-track">
        {Array.from({ length: copies }, (_, copy) => (
          <ul key={copy} className="photo-set" aria-hidden={copy !== MAIN_COPY || undefined}>
            {photos.map((photo, i) => (
              <li key={photo.src} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
                <button
                  type="button"
                  className="photo-thumb"
                  data-photo={offset + i}
                  tabIndex={copy === MAIN_COPY ? undefined : -1}
                  aria-haspopup="dialog"
                  aria-label={`${openLabel}: ${photo.alt}`}
                  onClick={() => onOpen(offset + i)}
                  onPointerEnter={onEnter}
                  onPointerLeave={onLeave}
                >
                  <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes={thumbSizes(photo)} loading={eager ? "eager" : "lazy"} />
                </button>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
});

/** Follows --photo-h in globals.css: the height is fixed, so the width depends on the photo's shape. */
function thumbSizes({ width, height }: PhotoView): string {
  const ratio = width / height;
  return `(min-width: 1530px) ${Math.round(260 * ratio)}px, (min-width: 895px) ${(17 * ratio).toFixed(1)}vw, ${Math.round(152 * ratio)}px`;
}
