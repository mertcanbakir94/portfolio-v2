"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { PanelLink } from "@/components/panel/shell/panel-context";
import { cx } from "./cx";
import { Icon, type IconDefinition } from "./icon";

/* ---------- badge ---------- */

export type Tone = "success" | "warning" | "error" | "information" | "faded" | "primary";

const BADGE_TONES: Record<Tone, string> = {
  success: "bg-success-lighter text-success-dark",
  warning: "bg-warning-lighter text-warning-dark",
  error: "bg-error-lighter text-error-dark",
  information: "bg-information-lighter text-information-dark",
  faded: "bg-faded-lighter text-faded-dark",
  primary: "bg-primary-lighter text-primary-text",
};

const DOT_TONES: Record<Tone, string> = {
  success: "bg-success-base",
  warning: "bg-warning-base",
  error: "bg-error-base",
  information: "bg-information-base",
  faded: "bg-faded-base",
  primary: "bg-primary-base",
};

export interface BadgeProps {
  tone?: Tone;
  /** A small status dot before the text. */
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

/** Soft status: a tinted fill with dark text of the same hue. */
export function Badge({ tone = "faded", dot = false, className, children }: BadgeProps) {
  return (
    <span className={cx("inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-label-xs whitespace-nowrap", BADGE_TONES[tone], className)}>
      {dot ? <span className={cx("size-1.5 rounded-full", DOT_TONES[tone])} aria-hidden /> : null}
      {children}
    </span>
  );
}

export interface LocaleBadgesProps {
  /** Whether the content is complete in each site language. */
  complete: { tr: boolean; en: boolean };
  /** Screen-reader text per state, e.g. { complete: "Tamam", missing: "Eksik" }. */
  labels: { complete: string; missing: string };
}

/** "TR" and "EN" pills: green when complete, orange when that language has empty fields. */
export function LocaleBadges({ complete, labels }: LocaleBadgesProps) {
  return (
    <span className="inline-flex items-center gap-1">
      {(["tr", "en"] as const).map((locale) => (
        <Badge key={locale} tone={complete[locale] ? "success" : "warning"}>
          {locale.toUpperCase()}
          <span className="sr-only">: {complete[locale] ? labels.complete : labels.missing}</span>
        </Badge>
      ))}
    </span>
  );
}

/* ---------- card ---------- */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx("rounded-16 border border-stroke-soft-200 bg-bg-white-0 shadow-regular-xs", className)}>{children}</section>;
}

export interface CardHeaderProps {
  icon?: IconDefinition;
  title: string;
  /** Heading level of the title; h2 by default. */
  as?: "h2" | "h3";
  action?: ReactNode;
  id?: string;
}

/** Title row of a card with a hairline under it. */
export function CardHeader({ icon, title, as: Heading = "h2", action, id }: CardHeaderProps) {
  return (
    <div className="mx-4 flex min-h-14 items-center gap-2 border-b border-stroke-soft-200 py-3">
      {icon ? <Icon icon={icon} className="text-icon-sub-600" /> : null}
      <Heading id={id} className="flex-1 text-label-md text-text-strong-950">
        {title}
      </Heading>
      {action}
    </div>
  );
}

/**
 * The rest of a card with a fixed height. When its content does not fit it scrolls,
 * and only then it is a stop for the Tab key.
 */
export function CardScroll({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setScrolls(box.scrollHeight > box.clientHeight + 1));
    observer.observe(box);
    for (const child of box.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} {...(scrolls ? { role: "region", "aria-label": label, tabIndex: 0 } : {})} className={cx("min-h-0 flex-1 overflow-y-auto rounded-b-16", className)}>
      {children}
    </div>
  );
}

/* ---------- inline link ---------- */

export function TextLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <PanelLink href={href} className={cx("rounded-4 text-label-sm text-text-sub-600 underline underline-offset-2 transition-ui hover:text-text-strong-950", className)}>
      {children}
    </PanelLink>
  );
}

/* ---------- segmented control ---------- */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers. */
  label: string;
  size?: "md" | "sm";
  className?: string;
}

function focusSibling(event: KeyboardEvent<HTMLElement>, selector: string): HTMLElement | null {
  const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
  if (step === 0) return null;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(selector));
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index < 0) return null;
  event.preventDefault();
  const next = items[(index + step + items.length) % items.length];
  next.focus();
  return next;
}

/** A small set of exclusive choices (TR / EN, Tümü / Yayında / Arşiv). Arrow keys move the selection. */
export function Segmented<T extends string>({ options, value, onChange, label, size = "md", className }: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx("inline-flex gap-1 rounded-10 bg-bg-weak-50 p-1", className)}
      onKeyDown={(event) => focusSibling(event, "[role=radio]")?.click()}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cx(
              "rounded-6 text-label-sm transition-ui",
              size === "md" ? "h-8 px-3" : "h-7 px-2.5",
              selected ? "bg-bg-white-0 text-text-strong-950 shadow-toggle" : "text-text-sub-600 hover:text-text-strong-950",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** The joined range buttons of a chart (7 gün | 30 gün): Apex UI's Range Tabs (Figma 156:92). Same keys as Segmented. */
export function RangeTabs<T extends string>({ options, value, onChange, label, className }: Omit<SegmentedProps<T>, "size">) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx("inline-grid h-6 shrink-0 auto-cols-fr grid-flow-col divide-x divide-stroke-soft-200 rounded-6 border border-stroke-soft-200", className)}
      onKeyDown={(event) => focusSibling(event, "[role=radio]")?.click()}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cx(
              "px-3 text-label-xs whitespace-nowrap transition-ui first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:relative",
              selected ? "bg-bg-weak-50 text-text-strong-950" : "bg-bg-white-0 text-text-sub-600 hover:bg-bg-weak-50",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- tabs ---------- */

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Names the tab list for screen readers. */
  label: string;
  /** Prefix for ids: tab `${idBase}-tab-${id}` controls panel `${idBase}-panel-${id}`. */
  idBase: string;
  /** "line" underlines the tab. "segmented" is a full-width bar for a few short tabs inside a card: Apex UI's Segmented Control (Figma 56:184). */
  variant?: "line" | "segmented";
  className?: string;
}

