import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { cx } from "./cx";

export type { IconDefinition };

/** Font Awesome glyphs are 512 tall; a 640 canvas leaves the same margin as the 20px icon box in the UI kit (16px glyph). */
const CANVAS = 640;

export interface IconProps {
  icon: IconDefinition;
  /** Box size in px: 16, 20 (default) or 24. */
  size?: number;
  className?: string;
  /** Accessible name. Leave out for decorative icons (the default): they are hidden from assistive tech. */
  title?: string;
}

/** A Font Awesome Free icon drawn as inline SVG in the current text colour. */
export function Icon({ icon, size = 20, className, title }: IconProps) {
  const [width, height, , , pathData] = icon.icon;
  const d = Array.isArray(pathData) ? pathData.join(" ") : pathData;
  return (
    <svg
      viewBox={`${(width - CANVAS) / 2} ${(height - CANVAS) / 2} ${CANVAS} ${CANVAS}`}
      width={size}
      height={size}
      fill="currentColor"
      className={cx("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
