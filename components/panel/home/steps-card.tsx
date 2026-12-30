"use client";

import { useId, useRef, type ReactNode } from "react";
import { faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { faListOl, faPlus } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, IconButton } from "@/components/panel/ui/button";
import { Card, CardHeader } from "@/components/panel/ui/display";
import { LocalizedText } from "@/components/panel/ui/localized";
import { SortableItem, SortableList } from "@/components/panel/ui/sortable";
import { fill } from "@/lib/cms/i18n";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { HOME, HOME_FIELD_LABELS } from "@/lib/cms/i18n/home";
import type { ApproachStepRecord } from "@/lib/cms/schema";
import { localizedErrors, orderByIds, type FieldErrors } from "./editing";
import { EMPTY_TEXT, newRowId } from "./home-model";

const BODY_ROWS = 3;

export interface StepsCardProps {
  steps: ApproachStepRecord[];
  /** Most steps the approach section holds. */
  limit: number;
  errors: FieldErrors;
  onChange: (steps: ApproachStepRecord[]) => void;
}

interface StepRowProps {
  step: ApproachStepRecord;
  index: number;
  errors: FieldErrors;
  handle: ReactNode;
  onChange: (step: ApproachStepRecord) => void;
  onRemove: () => void;
}

function StepRow({ step, index, errors, handle, onChange, onRemove }: StepRowProps) {
  const { t, lang } = usePanel();
  const s = HOME[lang].steps;
  const headingId = useId();
  const path = `approachSteps.${index}`;
  const messageFor = (key: string | undefined): string | undefined => fieldMessage(t, key);

  return (
    <div role="group" aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {handle}
        <h3 id={headingId} className="flex-1 text-label-sm text-text-strong-950">
          {fill(s.row, { n: index + 1 })}
        </h3>
        <IconButton icon={faTrashCan} label={fill(s.remove, { n: index + 1 })} onClick={onRemove} />
      </div>
      <LocalizedText label={HOME_FIELD_LABELS.stepTitle} value={step.title} onChange={(title) => onChange({ ...step, title })} errors={localizedErrors(errors, `${path}.title`, messageFor)} />
      <LocalizedText
        label={HOME_FIELD_LABELS.stepBody}
        value={step.body}
        onChange={(body) => onChange({ ...step, body })}
        multiline
        rows={BODY_ROWS}
        errors={localizedErrors(errors, `${path}.body`, messageFor)}
      />
    </div>
  );
}

/** "Adımlar": the steps of the approach section, title and text in both languages, reordered by dragging. */
export function StepsCard({ steps, limit, errors, onChange }: StepsCardProps) {
  const { lang } = usePanel();
  const s = HOME[lang].steps;
  const listRef = useRef<HTMLDivElement>(null);
  const ids = steps.map((step) => step.id);

  const remove = (id: string): void => {
    listRef.current?.focus(); // the step's own button is about to go; keep focus inside the card
    onChange(steps.filter((step) => step.id !== id));
  };

  return (
    <Card>
      <CardHeader icon={faListOl} title={s.title} />
      <div className="flex flex-col gap-4 p-4">
        <p className="text-paragraph-sm text-text-sub-600">{fill(s.description, { limit })}</p>
        <div ref={listRef} tabIndex={-1} className="rounded-12">
          {steps.length === 0 ? <p className="text-paragraph-sm text-text-sub-600">{s.empty}</p> : null}
          <SortableList ids={ids} onReorder={(next) => onChange(orderByIds(steps, next))}>
            <ol className="flex flex-col gap-3">
              {steps.map((step, index) => (
                <SortableItem key={step.id} id={step.id} as="li" handleLabel={fill(s.drag, { n: index + 1 })} className="rounded-12 border border-stroke-soft-200 bg-bg-white-0 p-3">
                  {(handle) => (
                    <StepRow
                      step={step}
                      index={index}
                      errors={errors}
                      handle={handle}
                      onChange={(next) => onChange(steps.map((entry) => (entry.id === next.id ? next : entry)))}
                      onRemove={() => remove(step.id)}
                    />
                  )}
                </SortableItem>
              ))}
            </ol>
          </SortableList>
        </div>
        {steps.length < limit ? (
          <Button variant="stroke" size="sm" icon={faPlus} className="self-start" onClick={() => onChange([...steps, { id: newRowId("step", ids), title: EMPTY_TEXT, body: EMPTY_TEXT }])}>
            {s.add}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
