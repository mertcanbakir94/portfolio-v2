"use client";
/* ============================================================
   A short, silent screen animation that loops like a moving
   picture (Media.video). The still under it is the clip's first
   frame: it holds the place, carries the alt text and is all
   that shows with reduced motion. The file is only fetched when
   the clip comes into view, and it stops when it leaves.
   MotionSteps sets such a clip beside a list of its moments
   (Media.cues; steps-over-clip.tsx sets them above a wide one): the open step follows the clip's own clock, and
   a click on a step takes the clip there.
   ============================================================ */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { Pause, Play } from "lucide-react";
import { darkVariantOf } from "@/lib/case-study/dark-variants";
import { withoutMark } from "@/lib/site-content/protected-media";
import { Reveal } from "@/components/ui/reveal";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** Share of the clip that has to be on screen before it plays. */
const PLAY_FROM = 0.35;

export interface ClipCue {
  /** seconds into the clip */
  at: number;
  title: string;
  caption: string;
}

/** The cue the clip is in at a given second. */
export function cueAt(cues: readonly ClipCue[], time: number): number {
  return Math.max(0, cues.findLastIndex((cue) => cue.at <= time));
}

/** Below Tailwind's `sm`, where the phone's still is shown too. */
const PHONE = "(width < 40rem)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isPhone = (): boolean => window.matchMedia(PHONE).matches;
/** The server can't know the screen. No clip is fetched before hydration, so the wrong one never loads. */
const onServer = (): boolean => false;

/** The file this screen plays: phones may have their own cut of the clip. */
export function useClipFile(src: string, phoneSrc?: string): string {
  const phone = useSyncExternalStore(subscribe, isPhone, onServer);
  return phone && phoneSrc ? phoneSrc : src;
}

export interface ClipLabels {
  play: string;
  pause: string;
}

/** Plays the clip while it is on screen, unless motion is reduced or the visitor paused it. */
export function useClip(ref: RefObject<HTMLVideoElement | null>, src: string) {
  const reduced = useReducedMotion();
  /** what the visitor asked for; until then the clip plays unless motion is reduced */
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);
  const wanted = choice ? choice === "play" : !reduced;

  useEffect(() => {
    const video = ref.current;
    if (!video || !wanted) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // a browser may refuse to play (low power mode): the still stays, and the button starts it
        if (entry.isIntersecting) video.play().catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "NotAllowedError") setChoice("pause");
        });
        else video.pause();
      },
      { threshold: PLAY_FROM },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
    // another file in the same element (the phone's version) has to be started again
  }, [ref, wanted, src]);

  return { wanted, setChoice };
}

/** Calls `onTime` with the clip's clock on every frame while it plays: `timeupdate` comes only four times a second. */
export function useClipClock(ref: RefObject<HTMLVideoElement | null>, onTime: (time: number) => void) {
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let frame = 0;
    const read = () => {
      onTime(video.currentTime);
      frame = requestAnimationFrame(read);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      read();
    };
    const stop = () => cancelAnimationFrame(frame);
    video.addEventListener("playing", start);
    video.addEventListener("pause", stop);
    if (!video.paused) start();
    return () => {
      stop();
      video.removeEventListener("playing", start);
      video.removeEventListener("pause", stop);
    };
  }, [ref, onTime]);
}

interface ClipViewProps {
  ref: RefObject<HTMLVideoElement | null>;
  src: string;
  children: ReactNode;
}

/** The clip, exactly over its still. A clip has no transparency: in the dark theme its light ground is cut away with the still's cut-out as a mask. */
export function ClipView({ ref, src, children }: ClipViewProps) {
  const cutout = darkVariantOf(withoutMark(src));
  return (
    <>
      {children}
      <video ref={ref} src={withoutMark(src)} muted loop playsInline disablePictureInPicture preload="none" aria-hidden tabIndex={-1} 
        style={cutout ? ({ "--cutout": `url("${cutout}")` } as CSSProperties) : undefined}
        className={`absolute inset-0 h-full w-full object-cover ${cutout ? "dark:[mask-image:var(--cutout)] [mask-size:100%_100%]" : ""}`}
      />
    </>
  );
}

interface MotionClipProps {
  src: string;
  labels: ClipLabels;
  /** the still under the clip: its first frame */
  children: ReactNode;
}

export function MotionClip({ src, labels, children }: MotionClipProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const { wanted, setChoice } = useClip(ref, src);
  const Icon = wanted ? Pause : Play;
  return (
    <div className="group relative">
      <ClipView ref={ref} src={src}>
        {children}
      </ClipView>
      {/* the whole phone is the button, so nothing sits beside it; its icon shows on hover, on focus and while paused by hand */}
      <button
        type="button"
        onClick={() => setChoice(wanted ? "pause" : "play")}
        aria-label={wanted ? labels.pause : labels.play}
        className="absolute inset-0 grid cursor-pointer place-items-center rounded-[44px]"
      >
        <span
          className={`grid h-14 w-14 place-items-center rounded-full bg-black/55 text-white transition-opacity duration-200 ${wanted ? "opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 [@media(hover:none)]:group-hover:opacity-0" : "opacity-100"}`}
        >
          <Icon aria-hidden focusable={false} className="h-5 w-5 fill-current" strokeWidth={1.5} />
        </span>
      </button>
    </div>
  );
}

/** seconds the steps and the clip wait for the heading, as every section's content does */
const STEPS_DELAY = 0.12;

interface MotionStepsProps extends MotionClipProps {
  /** the clip phones play instead, on the same clock */
  phoneSrc?: string;
  cues: ClipCue[];
  /** the section's heading, over the steps */
  head: ReactNode;
}

