"use client";
/* ============================================================
   The clip of a section and its timed steps (Media.video, .phone
   and .cues). Two slots take the desktop video and, when a project
   needs one, a separate cut for phones; both are compressed in the
   browser while they are uploaded. Under them the preview shows
   which step the clip is in, and each step says how long it stays.
   ============================================================ */
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { faFilm, faPlus, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { VIDEO_ACCEPT } from "@/components/panel/media/clip/compress-clip";
import { filesOf } from "@/components/panel/media/model";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, IconButton } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Alert, Progress, Segmented } from "@/components/panel/ui/display";
import { SelectField, TextField } from "@/components/panel/ui/form";
import { Icon } from "@/components/panel/ui/icon";
import { LocalizedText } from "@/components/panel/ui/localized";
import { useToast } from "@/components/panel/ui/toast";
import {
  MAX_STEPS,
  MIN_STEPS,
  READABLE_SECONDS,
  addStep,
  clipFiles,
  clipLayout,
  cuesOf,
  fitSteps,
  parseSeconds,
  phoneFiles,
  removeStep,
  sameLength,
  spreadSteps,
  stepSeconds,
  stepsFit,
  withClip,
  withLayout,
  withPhone,
  withStepSeconds,
  withStepStart,
  withoutClip,
  type ClipFiles,
  type StepCue,
} from "@/lib/cms/clip-editor";
import { formatBytes } from "@/lib/cms/format";
import { fill, type PanelLang } from "@/lib/cms/i18n";
import { CLIP_EDITOR, STEP_LABELS } from "@/lib/cms/i18n/clip-editor";
import { fileNameOf } from "@/lib/cms/projects-editor";
import { replaceItem } from "@/lib/cms/block-editor";
import { MediaPicker } from "./media-picker";
import type { MediaOption } from "./types";
import { useClipUpload } from "./use-clip-upload";

type Plain = Record<string, unknown>;

/** Room for the label of a field above it, in pixels. */
const PREVIEW_GAP = 40;

/** The saved slug of the open project: the folder new videos go to. */
export const ProjectSlugContext = createContext("");

/** "3,5" in Turkish, "3.5" in English. */
function secondsText(value: number, lang: PanelLang): string {
  return value.toLocaleString(lang, { maximumFractionDigits: 2, useGrouping: false });
}

export interface ClipEditorProps {
  record: Plain;
  media: MediaOption[];
  onChange: (record: Plain) => void;
}

