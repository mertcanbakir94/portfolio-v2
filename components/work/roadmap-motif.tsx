/* The roadmap motif of the Tovivu cover: the app's own roadmap, copied 1:1 from the two Figma covers
   (800×600 for a 4:3 card, 1400×600 for the wide 21:9 card). A dashed path runs along the top past
   the days done, turns at today (with its task card), winds back and leaves the cover past the days
   still locked. Drawn for a light field: the card and today's node are white. */

const ARTBOARD_HEIGHT = 600;
/** the white of the task card and of today's node */
const CARD = "#fff";
/** length of one dash of the path, and of the gap after it */
const DASH = 18;
const PATH_WIDTH = 5;
const PATH_BEHIND_OPACITY = 0.75;
const PATH_AHEAD_OPACITY = 0.4;

/* The progress ring around a day: four arcs with a gap between them, as in the app. */
const RING_STARTS = [12, 102, 192, 282] as const;
const RING_SWEEP = 66;
const RING_OFF_OPACITY = 0.22;

/* Where each node was drawn in the 800×600 frame; elsewhere it is the same drawing moved along the path. */
const DONE_X = 102;
const TODAY_X = 681;
const LOCKED_X = 681;

/** One stretch of the path between two corners, with the number of dashes that fit on it. */
interface Run {
  d: string;
  dashes: number;
}

interface Layout {
  width: number;
  /** x of each finished day on the top run */
  done: number[];
  /** x of today's node, at the right turn */
  today: number;
  /** x of each locked day on the bottom run */
  locked: number[];
  /** the path up to today */
  behind: Run[];
  /** the path after today */
  ahead: Run[];
}

/** The left turn at the bottom: the same curve in both layouts. */
const LEFT_TURN: Run[] = [
  { d: "M566 342C508.41 342 486 379.16 486 432", dashes: 4 },
  { d: "M486 432Q486 512 566 512", dashes: 4 },
];

const STANDARD: Layout = {
  width: 800,
  done: [102],
  today: 681,
  locked: [681],
  behind: [
    { d: "M115 102H601", dashes: 14 },
    { d: "M601 102Q681 102 681 182", dashes: 4 },
  ],
  ahead: [{ d: "M681 262Q681 342 601 342", dashes: 4 }, { d: "M601 342H566", dashes: 1 }, ...LEFT_TURN, { d: "M566 512H821", dashes: 7 }],
};

/* The wide cover keeps the 4:3 one's left turn and lockup where they are; today's node and its card
   move 576 px to the right, and the longer runs carry one more finished day and two more locked ones. */
const WIDE: Layout = {
  width: 1400,
  done: [102, 502.5],
  today: 1257,
  locked: [675, 966, 1257],
  behind: [
    { d: "M119.75 102H1177", dashes: 29 },
    { d: "M1177 102Q1257 102 1257 182", dashes: 4 },
  ],
  ahead: [{ d: "M1257 262Q1257 342 1177 342", dashes: 4 }, { d: "M1177 342H566", dashes: 17 }, ...LEFT_TURN, { d: "M566 512H1438.75", dashes: 24 }],
};

/** The 4:3 drawing keeps its shape on a wider cover and stays against the right edge, where its path leaves. */
const STANDARD_CLASS = "absolute right-0 top-0 h-full w-auto";
const WIDE_CLASS = "absolute inset-0 h-full w-full";

interface RoadmapMotifProps {
  /** the cover's field colour: each node sits on a disc of it, so the path stops short of the node */
  field: string;
  /** the cover is the wide 21:9 one from the `md` breakpoint up, and 4:3 below it */
  wide?: boolean;
}

export function RoadmapMotif({ field, wide = false }: RoadmapMotifProps) {
  if (!wide) return <Roadmap layout={STANDARD} field={field} className={STANDARD_CLASS} />;
  return (
    <>
      <Roadmap layout={STANDARD} field={field} className={`${STANDARD_CLASS} md:hidden`} />
      <Roadmap layout={WIDE} field={field} className={`${WIDE_CLASS} hidden md:block`} />
    </>
  );
}

function Roadmap({ layout, field, className }: { layout: Layout; field: string; className: string }) {
  return (
    <svg
      viewBox={`0 0 ${layout.width} ${ARTBOARD_HEIGHT}`}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <DashedPath runs={layout.behind} opacity={PATH_BEHIND_OPACITY} />
      <DashedPath runs={layout.ahead} opacity={PATH_AHEAD_OPACITY} />
      {layout.done.map((x) => (
        <DoneNode key={x} x={x} field={field} />
      ))}
      <TodayNode x={layout.today} field={field} />
      {layout.locked.map((x) => (
        <LockedNode key={x} x={x} field={field} />
      ))}
    </svg>
  );
}

