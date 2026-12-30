import type { CSSProperties } from "react";
import { cx } from "@/components/panel/ui/cx";
import { isHexColor } from "@/lib/cms/projects-editor";

interface CoverColors {
  field: string;
  ink: string;
}

const THUMB_SIZE = { wide: { width: 112, height: 48 }, regular: { width: 56, height: 40 } } as const;

/** The project's own colours as an inline style; anything that is not a plain hex colour is ignored. */
function coverStyle(cover: CoverColors): CSSProperties | undefined {
  return isHexColor(cover.field) && isHexColor(cover.ink) ? { backgroundColor: cover.field, color: cover.ink } : undefined;
}

function firstLetter(title: string): string {
  return (Array.from(title.trim())[0] ?? "?").toLocaleUpperCase("tr");
}

export interface ProjectThumbProps {
  cover: CoverColors & { src?: string };
  title: string;
  /** The featured project gets a wider thumb, as on the site. */
  wide?: boolean;
}

/** Small cover in the project list: the image when there is one, else the cover colour with the first letter. */
export function ProjectThumb({ cover, title, wide = false }: ProjectThumbProps) {
  const size = wide ? THUMB_SIZE.wide : THUMB_SIZE.regular;
  return (
    <span
      aria-hidden
      style={coverStyle(cover)}
      className={cx("grid shrink-0 place-items-center overflow-hidden rounded-8 bg-bg-soft-200 text-label-sm text-text-strong-950", wide ? "h-12 w-28" : "h-10 w-14")}
    >
      {cover.src ? <img src={cover.src} alt="" width={size.width} height={size.height} loading="lazy" decoding="async" className="size-full object-cover" /> : firstLetter(title)}
    </span>
  );
}

export interface CoverPlaceholderProps {
  cover: CoverColors;
  title: string;
  subtitle?: string;
  /** Accessible name, e.g. "Standart kapak önizlemesi". */
  label: string;
}

/** Stand-in for a cover without an image: the project's colour with its name, the way the site draws it in code. */
export function CoverPlaceholder({ cover, title, subtitle, label }: CoverPlaceholderProps) {
  return (
    <div role="img" aria-label={label} style={coverStyle(cover)} className="flex size-full flex-col justify-end gap-1 bg-bg-soft-200 p-5 text-text-strong-950">
      <p className="truncate text-title-h4" aria-hidden>
        {title}
      </p>
      {subtitle ? (
        <p className="truncate text-label-md" aria-hidden>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
