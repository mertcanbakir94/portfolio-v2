/*
 * Scroll-position checks for the header without layout reads on scroll frames.
 *
 * The header used to read every section's and every dark surface's getBoundingClientRect on each
 * scroll frame. Each of those reads made the browser recalculate style and layout in the middle of
 * the frame (a forced layout), on top of the one it does anyway before painting. IntersectionObserver
 * gets the same answers from the browser's own geometry pass, off the frame's critical path.
 * The pure parts live here so they can be tested without a browser.
 */

/** A horizontal extent on screen, in CSS px. */
export interface Span {
  left: number;
  right: number;
}

/**
 * rootMargin for an IntersectionObserver whose root is a 1px-high line across the viewport at `y`.
 * An element intersects it exactly while it covers that line.
 */
export function lineRootMargin(y: number, viewportHeight: number): string {
  const top = Math.max(0, Math.round(y));
  const bottom = Math.max(0, Math.round(viewportHeight - top - 1));
  return `-${top}px 0px -${bottom}px 0px`;
}

/** How far above the viewport the "above the line" root reaches: further than any page is long. */
const FAR_ABOVE_PX = 1_000_000;

/**
 * rootMargin for an IntersectionObserver whose root runs from far above the viewport down to `y`.
 * An element intersects it while any part of it is above that line, i.e. while its top has passed it.
 * Unlike a thin line, a section that a jump carries straight across still ends up on the right side.
 */
export function aboveLineRootMargin(y: number, viewportHeight: number): string {
  const bottom = Math.max(0, Math.round(viewportHeight - y));
  return `${FAR_ABOVE_PX}px 0px -${bottom}px 0px`;
}

/**
 * How many of the sample points along a bar (fractions of its width) lie on one of the spans.
 * Several points, so a grid gutter under the bar's centre can't hide a dark card.
 */
export function coveredPoints(spans: Iterable<Span>, barLeft: number, barWidth: number, samples: readonly number[]): number {
  const list = [...spans];
  return samples.filter((f) => {
    const x = barLeft + barWidth * f;
    return list.some((s) => x >= s.left && x <= s.right);
  }).length;
}

/**
 * The active item: the last section (in page order) whose top has passed the activation line;
 * at the very bottom of the page the last item wins (the final section may be too short to reach the line).
 */
export function activeItem<T>(sections: readonly { item: T; passed: boolean }[], atBottom: boolean): T | null {
  let current: T | null = null;
  for (const s of sections) if (s.passed) current = s.item;
  if (atBottom && current !== null && sections.length > 0) return sections[sections.length - 1].item;
  return current;
}