export function ClipEditor({ record, media, onChange }: ClipEditorProps) {
  const { lang } = usePanel();
  const w = CLIP_EDITOR[lang];
  const desktop = clipFiles(record);
  const phone = phoneFiles(record);
  const cues = cuesOf(record);
  /** Length of each file in seconds, known once its header is read. */
  const [lengths, setLengths] = useState<Partial<Record<string, number>>>({});
  const length = desktop ? lengths[desktop.video] : undefined;
  const phoneLength = phone ? lengths[phone.video] : undefined;
  /** Length of the clip the steps were set for, to squeeze them into a shorter one. */
  const fittedTo = useRef<number | undefined>(undefined);
  const setCues = (next: StepCue[]): void => onChange({ ...record, cues: next });

  const learnLength = (video: string, seconds: number): void => {
    if (!Number.isFinite(seconds)) return;
    setLengths((current) => (current[video] === seconds ? current : { ...current, [video]: seconds }));
    if (video !== desktop?.video) return;
    const before = fittedTo.current;
    fittedTo.current = seconds;
    // only a clip changed here moves the steps: opening a section must not edit it
    if (before !== undefined && before !== seconds && !stepsFit(cues, seconds)) setCues(fitSteps(cues, seconds, before || undefined));
  };

  const takeDesktop = (files: ClipFiles): void => {
    fittedTo.current ??= 0;
    onChange(withClip(record, files));
  };

  return (
    <div className="flex flex-col gap-5">
      <SelectField
        label={w.layout}
        value={clipLayout(record)}
        onChange={(value) => onChange(withLayout(record, value === "beside" ? "beside" : "above"))}
        options={[
          { value: "beside", label: w.layouts.beside },
          { value: "above", label: w.layouts.above },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ClipSlot name={w.desktop} note={w.desktopHint} files={desktop} length={length} media={media} onReady={takeDesktop} onRemove={() => onChange(withoutClip(record))} />
        <ClipSlot
          name={w.phone}
          note={w.phoneHint}
          files={phone}
          length={phoneLength}
          media={media}
          onReady={(files) => onChange(withPhone(record, files))}
          onRemove={() => onChange(withPhone(record, undefined))}
        />
      </div>
      {desktop ? null : <Alert tone="warning" icon={faTriangleExclamation}>{w.desktopMissing}</Alert>}
      {sameLength(length, phoneLength) ? null : (
        <Alert tone="warning" icon={faTriangleExclamation}>{fill(w.lengthsDiffer, { desktop: secondsText(length ?? 0, lang), phone: secondsText(phoneLength ?? 0, lang) })}</Alert>
      )}
      <Steps cues={cues} desktop={desktop} phone={phone} length={length} onLength={learnLength} onChange={setCues} />
    </div>
  );
}

/* ---------- one video ---------- */

interface ClipSlotProps {
  name: string;
  note: string;
  files: ClipFiles | undefined;
  length: number | undefined;
  media: MediaOption[];
  onReady: (files: ClipFiles) => void;
  onRemove: () => void;
}

function ClipSlot({ name, note, files, length, media, onReady, onRemove }: ClipSlotProps) {
  const { t, lang } = usePanel();
  const w = CLIP_EDITOR[lang];
  const project = useContext(ProjectSlugContext);
  const input = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const { progress, upload, pick, cancel } = useClipUpload({ project, media, onReady });
  const item = files ? media.find((entry) => entry.url === files.video) : undefined;
  const details = files
    ? [files.ratio.replace("/", "×"), item ? formatBytes(item.size, lang) : null, length === undefined ? null : `${secondsText(Math.round(length * 10) / 10, lang)} ${lang === "tr" ? "sn" : "s"}`].filter(Boolean).join(" · ")
    : note;
  // the buttons change with the state: the one that was pressed is gone, so focus stays with the slot
  const state = `${progress?.stage ?? "idle"} ${files?.video ?? ""}`;
  const shownState = useRef(state);
  useEffect(() => {
    if (shownState.current === state) return;
    shownState.current = state;
    if (document.activeElement === document.body) slot.current?.focus({ preventScroll: true });
  }, [state]);
  const percent = progress?.stage === "compressing" ? Math.round(progress.share * 100) : 100;
  const status = progress?.stage === "compressing" ? fill(w.compressing, { percent }) : w.sending;

  return (
    <div ref={slot} role="group" tabIndex={-1} aria-label={name} className="flex min-w-0 flex-col gap-3 rounded-12 border border-stroke-soft-200 p-3">
      <div className="flex items-center gap-3">
        <span className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-8 bg-bg-weak-50 text-icon-soft-400">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small panel preview, served by the panel itself */}
          {files ? <img src={files.src} alt="" width={96} height={64} loading="lazy" decoding="async" className="size-full object-contain" /> : <Icon icon={faFilm} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-paragraph-xs text-text-sub-600">{name}</p>
          {files ? <p className="truncate text-label-sm text-text-strong-950">{fileNameOf(files.video)}</p> : null}
          <p className="text-paragraph-xs text-text-sub-600">{details}</p>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept={VIDEO_ACCEPT}
        hidden
        aria-label={`${name}: ${w.upload}`}
        onChange={(event) => {
          const [file] = filesOf(event);
          if (file) upload(file);
        }}
      />
      {progress ? (
        <div className="flex flex-col gap-2">
          <Progress value={percent} label={status} />
          <div className="flex items-center justify-between gap-2">
            <p className="text-paragraph-xs text-text-sub-600 tabular-nums">
              {progress.stage === "compressing" ? `${status} · ${w.keepOpen}` : status}
            </p>
            {progress.stage === "compressing" ? (
              <Button size="xs" variant="ghost" onClick={cancel}>
                {w.cancel}
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" aria-label={`${name}: ${files ? w.replace : w.upload}`} onClick={() => input.current?.click()}>
            {files ? w.replace : w.upload}
          </Button>
          <Button size="sm" variant="ghost" aria-label={`${name}: ${w.library}`} onClick={() => setPicking(true)}>
            {w.library}
          </Button>
          {files ? (
            <Button size="sm" variant="ghost" aria-label={`${name}: ${t.actions.remove}`} onClick={onRemove}>
              {t.actions.remove}
            </Button>
          ) : null}
        </div>
      )}
      <MediaPicker
        open={picking}
        onClose={() => setPicking(false)}
        media={media}
        kind="clip"
        selectedUrl={files?.video}
        onPick={(entry) => {
          setPicking(false);
          pick(entry);
        }}
      />
    </div>
  );
}

/* ---------- the steps ---------- */

interface StepsProps {
  cues: StepCue[];
  desktop: ClipFiles | undefined;
  phone: ClipFiles | undefined;
  length: number | undefined;
  onLength: (video: string, seconds: number) => void;
  onChange: (cues: StepCue[]) => void;
}

function Steps({ cues, desktop, phone, length, onLength, onChange }: StepsProps) {
  const { t, lang } = usePanel();
  const w = CLIP_EDITOR[lang];
  const headingId = useId();
  const { toast } = useToast();
  const list = useRef<HTMLOListElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  const [screen, setScreen] = useState<"desktop" | "phone">("desktop");
  const shown = screen === "phone" && phone ? phone : desktop;
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const seconds = stepSeconds(cues, length);
  const current = Math.max(0, cues.findLastIndex((cue) => cue.at <= time + 0.001));
  const total = length ?? (cues.at(-1)?.at ?? 0) + 1;

  const moment = Math.round(time * 10) / 10;
  /** The steps with this one starting at the previewed moment, or null when that moment belongs to another step. */
  const movedTo = (index: number): StepCue[] | null => {
    const moved = withStepStart(cues, index, moment, length);
    return moved[index]?.at === moment ? moved : null;
  };

  /** Going back up with Tab must not stop behind the preview, which stays in view on wide screens. */
  const showBelowPreview = (field: HTMLElement): void => {
    const box = preview.current;
    if (!box || field.tabIndex < 0 || getComputedStyle(box).position !== "sticky") return;
    const hidden = box.getBoundingClientRect().bottom + PREVIEW_GAP - field.getBoundingClientRect().top;
    if (hidden > PREVIEW_GAP) window.scrollBy({ top: -hidden, behavior: "instant" });
  };

  const remove = (index: number): void => {
    onChange(removeStep(cues, index));
    // its button goes with the step: move on to the step that took its place
    requestAnimationFrame(() => (list.current?.children[Math.min(index, cues.length - 2)] as HTMLElement | undefined)?.focus({ preventScroll: true }));
    const { title, caption } = cues[index];
    if (![title.tr, title.en, caption.tr, caption.en].some((text) => text.trim())) return;
    toast({ tone: "success", message: fill(w.stepRemoved, { n: index + 1 }), action: { label: t.actions.undo, onAction: () => change.current(cues) } });
  };

  const seek = (at: number): void => {
    if (video.current) video.current.currentTime = at;
    setTime(at);
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 border-t border-stroke-soft-200 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={headingId} className="text-label-sm text-text-strong-950">
          {w.steps}
        </h4>
        {length !== undefined && cues.length > 1 ? (
          <Button size="xs" variant="ghost" onClick={() => onChange(spreadSteps(cues, length))}>
            {w.spread}
          </Button>
        ) : null}
      </div>
      <p className="text-paragraph-xs text-text-sub-600">{w.stepsHint}</p>

      {/* the length of the version that is not previewed is needed for the warning */}
      {[desktop, phone].map((files) => (files && files !== shown ? <LengthProbe key={files.video} src={files.video} onLength={onLength} /> : null))}
      {shown ? (
        <div ref={preview} className="z-10 flex flex-col gap-3 rounded-12 border border-stroke-soft-200 bg-bg-weak-50 p-3 xl:sticky xl:top-26">
          {phone && desktop ? (
            <Segmented
              size="sm"
              className="self-center"
              label={w.previewOf}
              value={screen}
              onChange={setScreen}
              options={[
                { value: "desktop", label: w.desktop },
                { value: "phone", label: w.phoneShort },
              ]}
            />
          ) : null}
          <video
            key={shown.video}
            ref={video}
            src={shown.video}
            poster={shown.src}
            controls
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={w.preview}
            onLoadedMetadata={(event) => onLength(shown.video, event.currentTarget.duration)}
            onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
            className="mx-auto max-h-80 max-w-full xl:max-h-[30vh] rounded-8"
          />
          {cues.length > 0 ? (
            <div role="group" aria-label={w.timeline} className="flex gap-0.5">
              {cues.map((cue, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`${fill(w.step, { n: index + 1 })}: ${fill(w.startsAt, { at: secondsText(cue.at, lang) })}`}
                  aria-current={index === current ? "step" : undefined}
                  onClick={() => seek(cue.at)}
                  // a step past the end of the clip keeps a sliver, so it can still be found
                  style={{ flexGrow: Math.max(0.02, ((cues[index + 1]?.at ?? total) - cue.at) / total) }}
                  className={cx(
                    "h-7 min-w-6 basis-0 truncate rounded-6 px-1 text-label-xs tabular-nums transition-ui",
                    index === current ? "bg-primary-base text-static-black" : "bg-bg-soft-200 text-text-sub-600 hover:text-text-strong-950",
                  )}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {stepsFit(cues, length) ? null : <Alert tone="warning" icon={faTriangleExclamation}>{fill(w.overrun, { length: secondsText(length ?? 0, lang) })}</Alert>}

      <ol ref={list} className="flex flex-col gap-3" onFocus={(event) => showBelowPreview(event.target)}>
        {cues.map((cue, index) => {
          const isLast = index === cues.length - 1;
          const stays = seconds[index];
          return (
            <li key={index} tabIndex={-1} aria-label={fill(w.step, { n: index + 1 })} className={cx("flex flex-col gap-3 rounded-12 border p-3", shown && index === current ? "border-stroke-strong-950" : "border-stroke-soft-200")}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-label-sm text-text-strong-950">{fill(w.step, { n: index + 1 })}</span>
                <span className="text-paragraph-xs text-text-sub-600 tabular-nums">{fill(w.startsAt, { at: secondsText(cue.at, lang) })}</span>
                <div className="ml-auto flex items-center gap-1">
                  {index > 0 && shown ? (
                    <Button size="xs" variant="ghost" className="tabular-nums" disabled={movedTo(index) === null} onClick={() => onChange(movedTo(index) ?? cues)}>
                      {fill(w.startHere, { at: secondsText(moment, lang) })}
                    </Button>
                  ) : null}
                  <IconButton icon={faTrashCan} label={fill(w.removeStep, { n: index + 1 })} disabled={cues.length <= MIN_STEPS} onClick={() => remove(index)} />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                {isLast ? (
                  <p className="text-paragraph-xs text-text-sub-600">{stays === null ? w.untilEndOpen : fill(w.untilEnd, { seconds: secondsText(stays, lang) })}</p>
                ) : (
                  <SecondsField label={w.seconds} value={stays ?? 0} onChange={(next) => onChange(withStepSeconds(cues, index, next))} />
                )}
                {stays !== null && stays < READABLE_SECONDS ? <p className="text-paragraph-xs text-text-strong-950">{w.tooShort}</p> : null}
              </div>
              <LocalizedText label={STEP_LABELS.title} value={cue.title} onChange={(title) => onChange(replaceItem(cues, index, { ...cue, title }))} />
              <LocalizedText label={STEP_LABELS.caption} value={cue.caption} onChange={(caption) => onChange(replaceItem(cues, index, { ...cue, caption }))} multiline rows={2} />
            </li>
          );
        })}
      </ol>
      {cues.length < MAX_STEPS ? (
        <Button size="sm" variant="ghost" icon={faPlus} className="self-start" onClick={() => onChange(addStep(cues, length))}>
          {w.addStep}
        </Button>
      ) : null}
    </section>
  );
}

function LengthProbe({ src, onLength }: { src: string; onLength: (video: string, seconds: number) => void }) {
  return <video src={src} preload="metadata" muted hidden onLoadedMetadata={(event) => onLength(src, event.currentTarget.duration)} />;
}

/** A length in seconds, typed with a comma or a point. Half-typed text waits; leaving the field shows what counts. */
function SecondsField({ label, value, onChange }: { label: string; value: number; onChange: (seconds: number) => void }) {
  const { lang } = usePanel();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    // changed from elsewhere (the preview, a neighbour): drop what was typed before
    setText((typed) => (typed !== null && parseSeconds(typed) === value ? typed : null));
  }, [value]);
  return (
    <TextField
      label={label}
      inputMode="decimal"
      autoComplete="off"
      fieldClassName="w-36"
      error={text !== null && parseSeconds(text) === null ? CLIP_EDITOR[lang].secondsError : undefined}
      value={text ?? secondsText(value, lang)}
      onChange={(next) => {
        setText(next);
        const seconds = parseSeconds(next);
        if (seconds !== null) onChange(seconds);
      }}
      onBlur={() => setText(null)}
    />
  );
}
