"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { cx } from "./cx";
import { Icon } from "./icon";

export interface TagInputProps {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  /** Accessible name of the "+" button, e.g. "Çip ekle". */
  addLabel: string;
  /** Builds the accessible name of a chip's remove button, e.g. (v) => `${v} çipini kaldır`. */
  removeLabel: (value: string) => string;
  placeholder?: string;
  hint?: string;
  max?: number;
  hideLabel?: boolean;
  /** The text a chip shows for a stored value (e.g. a project's name for its slug); the value itself by default. */
  formatValue?: (value: string) => string;
  /** More controls at the end of the row, after "+" (e.g. a menu that adds known values). */
  actions?: ReactNode;
  className?: string;
}

/** A row of chips with remove buttons and a "+" that opens a small input. Enter adds, Escape cancels. */
export function TagInput({ label, values, onChange, addLabel, removeLabel, placeholder, hint, max, hideLabel, formatValue = (value) => value, actions, className }: TagInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const canAdd = max === undefined || values.length < max;

  const commit = (keepOpen: boolean): void => {
    const value = (draft ?? "").trim();
    if (value && !values.includes(value)) onChange([...values, value]);
    setDraft(keepOpen && value ? "" : null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit(true);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      setDraft(null);
      addRef.current?.focus();
    }
  };

  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <span id={labelId} className={cx("text-label-sm text-text-strong-950", hideLabel && "sr-only")}>
        {label}
      </span>
      <ul aria-labelledby={labelId} className="flex flex-wrap items-center gap-1.5">
        {values.map((value) => (
          <li key={value} className="inline-flex h-6 items-center gap-1 rounded-6 border border-stroke-soft-200 bg-bg-white-0 pr-0.5 pl-2 text-label-xs text-text-sub-600">
            {formatValue(value)}
            <button
              type="button"
              aria-label={removeLabel(formatValue(value))}
              onClick={() => onChange(values.filter((entry) => entry !== value))}
              className="grid size-5 place-items-center rounded-4 text-icon-sub-600 transition-ui hover:bg-bg-weak-50 hover:text-icon-strong-950"
            >
              <Icon icon={faXmark} size={16} />
            </button>
          </li>
        ))}
        {draft !== null ? (
          <li>
            <input
              ref={inputRef}
              autoFocus
              value={draft}
              aria-label={addLabel}
              placeholder={placeholder}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              onBlur={() => commit(false)}
              className="h-6 w-36 rounded-6 border border-stroke-strong-950 bg-bg-white-0 px-2 text-paragraph-xs text-text-strong-950 outline-none"
            />
          </li>
        ) : canAdd ? (
          <li>
            <button
              ref={addRef}
              type="button"
              aria-label={addLabel}
              title={addLabel}
              onClick={() => setDraft("")}
              className="grid size-6 place-items-center rounded-6 border border-stroke-soft-200 bg-bg-white-0 text-icon-sub-600 shadow-regular-xs transition-ui hover:border-transparent hover:bg-bg-weak-50 hover:text-icon-strong-950 hover:shadow-none"
            >
              <Icon icon={faPlus} size={16} />
            </button>
          </li>
        ) : null}
        {actions ? <li className="flex">{actions}</li> : null}
      </ul>
      {hint ? <p className="text-paragraph-xs text-text-sub-600">{hint}</p> : null}
    </div>
  );
}
