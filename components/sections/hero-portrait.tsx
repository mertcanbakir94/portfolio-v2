"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import portrait from "@/assets/portrait.webp";

/** After a finger lifts, the colour stays this long, so a quick tap is seen too. */
const TOUCH_LINGER_MS = 1200;

/**
 * The portrait above the name: a circle two layout columns wide on phones and tablets, so its edges
 * sit on the column guides, and 128px from lg (.hero-portrait in globals.css). Grey at rest, in colour under the mouse or a finger.
 * Pointer events rather than :hover: a touch screen has no hover, and its browsers leave :hover
 * stuck after a tap.
 */
export function HeroPortrait({ name }: { name: string }) {
  const [lit, setLit] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const enter = () => {
    clearTimeout(timer.current);
    setLit(true);
  };
  const leave = (event: PointerEvent) => {
    clearTimeout(timer.current);
    if (event.pointerType === "mouse") setLit(false);
    else timer.current = setTimeout(() => setLit(false), TOUCH_LINGER_MS);
  };

  return (
    <div
      onPointerEnter={enter}
      onPointerLeave={leave}
      onContextMenu={(event) => event.preventDefault()}
      className="hero-portrait rise-y aspect-square select-none overflow-hidden rounded-full [--d:100ms] [--rise:16px]"
    >
      {/* already at display size, so it skips the resizing loader */}
      <Image
        src={portrait}
        alt={name}
        unoptimized
        loading="eager"
        draggable={false}
        className={`h-full w-full object-cover transition-[filter] duration-300 [-webkit-touch-callout:none] ${lit ? "grayscale-0" : "grayscale"}`}
      />
    </div>
  );
}
