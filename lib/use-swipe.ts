"use client";

import { useEffect, type RefObject } from "react";
import { animate } from "motion/react";
import { centredScroll, glideScroll, lockAxis, nearestIndex, releaseVelocity, stepTarget, type Axis } from "@/lib/swipe";

/** Seconds a strip takes to settle on its card (or a free scroller to glide to rest) after the finger lifts. */
const SETTLE_SECONDS = 0.38;
/** Decelerates hard at the end, as a native scroll does. */
const SETTLE_EASE = [0.22, 1, 0.36, 1] as const;
/** Only the last stretch of the drag decides the release speed. */
const VELOCITY_WINDOW_MS = 100;
/** What the browser may still do itself under a finger: scroll the page vertically. */
const TOUCH_ACTION = "pan-y";

export interface SwipeOptions {
  /**
   * Selector (from the scroller) of the cards of a strip: each swipe moves exactly one card on and
   * centres it. Without it the content scrolls freely and glides to a stop.
   */
  items?: string;
}

interface Gesture {
  x: number;
  y: number;
  left: number;
  axis: Axis | null;
  /** card centred when the touch began (strips only) */
  index: number;
  samples: { t: number; x: number }[];
}

/**
 * Sideways scrolling by touch that never fights the page. The scroller must hide its vertical
 * overflow (`overflow-y: hidden`) wherever it scrolls sideways: left at `auto`, Chrome hands a
 * vertical swipe to the box itself under `pan-y`, and the page does not move. The first clear movement of a finger
 * decides the axis: up or down scrolls the page and leaves the scroller alone; sideways moves only
 * the scroller and holds the page still. A card strip then settles one card on, centred; free
 * content glides to rest. Mouse, trackpad and keys keep the browser's own scrolling.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, { items }: SwipeOptions = {}): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // sideways panning is ours from here on; set after hydration, so without script the box still scrolls natively
    el.style.touchAction = TOUCH_ACTION;
    const swipe = swipeController(el, items);
    const passive = { passive: true } as const;
    el.addEventListener("touchstart", swipe.start, passive);
    // not passive: a sideways drag has to keep the page from moving
    el.addEventListener("touchmove", swipe.move, { passive: false });
    el.addEventListener("touchend", swipe.end, passive);
    el.addEventListener("touchcancel", swipe.end, passive);
    return () => {
      swipe.stop();
      el.style.touchAction = "";
      el.removeEventListener("touchstart", swipe.start);
      el.removeEventListener("touchmove", swipe.move);
      el.removeEventListener("touchend", swipe.end);
      el.removeEventListener("touchcancel", swipe.end);
    };
  }, [ref, items]);
}

const maxScroll = (el: HTMLElement) => el.scrollWidth - el.clientWidth;

/** Horizontal centre of each card, in the scroller's own scroll coordinates. */
export function cardCentres(el: HTMLElement, items: string): number[] {
  const box = el.getBoundingClientRect();
  return Array.from(el.querySelectorAll<HTMLElement>(items)).map((card) => {
    const r = card.getBoundingClientRect();
    return r.left - box.left + el.scrollLeft + r.width / 2;
  });
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function swipeController(el: HTMLElement, items: string | undefined) {
  let gesture: Gesture | null = null;
  let settling: ReturnType<typeof animate> | undefined;

  const stop = () => {
    settling?.stop();
    settling = undefined;
  };

  const settleTo = (left: number) => {
    const done = () => {
      settling = undefined;
      el.style.scrollSnapType = "";
    };
    if (reducedMotion() || Math.abs(left - el.scrollLeft) < 1) {
      el.scrollLeft = left;
      return done();
    }
    settling = animate(el.scrollLeft, left, { duration: SETTLE_SECONDS, ease: SETTLE_EASE, onUpdate: (x) => (el.scrollLeft = x), onComplete: done });
  };

  const start = (e: TouchEvent) => {
    // a box that fits needs nothing; a second finger is not a swipe
    if (e.touches.length !== 1 || maxScroll(el) <= 1) return void (gesture = null);
    stop();
    const t = e.touches[0];
    const index = items ? nearestIndex(cardCentres(el, items), el.scrollLeft + el.clientWidth / 2) : -1;
    gesture = { x: t.clientX, y: t.clientY, left: el.scrollLeft, axis: null, index, samples: [{ t: e.timeStamp, x: t.clientX }] };
  };

  const move = (e: TouchEvent) => {
    if (!gesture || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - gesture.x;
    gesture.axis ??= lockAxis(dx, t.clientY - gesture.y);
    if (gesture.axis !== "x") return;
    if (e.cancelable) e.preventDefault();
    // CSS snapping would pull the box back on every frame of a hand-driven drag
    el.style.scrollSnapType = "none";
    el.scrollLeft = Math.min(maxScroll(el), Math.max(0, gesture.left - dx));
    gesture.samples = [...gesture.samples.filter((s) => e.timeStamp - s.t <= VELOCITY_WINDOW_MS), { t: e.timeStamp, x: t.clientX }];
  };

  const end = (e: TouchEvent) => {
    const g = gesture;
    gesture = null;
    if (!g || g.axis !== "x") return;
    const velocity = releaseVelocity(g.samples);
    if (!items || g.index < 0) return settleTo(glideScroll(el.scrollLeft, velocity, maxScroll(el)));
    const centres = cardCentres(el, items);
    const dx = (e.changedTouches[0]?.clientX ?? g.x) - g.x;
    const target = stepTarget(g.index, dx, velocity, centres.length);
    settleTo(centredScroll(centres[target], el.clientWidth, maxScroll(el)));
  };

  return { start, move, end, stop };
}
