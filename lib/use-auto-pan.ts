"use client";

import { useEffect, type RefObject } from "react";
import { animate } from "motion/react";

/** seconds a full pass from one end to the other takes */
const PASS_SECONDS = 3.6;
/** milliseconds the element rests at each end, and after a touch that did not move it */
const HOLD_MS = 1600;
/** milliseconds between coming into view and the first pass */
const START_DELAY_MS = 600;
/** share of the element that has to be on screen before it moves */
const IN_VIEW_SHARE = 0.5;
/** eases in and out, so a pass neither jumps off nor stops dead */
const PASS_EASE = [0.65, 0, 0.35, 1] as const;
/** pixels the position has to change under a touch before it counts as scrolling by hand */
const MOVED_PX = 2;

/**
 * Pans a sideways-scrolling element back and forth while it is on screen, so content that
 * does not fit shows itself. The reader stays in charge: a touch or a press pauses the
 * motion, and scrolling it by hand (finger, mouse, horizontal wheel or keys) ends it for
 * good. Does nothing when the content fits or when `enabled` is false.
 */
export function useAutoPan(ref: RefObject<HTMLElement | null>, enabled: boolean): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    let controls: ReturnType<typeof animate> | undefined;
    let timer: number | undefined;
    let direction: 1 | -1 = 1;
    let isVisible = false;
    let isHeld = false;
    let isOver = false;
    /** scroll position when the reader touched it */
    let heldAt = 0;

    const halt = () => {
      controls?.stop();
      controls = undefined;
      window.clearTimeout(timer);
      timer = undefined;
    };

    const pass = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (isOver || isHeld || !isVisible || max <= 0) return;
      const target = direction === 1 ? max : 0;
      const share = Math.abs(target - el.scrollLeft) / max;
      controls = animate(el.scrollLeft, target, {
        duration: PASS_SECONDS * share,
        ease: PASS_EASE,
        onUpdate: (x) => {
          el.scrollLeft = x;
        },
        onComplete: () => {
          controls = undefined;
          direction = direction === 1 ? -1 : 1;
          timer = window.setTimeout(pass, HOLD_MS);
        },
      });
    };

    const end = () => {
      isOver = true;
      halt();
    };
    const hold = () => {
      isHeld = true;
      halt();
      heldAt = el.scrollLeft;
    };
    const release = () => {
      if (!isHeld) return;
      isHeld = false;
      if (!isOver) timer = window.setTimeout(pass, HOLD_MS);
    };
    // while it is held nothing of ours moves it, so a change of position is the reader's
    const onScroll = () => {
      if (isHeld && Math.abs(el.scrollLeft - heldAt) > MOVED_PX) end();
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) end();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        halt();
        if (isVisible) timer = window.setTimeout(pass, START_DELAY_MS);
      },
      { threshold: IN_VIEW_SHARE },
    );
    observer.observe(el);

    const passive = { passive: true } as const;
    el.addEventListener("touchstart", hold, passive);
    el.addEventListener("touchend", release, passive);
    el.addEventListener("touchcancel", release, passive);
    el.addEventListener("mousedown", hold);
    window.addEventListener("mouseup", release);
    el.addEventListener("scroll", onScroll, passive);
    el.addEventListener("wheel", onWheel, passive);
    el.addEventListener("keydown", end);

    return () => {
      observer.disconnect();
      halt();
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchend", release);
      el.removeEventListener("touchcancel", release);
      el.removeEventListener("mousedown", hold);
      window.removeEventListener("mouseup", release);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", end);
    };
  }, [ref, enabled]);
}
