import { newCount, newPathSegment, newText, randomIntBetween } from '@crgolden/modules/testing';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { nodeButtonId } from '../a11y/focus';
import { ChildButtonKeys, ChildButtons, type ChildView, inviteRingId, labelRadius, minimumTarget } from './ChildButtons';

function newRadiusBelowTheLabelRadius(): number {
  return randomIntBetween(1, labelRadius);
}

function newRadiusAboveTheLabelRadius(): number {
  return labelRadius + newCount();
}

function newKid(r: number): ChildView {
  return {
    id: `/${newPathSegment()}`,
    label: newText(),
    childCount: newCount(),
    x: newCount(),
    y: newCount(),
    r,
  };
}

function newKids(): ChildView[] {
  return Array.from({ length: newCount() + 1 }, () => newKid(newRadiusAboveTheLabelRadius()));
}

function buttonFor(kid: ChildView): HTMLElement {
  const button = document.getElementById(nodeButtonId(kid.id));
  if (button === null) {
    throw new Error(`No button rendered for ${kid.id}.`);
  }
  return button;
}

function firstOf(kids: readonly ChildView[]): ChildView {
  const kid = kids.at(0);
  if (kid === undefined) {
    throw new Error('The generated kid list was empty.');
  }
  return kid;
}

function lastOf(kids: readonly ChildView[]): ChildView {
  const kid = kids.at(-1);
  if (kid === undefined) {
    throw new Error('The generated kid list was empty.');
  }
  return kid;
}

function keyStroke(key: string): string {
  return `{${key}}`;
}

describe('ChildButtons', () => {
  it('ChildButtons_ForACircleBelowTheLabelRadius_RendersAtLeastTheMinimumTarget', async () => {
    const kid = newKid(newRadiusBelowTheLabelRadius());

    await render(<ChildButtons ownerName={newText()} kids={[kid]} onActivate={vi.fn()} />);

    expect(buttonFor(kid).getBoundingClientRect().width).toBeGreaterThanOrEqual(minimumTarget);
  });

  it('ChildButtons_WhenAButtonIsClicked_ActivatesItsNode', async () => {
    const kids = newKids();
    const onActivate = vi.fn();
    await render(<ChildButtons ownerName={newText()} kids={kids} onActivate={onActivate} />);

    buttonFor(firstOf(kids)).click();

    expect(onActivate).toHaveBeenCalledWith(firstOf(kids).id);
  });

  it('ChildButtons_PreviousOnTheFirst_WrapsToTheLast', async () => {
    const kids = newKids();
    await render(<ChildButtons ownerName={newText()} kids={kids} onActivate={vi.fn()} />);
    buttonFor(firstOf(kids)).focus();

    await userEvent.keyboard(keyStroke(ChildButtonKeys.previousAcross));

    expect(document.activeElement).toBe(buttonFor(lastOf(kids)));
  });

  it('ChildButtons_NextOnTheLast_WrapsToTheFirst', async () => {
    const kids = newKids();
    await render(<ChildButtons ownerName={newText()} kids={kids} onActivate={vi.fn()} />);
    buttonFor(lastOf(kids)).focus();

    await userEvent.keyboard(keyStroke(ChildButtonKeys.nextAcross));

    expect(document.activeElement).toBe(buttonFor(firstOf(kids)));
  });

  it('ChildButtons_Last_MovesFocusToTheLast', async () => {
    const kids = newKids();
    await render(<ChildButtons ownerName={newText()} kids={kids} onActivate={vi.fn()} />);
    buttonFor(firstOf(kids)).focus();

    await userEvent.keyboard(keyStroke(ChildButtonKeys.last));

    expect(document.activeElement).toBe(buttonFor(lastOf(kids)));
  });

  it('ChildButtons_First_MovesFocusToTheFirst', async () => {
    const kids = newKids();
    await render(<ChildButtons ownerName={newText()} kids={kids} onActivate={vi.fn()} />);
    buttonFor(lastOf(kids)).focus();

    await userEvent.keyboard(keyStroke(ChildButtonKeys.first));

    expect(document.activeElement).toBe(buttonFor(firstOf(kids)));
  });

  it('ChildButtons_BelowTheLabelRadius_HidesTheLabel', async () => {
    const kid = newKid(newRadiusBelowTheLabelRadius());

    await render(<ChildButtons ownerName={newText()} kids={[kid]} onActivate={vi.fn()} />);

    expect(getComputedStyle(buttonFor(kid).firstElementChild as Element).opacity).toBe('0');
  });

  it('ChildButtons_ForALabeledCircle_ShowsNoChildCount', async () => {
    const kid = newKid(newRadiusAboveTheLabelRadius());

    await render(<ChildButtons ownerName={newText()} kids={[kid]} onActivate={vi.fn()} />);

    expect(buttonFor(kid).querySelector('[aria-hidden="true"]')?.textContent).not.toContain(String(kid.childCount));
  });

  it('ChildButtons_ForAnItemWithChildren_RendersThePulseRing', async () => {
    const kid = newKid(newRadiusAboveTheLabelRadius());

    await render(<ChildButtons ownerName={newText()} kids={[kid]} onActivate={vi.fn()} />);

    expect(document.getElementById(inviteRingId(kid.id))).not.toBeNull();
  });

  it('ChildButtons_ForAnEndItem_RendersNoPulseRing', async () => {
    const kid = { ...newKid(newRadiusAboveTheLabelRadius()), childCount: 0 };

    await render(<ChildButtons ownerName={newText()} kids={[kid]} onActivate={vi.fn()} />);

    expect(document.getElementById(inviteRingId(kid.id))).toBeNull();
  });

  it('ChildButtons_BelowTheLabelRadius_StillNamesTheButtonForAssistiveTechnology', async () => {
    const label = newText();
    const kid = { ...newKid(newRadiusBelowTheLabelRadius()), label };

    await render(<ChildButtons ownerName={newText()} kids={[kid]} onActivate={vi.fn()} />);

    expect(buttonFor(kid).getAttribute('aria-label')).toContain(label);
  });
});
