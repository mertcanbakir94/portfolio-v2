"use client";

/* ============================================================
   A wide image (a design canvas with every flow, a desktop page)
   shown as a preview that opens a full-screen viewer to drag
   around and zoom: one finger or the mouse moves it, two fingers,
   a double tap, the wheel, the buttons or the keyboard zoom it.

   The page only loads the preview (next/image, sized for it). The
   viewer asks for a full-resolution AVIF next to the original
   (<name>-hd.avif, scripts/hd-images.mjs) and falls back to the
   original file where there is none; the preview stands in while
   it loads.

   While a finger or the wheel is zooming, the picture is scaled
   with a transform (compositor only). Once it rests, the new size
   is committed as its layout size, so the browser draws it again
   sharp at that size instead of enlarging a bitmap.
   ============================================================ */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Expand, Minus, Plus, X } from "lucide-react";
import { withoutMark } from "@/lib/site-content/protected-media";

interface Labels {
  open: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  hint: string;
  hintPointer: string;
  scale: string;
  close: string;
}

interface PanZoomProps {
  src: string;
  alt: string;
  /** width / height, e.g. "5200 / 1700" */
  ratio: string;
  labels: Labels;
  /** the preview image (a next/image) */
  children: ReactNode;
  /** a round icon button in the corner instead of the labelled one, for a short preview it would cover */
  compact?: boolean;
}

/** Width of the picture in layout units at scale 1; the height follows from the ratio. */
const BASE_W = 1000;
/** ms after the last wheel tick or pinch step before the size is committed */
const SETTLE_MS = 140;
/** how far one press of +/− zooms */
const STEP = 1.6;
/** a double tap zooms this far past the starting scale */
const DOUBLE_TAP_ZOOM = 2.5;
const DOUBLE_TAP_MS = 300;
const TAP_SLOP = 10;
/** px moved per arrow key press */
const KEY_PAN = 80;
const ANIM_MS = 280;
/** share of the stage height a very wide canvas fills when the viewer opens on a portrait screen */
const START_HEIGHT_SHARE = 0.7;

export function parseRatio(ratio: string): number {
  const [w, h] = ratio.split("/").map((part) => Number.parseFloat(part));
  return w > 0 && h > 0 ? w / h : 16 / 9;
}

/** The full-resolution AVIF beside a site image; null where none is made (uploads). */
export function hdSource(src: string): string | null {
  const clean = withoutMark(src);
  return /^\/work\/[^?#]+\.(png|jpe?g)$/i.test(clean) ? clean.replace(/\.(png|jpe?g)$/i, "-hd.avif") : null;
}

interface View {
  s: number;
  x: number;
  y: number;
}

export function PanZoom({ src, alt, ratio, labels, children, compact }: PanZoomProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewRef = useRef<HTMLButtonElement>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [placeholder, setPlaceholder] = useState<string | null>(null);

  useEffect(() => setIsMounted(true), []);

  // Keys pressed in the viewer stay in it: the project sheet listens on window for Escape and Tab.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const keepInside = (e: KeyboardEvent) => e.stopPropagation();
    const onClose = () => setOpen(false);
    dialog.addEventListener("keydown", keepInside);
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("keydown", keepInside);
      dialog.removeEventListener("close", onClose);
    };
  }, [isMounted]);

  const show = () => {
    // the preview already on screen stands in until the large file arrives
    const img = previewRef.current?.querySelector("img");
    setPlaceholder(img?.currentSrc || null);
    setOpen(true);
    dialogRef.current?.showModal();
  };

  return (
    <>
      <button
        ref={previewRef}
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-label={`${labels.open}: ${alt}`}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-shot text-left after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-line-ink after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg"
      >
        {children}
        {compact ? (
          <span
            aria-hidden
            className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-[0_0_0_1px_rgba(10,10,10,0.06),0_8px_20px_-10px_rgba(0,0,0,0.5)] transition-transform duration-300 ease-out group-hover:scale-105 sm:bottom-5 sm:right-5 sm:h-11 sm:w-11"
          >
            <Expand className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
          </span>
        ) : (
          <>
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink/45 to-transparent sm:opacity-0 sm:transition-opacity sm:duration-300 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100" />
            <span
              aria-hidden
              className="absolute bottom-3.5 left-3.5 inline-flex h-11 items-center gap-2 rounded-full bg-white pl-3.5 pr-4.5 text-[0.9375rem] font-semibold text-ink shadow-[0_8px_20px_-10px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-out group-hover:-translate-y-0.5 sm:bottom-5 sm:left-5"
            >
              <Expand className="h-[18px] w-[18px]" strokeWidth={2.2} />
              {labels.open}
            </span>
          </>
        )}
      </button>
      {isMounted &&
        createPortal(
          <dialog ref={dialogRef} className="pz-viewer" aria-label={alt} data-lenis-prevent>
            {open && <Viewer src={src} alt={alt} ratio={parseRatio(ratio)} placeholder={placeholder} labels={labels} onClose={() => dialogRef.current?.close()} />}
          </dialog>,
          document.body,
        )}
    </>
  );
}

