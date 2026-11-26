import { newCount, newPathSegment, newText } from '@crgolden/modules/testing';
import { describe, expect, it } from 'vitest';
import { backAria, childAria, homeAria, items, listAria, metaLine, nameOf, rootNodeName } from './messages';

const ROOT_PATH = '/';
const BLANK_LABEL = '   ';

function pathOf(...segments: readonly string[]): string {
  return `/${segments.join('/')}`;
}

describe('nameOf', () => {
  it('nameOf_WithALabel_ReturnsTheLabel', () => {
    const label = newText();

    const name = nameOf(label, pathOf(newPathSegment()));

    expect(name).toBe(label);
  });

  it('nameOf_WithNoLabel_ReturnsTheLastPathSegment', () => {
    const lastSegment = newPathSegment();

    const name = nameOf(null, pathOf(newPathSegment(), lastSegment));

    expect(name).toBe(lastSegment);
  });

  it('nameOf_WithABlankLabel_ReturnsTheLastPathSegment', () => {
    const lastSegment = newPathSegment();

    const name = nameOf(BLANK_LABEL, pathOf(lastSegment));

    expect(name).toBe(lastSegment);
  });

  it('nameOf_ForTheUnlabeledRoot_ReturnsTheRootName', () => {
    const name = nameOf(null, ROOT_PATH);

    expect(name).toBe(rootNodeName);
  });
});

describe('items', () => {
  it('items_ForOne_DiffersFromItemsForMany', () => {
    const many = newCount() + 1;

    const one = items(1);

    expect(one.replace('1', String(many))).not.toBe(items(many));
  });

  it('items_ForACount_StartsWithTheCount', () => {
    const count = newCount();

    const text = items(count);

    expect(text.startsWith(`${count} `)).toBe(true);
  });
});

describe('childAria', () => {
  it('childAria_WithChildren_NamesTheLabelAndTheCount', () => {
    const label = newText();
    const count = newCount();

    const aria = childAria(label, count);

    expect(aria).toBe(`${label}, ${items(count)}`);
  });

  it('childAria_WithNoChildren_DoesNotClaimACount', () => {
    const label = newText();

    const aria = childAria(label, 0);

    expect(aria).not.toContain(items(0));
  });
});

describe('caption naming', () => {
  it('homeAria_NamesTheRoot', () => {
    const rootName = newText();

    const aria = homeAria(rootName);

    expect(aria).toContain(rootName);
  });

  it('backAria_NamesTheParent', () => {
    const parentName = newText();

    const aria = backAria(parentName);

    expect(aria).toContain(parentName);
  });

  it('listAria_NamesTheOwner', () => {
    const ownerName = newText();

    const aria = listAria(ownerName);

    expect(aria).toContain(ownerName);
  });
});

describe('metaLine', () => {
  it('metaLine_WhenClosed_IgnoresDepthAndCount', () => {
    const closedOne = metaLine(true, newCount(), newCount());

    const closedOther = metaLine(true, newCount(), null);

    expect(closedOther).toBe(closedOne);
  });

  it('metaLine_WhenOpenWithChildren_NamesTheDepthAndTheCount', () => {
    const depth = newCount();
    const count = newCount();

    const meta = metaLine(false, depth, count);

    expect(meta).toContain(String(depth));
    expect(meta).toContain(items(count));
  });

  it('metaLine_WhenOpenAtALeaf_DiffersFromAnyCount', () => {
    const depth = newCount();

    const leaf = metaLine(false, depth, null);

    expect(leaf).not.toContain(items(0));
    expect(leaf).toContain(String(depth));
  });
});
