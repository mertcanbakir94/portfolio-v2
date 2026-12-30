import type { Variants } from "motion/react";

// Signature easings (expo-out feel)
export const EASE = [0.16, 1, 0.3, 1] as const;
export const EASE_QUINT = [0.83, 0, 0.17, 1] as const;
export const EASE_POWER = [0.65, 0.05, 0, 1] as const;

/*
 * Entrances animate `transform` as one string rather than Motion's x / y / scale shorthands.
 * Motion hands `transform` and `opacity` to the browser (Web Animations API), which runs them on the
 * compositor: they keep a steady 120fps even while the main thread is busy (hydration, a case study
 * mounting, Lenis). The shorthands are recomposed in JavaScript and written to the style every frame.
 * "none" is the resting state, so a finished entrance leaves no transform (and no stacking context) behind.
 * Use it only after a lone translate: Motion turns "none" into the other keyframe with every number set
 * to 0, which for a scale() means scale(0). A transform with a scale names its resting value in full
 * ("translateY(0px) scale(1)").
 */
export const AT_REST = "none";
export const shiftY = (offset: number | string) => `translateY(${typeof offset === "number" ? `${offset}px` : offset})`;
export const shiftX = (offset: number) => `translateX(${offset}px)`;

export const viewportOnce = { once: true, margin: "-12% 0px" } as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.85, ease: EASE } },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.9, ease: EASE } },
};

export const staggerParent = (stagger = 0.08, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

/**
 * The number a count-up shows (components/ui/counter.tsx). With reduced motion it is the final
 * value whatever the animation's own value is: the setting is only known after hydration, by
 * which time the number may already be waiting at its start value for a count that never runs.
 */
export function countUpValue(animated: number, to: number, reducedMotion: boolean): number {
  return reducedMotion ? to : animated;
}