/**
 * Heading and steps on the left, the clip on a card on the right; one under the other on phones and
 * tablets (heading, clip, steps). One step is open at a time. The list keeps its height: the steps
 * under the open one are moved down by the height of its note, so nothing is laid out again.
 * With reduced motion every note is shown.
 * On phones the steps stand side by side instead: the open one takes the row with its title and
 * note, the others are as narrow as their number. Their text keeps the open width, so it never
 * wraps again and the row keeps the height of its tallest step.
 */
export function MotionSteps({ src, phoneSrc, cues, labels, head, children }: MotionStepsProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const file = useClipFile(src, phoneSrc);
  const { wanted, setChoice } = useClip(ref, file);
  const [open, setOpen] = useState(0);
  const Icon = wanted ? Pause : Play;

  // read every frame, so steps and picture stay together
  useClipClock(
    ref,
    useCallback((time: number) => setOpen(cueAt(cues, time)), [cues]),
  );

  // the tallest note sets the room every open step gets
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const notes = [...el.querySelectorAll<HTMLElement>("[data-note]")];
      el.style.setProperty("--note", `${Math.max(...notes.map((note) => note.offsetHeight))}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const video = ref.current;
      if (!video) return;
      video.currentTime = cues[index].at;
      setOpen(index);
      setChoice("play");
    },
    [cues, setChoice],
  );

  return (
    <div className="grid gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12 lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-y-0">
      <div className="min-w-0 lg:col-span-5 lg:row-start-2">{head}</div>
      <Reveal delay={STEPS_DELAY} className="min-w-0 lg:col-span-6 lg:col-start-7 lg:row-span-4 lg:row-start-1">
        <div className="relative grid place-items-center rounded-[20px] bg-[var(--card,var(--color-inset))] px-5 pb-[76px] pt-6 lg:rounded-[25px] lg:py-[52px]">
          <div className="w-full max-w-[280px]">
            {/* the clip's own ground is the card's colour; the corners are cut too, so no box can show around the phone */}
            <div className="relative overflow-hidden rounded-[44px]">
              <ClipView ref={ref} src={file}>
                {children}
              </ClipView>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setChoice(wanted ? "pause" : "play")}
            aria-label={wanted ? labels.pause : labels.play}
            className="absolute bottom-4 right-4 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line-ink bg-surface text-fg transition-transform duration-100 ease-out active:scale-95 lg:bottom-6 lg:right-6"
          >
            <Icon aria-hidden focusable={false} className="h-4 w-4 fill-current" strokeWidth={1.5} />
          </button>
        </div>
      </Reveal>
      {/* on a phone the row is the last thing at the foot of the screen: shown as soon as it enters */}
      <Reveal delay={STEPS_DELAY} margin="0px" className="min-w-0 lg:col-span-5 lg:row-start-3 lg:mt-10">
        <ol
          ref={list}
          style={{ "--rest": cues.length - 1 } as CSSProperties}
          className="border-line-ink [--note:1.875rem] [--tab:2.25rem] max-md:flex md:border-b max-md:[container-type:inline-size] md:motion-safe:pb-[var(--note)]"
        >
          {cues.map((item, i) => {
            const active = i === open;
            return (
              <li
                key={item.at}
                data-active={active}
                className={`relative border-line-ink motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] max-md:shrink-0 max-md:overflow-hidden max-md:motion-safe:transition-[width] md:border-t md:motion-safe:transition-transform ${i > 0 ? "max-md:border-l" : ""} ${active ? "max-md:w-[calc(100%-var(--rest)*var(--tab))]" : "max-md:w-[var(--tab)]"} ${i > open ? "md:motion-safe:translate-y-[var(--note)]" : ""}`}
              >
                <button type="button" onClick={() => goTo(i)} aria-current={active ? "step" : undefined} className={`group/step flex w-full cursor-pointer text-left max-md:h-full max-md:py-1 md:py-5 max-md:flex-col max-md:gap-2 md:gap-6 ${i > 0 ? "max-md:pl-2.5" : ""}`}>
                  <span
                    aria-hidden
                    className={`tabular w-6 shrink-0 pt-0.5 text-sm font-semibold leading-[1.5] transition-colors duration-300 ${active ? "text-[color:var(--site-accent)]" : "text-fog-ink"}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`relative min-w-0 max-md:w-[calc(100cqw-var(--rest)*var(--tab)-0.75rem)] max-md:shrink-0 max-md:transition-opacity md:flex-1 ${active ? "max-md:delay-100 max-md:duration-300" : "max-md:opacity-0 max-md:duration-100"}`}
                  >
                    <span
                      className={`block text-lg font-semibold leading-tight md:text-xl tracking-tight transition-colors duration-300 group-hover/step:text-[color:var(--band-ink,var(--color-fg))] ${active ? "text-[color:var(--band-ink,var(--color-fg))]" : "text-fog-ink"}`}
                    >
                      {item.title}
                    </span>
                    <span
                      data-note
                      className={`block pt-1.5 text-sm leading-snug text-fog-ink md:pt-2 md:text-base md:motion-safe:pointer-events-none md:motion-safe:absolute md:motion-safe:inset-x-0 md:motion-safe:top-full md:motion-safe:transition-opacity ${active ? "md:motion-safe:delay-100 md:motion-safe:duration-300" : "md:motion-safe:opacity-0 md:motion-safe:duration-100"}`}
                    >
                      {item.caption}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Reveal>
    </div>
  );
}
