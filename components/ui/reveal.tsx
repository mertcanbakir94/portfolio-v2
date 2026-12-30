"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import type { ReactNode } from "react";
import { AT_REST, EASE, shiftY, viewportOnce } from "@/lib/motion";

const MAP = {
  div: motion.div,
  span: motion.span,
  li: motion.li,
  section: motion.section,
  p: motion.p,
} as const;

type Props = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: keyof typeof MAP;
  /** how far into the screen it has to come before it shows, as an IntersectionObserver margin */
  margin?: string;
  /** marks a dark surface for the header's colour switch */
  "data-surface"?: "dark";
};

export function Reveal({ children, className, delay = 0, y = 26, as = "div", margin = viewportOnce.margin, "data-surface": surface }: Props) {
  const rm = useReducedMotion();
  const Comp = MAP[as];
  return (
    <Comp
      className={className}
      data-surface={surface}
      initial={rm ? false : { opacity: 0, transform: shiftY(y) }}
      whileInView={{ opacity: 1, transform: AT_REST }}
      viewport={{ ...viewportOnce, margin }}
      transition={{ duration: 0.85, ease: EASE, delay }}
    >
      {children}
    </Comp>
  );
}
