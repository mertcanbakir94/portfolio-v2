"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { IconArrowUpRight } from "@/components/ui/icons";

/** Trails the pointer a touch behind, so the tag feels attached rather than glued. */
const FOLLOW_SPRING = { stiffness: 520, damping: 38, mass: 0.35 };
const POP_SPRING = { type: "spring" as const, stiffness: 420, damping: 24 };

/** accent by default; ink over surfaces that are already accent-coloured, where an orange tag would vanish */
export type BadgeTone = "accent" | "ink";

const TONE_CLS: Record<BadgeTone, string> = {
  accent: "bg-accent text-ink shadow-[0_8px_24px_rgba(255,90,31,0.35)]",
  ink: "bg-ink text-white shadow-[0_8px_24px_rgba(10,10,10,0.35)]",
};

const ACCENT_RGB = [0xff, 0x5a, 0x1f];
/** Colour distance under which a surface counts as "accent-like". */
const ACCENT_CLOSE = 90;

/** Ink tag over accent-like surfaces (e.g. an orange cover), accent tag everywhere else. */
export function toneFor(field: string): BadgeTone {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(field.trim());
  if (!m) return "accent";
  const d = Math.hypot(...m.slice(1).map((h, i) => parseInt(h, 16) - ACCENT_RGB[i]));
  return d < ACCENT_CLOSE ? "ink" : "accent";
}

interface CursorBadgeProps {
  x: MotionValue<number>;
  y: MotionValue<number>;
  visible: boolean;
  label: string;
  tone: BadgeTone;
  /** shown after the label; the arrow by default */
  icon?: ReactNode;
  /** z-index class; raise it when the tag has to show above an overlay such as the project sheet */
  layerClassName?: string;
}

const DEFAULT_LAYER = "z-[60]";

/** Small accent tag that sits beside the cursor over project cards. Decorative only (the cards are real links). */
export function CursorBadge({ x, y, visible, label, tone, icon, layerClassName = DEFAULT_LAYER }: CursorBadgeProps) {
  const rm = useReducedMotion();
  return (
    <motion.div aria-hidden style={{ x, y }} className={`pointer-events-none fixed left-0 top-0 ${layerClassName}`}>
      <AnimatePresence>
        {visible && (
          <motion.span
            // one transform string, so the pop runs as a browser animation (see AT_REST in lib/motion.ts)
            initial={rm ? { opacity: 0 } : { transform: "scale(0) rotate(-20deg)", opacity: 0 }}
            animate={rm ? { opacity: 1 } : { transform: "scale(1) rotate(0deg)", opacity: 1 }}
            exit={rm ? { opacity: 0 } : { transform: "scale(0) rotate(20deg)", opacity: 0 }}
            transition={rm ? { duration: 0.15 } : POP_SPRING}
            className={`ml-4 mt-4 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors duration-200 ${TONE_CLS[tone]}`}
          >
            {label}
            {icon ?? <IconArrowUpRight className="h-3.5 w-3.5" />}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

interface CursorBadgeState {
  x: MotionValue<number>;
  y: MotionValue<number>;
  visible: boolean;
  tone: BadgeTone;
  /** put on the element that contains the cards: tracks the pointer */
  onPointerMove: (e: PointerEvent) => void;
  /**
   * Call when a card is entered, with its background colour and the pointer event: the tag
   * appears right at the pointer (a card can slide under a still pointer while the page scrolls,
   * and no move event comes to place it).
   */
  show: (field?: string, at?: PointerEvent) => void;
  hide: () => void;
}

/**
 * Pointer tracking for CursorBadge. Only active on devices that can hover with a
 * precise pointer (mouse, trackpad) — touch screens never see the tag.
 */
export function useCursorBadge(): CursorBadgeState {
  const rm = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, FOLLOW_SPRING);
  const springY = useSpring(rawY, FOLLOW_SPRING);
  const [canHover, setCanHover] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [tone, setTone] = useState<BadgeTone>("accent");
  // true right after entering a card: the next move places the tag at the cursor instead of flying it in
  const fresh = useRef(true);
  // the card under the pointer and where the pointer last was, to notice a scroll moving the card away
  const target = useRef<Element | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setCanHover(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      last.current = { x: e.clientX, y: e.clientY };
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (fresh.current) {
        springX.jump(e.clientX);
        springY.jump(e.clientY);
        fresh.current = false;
      }
    },
    [rawX, rawY, springX, springY],
  );

  const show = useCallback(
    (field?: string, at?: PointerEvent) => {
      fresh.current = true;
      if (at) {
        // place it now, at the pointer, instead of where the pointer last moved
        last.current = { x: at.clientX, y: at.clientY };
        target.current = at.currentTarget instanceof Element ? at.currentTarget : null;
        rawX.set(at.clientX);
        rawY.set(at.clientY);
        springX.jump(at.clientX);
        springY.jump(at.clientY);
        fresh.current = false;
      }
      setTone(field ? toneFor(field) : "accent");
      setHovering(true);
    },
    [rawX, rawY, springX, springY],
  );
  const hide = useCallback(() => {
    setHovering(false);
    fresh.current = true;
    target.current = null;
  }, []);

  // A scroll can carry the card away from a pointer that does not move, and browsers send the
  // leave event late (Safari only on the next move): check what is under the pointer once a frame.
  useEffect(() => {
    if (!hovering) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const point = last.current;
        const card = target.current;
        if (!point || !card) return;
        const under = document.elementFromPoint(point.x, point.y);
        if (!under || !card.contains(under)) hide();
      });
    };
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [hovering, hide]);

  return { x: rm ? rawX : springX, y: rm ? rawY : springY, visible: canHover && hovering, tone, onPointerMove, show, hide };
}
