/* ============================================================
   Pure maths behind sideways swiping (lib/use-swipe.ts): which
   axis a touch belongs to, which card a swipe lands on and where
   that card sits when it is centred. No DOM here, so it is tested
   on its own (tests/unit/swipe.test.ts).
   ============================================================ */

export type Axis = "x" | "y";

/** Pixels a finger has to travel before the gesture is given to one axis. */
export const AXIS_LOCK_PX = 8;
/** Pixels of travel that move a card strip on to the next card, however slowly. */
export const STEP_DISTANCE_PX = 40;
/** Finger speed (px per ms) that moves a card strip on to the next card, however short the swipe. */
export const STEP_VELOCITY = 0.3;
/** How far a free scroller glides after the finger lifts: milliseconds of travel at the release speed. */
export const GLIDE_MS = 260;

/**
 * The axis a touch belongs to, decided once from its first clear movement: the larger of the
 * two distances wins. `null` while the finger has not yet moved far enough to tell.
 */
export function lockAxis(dx: number, dy: number, threshold = AXIS_LOCK_PX): Axis | null {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < threshold) return null;
  return ax > ay ? "x" : "y";
}

/** Index of the centre closest to `point`; -1 for an empty list. */
export function nearestIndex(centres: readonly number[], point: number): number {
  let best = -1;
  let bestDistance = Infinity;
  centres.forEach((centre, index) => {
    const distance = Math.abs(centre - point);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

/**
 * The card a swipe lands on: at most one step from where it started, so cards go by one at a
 * time. A swipe that travelled far enough or fast enough moves on; anything less stays put.
 * `dx` and `velocity` follow the finger: a finger moving left (negative) goes to the next card.
 */
export function stepTarget(start: number, dx: number, velocity: number, count: number): number {
  if (count <= 0) return 0;
  const far = Math.abs(dx) >= STEP_DISTANCE_PX;
  const fast = Math.abs(velocity) >= STEP_VELOCITY;
  const direction = Math.sign(far ? dx : velocity);
  const target = (far || fast) && direction !== 0 ? start - direction : start;
  return clamp(target, 0, count - 1);
}

/** The scroll position that puts `centre` in the middle of a box `width` wide, kept within what can scroll. */
export function centredScroll(centre: number, width: number, maxScroll: number): number {
  return clamp(Math.round(centre - width / 2), 0, Math.max(0, maxScroll));
}

/** Where a free scroller comes to rest after a release at `velocity` (px per ms, finger direction). */
export function glideScroll(scrollLeft: number, velocity: number, maxScroll: number): number {
  return clamp(Math.round(scrollLeft - velocity * GLIDE_MS), 0, Math.max(0, maxScroll));
}

/** Finger speed in px per ms over the recent samples (oldest first); 0 without two samples apart in time. */
export function releaseVelocity(samples: readonly { t: number; x: number }[]): number {
  if (samples.length < 2) return 0;
  const first = samples[0];
  const last = samples[samples.length - 1];
  const dt = last.t - first.t;
  return dt > 0 ? (last.x - first.x) / dt : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
