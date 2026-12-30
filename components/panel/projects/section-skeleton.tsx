import type { TemplateId } from "@/lib/cms/section-templates";
import { cx } from "@/components/panel/ui/cx";
import { SECTION_SKELETONS, SKELETON_MARKS, SKELETON_SIZE, SKELETON_TONES, type SkeletonShape, type SkeletonTone } from "./section-skeletons";

/** Panel colour tokens per tone, so the drawings follow the light and dark theme. */
const TONE_CLASS: Record<SkeletonTone, string> = {
  ink: "fill-bg-sub-300",
  line: "fill-bg-soft-200",
  card: "fill-bg-white-0 stroke-stroke-soft-200",
  accent: "fill-primary-base",
  tint: "fill-primary-alpha-16",
  frame: "fill-none stroke-stroke-sub-300",
  accentFrame: "fill-none stroke-primary-base",
  dark: "fill-bg-strong-950",
};

const STROKE_WIDTH: Partial<Record<SkeletonTone, number>> = { card: 1, frame: 1.25, accentFrame: 1.5 };

function Shape({ shape }: { shape: SkeletonShape }) {
  if (shape[0] === 2) {
    const [, x1, y1, x2, y2, tone] = shape;
    return <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={1.25} className={SKELETON_TONES[tone] === "ink" ? "stroke-bg-sub-300" : "stroke-bg-soft-200"} />;
  }
  if (shape[0] === 1) {
    const [, centerX, centerY, radius, toneIndex] = shape;
    const tone = SKELETON_TONES[toneIndex];
    return <circle cx={centerX} cy={centerY} r={radius} strokeWidth={STROKE_WIDTH[tone]} className={TONE_CLASS[tone]} />;
  }
  const [, x, y, width, height, toneIndex, radius] = shape;
  const tone = SKELETON_TONES[toneIndex];
  const inset = (STROKE_WIDTH[tone] ?? 0) / 2; // keeps the border inside the box, as in Figma
  return (
    <rect
      x={x + inset}
      y={y + inset}
      width={Math.max(width - inset * 2, 0)}
      height={Math.max(height - inset * 2, 0)}
      rx={radius}
      strokeWidth={STROKE_WIDTH[tone]}
      className={TONE_CLASS[tone]}
    />
  );
}

export interface SectionSkeletonProps {
  template: TemplateId;
  className?: string;
}

/** A small drawing of how a section template looks on the case study page. Decorative: the card next to it names the template. */
export function SectionSkeleton({ template, className }: SectionSkeletonProps) {
  const mark = SKELETON_MARKS[template];
  return (
    <svg
      viewBox={`0 0 ${SKELETON_SIZE.width} ${SKELETON_SIZE.height}`}
      aria-hidden
      focusable="false"
      className={cx("block aspect-[240/150] w-full rounded-10 bg-bg-weak-50", className)}
    >
      {SECTION_SKELETONS[template].map((shape, index) => (
        <Shape key={index} shape={shape} />
      ))}
      {mark ? <path d={mark.path} fill={mark.color} transform={`translate(${mark.x} ${mark.y}) scale(${mark.size / mark.viewBox})`} /> : null}
    </svg>
  );
}