/* Each run is fitted the way Figma fits a dashed stroke: a whole number of dashes between two corners,
   with half a dash at either end. `pathLength` does the fitting, so the dashes land where they do in
   the Figma frame and no node cuts one in two. The runs share a group so that the two half dashes
   meeting at a corner merge before the opacity is applied. */
function DashedPath({ runs, opacity }: { runs: Run[]; opacity: number }) {
  return (
    <g opacity={opacity} strokeWidth={PATH_WIDTH}>
      {runs.map((run) => (
        <path key={run.d} d={run.d} pathLength={run.dashes * 2 * DASH} strokeDasharray={`${DASH} ${DASH}`} strokeDashoffset={DASH / 2} />
      ))}
    </g>
  );
}

interface NodeProps {
  x: number;
  field: string;
}

/** A finished day: full ring, filled disc, check mark. */
function DoneNode({ x, field }: NodeProps) {
  return (
    <g transform={`translate(${x - DONE_X})`}>
      <circle cx="102" cy="102" r="70.3" fill={field} stroke="none" />
      <ProgressRing cx={102} cy={102} r={57} done={4} width={9.5} />
      <circle cx="102" cy="102" r="38" fill="currentColor" stroke="none" />
      <path d="M85.85 102.95l11.4 11.4L119.1 89.65" stroke={field} strokeWidth="6.65" />
    </g>
  );
}

/** Today: half-filled ring, play button, and the task card pointing at it. */
function TodayNode({ x, field }: NodeProps) {
  return (
    <g transform={`translate(${x - TODAY_X})`}>
      <circle cx="681" cy="222" r="88.2" fill={field} stroke="none" />
      <ProgressRing cx={681} cy={222} r={73.5} done={2} width={10.5} />
      <circle cx="681" cy="222" r="50.4" fill={CARD} stroke="none" />
      <path d="M667.35 199.95v44.1l37.8-22.05z" fill="currentColor" strokeWidth="5.25" />
      <path d="M585.6 222l-21-16.8v33.6z" fill={CARD} stroke={CARD} />
      <rect x="279" y="156.9" width="289.8" height="130.2" rx="29.4" fill={CARD} stroke="none" />
      <rect x="310.5" y="186.3" width="155.4" height="14.7" rx="7.35" fill="currentColor" stroke="none" />
      <rect x="310.5" y="213.6" width="100.8" height="12.6" rx="6.3" fill="currentColor" stroke="none" opacity="0.35" />
      <rect x="310.5" y="240.9" width="121.8" height="25.2" rx="12.6" fill={field} stroke="none" />
    </g>
  );
}

/** A day still locked: two faint rings and a padlock. */
function LockedNode({ x, field }: NodeProps) {
  return (
    <g transform={`translate(${x - LOCKED_X})`}>
      <circle cx="681" cy="512" r="55.5" fill={field} stroke="none" />
      <circle cx="681" cy="512" r="45" strokeWidth="3.75" opacity="0.3" />
      <circle cx="681" cy="512" r="30" strokeWidth="3.75" opacity="0.55" />
      <rect x="669.75" y="509" width="22.5" height="16.5" rx="4.5" strokeWidth="3.75" opacity="0.6" />
      <path d="M674.25 509v-5.25a6.75 6.75 0 0 1 13.5 0v5.25" strokeWidth="3.75" opacity="0.6" />
    </g>
  );
}

/** An SVG arc of `RING_SWEEP` degrees starting at `from`, measured clockwise from 12 o'clock. */
function ringArc(cx: number, cy: number, r: number, from: number): string {
  const point = (deg: number) => {
    const t = ((deg - 90) * Math.PI) / 180;
    // rounded, so the server and the browser print the same string
    return `${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`;
  };
  return `M${point(from)}A${r} ${r} 0 0 1 ${point(from + RING_SWEEP)}`;
}

interface ProgressRingProps {
  cx: number;
  cy: number;
  r: number;
  /** how many of the four arcs are filled */
  done: number;
  /** stroke width of the arcs */
  width: number;
}

function ProgressRing({ cx, cy, r, done, width }: ProgressRingProps) {
  return (
    <>
      {RING_STARTS.map((from, i) => (
        <path key={from} d={ringArc(cx, cy, r, from)} strokeWidth={width} opacity={i < done ? 1 : RING_OFF_OPACITY} />
      ))}
    </>
  );
}
