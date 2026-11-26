import { newCount, newPathSegment, newText } from '@crgolden/modules/testing';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { nameOf } from '../a11y/messages';
import { Breadcrumb, type Crumb, crumbButtonId, crumbButtonIdPrefix, currentCrumbAriaValue, currentCrumbId } from './Breadcrumb';

function newTrail(): Crumb[] {
  return Array.from({ length: newCount() + 1 }, () => ({ id: `/${newPathSegment()}`, label: newText() }));
}

function lastOf(trail: readonly Crumb[]): Crumb {
  const crumb = trail.at(-1);
  if (crumb === undefined) {
    throw new Error('The generated trail was empty.');
  }
  return crumb;
}

function firstOf(trail: readonly Crumb[]): Crumb {
  const crumb = trail.at(0);
  if (crumb === undefined) {
    throw new Error('The generated trail was empty.');
  }
  return crumb;
}

function elementById(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (element === null) {
    throw new Error(`Nothing rendered with the id ${id}.`);
  }
  return element;
}

describe('the breadcrumb trail', () => {
  it('Breadcrumb_MarksTheCurrentCrumbAsTheCurrentPage', async () => {
    const trail = newTrail();

    await render(<Breadcrumb trail={trail} currentId={lastOf(trail).id} onJump={vi.fn()} />);

    expect(elementById(currentCrumbId).getAttribute('aria-current')).toBe(currentCrumbAriaValue);
  });

  it('Breadcrumb_RendersEveryAncestorAsAButton', async () => {
    const trail = newTrail();

    await render(<Breadcrumb trail={trail} currentId={lastOf(trail).id} onJump={vi.fn()} />);

    expect(document.querySelectorAll(`[id^="${crumbButtonIdPrefix}"]`)).toHaveLength(trail.length - 1);
  });

  it('Breadcrumb_WhenAnAncestorIsActivated_JumpsToIt', async () => {
    const trail = newTrail();
    const onJump = vi.fn();
    await render(<Breadcrumb trail={trail} currentId={lastOf(trail).id} onJump={onJump} />);

    elementById(crumbButtonId(firstOf(trail).id)).click();

    expect(onJump).toHaveBeenCalledWith(firstOf(trail).id);
  });

  it('Breadcrumb_ForAnUnlabeledCurrentCrumb_NamesItFromItsPath', async () => {
    const unlabeled: Crumb = { id: `/${newPathSegment()}`, label: null };
    const trail = [...newTrail(), unlabeled];

    await render(<Breadcrumb trail={trail} currentId={unlabeled.id} onJump={vi.fn()} />);

    expect(elementById(currentCrumbId).getAttribute('aria-label')).toBe(nameOf(null, unlabeled.id));
  });
});
