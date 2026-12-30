"use client";
/* ============================================================
   A wide clip under a numbered row of its moments (Media.cues on
   a `frame: "none"` clip). The line between two numbers fills
   with the clip's own clock, and a click on a step takes the
   clip there. Phones get their own cut of the clip
   (Media.phone) and see the numbers in a row with the open
   step's text under them. With reduced motion nothing plays by
   itself and every text is shown.
   ============================================================ */
import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { ClipView, cueAt, useClip, useClipClock, useClipFile, type ClipCue, type ClipLabels } from "@/components/case-study/motion-clip";
import { Reveal } from "@/components/ui/reveal";

/** How much of a step has played, 0 to 1. The last step has no line after it, so its end is never asked for. */
export function stepProgress(cues: readonly ClipCue[], index: number, time: number): number {
  const from = cues[index].at;
  const to = cues[index + 1]?.at ?? Infinity;
  return Math.min(1, Math.max(0, (time - from) / (to - from)));
}

/** seconds the steps and the clip wait for the heading, as every section's content does */
const STEPS_DELAY = 0.12;

interface StepsOverClipProps {
  src: string;
  /** the clip phones play instead, on the same clock */
  phoneSrc?: string;
  cues: ClipCue[];
  labels: ClipLabels;
  /** the section's heading, over the steps */
  head: ReactNode;
  /** the still under the clip: its first frame */
  children: ReactNode;
}

export function StepsOverClip({ src, phoneSrc, cues, labels, head, children }: StepsOverClipProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const file = useClipFile(src, phoneSrc);
  const { wanted, setChoice } = useClip(ref, file);
  const [open, setOpen] = useState(0);
  const Icon = wanted ? Pause : Play;

  const show = useCallback(
    (time: number) => {
      setOpen(cueAt(cues, time));
      // written straight to the elements: a render per frame would be wasted on two lines
      list.current?.querySelectorAll<HTMLElement>("[data-fill]").forEach((line, i) => {
        line.style.transform = `scaleX(${stepProgress(cues, i, time)})`;
      });
    },
    [cues],
  );
  useClipClock(ref, show);

  const goTo = (index: number) => {
    const video = ref.current;
    if (!video) return;
    video.currentTime = cues[index].at;
    show(cues[index].at);
    setChoice("play");
  };

  return (
    <>
      {head}
      {/* the pause button closes the row of steps from sm up; on phones it sits under the clip */}
      <div className="relative mt-10 max-sm:pb-[60px]">
        <Reveal delay={STEPS_DELAY}>
          {/* phones: the steps dissolve into one grid, numbers and lines in its first row, all texts in one cell under them */}
          <ol
            ref={list}
            style={{ "--phone": `repeat(${cues.length - 1}, auto minmax(0, 1fr)) auto`, "--steps": cues.length } as CSSProperties}
            className="grid [--mark-ink:var(--case-accent-ink)] [--mark:var(--case-accent)] dark:[--mark-ink:var(--color-ink)] dark:[--mark:var(--case-accent-lift)] max-sm:grid-cols-[var(--phone)] max-sm:items-center sm:grid-cols-[repeat(var(--steps),minmax(0,1fr))] sm:gap-x-6"
          >
            {cues.map((cue, i) => {
              const reached = i <= open;
              const active = i === open;
              return (
                <li key={cue.at} data-active={active} className="relative max-sm:contents sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:content-start sm:items-center">
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={cue.title}
                    aria-current={active ? "step" : undefined}
                    className={`tabular relative grid h-10 w-10 cursor-pointer place-items-center rounded-full text-base font-semibold transition-colors duration-200 after:absolute after:-inset-1 sm:static sm:after:inset-0 max-sm:row-start-1 ${reached ? "bg-[var(--mark)] text-[color:var(--mark-ink)]" : "bg-[color-mix(in_srgb,var(--mark)_8%,var(--color-surface))] text-[color:var(--mark)]"}`}
                  >
                    {i + 1}
                  </button>
                  {i < cues.length - 1 ? (
                    <span aria-hidden className="mx-2 h-0.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--mark)_18%,var(--color-surface))] max-sm:row-start-1 sm:ml-3 sm:-mr-3">
                      <span data-fill className="block h-full origin-left bg-[var(--mark)]" style={{ transform: "scaleX(0)" }} />
                    </span>
                  ) : (
                    <span aria-hidden className="max-sm:hidden" />
                  )}
                  <div
                    style={{ "--row": i + 2 } as CSSProperties}
                    className={`pt-4 max-sm:col-span-full max-sm:col-start-1 max-sm:row-start-2 max-sm:self-start max-sm:transition-opacity max-sm:motion-reduce:row-start-[var(--row)] sm:col-span-2 sm:pr-4 ${active ? "max-sm:delay-100 max-sm:duration-200" : "max-sm:duration-100 max-sm:motion-safe:opacity-0"}`}
                  >
                    <p className={`text-xl font-semibold leading-tight tracking-tight transition-colors duration-200 ${active ? "text-[color:var(--band-ink,var(--color-fg))]" : "text-fog-ink"}`}>{cue.title}</p>
                    <p className="pt-1.5 text-[0.9375rem] leading-snug text-fog-ink">{cue.caption}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>
        <Reveal delay={STEPS_DELAY} className="mt-6 sm:mt-10">
          {/* phones: a cut of its own is a phone on the band's ground, 280 px wide with 5 px around it; the wide clip keeps the full width */}
          <div className={`relative mx-auto overflow-hidden ${phoneSrc ? "max-sm:max-w-[290px] sm:rounded-2xl" : "rounded-shot sm:rounded-2xl"}`}>
            <ClipView ref={ref} src={file}>
              {children}
            </ClipView>
          </div>
        </Reveal>
        <button
          type="button"
          onClick={() => setChoice(wanted ? "pause" : "play")}
          aria-label={wanted ? labels.pause : labels.play}
          className="absolute bottom-0 right-0 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line-ink bg-surface text-fg transition-transform duration-100 ease-out active:scale-95 sm:-top-0.5 sm:bottom-auto"
        >
          <Icon aria-hidden focusable={false} className="h-4 w-4 fill-current" strokeWidth={1.5} />
        </button>
      </div>
    </>
  );
}
