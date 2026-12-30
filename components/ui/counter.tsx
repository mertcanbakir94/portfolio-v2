"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { EASE } from "@/lib/motion";

interface CounterProps {
  to: number;
  from?: number;
  duration?: number;
  className?: string;
  decimals?: number;
  suffix?: string;
  prefix?: string;
}

/**
 * Count-up number triggered when scrolled into view.
 * Server HTML (and reduced motion) shows the final value, so the real
 * number is never hidden behind JavaScript. An interrupted animation
 * always lands on the final value.
 */
export function Counter({ to, from = 0, duration = 1.6, className, decimals, suffix = "", prefix = "" }: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const digitsRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const rm = useReducedMotion();
  const started = useRef(false);
  const format = (n: number) => (decimals != null ? n.toFixed(decimals) : Math.round(n).toString());
  const show = (n: number) => {
    // Written straight to the text node: a React render per animation frame did nothing but this.
    if (digitsRef.current) digitsRef.current.textContent = `${prefix}${format(n)}${suffix}`;
  };

  useEffect(() => {
    if (started.current) return;
    if (rm) {
      show(to);
      return;
    }
    if (!inView) {
      show(from); // off-screen: wait at the start value
      return;
    }
    started.current = true;
    const controls = animate(from, to, { duration, ease: EASE, onUpdate: show });
    return () => {
      controls.stop();
      show(to);
    };
  }, [inView, rm, from, to, duration]);

  // Server HTML shows the final value (one text node, so React never touches it again while the props
  // stay the same); the effect above then writes the running digits, or the final value with reduced motion. Assistive tech and text readers get the final value: the running
  // digits would read "0+" off-screen.
  return (
    <span ref={ref} className={className}>
      <span ref={digitsRef} aria-hidden>
        {`${prefix}${format(to)}${suffix}`}
      </span>
      <span className="sr-only">
        {prefix}
        {format(to)}
        {suffix}
      </span>
    </span>
  );
}
