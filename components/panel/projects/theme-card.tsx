"use client";

import { useState } from "react";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Card } from "@/components/panel/ui/display";
import { Switch } from "@/components/panel/ui/form";
import { Icon } from "@/components/panel/ui/icon";
import { Button } from "@/components/panel/ui/button";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { HEX_COLOR_PATTERN, type ProjectThemeRecord } from "@/lib/cms/theme";
import { contrastRatio } from "@/lib/color";

/** Least contrast for body text (WCAG AA). Below it the pair is flagged, not refused: big headings may still read. */
const TEXT_MIN_CONTRAST = 4.5;

type ColorKey = keyof ProjectThemeRecord;

/** One colour: the browser's picker and the hex value, which reaches the draft only once it is a full #rrggbb. */
function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    // The value changed outside this field (the picker, "Vazgeç"): show it.
    setSeen(value);
    setText(value);
  }
  const isValid = HEX_COLOR_PATTERN.test(text);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-label-sm text-text-strong-950">{label}</span>
      <div className="field-shell flex h-10 items-center gap-2 pl-1.5 pr-3">
        <input
          type="color"
          aria-label={label}
          value={value.toLowerCase()}
          onChange={(event) => onChange(event.target.value)}
          className="size-7 shrink-0 cursor-pointer rounded-6 border-0 bg-transparent p-0"
        />
        <input
          type="text"
          aria-label={`${label} (hex)`}
          aria-invalid={isValid ? undefined : true}
          spellCheck={false}
          maxLength={7}
          value={text}
          onChange={(event) => {
            const next = event.target.value.trim();
            setText(next);
            if (HEX_COLOR_PATTERN.test(next)) onChange(next);
          }}
          onBlur={() => setText(value)}
          className="h-full min-w-0 flex-1 bg-transparent font-mono text-paragraph-sm uppercase text-text-strong-950 outline-none focus-visible:shadow-none"
        />
      </div>
    </div>
  );
}

/** A colour and the text set on it, with a sample and their contrast. */
function ColorPair({ title, use, surface, ink, onSurface, onInk }: { title: string; use: string; surface: string; ink: string; onSurface: (value: string) => void; onInk: (value: string) => void }) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.theme;
  const ratio = contrastRatio(surface, ink);
  const isLow = ratio !== undefined && ratio < TEXT_MIN_CONTRAST;
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-12 border border-stroke-soft-200 p-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <h4 className="text-label-sm text-text-strong-950">{title}</h4>
        <p className="text-paragraph-xs text-text-sub-600">{use}</p>
      </div>
      <div className="flex h-16 items-center justify-between rounded-10 px-4" style={{ backgroundColor: surface, color: ink }} aria-hidden>
        <span className="text-title-h6 font-semibold">Aa</span>
        <span className="text-paragraph-xs">{c.sample}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ColorInput label={c.surface} value={surface} onChange={onSurface} />
        <ColorInput label={c.ink} value={ink} onChange={onInk} />
      </div>
      {ratio !== undefined ? (
        <p className={isLow ? "flex items-start gap-1.5 text-paragraph-xs text-warning-dark" : "text-paragraph-xs text-text-sub-600"}>
          {isLow ? <Icon icon={faTriangleExclamation} size={16} /> : null}
          <span>{fill(isLow ? c.lowContrast : c.contrast, { ratio: ratio.toFixed(1) })}</span>
        </p>
      ) : null}
    </div>
  );
}

export interface ThemeCardProps {
  theme?: ProjectThemeRecord;
  /** What the case study shows while the project has no colours of its own. */
  fallback: ProjectThemeRecord;
  onChange: (theme: ProjectThemeRecord) => void;
}

/** "Vaka sayfası renkleri": the colours of the bands layout (its bands, accents and the live link's button). */
export function ThemeCard({ theme, fallback, onChange }: ThemeCardProps) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.theme;
  const current = theme ?? fallback;
  const set = (key: ColorKey, value: string): void => onChange({ ...current, [key]: value });
  const hasPrimary = current.primary !== undefined;

  const setHasPrimary = (checked: boolean): void => {
    const { primary: _primary, primaryInk: _primaryInk, ...rest } = current;
    onChange(checked ? { ...rest, primary: current.accent, primaryInk: current.accentInk } : rest);
  };

  return (
    <Card className="flex min-w-0 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-label-md text-text-strong-950">{c.title}</h3>
        <p className="ml-auto text-paragraph-xs text-text-sub-600">{c.use}</p>
      </div>
      <p className="text-paragraph-xs text-text-sub-600">{c.hint}</p>
      {theme ? (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ColorPair title={c.brand} use={c.brandUse} surface={current.brand} ink={current.brandInk} onSurface={(v) => set("brand", v)} onInk={(v) => set("brandInk", v)} />
            <ColorPair title={c.accent} use={c.accentUse} surface={current.accent} ink={current.accentInk} onSurface={(v) => set("accent", v)} onInk={(v) => set("accentInk", v)} />
          </div>
          <Switch label={c.primarySwitch} checked={hasPrimary} onChange={setHasPrimary} />
          {hasPrimary ? (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <ColorPair
                title={c.primary}
                use={c.primaryUse}
                surface={current.primary ?? current.accent}
                ink={current.primaryInk ?? current.accentInk}
                onSurface={(v) => set("primary", v)}
                onInk={(v) => set("primaryInk", v)}
              />
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5" aria-hidden>
            {[fallback.brand, fallback.accent].map((color, index) => (
              <span key={index} className="size-6 rounded-full border border-stroke-soft-200" style={{ backgroundColor: color }} />
            ))}
          </div>
          <p className="text-paragraph-xs text-text-sub-600">{c.none}</p>
          <Button variant="stroke" onClick={() => onChange(fallback)} className="ml-auto">
            {c.start}
          </Button>
        </div>
      )}
    </Card>
  );
}
