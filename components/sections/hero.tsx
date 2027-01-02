"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import Image from "next/image";
import { motion, useMotionValue, useScroll, useTransform } from "motion/react";
import portrait from "@/assets/portrait.webp";
import portraitRound from "@/assets/portrait-round.webp";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { sectionHref, socialsOf } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { useSiteContent, useSiteDict } from "@/components/providers/site-content";
import { Pill } from "@/components/ui/pill";
import { SocialIcon } from "@/components/ui/social-icon";
import { GridLines } from "@/components/ui/grid-lines";

const LETTER_STEP_MS = 32;
const NAME_START_MS = 120;
/** Email first — it replaces the old "Email me" pill. */
const CONTACT_ORDER = ["email", "linkedin", "dribbble"] as const;

/** CSS-driven entrance delay (runs before hydration — protects LCP). */
const d = (ms: number, rise?: string): CSSProperties => ({
  ["--d" as string]: `${ms}ms`,
  ...(rise ? { ["--rise" as string]: rise } : {}),
});

/*
 * Scroll exit: each line fades out as it nears the navbar, so the top line
 * always goes first and the lead row last. Distances are measured from the
 * line's centre to the bottom of the navbar. While fading, a line lifts a
 * little faster than the page, so the gaps between lines only ever widen.
 */
const NAV_EDGE_PX = 72; // bottom of the navbar (--header-h; the compact slot ends at ~70px)
const FADE_ZONE_PX = 240; // a line starts fading this far below the navbar
const EXIT_LIFT_PX = 40; // extra upward travel while fading

/** Grey until the pointer is over it. */
const PORTRAIT_CLASS = "rise-y grayscale transition-[filter] duration-300 hover:grayscale-0";

/** Distance of an element's centre from the top of the document, ignoring transforms. */
function docCentre(el: HTMLElement): number {
  let top = 0;
  for (
    let node: HTMLElement | null = el;
    node;
    node = node.offsetParent as HTMLElement | null
  ) {
    top += node.offsetTop;
  }
  return top + el.offsetHeight / 2;
}

interface ExitProps {
  as?: "div" | "span";
  className?: string;
  children: ReactNode;
}