/** Tabs of a page or a card. Pair each tab with <TabPanel idBase id active>. */
export function Tabs<T extends string>({ tabs, value, onChange, label, idBase, variant = "line", className }: TabsProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      className={cx(variant === "line" ? "relative flex gap-6 overflow-x-auto border-b border-stroke-soft-200" : "flex gap-1 rounded-10 bg-bg-weak-50 p-1", className)}
      onKeyDown={(event) => focusSibling(event, "[role=tab]")?.click()}
    >
      {tabs.map((tab) => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${idBase}-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`${idBase}-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cx(
              "flex items-center gap-1.5 text-label-sm transition-ui",
              variant === "line" ? "-mb-px h-12 shrink-0 border-b-2" : "h-7 min-w-0 flex-1 justify-center rounded-6 px-1",
              selected ? "text-text-strong-950" : "text-text-sub-600 hover:text-text-strong-950",
              variant === "line" ? (selected ? "border-primary-base" : "border-transparent") : selected && "bg-bg-white-0 shadow-toggle",
            )}
          >
            {tab.label}
            {tab.count !== undefined ? <span className="rounded-full bg-bg-weak-50 px-1.5 text-label-xs text-text-sub-600 tabular-nums">{tab.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ idBase, id, active, className, children }: { idBase: string; id: string; active: boolean; className?: string; children: ReactNode }) {
  return (
    <div role="tabpanel" id={`${idBase}-panel-${id}`} aria-labelledby={`${idBase}-tab-${id}`} hidden={!active} tabIndex={0} className={cx("rounded-8", className)}>
      {active ? children : null}
    </div>
  );
}

/* ---------- alert, progress, empty state ---------- */

const ALERT_TONES: Record<Tone, string> = {
  information: "bg-information-lighter text-information-dark",
  success: "bg-success-lighter text-success-dark",
  warning: "bg-warning-lighter text-warning-dark",
  error: "bg-error-lighter text-error-dark",
  faded: "bg-faded-lighter text-faded-dark",
  primary: "bg-primary-lighter text-primary-text",
};

const ALERT_ICON_TONES: Record<Tone, string> = {
  information: "text-information-base",
  success: "text-success-base",
  warning: "text-warning-base",
  error: "text-error-base",
  faded: "text-faded-base",
  primary: "text-primary-base",
};

export interface AlertProps {
  tone?: Tone;
  icon: IconDefinition;
  action?: ReactNode;
  /** "status" for passive notes (default), "alert" for errors that need attention now. */
  role?: "status" | "alert";
  className?: string;
  children: ReactNode;
}

export function Alert({ tone = "information", icon, action, role = "status", className, children }: AlertProps) {
  return (
    <div role={role} className={cx("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-10 px-4 py-2.5 text-paragraph-sm", ALERT_TONES[tone], className)}>
      <Icon icon={icon} className={ALERT_ICON_TONES[tone]} />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export interface ProgressProps {
  /** 0–100 */
  value: number;
  tone?: "success" | "warning";
  label: string;
}

export function Progress({ value, tone = "success", label }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped} className="h-1.5 overflow-hidden rounded-full bg-bg-soft-200">
      <div className={cx("h-full origin-left rounded-full", tone === "success" ? "bg-success-base" : "bg-warning-base")} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export interface EmptyStateProps {
  icon: IconDefinition;
  title: string;
  text?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, text, action, className }: EmptyStateProps) {
  return (
    <div className={cx("relative isolate flex flex-col items-center overflow-hidden rounded-16 border border-dashed border-stroke-sub-300 px-6 pt-10 pb-12 text-center", className)}>
      {/* Featured icon on a fading ring pattern, as in Untitled UI's empty states. */}
      <span className="relative mb-4 grid size-12 place-items-center">
        <svg
          aria-hidden
          viewBox="0 0 336 336"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-84 -translate-x-1/2 -translate-y-1/2 text-stroke-soft-200 [mask-image:radial-gradient(closest-side,#000_20%,transparent)]"
        >
          {[24, 48, 72, 96, 120, 144, 168].map((r) => (
            <circle key={r} cx="168" cy="168" r={r - 0.5} fill="none" stroke="currentColor" />
          ))}
        </svg>
        <span className="grid size-12 place-items-center rounded-10 border border-stroke-soft-200 bg-bg-white-0 text-icon-sub-600 shadow-regular-xs">
          <Icon icon={icon} size={24} />
        </span>
      </span>
      <p className="text-label-md text-text-strong-950">{title}</p>
      {text ? <p className="mt-1 max-w-sm text-paragraph-sm text-text-sub-600">{text}</p> : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/** A 40px tinted tile with an icon (stat cards, list rows). */
export function IconTile({ icon, tone = "faded", round = false, className }: { icon: IconDefinition; tone?: Tone; round?: boolean; className?: string }) {
  return (
    <span className={cx("grid size-10 shrink-0 place-items-center", round ? "rounded-full" : "rounded-10", BADGE_TONES[tone], tone === "faded" && "text-icon-sub-600", className)}>
      <Icon icon={icon} className={tone === "faded" ? undefined : ALERT_ICON_TONES[tone]} />
    </span>
  );
}
