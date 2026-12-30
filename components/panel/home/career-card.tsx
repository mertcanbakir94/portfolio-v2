"use client";

import type { ReactNode } from "react";
import { faAward, faShapes } from "@fortawesome/free-solid-svg-icons";
import { DataField, DataFields } from "@/components/panel/projects/block-editor";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Card, CardHeader } from "@/components/panel/ui/display";
import { Checkbox, TextField } from "@/components/panel/ui/form";
import { fill } from "@/lib/cms/i18n";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { fieldName } from "@/lib/cms/i18n/blocks";
import { HOME } from "@/lib/cms/i18n/home";
import type { CareerRecord } from "@/lib/cms/schema";
import type { FieldErrors } from "./editing";

/** Which part of the career lists a section shows: "roots" the figure, carry-overs, awards and education; "caps" the skills and languages. */
export type CareerPart = "roots" | "caps";

/** Shapes of a new row while a list is still empty. */
const TEMPLATES = {
  awards: { year: "", title: { en: "", tr: "" }, result: { en: "", tr: "" } },
  skills: { group: { en: "", tr: "" }, items: { en: [], tr: [] } },
  languages: { name: { en: "", tr: "" }, level: { en: "", tr: "" } },
} as const;

export interface CareerCardProps {
  part: CareerPart;
  career: CareerRecord;
  /** Most rows a list holds (LIMITS.careerRows). */
  limit: number;
  errors: FieldErrors;
  onChange: (career: CareerRecord) => void;
}

/** The lists under a section's copy: what the cards of "Kökler" or "Yetenekler" show. */
export function CareerCard({ part, career, limit, errors, onChange }: CareerCardProps) {
  const { t, lang } = usePanel();
  const s = HOME[lang].career;
  // the rows show no messages of their own: the first error under this part goes under the heading
  const keys = part === "roots" ? ["productYears", "carryOver", "awards", "education"] : ["skills", "languages"];
  const firstError = Object.entries(errors).find(([path]) => keys.some((key) => path === `career.${key}` || path.startsWith(`career.${key}.`)));
  const error = firstError ? fieldMessage(t, firstError[1]) : undefined;
  const set = <K extends keyof CareerRecord>(key: K, value: unknown): void => onChange({ ...career, [key]: value as CareerRecord[K] });

  return (
    <Card>
      <CardHeader icon={part === "roots" ? faAward : faShapes} title={part === "roots" ? s.roots : s.caps} />
      <div className="flex flex-col gap-5 p-4">
        <p className={error ? "text-paragraph-sm text-error-text" : "text-paragraph-sm text-text-sub-600"} role={error ? "alert" : undefined}>
          {error ?? (part === "roots" ? s.rootsDescription : s.capsDescription)}
        </p>
        {part === "roots" ? (
          <>
            <TextField label={fieldName("productYears")[lang]} hint={s.figureHint} value={career.productYears} onChange={(value) => set("productYears", value)} autoComplete="off" />
            <Group title={fieldName("carryOver")[lang]}>
              <DataField name="carryOver" value={career.carryOver} onChange={(value) => set("carryOver", value)} />
            </Group>
            <Group title={fieldName("awards")[lang]}>
              <DataField name="awards" value={career.awards} template={TEMPLATES.awards} max={limit} onChange={(value) => set("awards", value)} />
              <AwardHighlights awards={career.awards} onChange={(awards) => set("awards", awards)} />
            </Group>
            <Group title={fieldName("education")[lang]}>
              <DataFields name="education" record={career.education} onChange={(value) => set("education", value)} />
            </Group>
          </>
        ) : (
          <>
            <Group title={fieldName("skills")[lang]}>
              <DataField name="skills" value={career.skills} template={TEMPLATES.skills} max={limit} onChange={(value) => set("skills", value)} />
            </Group>
            <Group title={fieldName("languages")[lang]}>
              <DataField name="languages" value={career.languages} template={TEMPLATES.languages} max={limit} onChange={(value) => set("languages", value)} />
            </Group>
          </>
        )}
      </div>
    </Card>
  );
}

type Award = CareerRecord["awards"][number];

/** Which awards are set in the accent colour on the site (a first place): one tick per award. */
function AwardHighlights({ awards, onChange }: { awards: Award[]; onChange: (awards: Award[]) => void }) {
  const { lang } = usePanel();
  const s = HOME[lang].career;
  if (awards.length === 0) return null;
  const toggle = (index: number, checked: boolean): void =>
    onChange(awards.map((award, at) => (at !== index ? award : checked ? { ...award, first: true } : (({ first: _first, ...rest }) => rest)(award))));
  return (
    <fieldset className="flex flex-col gap-2 rounded-12 bg-bg-weak-50 p-3">
      <legend className="float-left text-label-xs text-text-strong-950">{s.highlight}</legend>
      <p className="clear-both text-paragraph-xs text-text-sub-600">{s.highlightHint}</p>
      <div className="flex flex-col gap-1.5">
        {awards.map((award, index) => {
          const title = award.title[lang].trim() || award.title[lang === "tr" ? "en" : "tr"].trim() || fill(s.untitledAward, { n: String(index + 1) });
          const result = award.result[lang].trim();
          const label = [award.year.trim(), title, result].filter(Boolean).join(" · ");
          return <Checkbox key={index} label={label} checked={award.first === true} onChange={(checked) => toggle(index, checked)} />;
        })}
      </div>
    </fieldset>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-stroke-soft-200 pt-4" aria-label={title}>
      <h3 className="text-label-sm text-text-strong-950">{title}</h3>
      {children}
    </section>
  );
}