/** One hero line that fades out as it approaches the navbar (opacity only with reduced motion). */
function Exit({ as = "div", className, children }: ExitProps) {
  const rm = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const range = useRef({ from: 0, to: 1 });
  const { scrollY } = useScroll();

  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const centre = docCentre(el);
      const to = Math.max(1, centre - NAV_EDGE_PX); // scrollY at which the centre meets the navbar
      range.current = {
        from: Math.max(
          0,
          Math.min(to - 1, centre - NAV_EDGE_PX - FADE_ZONE_PX),
        ),
        to,
      };
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Function transforms on purpose: Motion hardware-accelerates range-mapped opacity onto a
  // native scroll timeline, which has ignored the clamp here before.
  const local = useTransform(scrollY, (y) => {
    const { from, to } = range.current;
    return Math.min(1, Math.max(0, (y - from) / (to - from)));
  });
  const opacity = useTransform(local, (v) => 1 - v);
  const y = useTransform(local, (v) => (rm ? 0 : -EXIT_LIFT_PX * v * v));

  if (as === "span") {
    return (
      <motion.span
        ref={ref as RefObject<HTMLSpanElement>}
        style={{ opacity, y }}
        className={className}
      >
        {children}
      </motion.span>
    );
  }
  return (
    <motion.div
      ref={ref as RefObject<HTMLDivElement>}
      style={{ opacity, y }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/*
 * The black background narrows while the hero scrolls away, ending on the
 * container's outer edge, one --pad outside the text. Text and grid lines
 * never move. Driven by transforms on two halves (.hero-bg-half in globals.css).
 */
const SHRINK_END = 0.75; // hero scroll progress at which the background reaches its final width

/** Letters that rise in sequence on load. */
/**
 * A count like "7+" in the lead is bold, in the accent of the dot after the name, so the years read first.
 * Hyphenated words ("e-ticarette", "e-commerce") never break at the hyphen.
 */
function Emphasized({ text }: { text: string }) {
  return text.split(/(\d+\+|\S+-\S+)/).map((part, i) => {
    if (i % 2 === 0) return part;
    const isCount = /^\d+\+$/.test(part);
    return (
      <span key={i} className={isCount ? "font-bold text-accent" : "whitespace-nowrap"}>
        {part}
      </span>
    );
  });
}

function letters(text: string, start: number) {
  return [...text].map((ch, i) =>
    ch === " " ? (
      <span key={i}> </span>
    ) : (
      <span
        key={i}
        className="rise inline-block"
        style={d(start + i * LETTER_STEP_MS, "0.45em")}
      >
        {ch}
      </span>
    ),
  );
}

export function Hero({ locale }: { locale: Locale }) {
  const dict = useSiteDict(locale);
  const t = dict.hero;
  const newTab = dict.footer.newTab;
  const { site } = useSiteContent();
  const socials = socialsOf(site);
  const ref = useRef<HTMLElement>(null);
  const rm = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  // 0 → 1 with an ease-out, so most of the narrowing happens early in the scroll.
  const shrink = useTransform(scrollYProgress, (p) => {
    if (rm) return 0;
    const v = Math.min(1, p / SHRINK_END);
    return 1 - (1 - v) * (1 - v);
  });
  // Pixels each side moves in at the end: from the panel's edge to the container's outer edge
  // (nothing where the viewport is no wider than the container). Measured on resize, never per frame.
  const maxInset = useMotionValue(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const container = parseFloat(getComputedStyle(el).getPropertyValue("--container")) || 1280;
      maxInset.set(Math.max(0, (el.clientWidth - container) / 2));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxInset]);
  const inset = useTransform(() => shrink.get() * maxInset.get());
  const insetLeft = useTransform(inset, (v) => -v);

  const words = site.name.split(" ");
  const lineTwo = words[words.length - 1];
  const lineOne = words.slice(0, -1).join(" ");
  const lineTwoStart = NAME_START_MS + lineOne.length * LETTER_STEP_MS;
  const dotDelay = lineTwoStart + lineTwo.length * LETTER_STEP_MS;

  return (
    <motion.section
      ref={ref}
      aria-labelledby="hero-title"
      data-surface="dark"
      className="hero-panel panel contain hero-h relative isolate flex flex-col overflow-hidden text-white frame pb-8 pt-8 sm:pb-10 sm:pt-10"
    >
      {/* The black background narrows by sliding two halves inwards (transform only, so the compositor
          moves them without repainting). Each half slides inside a still, clipped box that ends just past
          the centre, so its square inner edge can never cross to the other side: on very wide screens
          (about 2560px and up) it used to poke out under the opposite rounded corner as a square strip.
          Each half paints its own rounded outer corners (see .hero-bg-half), which matches the old
          clip-path inset. The grid lines sit on their own still layer: they live inside the container,
          which the background never crosses. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-[2]">
        <div className="hero-bg-clip hero-bg-clip--left">
          <motion.div style={{ x: inset }} className="hero-bg-half hero-bg-half--left" />
        </div>
        <div className="hero-bg-clip hero-bg-clip--right">
          <motion.div style={{ x: insetLeft }} className="hero-bg-half hero-bg-half--right" />
        </div>
      </div>
      <GridLines />

      <Exit>
        <p
          className="rise-y flex items-center gap-2.5 text-sm text-white/80"
          style={d(100)}
        >
          <span
            className="pulse relative inline-block h-2 w-2 rounded-full bg-live text-live"
            aria-hidden
          />
          {site.currentTitle[locale]}
        </p>
      </Exit>

      <div className="relative flex flex-1 flex-col justify-end pt-16">
        {/* The portrait: a card on the right from lg, a circle above the name below that. Both files are
            already at display size (2x), so they skip the resizing loader. They stay lazy on purpose: a
            browser does not fetch a lazy image that is not displayed, so each screen loads only its own. */}
        <Exit className="absolute bottom-0 right-0 hidden w-[clamp(200px,20vw,300px)] lg:block">
          <Image
            src={portrait}
            alt={site.name}
            unoptimized
            className={`${PORTRAIT_CLASS} h-auto w-full rounded-[var(--radius-panel)]`}
            style={d(120, "16px")}
          />
        </Exit>
        <Exit className="mb-6 w-fit sm:mb-8 lg:hidden">
          <Image
            src={portraitRound}
            alt={site.name}
            unoptimized
            className={`${PORTRAIT_CLASS} h-24 w-24 rounded-full sm:h-32 sm:w-32`}
            style={d(120, "16px")}
          />
        </Exit>
        {/* One copy of the text: crawlers read "Mert Can Bakır. Senior UX/UI Designer" (the {" "} keep words
            apart across block lines); assistive tech gets the clean label instead of letter-by-letter spans. */}
        <h1 id="hero-title" aria-label={`${site.name}, ${site.role[locale]}`} className="display font-semibold">
          <span
            className="block text-[clamp(3.6rem,12.2vw,11.5rem)] leading-[0.84] max-sm:text-[19vw]"
          >
            <Exit as="span" className="block whitespace-nowrap">
              {letters(lineOne, NAME_START_MS)}
            </Exit>{" "}
            <Exit as="span" className="block whitespace-nowrap">
              {letters(lineTwo, lineTwoStart)}
              <span
                className="rise inline-block text-accent"
                style={d(dotDelay + 80, "0.8em")}
              >
                .
              </span>
            </Exit>
          </span>{" "}
          <Exit as="span" className="mt-3 block">
            <span
              className="rise-y block pl-[0.4vw] text-[clamp(1.6rem,4.4vw,3.6rem)] tracking-[-0.02em] text-white/90"
              style={d(120, "16px")}
            >
              {site.role[locale]}
            </span>
          </Exit>
        </h1>
      </div>

      <Exit className="relative mt-10 lg:mt-14">
        <div
          className="rise-y flex flex-wrap items-end justify-between gap-6"
          style={d(200, "16px")}
        >
          <p className="max-w-[30rem] text-[clamp(1.125rem,0.95rem+0.6vw,1.375rem)] font-medium leading-[1.3] tracking-[-0.02em]">
            <Emphasized text={t.lead} /> <span className="text-white/60">{t.leadMuted}</span>
          </p>
          {/* One row: the primary action fills the space, contact links are 1:1 circles.
              The label never wraps: from 360px the row tightens its gaps to fit,
              below that the action takes the full width and the circles move under it. */}
          <div className="flex w-full flex-wrap items-center gap-2 min-[360px]:flex-nowrap min-[390px]:gap-2.5 sm:w-auto">
            <Pill
              tone="light"
              href={sectionHref(locale, "work")}
              className="basis-full whitespace-nowrap max-[389px]:gap-2 max-[389px]:px-4 min-[360px]:flex-1 min-[360px]:basis-auto sm:flex-none"
            >
              {t.ctaWork}
            </Pill>
            <ul className="flex shrink-0 gap-2 min-[390px]:gap-2.5">
              {CONTACT_ORDER.map((key) => {
                const s = socials.find((x) => x.key === key);
                if (!s) return null;
                return (
                  <li key={s.key}>
                    <a
                      href={s.href}
                      aria-label={
                        s.key === "email"
                          ? t.ctaEmail
                          : `${s.label[locale]} ${newTab}`
                      }
                      className="grid h-11 w-11 place-items-center rounded-full text-white ring-1 ring-inset ring-white/35 transition-[box-shadow,background-color,transform] duration-300 hover:bg-white/10 hover:ring-white active:scale-95"
                      {...(s.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                    >
                      <SocialIcon name={s.key} className="h-[18px] w-[18px]" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Exit>
    </motion.section>
  );
}
