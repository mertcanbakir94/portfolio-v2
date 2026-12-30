/* ============================================================
   A clip and its steps in the panel (Media.video, .phone, .cues):
   which files it plays, which layout it takes and how long each
   step shows. A step starts at its `at` second and lasts until the
   next one, so the panel's "how long" is worked out from the gaps.
   Pure functions only: the form lives in
   components/panel/projects/clip-editor.tsx.
   ============================================================ */
import type { Localized } from "@/lib/cms/schema";

type Plain = Record<string, unknown>;

export interface StepCue {
  /** Seconds into the clip. */
  at: number;
  title: Localized;
  caption: Localized;
}

/** One version of the clip: the file, its first frame and its proportions. */
export interface ClipFiles {
  video: string;
  src: string;
  ratio: string;
}

/** Steps beside a phone, or in a row above a wide clip. */
export type ClipLayout = "beside" | "above";

/** Fewer than two steps is not a list of steps. */
export const MIN_STEPS = 2;
export const MAX_STEPS = 6;
/** Shortest time a step can show, in seconds. */
export const MIN_STEP_SECONDS = 0.5;
/** Given to a new last step while the clip's length is not known. */
const NEW_STEP_SECONDS = 3;
/** A note takes about this long to read; shorter steps get a warning. */
export const READABLE_SECONDS = 1.5;
/** Two versions of a clip this close in length share their steps without a visible gap. */
const SAME_LENGTH_SECONDS = 0.3;

const blankText = (): Localized => ({ en: "", tr: "" });
/** Hundredths: finer than a frame, and no long decimals in the content. */
const round = (seconds: number): number => Math.round(seconds * 100) / 100;

/** A media record drawn as a clip: it plays a video, or waits for one (a template's `cues`). */
export function isClipRecord(record: Plain): boolean {
  return typeof record.video === "string" || Array.isArray(record.cues);
}

/** The only item of a media block, when it is a clip with steps: such a block holds nothing else. */
export function soleClip(list: readonly unknown[]): Plain | undefined {
  const [item] = list;
  const isRecord = typeof item === "object" && item !== null && !Array.isArray(item);
  return list.length === 1 && isRecord && isClipRecord(item as Plain) ? (item as Plain) : undefined;
}

export function cuesOf(record: Plain): StepCue[] {
  return Array.isArray(record.cues) ? (record.cues as StepCue[]) : [];
}

function omit(record: Plain, ...keys: string[]): Plain {
  return Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)));
}

/* ---------- files ---------- */

export function clipFiles(record: Plain): ClipFiles | undefined {
  const { video, src, ratio } = record;
  return typeof video === "string" && typeof src === "string" ? { video, src, ratio: String(ratio ?? "") } : undefined;
}

export function phoneFiles(record: Plain): ClipFiles | undefined {
  return typeof record.phone === "object" && record.phone !== null ? clipFiles(record.phone as Plain) : undefined;
}

export function withClip(record: Plain, files: ClipFiles): Plain {
  // `fit` and `full` belong to a still image
  return { ...omit(record, "fit", "full"), ...files };
}

/** Take the clip off; the steps, their texts and the phone's version stay for the next one. */
export function withoutClip(record: Plain): Plain {
  return omit({ ...record, cues: cuesOf(record) }, "video", "src");
}

export function withPhone(record: Plain, files: ClipFiles | undefined): Plain {
  return files ? { ...record, phone: { ...files } } : omit(record, "phone");
}

/* ---------- layout ---------- */

export function clipLayout(record: Plain): ClipLayout {
  return record.frame === "mockup" ? "beside" : "above";
}

export function withLayout(record: Plain, layout: ClipLayout): Plain {
  return { ...record, frame: layout === "beside" ? "mockup" : "none" };
}

/* ---------- steps ---------- */

/** How long each step shows. The last one lasts until the clip ends: null while its length is not known. */
export function stepSeconds(cues: readonly StepCue[], length: number | undefined): (number | null)[] {
  return cues.map((cue, index) => {
    const end = cues[index + 1]?.at ?? length;
    return end === undefined ? null : round(Math.max(0, end - cue.at));
  });
}

/** Make one step longer or shorter: the steps after it keep their own length and move along. The last step always runs to the end of the clip. */
export function withStepSeconds(cues: readonly StepCue[], index: number, seconds: number): StepCue[] {
  if (index >= cues.length - 1) return [...cues];
  const shift = Math.max(MIN_STEP_SECONDS, seconds) - (cues[index + 1].at - cues[index].at);
  return cues.map((cue, position) => (position > index ? { ...cue, at: round(cue.at + shift) } : cue));
}

/** Start a step at the moment the preview shows; its neighbours stay where they are. */
export function withStepStart(cues: readonly StepCue[], index: number, at: number, length: number | undefined): StepCue[] {
  if (index <= 0 || index >= cues.length) return [...cues];
  const first = cues[index - 1].at + MIN_STEP_SECONDS;
  const last = (cues[index + 1]?.at ?? length ?? Infinity) - MIN_STEP_SECONDS;
  return cues.map((cue, position) => (position === index ? { ...cue, at: round(Math.max(first, Math.min(last, at))) } : cue));
}

/** A new step at the end: it takes the second half of what the last step had. */
export function addStep(cues: readonly StepCue[], length: number | undefined): StepCue[] {
  const last = cues.at(-1);
  const blank = (at: number): StepCue => ({ at: round(at), title: blankText(), caption: blankText() });
  if (!last) return [blank(0), blank(length ? length / 2 : NEW_STEP_SECONDS)];
  const rest = length === undefined ? 2 * NEW_STEP_SECONDS : length - last.at;
  return [...cues, blank(last.at + Math.max(MIN_STEP_SECONDS, rest / 2))];
}

/** Take a step out; the one before it shows for longer. The first step always starts with the clip. */
export function removeStep(cues: readonly StepCue[], index: number): StepCue[] {
  if (cues.length <= MIN_STEPS) return [...cues];
  return cues.filter((_, position) => position !== index).map((cue, position) => (position === 0 ? { ...cue, at: 0 } : cue));
}

/** Give every step the same share of the clip. */
export function spreadSteps(cues: readonly StepCue[], length: number): StepCue[] {
  return cues.map((cue, index) => ({ ...cue, at: round((length / cues.length) * index) }));
}

/** Whether every step gets its turn before the clip starts over. */
export function stepsFit(cues: readonly StepCue[], length: number | undefined): boolean {
  const last = cues.at(-1);
  return !last || length === undefined || last.at + MIN_STEP_SECONDS <= length + 0.01;
}

/** Steps that no longer fit a new, shorter clip are squeezed together in proportion; ones that fit stay as they are. */
export function fitSteps(cues: readonly StepCue[], length: number, before?: number): StepCue[] {
  if (stepsFit(cues, length)) return [...cues];
  if (!before || before <= (cues.at(-1)?.at ?? 0)) return spreadSteps(cues, length);
  const squeezed = cues.map((cue) => ({ ...cue, at: round((cue.at / before) * length) }));
  return stepsFit(squeezed, length) ? squeezed : spreadSteps(cues, length);
}

/** The two versions of a clip run on one clock: their lengths should match. */
export function sameLength(first: number | undefined, second: number | undefined): boolean {
  return first === undefined || second === undefined || Math.abs(first - second) <= SAME_LENGTH_SECONDS;
}

/** "3,5" or "3.5" → 3.5; null while the text is not a length. */
export function parseSeconds(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(value) && value >= MIN_STEP_SECONDS ? value : null;
}
