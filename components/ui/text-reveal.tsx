"use client";

import { leftSpace } from "@/lib/optical-margin";
import { OpticalText } from "@/components/ui/optical-text";
import { useRef, type ElementType } from "react";
import { motion, useScroll, useTransform, type MotionValue, type Variants } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { AT_REST, EASE, shiftY } from "@/lib/motion";

const TAGS = {
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  span: motion.span,
  p: motion.p,
} as const;

const MASK_TOP = "0.12em";
const MASK_BOTTOM = "0.22em";

/**
 * Below the mask altogether: past its bottom padding, and as far again as letters can stand above their line box.
 * A word waiting any higher shows the tips of its tall letters as a thin line on the mask's lower edge.
 */
const BELOW_MASK = `calc(100% + ${MASK_TOP} + ${MASK_BOTTOM})`;

const wordVariants: Variants = {
  hidden: { transform: shiftY(BELOW_MASK) },
  show: { transform: AT_REST, transition: { duration: 0.72, ease: EASE } },
};

/**
 * Masked, word-by-word rise. Parent-driven variants + staggerChildren so a
 * single in-view observer triggers the whole line (reliable across browsers).
 */
export function TextReveal({
  text,
  className,
  as = "h2",
  delay = 0,
  stagger = 0.045,
}: {
  text: string;
  className?: string;
  as?: keyof typeof TAGS;
  delay?: number;
  stagger?: number;
}) {
  const rm = useReducedMotion();
  const words = text.split(" ");
  const Comp = TAGS[as];

  if (rm) {
    const Plain = as as ElementType;
    return <Plain className={className}><OpticalText text={text} /></Plain>;
  }

  return (
    <Comp
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      {words.map((w, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden"
          // Pad the mask (and cancel it with negative margins) so ascenders,
          // descenders and diacritics — Ş, ç, ğ, İ — aren't clipped at tight line-heights.
          // The side margins line the first letter of every line up with the container's edge: each word is
          // pulled left by its own empty space, and the word before it makes room for that.
          style={{
            verticalAlign: "bottom",
            padding: `${MASK_TOP} 0 ${MASK_BOTTOM}`,
            margin: `-${MASK_TOP} ${leftSpace(words[i + 1] ?? "")}em -${MASK_BOTTOM} ${-leftSpace(w)}em`,
          }}
        >
          <motion.span className="inline-block" variants={wordVariants}>
            {w}
          </motion.span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Comp>
  );
}

/** Grey -> solid word fill driven by scroll progress. */
export function FillText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "start 0.4"],
  });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className} style={{ display: "flex", flexWrap: "wrap" }}>
      {words.map((w, i) => {
        const start = i / words.length;
        const end = start + 1 / words.length;
        return (
          <FillWord key={i} progress={scrollYProgress} range={[start, end]}>
            {w}
          </FillWord>
        );
      })}
    </p>
  );
}

function FillWord({
  progress,
  range,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number];
  children: string;
}) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return (
    <span className="relative mr-[0.26em] mt-[0.04em]">
      <motion.span style={{ opacity }}>{children}</motion.span>
    </span>
  );
}
