/* ============================================================
   Geometry of the product-structure diagram
   (components/case-study/product-structure.tsx), on the canvas of
   the Figma frame (592 × 540). Numbers and path strings only, so
   the connector maths is tested without rendering anything.
   ============================================================ */

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const VIEW_W = 592;
export const VIEW_H = 540;

/** x of the two column labels and of the cards under them */
export const SOURCE_X = 32;
export const TARGET_X = 352;
/** top of the line the column labels sit on */
export const GROUP_LABEL_Y = 30;

/** Height of the screen preview on top of a card. */
export const SOURCE_PREVIEW_H = 92;
export const TARGET_PREVIEW_H = 124;

/**
 * The cards as drawn with a one-line title. A longer title wraps and its card grows downwards;
 * the connectors stay where they are, as in the Figma frame.
 */
export const SOURCE_CARDS: readonly [Box, Box] = [
  { x: SOURCE_X, y: 64, w: 208, h: 170 },
  { x: SOURCE_X, y: 316, w: 208, h: 170 },
];
export const TARGET_CARD: Box = { x: TARGET_X, y: 174, w: 208, h: 202 };

/** x of the vertical line the two source connectors merge into */
export const TRUNK_X = 288;
/** radius of the corner where a connector turns into the trunk */
export const CORNER_R = 12;
/** the arrow stops this far before the target card, so its head does not touch the card's edge */
const ARROW_GAP = 3;
/** the open arrowhead: how far it reaches back from the tip, and how far above and below the line */
const ARROW_HEAD = { length: 6, half: 6 };

const SCALE_DECIMALS = 4;

/**
 * A length on the 592px canvas as a share of the figure's own width (a container query unit),
 * so boxes, radii and type scale down together with the figure.
 */
export function cqw(px: number): string {
  return `${Number(((px / VIEW_W) * 100).toFixed(SCALE_DECIMALS))}cqw`;
}

export function rightMiddle(box: Box): Point {
  return { x: box.x + box.w, y: box.y + box.h / 2 };
}

export function leftMiddle(box: Box): Point {
  return { x: box.x, y: box.y + box.h / 2 };
}

/**
 * A connector from `from`: right to the trunk at `trunkX`, round a corner, then along the trunk to `toY`.
 * The corner shrinks when the run or the drop is shorter than `radius`; with no drop at all the line stays straight.
 */
export function branchPath(from: Point, trunkX: number, toY: number, radius: number): string {
  const drop = toY - from.y;
  const r = Math.max(0, Math.min(radius, Math.abs(drop), trunkX - from.x));
  if (r === 0) return `M${from.x} ${from.y}H${trunkX}`;
  const down = drop > 0;
  // turning from "right" to "down" is clockwise (sweep 1); to "up" it is counter-clockwise
  return `M${from.x} ${from.y}H${trunkX - r}A${r} ${r} 0 0 ${down ? 1 : 0} ${trunkX} ${from.y + (down ? r : -r)}V${toY}`;
}

export interface StructureConnectors {
  /** where each source connector leaves its card */
  starts: [Point, Point];
  /** where the two branches meet: the edge label is centred here */
  junction: Point;
  /** the point of the arrow, just before the target card */
  tip: Point;
  /** SVG path of each branch, from its card to the junction */
  branches: [string, string];
  /** SVG path of the merged edge, from the junction to the tip */
  edge: string;
  /** SVG path of the open arrowhead at the tip */
  head: string;
}

/** The connectors of the diagram: two branches that merge on the trunk, and one edge that ends in an arrow at the target. */
export function structureConnectors(sources: readonly [Box, Box], target: Box, trunkX: number, radius: number): StructureConnectors {
  const end = leftMiddle(target);
  const starts: [Point, Point] = [rightMiddle(sources[0]), rightMiddle(sources[1])];
  const junction: Point = { x: trunkX, y: end.y };
  const tip: Point = { x: end.x - ARROW_GAP, y: end.y };
  return {
    starts,
    junction,
    tip,
    branches: [branchPath(starts[0], trunkX, end.y, radius), branchPath(starts[1], trunkX, end.y, radius)],
    edge: `M${junction.x} ${junction.y}H${tip.x}`,
    head: `M${tip.x - ARROW_HEAD.length} ${tip.y - ARROW_HEAD.half}L${tip.x} ${tip.y}L${tip.x - ARROW_HEAD.length} ${tip.y + ARROW_HEAD.half}`,
  };
}
