import { pack, zoomIdentity } from 'd3';
import type { HierarchyCircularNode, HierarchyNode, ZoomTransform } from 'd3';
import type { Row } from './load';

export const WORLD = 2000;

export const MIN_FIT_RADIUS = 60;
export const MIN_DRAWN_RADIUS = 2;
export const MAX_DRAWN_VIEWPORT_MULTIPLE = 10;
export const ROOT_SCALE_FLOOR = 0.6;
export const LEAF_SCALE_CEILING = 2.5;

const PADDING_BY_DEPTH = [40, 18, 9, 5, 3] as const;

export interface FreeArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const packTree = (root: HierarchyNode<Row>): HierarchyCircularNode<Row> =>
  pack<Row>()
    .size([WORLD, WORLD])
    .padding((node) => PADDING_BY_DEPTH[node.depth] ?? 2)(root);

export const fitRadius = (area: FreeArea): number =>
  Math.max(MIN_FIT_RADIUS, Math.min(area.width, area.height) / 2);

export const centreOf = (area: FreeArea): { x: number; y: number } => ({
  x: area.x + area.width / 2,
  y: area.y + area.height / 2,
});

export const smallestOf = <T extends { r: number }>(nodes: readonly T[]): T | undefined =>
  nodes.reduce<T | undefined>(
    (min, node) => (min === undefined || node.r < min.r ? node : min),
    undefined,
  );

export const transformFor = (
  node: Pick<HierarchyCircularNode<Row>, 'x' | 'y' | 'r'>,
  area: FreeArea,
): ZoomTransform => {
  const radius = fitRadius(area);
  const centre = centreOf(area);
  return zoomIdentity
    .translate(centre.x, centre.y)
    .scale(radius / node.r)
    .translate(-node.x, -node.y);
};

export const scaleFor = (node: Pick<HierarchyCircularNode<Row>, 'r'>, area: FreeArea): number =>
  fitRadius(area) / node.r;

export const scaleExtent = (
  root: HierarchyCircularNode<Row>,
  area: FreeArea,
): [number, number] => {
  const smallest = smallestOf(root.leaves()) ?? root;
  return [ROOT_SCALE_FLOOR * scaleFor(root, area), LEAF_SCALE_CEILING * scaleFor(smallest, area)];
};

export interface Projected {
  x: number;
  y: number;
  r: number;
}

export const project = (
  node: Pick<HierarchyCircularNode<Row>, 'x' | 'y' | 'r'>,
  t: ZoomTransform,
): Projected => ({ x: t.applyX(node.x), y: t.applyY(node.y), r: node.r * t.k });

export const isWorthDrawing = (
  p: Projected,
  viewport: { width: number; height: number },
): boolean => {
  if (p.r < MIN_DRAWN_RADIUS) {
    return false;
  }
  if (p.r > MAX_DRAWN_VIEWPORT_MULTIPLE * Math.max(viewport.width, viewport.height)) {
    return false;
  }
  return (
    p.x + p.r >= 0 && p.y + p.r >= 0 && p.x - p.r <= viewport.width && p.y - p.r <= viewport.height
  );
};

export const clockwise = <T extends { x: number; y: number }>(
  children: readonly T[],
  centre: { x: number; y: number },
): T[] => [...children].sort((a, b) => angleFrom(centre, a) - angleFrom(centre, b));

const angleFrom = (
  centre: { x: number; y: number },
  node: { x: number; y: number },
): number => {
  const angle = Math.atan2(node.x - centre.x, centre.y - node.y);
  return angle < 0 ? angle + 2 * Math.PI : angle;
};

export const bestFitTarget = (
  candidates: readonly HierarchyCircularNode<Row>[],
  t: ZoomTransform,
  area: FreeArea,
): HierarchyCircularNode<Row> | null => {
  let best: HierarchyCircularNode<Row> | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const candidate of candidates) {
    const distance = Math.abs(Math.log(t.k / scaleFor(candidate, area)));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = candidate;
    }
  }
  return best;
};

export const chainUnderPoint = (
  root: HierarchyCircularNode<Row>,
  worldX: number,
  worldY: number,
): HierarchyCircularNode<Row>[] => {
  const chain: HierarchyCircularNode<Row>[] = [];
  let node: HierarchyCircularNode<Row> | undefined = root;
  while (node) {
    chain.push(node);
    node = (node.children ?? []).find(
      (child) => Math.hypot(worldX - child.x, worldY - child.y) <= child.r,
    );
  }
  return chain;
};