interface ViewerProps {
  src: string;
  alt: string;
  ratio: number;
  placeholder: string | null;
  labels: Labels;
  onClose: () => void;
}

function Viewer({ src, alt, ratio, placeholder, labels, onClose }: ViewerProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const hd = hdSource(src);
  const [full, setFull] = useState<string>(hd ?? withoutMark(src));
  const [loaded, setLoaded] = useState(false);
  const [pct, setPct] = useState(100);
  const [touched, setTouched] = useState(false);
  const [coarse, setCoarse] = useState(true);

  const baseH = BASE_W / ratio;
  // live view, committed size and limits: kept out of React state so a gesture never re-renders
  const view = useRef<View>({ s: 1, x: 0, y: 0 });
  const committed = useRef(1);
  const limits = useRef({ fit: 1, start: 1, max: 4 });
  const naturalW = useRef<number | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const animFrame = useRef<number | undefined>(undefined);
  const reduced = useRef(false);

  const size = () => {
    const stage = stageRef.current;
    return stage ? { w: stage.clientWidth, h: stage.clientHeight } : { w: 1, h: 1 };
  };

  /** Keeps the picture over the stage: centred on an axis where it is smaller, edge to edge where it is larger. */
  const clamp = useCallback(
    (v: View): View => {
      const { w, h } = size();
      const s = Math.min(Math.max(v.s, limits.current.fit), limits.current.max);
      const cw = BASE_W * s;
      const ch = baseH * s;
      const x = cw <= w ? (w - cw) / 2 : Math.min(0, Math.max(w - cw, v.x));
      const y = ch <= h ? (h - ch) / 2 : Math.min(0, Math.max(h - ch, v.y));
      return { s, x, y };
    },
    [baseH],
  );

  /** Draws the view: the committed size as layout, the rest of the zoom as a transform. */
  const paint = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const { s, x, y } = view.current;
    const k = s / committed.current;
    box.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${k})`;
  }, []);

  const commit = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    committed.current = view.current.s;
    box.style.width = `${BASE_W * committed.current}px`;
    box.style.height = `${baseH * committed.current}px`;
    paint();
    setPct(Math.round((view.current.s / limits.current.start) * 100));
  }, [baseH, paint]);

  const settleSoon = useCallback(() => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(commit, SETTLE_MS);
  }, [commit]);

  const setView = useCallback(
    (next: View, settle: "now" | "soon" | "later" = "soon") => {
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
      view.current = clamp(next);
      paint();
      if (settle === "now") commit();
      else if (settle === "soon") settleSoon();
    },
    [clamp, paint, commit, settleSoon],
  );

  /** Zooms to scale `s` keeping the stage point (px, py) still. */
  const zoomAt = useCallback(
    (s: number, px: number, py: number, settle: "now" | "soon" | "later" = "soon") => {
      const v = view.current;
      const target = Math.min(Math.max(s, limits.current.fit), limits.current.max);
      const f = target / v.s;
      setView({ s: target, x: px - (px - v.x) * f, y: py - (py - v.y) * f }, settle);
    },
    [setView],
  );

  /** Eases to a view (buttons, double tap, keys); jumps when motion is reduced. */
  const animateTo = useCallback(
    (target: View) => {
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
      const to = clamp(target);
      if (reduced.current) {
        view.current = to;
        commit();
        return;
      }
      const from = { ...view.current };
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ANIM_MS);
        const e = 1 - Math.pow(1 - t, 4);
        // zoom moves on a log scale, so it feels even
        const s = from.s * Math.pow(to.s / from.s, e);
        view.current = { s, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        paint();
        if (t < 1) animFrame.current = requestAnimationFrame(step);
        else {
          animFrame.current = undefined;
          commit();
        }
      };
      animFrame.current = requestAnimationFrame(step);
    },
    [clamp, commit, paint],
  );

  const zoomedTo = useCallback(
    (s: number, px?: number, py?: number) => {
      const { w, h } = size();
      const cx = px ?? w / 2;
      const cy = py ?? h / 2;
      const v = view.current;
      const target = Math.min(Math.max(s, limits.current.fit), limits.current.max);
      const f = target / v.s;
      return { s: target, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f };
    },
    [],
  );

  /** Works out the fitting, starting and largest scales for the current stage. */
  const measure = useCallback(
    (reset: boolean) => {
      const { w, h } = size();
      const fit = Math.min(w / BASE_W, h / baseH);
      // on a portrait screen a very wide canvas starts filling the height, so its screens are legible; it pans sideways
      // most of the height: the close button and the controls keep their own room above and below
      const fillHeight = (h * START_HEIGHT_SHARE) / baseH;
      const start = h > w && ratio > 2 ? Math.min(fillHeight, fit * 6) : fit;
      const natural = naturalW.current ?? BASE_W * 2.4;
      // 1.5 image pixels per CSS pixel at most, and never less than twice the start
      const max = Math.max((natural / BASE_W) * 1.5, start * 2);
      limits.current = { fit, start, max };
      if (reset) {
        const s = start;
        view.current = clamp({ s, x: (w - BASE_W * s) / 2, y: (h - baseH * s) / 2 });
        if (h > w && ratio > 2) view.current = clamp({ ...view.current, x: 0 });
      } else {
        view.current = clamp(view.current);
      }
      commit();
    },
    [baseH, ratio, clamp, commit],
  );

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    measure(true);
    const onResize = () => measure(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(settleTimer.current);
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
    };
  }, [measure]);

  /* ---------- pointers: drag, pinch, double tap ---------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch: { d: number; s: number; mx: number; my: number; vx: number; vy: number } | null = null;
    let drag: { x: number; y: number; vx: number; vy: number; moved: boolean } | null = null;
    let lastTap = { t: 0, x: 0, y: 0 };

    const local = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const startPinch = () => {
      const [a, b] = [...pointers.values()];
      const v = view.current;
      pinch = { d: Math.hypot(b.x - a.x, b.y - a.y), s: v.s, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, vx: v.x, vy: v.y };
      drag = null;
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      stage.setPointerCapture(e.pointerId);
      const p = local(e);
      pointers.set(e.pointerId, p);
      setTouched(true);
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
      if (pointers.size === 2) startPinch();
      else if (pointers.size === 1) drag = { x: p.x, y: p.y, vx: view.current.x, vy: view.current.y, moved: false };
      stage.dataset.dragging = "true";
    };
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pinch && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const s = Math.min(Math.max(pinch.s * (d / pinch.d), limits.current.fit * 0.85), limits.current.max * 1.15);
        const f = s / pinch.s;
        // the point under the fingers' midpoint stays under it, and the midpoint can move the picture too
        view.current = { s, x: mx - (pinch.mx - pinch.vx) * f, y: my - (pinch.my - pinch.vy) * f };
        paint();
      } else if (drag) {
        const dx = p.x - drag.x;
        const dy = p.y - drag.y;
        if (Math.hypot(dx, dy) > TAP_SLOP) drag.moved = true;
        view.current = clamp({ s: view.current.s, x: drag.vx + dx, y: drag.vy + dy });
        paint();
      }
    };
    const up = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.delete(e.pointerId);
      if (pinch) {
        if (pointers.size < 2) {
          pinch = null;
          // back inside the limits, eased
          animateTo(clamp(view.current));
          const rest = [...pointers.values()][0];
          if (rest) drag = { x: rest.x, y: rest.y, vx: view.current.x, vy: view.current.y, moved: true };
        }
        return;
      }
      if (drag && !drag.moved) {
        const now = performance.now();
        if (now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < TAP_SLOP * 3) {
          const { start } = limits.current;
          const zoomedIn = view.current.s > start * 1.2;
          animateTo(zoomedIn ? zoomedTo(start) : zoomedTo(start * DOUBLE_TAP_ZOOM, p.x, p.y));
          lastTap = { t: 0, x: 0, y: 0 };
        } else lastTap = { t: now, x: p.x, y: p.y };
      }
      drag = null;
      if (pointers.size === 0) delete stage.dataset.dragging;
      settleSoon();
    };

    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setTouched(true);
      const r = stage.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const lines = e.deltaMode === 1 ? 16 : 1;
      // a trackpad pinch arrives as a wheel with ctrlKey; a mouse wheel moves in whole notches without a sideways part
      const mouseWheel = e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY * lines) >= 40;
      if (e.ctrlKey || e.metaKey || mouseWheel) {
        const factor = Math.exp((-e.deltaY * lines * (e.ctrlKey ? 0.01 : 0.0025)));
        zoomAt(view.current.s * factor, px, py);
      } else {
        setView({ s: view.current.s, x: view.current.x - e.deltaX * lines, y: view.current.y - e.deltaY * lines }, "later");
      }
    };

    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", wheel, { passive: false });
    // Safari's own pinch gestures would zoom the whole page
    const stopGesture = (e: Event) => e.preventDefault();
    stage.addEventListener("gesturestart", stopGesture);
    stage.addEventListener("gesturechange", stopGesture);
    return () => {
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      stage.removeEventListener("wheel", wheel);
      stage.removeEventListener("gesturestart", stopGesture);
      stage.removeEventListener("gesturechange", stopGesture);
    };
  }, [animateTo, clamp, paint, settleSoon, setView, zoomAt, zoomedTo]);

  const onKey = (e: React.KeyboardEvent) => {
    const v = view.current;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => animateTo({ ...v, x: v.x + KEY_PAN }),
      ArrowRight: () => animateTo({ ...v, x: v.x - KEY_PAN }),
      ArrowUp: () => animateTo({ ...v, y: v.y + KEY_PAN }),
      ArrowDown: () => animateTo({ ...v, y: v.y - KEY_PAN }),
      "+": () => animateTo(zoomedTo(v.s * STEP)),
      "=": () => animateTo(zoomedTo(v.s * STEP)),
      "-": () => animateTo(zoomedTo(v.s / STEP)),
      "0": () => animateTo(startView()),
    };
    const action = keys[e.key];
    if (action) {
      e.preventDefault();
      setTouched(true);
      action();
    }
  };

  const startView = () => {
    const { w, h } = size();
    const s = limits.current.start;
    const wide = h > w && ratio > 2;
    return { s, x: wide ? 0 : (w - BASE_W * s) / 2, y: (h - baseH * s) / 2 };
  };

  const onFullLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    naturalW.current = e.currentTarget.naturalWidth;
    setLoaded(true);
    measure(false);
  };
  // no AVIF beside this image, or the browser can't read it: the original file
  const onFullError = () => {
    const original = withoutMark(src);
    if (full !== original) setFull(original);
  };

  return (
    <div className="pz-frame" onKeyDown={onKey}>
      <div ref={stageRef} className="pz-stage" role="group" aria-label={alt} tabIndex={0}>
        <div ref={boxRef} className="pz-box" style={{ width: BASE_W, height: baseH }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {placeholder && !loaded && <img src={placeholder} alt="" aria-hidden className="pz-img" draggable={false} />}
          {/* a plain img: the AVIF is already compressed for this, so the image optimizer is not in the way */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={full} alt={alt} className="pz-img" draggable={false} decoding="async" onLoad={onFullLoad} onError={onFullError} style={{ opacity: loaded ? 1 : 0 }} />
        </div>
      </div>

      <button type="button" onClick={onClose} aria-label={labels.close} className="pz-close">
        <X className="h-5 w-5" strokeWidth={2.25} />
      </button>

      <div className="pz-bar">
        <div className="pz-controls">
          <button type="button" onClick={() => animateTo(zoomedTo(view.current.s / STEP))} aria-label={labels.zoomOut} className="pz-btn">
            <Minus className="h-5 w-5" strokeWidth={2.25} />
          </button>
          <output className="pz-pct" aria-label={labels.scale} aria-live="polite">
            {pct}%
          </output>
          <button type="button" onClick={() => animateTo(zoomedTo(view.current.s * STEP))} aria-label={labels.zoomIn} className="pz-btn">
            <Plus className="h-5 w-5" strokeWidth={2.25} />
          </button>
          <button type="button" onClick={() => animateTo(startView())} className="pz-fit">
            {labels.fit}
          </button>
        </div>
        <p className="pz-hint" data-hidden={touched || undefined}>
          {coarse ? labels.hint : labels.hintPointer}
        </p>
      </div>
      {!loaded && <span className="pz-loading" aria-hidden />}
    </div>
  );
}
