import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  Moon,
  Sun,
  X,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

/**
 * One icon language for the whole site: Lucide, tuned to read sharp and solid —
 * heavier stroke, square caps, mitred joins. Brand marks (LinkedIn, Dribbble)
 * stay in social-icon.tsx as their official filled logos.
 */
const ICON_STROKE = 2.25;

function sharp(Icon: LucideIcon, name: string) {
  const Sharp = ({ className = "h-5 w-5", ...rest }: LucideProps) => (
    <Icon
      aria-hidden
      focusable={false}
      strokeWidth={ICON_STROKE}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
      {...rest}
    />
  );
  Sharp.displayName = name;
  return Sharp;
}

export const IconClose = sharp(X, "IconClose");
export const IconArrowDown = sharp(ArrowDown, "IconArrowDown");
export const IconArrowLeft = sharp(ArrowLeft, "IconArrowLeft");
export const IconArrowRight = sharp(ArrowRight, "IconArrowRight");
export const IconArrowUp = sharp(ArrowUp, "IconArrowUp");
export const IconArrowUpRight = sharp(ArrowUpRight, "IconArrowUpRight");
export const IconMail = sharp(Mail, "IconMail");
export const IconCopy = sharp(Copy, "IconCopy");
export const IconCheck = sharp(Check, "IconCheck");
export const IconSun = sharp(Sun, "IconSun");
export const IconMoon = sharp(Moon, "IconMoon");
