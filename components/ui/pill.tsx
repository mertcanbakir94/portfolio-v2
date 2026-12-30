import Link from "next/link";
import type { ReactNode } from "react";
import { IconArrowDown, IconArrowRight, IconArrowUpRight } from "@/components/ui/icons";

type Tone = "light" | "dark" | "outline" | "accent" | "primary";

const toneCls: Record<Tone, string> = {
  light: "bg-white text-ink hover:bg-white/90",
  dark: "bg-solid text-on-solid hover:bg-solid-hover",
  outline: "bg-transparent text-current ring-1 ring-inset ring-current/35 hover:ring-current",
  accent: "bg-accent text-ink hover:brightness-105",
  // the project's own button colour, set on a case study by its theme (--case-primary)
  primary: "bg-[var(--case-primary)] text-[color:var(--case-primary-ink)] hover:brightness-110",
};

interface PillProps {
  children: ReactNode;
  href?: string;
  tone?: Tone;
  className?: string;
  type?: "button" | "submit";
  icon?: ReactNode;
  onClick?: () => void;
}

/**
 * The trailing arrow says where the link goes: ↗ leaves the site (or opens the mail app),
 * ↓ moves down this page (#section), → opens another page of the site.
 */
function TrailingArrow({ href }: { href?: string }) {
  const cls = "h-4 w-4 shrink-0";
  if (!href || /^(https?:|mailto:)/.test(href)) return <IconArrowUpRight aria-hidden className={cls} />;
  if (href.includes("#")) return <IconArrowDown aria-hidden className={cls} />;
  return <IconArrowRight aria-hidden className={cls} />;
}

/** Pill button with a trailing arrow (or a leading icon). Min 44px touch target. */
export function Pill({ children, href, tone = "light", className = "", type = "button", icon, onClick }: PillProps) {
  const cls = `group inline-flex min-h-11 items-center justify-center gap-2.5 rounded-full px-5 py-3 text-sm font-medium tracking-tight transition-colors duration-300 ${toneCls[tone]} ${className}`;

  const inner = (
    <>
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {/* no empty label box — it would add a gap and push an icon-only pill off-centre */}
      {children != null && children !== "" && <span>{children}</span>}
      {!icon && <TrailingArrow href={href} />}
    </>
  );

  let el: ReactNode;
  if (href && /^(https?:|mailto:)/.test(href)) {
    el = (
      <a href={href} className={cls} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {inner}
      </a>
    );
  } else if (href) {
    el = (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  } else {
    el = (
      <button type={type} onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  }

  return el;
}
