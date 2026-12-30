import type { ReactNode } from "react";

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

const TAGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

/** Clamps a computed heading level into h1–h6. */
export function level(base: number, offset = 0): HeadingLevel {
  return Math.min(6, Math.max(1, base + offset)) as HeadingLevel;
}

interface HProps {
  level: HeadingLevel;
  id?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Heading whose level depends on where the case study is shown: h1 on its own
 * page, h2 inside the sheet (the home page already has an h1). Styling never
 * depends on the level, so the outline stays correct in both places.
 */
export function H({ level: lv, id, className, children }: HProps) {
  const Tag = TAGS[lv - 1];
  return (
    <Tag id={id} className={className}>
      {children}
    </Tag>
  );
}
