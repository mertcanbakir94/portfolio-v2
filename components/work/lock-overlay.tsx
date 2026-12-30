import { Lock, type LucideProps } from "lucide-react";

/** The lock, drawn like the site's other icons (components/ui/icons.tsx): heavier stroke, square caps, mitred joins. */
export function IconLock({ className = "h-5 w-5", ...rest }: LucideProps) {
  return <Lock aria-hidden focusable={false} strokeWidth={2.25} strokeLinecap="square" strokeLinejoin="miter" className={className} {...rest} />;
}

/* The veil over a locked cover: a slightly dark, translucent fill with a medium backdrop blur, so the
   cover under it cannot be read. Where backdrop-filter is not supported (or the visitor asked for less
   transparency) the fill is solid instead, so nothing shows through unblurred.
   Class names are written out in full: Tailwind only finds whole strings. */
const VEIL_BASE =
  "pointer-events-none absolute inset-0 z-[1] grid place-items-center bg-[#141414] supports-[(backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px))]:bg-ink/40 [@media(prefers-reduced-transparency:reduce)]:bg-[#141414]! [@media(prefers-reduced-transparency:reduce)]:backdrop-filter-none!";

type OverlaySize = "card" | "hero";

const VEIL_BLUR: Record<OverlaySize, string> = {
  card: "supports-[(backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px))]:backdrop-blur-[14px]",
  hero: "supports-[(backdrop-filter:blur(1px))_or_(-webkit-backdrop-filter:blur(1px))]:backdrop-blur-[20px]",
};

/* White chip, ink icon: 19:1 on the chip itself, and the chip stands out on any veiled cover. */
const CHIP: Record<OverlaySize, string> = {
  card: "h-14 w-14",
  hero: "h-16 w-16 sm:h-20 sm:w-20",
};
const CHIP_ICON: Record<OverlaySize, string> = {
  card: "h-6 w-6",
  hero: "h-7 w-7 sm:h-8 sm:w-8",
};

interface LockOverlayProps {
  size?: OverlaySize;
}

/**
 * Covers a locked project's cover: blurred and slightly darkened, with a lock in the middle.
 * Decorative: the link or page around it says in words that the case study is locked.
 * Place it inside a `relative` box; inside a `group` the lock lifts a little on hover.
 */
export function LockOverlay({ size = "card" }: LockOverlayProps) {
  return (
    <span aria-hidden className={`${VEIL_BASE} ${VEIL_BLUR[size]}`}>
      <span
        className={`grid place-items-center rounded-full bg-white text-ink shadow-[0_14px_36px_-12px_rgba(10,10,10,0.6)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-safe:group-hover:scale-110 ${CHIP[size]}`}
      >
        <IconLock className={CHIP_ICON[size]} />
      </span>
    </span>
  );
}

/** The lock as a small ink badge: heads the unlock dialog and the locked page's form. */
export function LockBadge({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`grid h-12 w-12 place-items-center rounded-full bg-solid text-on-solid ${className}`}>
      <IconLock className="h-5 w-5" />
    </span>
  );
}
