import { describe, expect, it } from 'vitest';
import { newCount, newPathSegment, randomIntBetween } from '@crgolden/modules/testing';
import { zoomIdentity } from 'd3';
import { buildHierarchy } from './load';
import type { Row } from './load';
import {
  LEAF_SCALE_CEILING,
  MIN_DRAWN_RADIUS,
  MIN_FIT_RADIUS,
  ROOT_SCALE_FLOOR,
  bestFitTarget,
  centreOf,
  chainUnderPoint,
  clockwise,
  fitRadius,
  isWorthDrawing,
  packTree,
  project,
  scaleExtent,
  scaleFor,
  smallestOf,
  transformFor,
} from './layout';

const ROOT_PATH = '/';

const newSpanAboveFloor = (): number => MIN_FIT_RADIUS + MIN_FIT_RADIUS + newCount();

const newSpanBelowFloor = (): number => randomIntBetween(MIN_DRAWN_RADIUS, MIN_FIT_RADIUS);

const newDrawableRadius = (): number => MIN_DRAWN_RADIUS + newCount();

const newArea = (width: number, height: number) => ({ x: 0, y: 0, width, height });

const newFreeArea = () => newArea(newSpanAboveFloor(), newSpanAboveFloor());

const newViewport = () => ({ width: newSpanAboveFloor(), height: newSpanAboveFloor() });

const newRow = (path: string): Row => ({ path, label: path, description: null });

const packed = (paths: readonly string[]) =>
  packTree(buildHierarchy([newRow(ROOT_PATH), ...paths.map(newRow)]));

const newBranchWithChild = () => {
  const branch = `/${newPathSegment()}`;
  return { branch, child: `${branch}/${newPathSegment()}`, sibling: `/${newPathSegment()}` };
};

const smallestLeafOf = (root: ReturnType<typeof packed>) => {
  const leaf = smallestOf(root.leaves());
  if (leaf === undefined) {
    throw new Error('A packed tree always has at least one leaf.');
  }
  return leaf;
};

const newPackedTree = () => {
  const paths = newBranchWithChild();
  return packed([paths.branch, paths.child, paths.sibling]);
};

const centreOfViewport = (viewport: { width: number; height: number }) =>
  centreOf({ x: 0, y: 0, ...viewport });

describe('fitRadius', () => {
  it('is driven by the smaller dimension, whatever the larger one is', () => {
    const smaller = newSpanAboveFloor();
    const squat = newArea(smaller, smaller + newCount());
    const tall = newArea(smaller, smaller + newCount() + newCount());

    const radius = fitRadius(squat);

    expect(radius).toBe(fitRadius(tall));
  });

  it('fits a circle of that radius inside the area it was measured from', () => {
    const area = newFreeArea();
    const node = { x: newCount(), y: newCount(), r: newDrawableRadius() };

    const drawn = project(node, transformFor(node, area));

    expect(drawn.r).toBe(fitRadius(area));
  });

  it('holds the floor when the smaller dimension falls below it', () => {
    const smaller = newSpanBelowFloor();
    const area = newArea(smaller, smaller + newCount());

    const radius = fitRadius(area);

    expect(radius).toBe(MIN_FIT_RADIUS);
  });
});

describe('scaleFor', () => {
  it('is the fitted radius over the node radius', () => {
    const area = newFreeArea();
    const node = { r: newDrawableRadius() };

    const scale = scaleFor(node, area);

    expect(scale).toBe(transformFor({ ...node, x: newCount(), y: newCount() }, area).k);
  });
});

describe('transformFor', () => {
  it('puts the node at the centre of the free area', () => {
    const area = newFreeArea();
    const node = { x: newCount(), y: newCount(), r: newDrawableRadius() };

    const transform = transformFor(node, area);

    expect(project(node, transform)).toEqual({ ...centreOf(area), r: fitRadius(area) });
  });
});

describe('scaleExtent', () => {
  it('runs from the root floor to the smallest leaf ceiling', () => {
    const area = newFreeArea();
    const root = newPackedTree();
    const smallest = smallestLeafOf(root);

    const extent = scaleExtent(root, area);

    expect(extent).toEqual([
      ROOT_SCALE_FLOOR * scaleFor(root, area),
      LEAF_SCALE_CEILING * scaleFor(smallest, area),
    ]);
  });
});

describe('isWorthDrawing', () => {
  it('rejects a circle smaller than the minimum drawn radius', () => {
    const viewport = newViewport();
    const tiny = { ...centreOfViewport(viewport), r: Number.MIN_VALUE };

    const worth = isWorthDrawing(tiny, viewport);

    expect(worth).toBe(false);
  });

  it('rejects a circle larger than the viewport multiple', () => {
    const viewport = newViewport();
    const huge = { ...centreOfViewport(viewport), r: Number.MAX_SAFE_INTEGER };

    const worth = isWorthDrawing(huge, viewport);

    expect(worth).toBe(false);
  });

  it('rejects a circle wholly off the left edge', () => {
    const viewport = newViewport();
    const offscreen = {
      ...centreOfViewport(viewport),
      x: -Number.MAX_SAFE_INTEGER,
      r: newDrawableRadius(),
    };

    const worth = isWorthDrawing(offscreen, viewport);

    expect(worth).toBe(false);
  });

  it('accepts a circle inside the viewport at a drawable size', () => {
    const viewport = newViewport();
    const visible = { ...centreOfViewport(viewport), r: MIN_DRAWN_RADIUS };

    const worth = isWorthDrawing(visible, viewport);

    expect(worth).toBe(true);
  });
});

describe('clockwise', () => {
  it('orders children from twelve o-clock around the centre', () => {
    const centre = { x: 0, y: 0 };
    const reach = newDrawableRadius();
    const north = { x: centre.x, y: centre.y - reach };
    const east = { x: centre.x + reach, y: centre.y };
    const south = { x: centre.x, y: centre.y + reach };
    const west = { x: centre.x - reach, y: centre.y };

    const ordered = clockwise([south, west, north, east], centre);

    expect(ordered).toEqual([north, east, south, west]);
  });
});

describe('bestFitTarget', () => {
  it('returns nothing when there are no candidates', () => {
    const area = newFreeArea();

    const target = bestFitTarget([], zoomIdentity, area);

    expect(target).toBeNull();
  });

  it('picks the candidate whose own fitted scale is closest to the current one', () => {
    const area = newFreeArea();
    const root = newPackedTree();
    const wanted = smallestLeafOf(root);

    const target = bestFitTarget(
      root.descendants(),
      zoomIdentity.scale(scaleFor(wanted, area)),
      area,
    );

    expect(target).toBe(wanted);
  });
});

describe('chainUnderPoint', () => {
  it('descends from the root through every circle containing the point', () => {
    const root = newPackedTree();
    const leaf = smallestLeafOf(root);

    const chain = chainUnderPoint(root, leaf.x, leaf.y);

    expect(chain.at(-1)).toBe(leaf);
  });

  it('stops at the root when the point lies outside every child', () => {
    const root = newPackedTree();

    const chain = chainUnderPoint(root, root.x - root.r - root.r, root.y - root.r - root.r);

    expect(chain).toEqual([root]);
  });
});
