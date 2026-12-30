/* ============================================================
   The drift of a row of photos: a CSS animation (globals.css,
   .photo-track) that the browser runs by itself. This only
   changes its speed, so that a row slows down to a stop and
   picks up again instead of freezing and jumping off. Script
   runs for the moment of the change, never while a row cruises.
   ============================================================ */

/** A row comes in fast the first time it is seen and settles into its cruising speed. */
const ENTER_RATE = 9;
const ENTER_MS = 1800;
/** Below this a row moves less than a pixel in a while: as good as standing still. */
const SLOWEST = 0.001;

export interface Drift {
  /** Changes the speed to `rate` (0 stands still, 1 cruises) over `ms`. */
  glide: (rate: 0 | 1, ms: number) => void;
  /** Stops at once, for a row nobody can see. */
  rest: () => void;
}

export function createDrift(track: HTMLElement): Drift {
  let frame = 0;
  let current = 0;
  let hasEntered = false;
  // looked up each time: there is none with reduced motion, and that setting can change
  const animation = () => track.getAnimations().find((one) => one instanceof CSSAnimation);

  return {
    glide(rate, ms) {
      const drift = animation();
      if (!drift) return;
      cancelAnimationFrame(frame);
      const isEntrance = rate === 1 && !hasEntered;
      const from = isEntrance ? ENTER_RATE : current;
      const duration = isEntrance ? ENTER_MS : ms;
      hasEntered ||= isEntrance;
      if (from === rate) return;
      if (drift.playState !== "running") drift.play();

      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, Math.max(0, now - start) / duration);
        current = from + (rate - from) * (1 - (1 - progress) ** 3);
        if (progress === 1 && rate === 0) {
          current = 0;
          drift.pause();
          return;
        }
        drift.updatePlaybackRate(Math.max(current, SLOWEST));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      step(start);
    },
    rest() {
      cancelAnimationFrame(frame);
      current = 0;
      animation()?.pause();
    },
  };
}
