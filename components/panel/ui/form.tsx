"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { faCheck, faChevronDown, faCircleInfo, faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { cx } from "./cx";
import { Icon, type IconDefinition } from "./icon";

/* ---------- field wrapper: label, hint, error ---------- */

interface FieldChromeProps {
  id: string;
  label: string;
  required?: boolean;
  /** Shown under the control with an info icon. */
  hint?: string;
  /** Validation message; when set the control is marked invalid and the message is announced. */
  error?: string;
  /** Hide the label visually (it stays available to screen readers). */
  hideLabel?: boolean;
  /** Extra text under the control on the right, e.g. a character counter. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldChrome({ id, label, required, hint, error, hideLabel, aside, className, children }: FieldChromeProps) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <label id={`${id}-label`} htmlFor={id} className={cx("text-label-sm text-text-strong-950", hideLabel && "sr-only")}>
        {label}
        {required ? (
          <span className="text-primary-text" aria-hidden>
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-paragraph-xs text-error-text">
          {error}
        </p>
      ) : null}
      {hint || aside ? (
        <div className="flex items-start justify-between gap-3 text-paragraph-xs text-text-sub-600">
          {hint ? (
            <p id={`${id}-hint`} className="flex items-start gap-1.5">
              <Icon icon={faCircleInfo} size={16} className="text-icon-soft-400" />
              <span>{hint}</span>
            </p>
          ) : (
            <span />
          )}
          {aside}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- text input ---------- */

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "size"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  /** Leading icon inside the field. */
  icon?: IconDefinition;
  /** Soft character limit: shows "count/limit" and turns red past it. */
  limit?: number;
  /** Labels for the show/hide button of a password field. */
  revealLabels?: { show: string; hide: string };
  fieldClassName?: string;
}

export function TextField({ label, value, onChange, hint, error, hideLabel, icon, limit, revealLabels, fieldClassName, id, type = "text", required, ...props }: TextFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const over = limit !== undefined && value.length > limit;
  return (
    <FieldChrome
      id={fieldId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      className={fieldClassName}
      aside={limit !== undefined ? <Counter count={value.length} limit={limit} over={over} /> : undefined}
    >
      <div className="field-shell flex h-10 items-center gap-2 px-3">
        {icon ? <Icon icon={icon} className="text-icon-sub-600" /> : null}
        <input
          id={fieldId}
          type={isPassword && revealed ? "text" : type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className="h-full min-w-0 flex-1 bg-transparent text-paragraph-sm text-text-strong-950 outline-none focus-visible:shadow-none disabled:text-text-disabled-300"
          {...props}
        />
        {isPassword && revealLabels ? (
          <button
            type="button"
            onClick={() => setRevealed((current) => !current)}
            aria-label={revealed ? revealLabels.hide : revealLabels.show}
            aria-pressed={revealed}
            className="-mr-1 grid size-7 place-items-center rounded-6 text-icon-sub-600 transition-ui hover:bg-bg-weak-50 hover:text-icon-strong-950"
          >
            <Icon icon={revealed ? faEyeSlash : faEye} />
          </button>
        ) : null}
      </div>
    </FieldChrome>
  );
}

function Counter({ count, limit, over }: { count: number; limit: number; over: boolean }) {
  return (
    <span className={cx("ml-auto shrink-0 tabular-nums", over ? "text-error-text" : "text-text-soft-400")} aria-live={over ? "polite" : undefined}>
      {count}/{limit}
    </span>
  );
}

/* ---------- textarea ---------- */

export interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  limit?: number;
  fieldClassName?: string;
}

export function TextAreaField({ label, value, onChange, hint, error, hideLabel, limit, fieldClassName, id, rows = 4, required, ...props }: TextAreaFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const over = limit !== undefined && value.length > limit;
  return (
    <FieldChrome id={fieldId} label={label} required={required} hint={hint} error={error} hideLabel={hideLabel} className={fieldClassName}>
      <div className="field-shell flex flex-col rounded-12 px-3 pt-2.5 pb-2">
        <textarea
          id={fieldId}
          value={value}
          rows={rows}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className="min-h-20 w-full resize-y bg-transparent text-paragraph-sm text-text-strong-950 outline-none focus-visible:shadow-none"
          {...props}
        />
        {limit !== undefined ? (
          <div className="flex justify-end text-subheading-2xs">
            <Counter count={value.length} limit={limit} over={over} />
          </div>
        ) : null}
      </div>
    </FieldChrome>
  );
}

/* ---------- select ---------- */

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  fieldClassName?: string;
}

export function SelectField({ label, value, onChange, options, hint, error, hideLabel, fieldClassName, id, required, ...props }: SelectFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <FieldChrome id={fieldId} label={label} required={required} hint={hint} error={error} hideLabel={hideLabel} className={fieldClassName}>
      <div className="field-shell relative flex h-10 items-center">
        <select
          id={fieldId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className="h-full w-full appearance-none rounded-10 bg-transparent pr-9 pl-3 text-paragraph-sm text-text-strong-950 outline-none focus-visible:shadow-none"
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon icon={faChevronDown} className="pointer-events-none absolute right-2.5 text-icon-sub-600" />
      </div>
    </FieldChrome>
  );
}

/* ---------- checkbox and switch ---------- */

export interface CheckboxProps {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  name?: string;
  disabled?: boolean;
  /** Use when the visible label is not text (e.g. a thumbnail). */
  ariaLabel?: string;
  className?: string;
}

export function Checkbox({ label, checked, onChange, name, disabled, ariaLabel, className }: CheckboxProps) {
  return (
    <label className={cx("inline-flex min-h-6 items-center gap-2 text-paragraph-sm text-text-strong-950", disabled && "text-text-disabled-300", className)}>
      <span className="relative grid size-5 place-items-center">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(event) => onChange(event.target.checked)}
          className="peer size-4 appearance-none rounded-4 border border-stroke-sub-300 bg-bg-white-0 shadow-regular-xs transition-ui checked:border-primary-base checked:bg-primary-base hover:border-stroke-strong-950 disabled:border-transparent disabled:bg-bg-soft-200"
        />
        <Icon icon={faCheck} size={14} className="pointer-events-none absolute text-static-black opacity-0 peer-checked:opacity-100" />
      </span>
      {label}
    </label>
  );
}

export interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Switch({ label, checked, onChange, disabled, className }: SwitchProps) {
  const id = useId();
  return (
    <div className={cx("inline-flex min-h-6 items-center gap-2.5", className)}>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative h-5 w-8 shrink-0 rounded-full p-0.5 transition-ui disabled:bg-bg-soft-200",
          checked ? "bg-primary-base" : "bg-bg-sub-300 hover:bg-bg-surface-800",
        )}
      >
        <span className={cx("block size-4 rounded-full bg-static-white shadow-toggle transition-ui", checked && "translate-x-3")} />
      </button>
      <label htmlFor={id} className="text-paragraph-sm text-text-strong-950">
        {label}
      </label>
    </div>
  );
}
