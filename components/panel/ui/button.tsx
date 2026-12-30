import type { ButtonHTMLAttributes, ReactNode } from "react";
import { faArrowUpRightFromSquare, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { PanelLink } from "@/components/panel/shell/panel-context";
import { cx } from "./cx";
import { Icon, type IconDefinition } from "./icon";
import { Tooltip } from "./tooltip";

/**
 * primary: the one main action of a screen (Ember fill, dark text).
 * neutral: a strong secondary action (dark fill). stroke: the default secondary button.
 * ghost: low emphasis. danger / dangerStroke / dangerGhost: destructive actions.
 */
export type ButtonVariant = "primary" | "neutral" | "stroke" | "ghost" | "danger" | "dangerStroke" | "dangerGhost";
export type ButtonSize = "md" | "sm" | "xs";

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-label-sm transition-ui select-none " +
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-bg-weak-50 disabled:text-text-disabled-300 disabled:shadow-none " +
  "aria-disabled:pointer-events-none aria-disabled:border-transparent aria-disabled:bg-bg-weak-50 aria-disabled:text-text-disabled-300 aria-disabled:shadow-none";

const SIZES: Record<ButtonSize, string> = {
  md: "h-10 rounded-10 px-3.5",
  sm: "h-9 rounded-8 px-3",
  xs: "h-8 rounded-8 px-2.5",
};

const ICON_ONLY_SIZES: Record<ButtonSize, string> = {
  md: "size-10 rounded-10",
  sm: "size-9 rounded-8",
  xs: "size-8 rounded-8",
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-primary-base text-static-black hover:bg-primary-dark active:bg-primary-dark",
  neutral: "bg-bg-strong-950 text-text-white-0 hover:bg-bg-surface-800",
  stroke:
    "border border-stroke-soft-200 bg-bg-white-0 text-text-sub-600 shadow-regular-xs hover:border-transparent hover:bg-bg-weak-50 hover:text-text-strong-950 hover:shadow-none",
  ghost: "text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950",
  danger: "bg-error-text text-text-white-0 hover:opacity-90",
  dangerStroke: "border border-error-base bg-bg-white-0 text-error-text hover:bg-error-lighter",
  dangerGhost: "text-error-text hover:bg-error-lighter",
};

export function buttonClass(variant: ButtonVariant = "stroke", size: ButtonSize = "md", iconOnly = false): string {
  return cx(BASE, iconOnly ? ICON_ONLY_SIZES[size] : SIZES[size], VARIANTS[variant]);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconDefinition;
  iconRight?: IconDefinition;
  /** Shows a spinner, announces "busy" and blocks further clicks. */
  loading?: boolean;
}

export function Button({ variant = "stroke", size = "md", icon, iconRight, loading = false, disabled, className, children, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cx(buttonClass(variant, size), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <Icon icon={faSpinner} className="animate-spin" /> : icon ? <Icon icon={icon} /> : null}
      {children}
      {iconRight ? <Icon icon={iconRight} /> : null}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: IconDefinition;
  /** Accessible name; also shown as a tooltip. Required: the button has no visible text. */
  label: string;
  /** Keys shown in the tooltip, e.g. ["⌘", "S"]. */
  shortcut?: string[];
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function IconButton({ icon, label, shortcut, variant = "ghost", size = "sm", className, type = "button", ...props }: IconButtonProps) {
  return (
    <Tooltip content={label} shortcut={shortcut}>
      <button type={type} aria-label={label} className={cx(buttonClass(variant, size, true), className)} {...props}>
        <Icon icon={icon} />
      </button>
    </Tooltip>
  );
}

export interface ButtonLinkProps {
  /** Panel-relative path ("/projects/new"), or a full URL when `external` is set. */
  href: string;
  external?: boolean;
  /** Screen-reader note for external links, e.g. "(yeni sekmede açılır)". */
  externalNote?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconDefinition;
  className?: string;
  children: ReactNode;
}

/** A link that looks like a button. External links open in a new tab and carry the arrow icon. */
export function ButtonLink({ href, external = false, externalNote, variant = "stroke", size = "md", icon, className, children }: ButtonLinkProps) {
  const classes = cx(buttonClass(variant, size), className);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {icon ? <Icon icon={icon} /> : null}
        {children}
        <Icon icon={faArrowUpRightFromSquare} />
        {externalNote ? <span className="sr-only"> {externalNote}</span> : null}
      </a>
    );
  }
  return (
    <PanelLink href={href} className={classes}>
      {icon ? <Icon icon={icon} /> : null}
      {children}
    </PanelLink>
  );
}
