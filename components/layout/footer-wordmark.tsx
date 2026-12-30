"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Edge-to-edge name pinned to the very bottom of the page.
 * The glyphs are cropped at the bottom edge and fade into the page colour;
 * as the footer scrolls in, the name rises into place (static with reduced motion).
 */
export function FooterWordmark({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const rm = useReducedMotion();
  // The wordmark itself is short (≈ 0.66em), so tracking only its own box gave
  // a few dozen pixels of travel on phones. Start while it is still 35% of a
  // viewport below the fold so the rise spans a real stretch of scrolling.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 135%", "end end"] });
  const y = useTransform(scrollYProgress, [0, 1], rm ? ["0%", "0%"] : ["70%", "0%"]);

  return (
    <div ref={ref} aria-hidden className="footer-wordmark pointer-events-none relative select-none overflow-hidden">
      <motion.p style={{ y }} className="footer-wordmark__text">
        {text}
      </motion.p>
    </div>
  );
}
