import { newCount, newPathSegment, newText } from '@crgolden/modules/testing';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { nameOf } from '../a11y/messages';
import { backButtonId, CaptionPanel, type CaptionPanelProps, hintsId, homeButtonId, titleId } from './CaptionPanel';

function newProps(overrides: Partial<CaptionPanelProps>): CaptionPanelProps {
  return {
    stack: false,
    showHints: false,
    closed: false,
    depth: newCount(),
    childCount: newCount(),
    focusId: `/${newPathSegment()}`,
    label: newText(),
    description: newText(),
    rootName: newText(),
    parentName: newText(),
    titleRef: createRef<HTMLHeadingElement>(),
    onHome: vi.fn(),
    onBack: vi.fn(),
    reduceMotion: false,
    onToggleMotion: vi.fn(),
    ...overrides,
  };
}

describe('CaptionPanel', () => {
  it('CaptionPanel_AtTheRoot_OffersNoHomeButton', async () => {
    await render(<CaptionPanel {...newProps({ parentName: null })} />);

    expect(document.getElementById(homeButtonId)).toBeNull();
  });

  it('CaptionPanel_AtTheRoot_OffersNoBackButton', async () => {
    await render(<CaptionPanel {...newProps({ parentName: null })} />);

    expect(document.getElementById(backButtonId)).toBeNull();
  });

  it('CaptionPanel_BelowTheRoot_BackNamesTheParent', async () => {
    const parentName = newText();

    await render(<CaptionPanel {...newProps({ parentName })} />);

    expect(document.getElementById(backButtonId)?.getAttribute('aria-label')).toContain(parentName);
  });

  it('CaptionPanel_WhenBackIsActivated_CallsOnBack', async () => {
    const onBack = vi.fn();
    await render(<CaptionPanel {...newProps({ onBack })} />);

    document.getElementById(backButtonId)?.click();

    expect(onBack).toHaveBeenCalledOnce();
  });

  it('CaptionPanel_WhenHomeIsActivated_CallsOnHome', async () => {
    const onHome = vi.fn();
    await render(<CaptionPanel {...newProps({ onHome })} />);

    document.getElementById(homeButtonId)?.click();

    expect(onHome).toHaveBeenCalledOnce();
  });

  it('CaptionPanel_WithHintsHidden_RendersNoHints', async () => {
    await render(<CaptionPanel {...newProps({ showHints: false })} />);

    expect(document.getElementById(hintsId)).toBeNull();
  });

  it('CaptionPanel_WithHintsShown_RendersTheHints', async () => {
    await render(<CaptionPanel {...newProps({ showHints: true })} />);

    expect(document.getElementById(hintsId)).not.toBeNull();
  });

  it('CaptionPanel_ForAnUnlabeledNode_NamesTheHeadingFromItsPath', async () => {
    const focusId = `/${newPathSegment()}`;

    await render(<CaptionPanel {...newProps({ label: null, focusId })} />);

    expect(document.getElementById(titleId)?.getAttribute('aria-label')).toBe(nameOf(null, focusId));
  });

  it('CaptionPanel_Heading_IsProgrammaticallyFocusable', async () => {
    const titleRef = createRef<HTMLHeadingElement>();
    await render(<CaptionPanel {...newProps({ titleRef })} />);

    titleRef.current?.focus();

    expect(document.activeElement?.id).toBe(titleId);
  });
});
