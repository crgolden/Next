import { newText } from '@crgolden/modules/testing';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { backspaceKey, escapeKey, useEscapeBack } from './useEscapeBack';

interface HarnessProps {
  onUp: () => void;
  textEntryId: string;
  otherControlId: string;
}

function Harness({ onUp, textEntryId, otherControlId }: HarnessProps) {
  useEscapeBack(onUp);
  return (
    <div>
      <input id={textEntryId} aria-label={newText()} />
      <a id={otherControlId} href={`#${otherControlId}`}>
        {newText()}
      </a>
    </div>
  );
}

function focusById(id: string): void {
  const element = document.getElementById(id);
  if (element === null) {
    throw new Error(`The harness rendered no #${id}.`);
  }
  element.focus();
}

function keyStroke(key: string): string {
  return `{${key}}`;
}

describe('useEscapeBack', () => {
  it('useEscapeBack_EscapeOutsideTextEntry_GoesUp', async () => {
    const onUp = vi.fn();
    const otherControlId = newText();
    await render(<Harness onUp={onUp} textEntryId={newText()} otherControlId={otherControlId} />);
    focusById(otherControlId);

    await userEvent.keyboard(keyStroke(escapeKey));

    expect(onUp).toHaveBeenCalledOnce();
  });

  it('useEscapeBack_BackspaceOutsideTextEntry_GoesUp', async () => {
    const onUp = vi.fn();
    const otherControlId = newText();
    await render(<Harness onUp={onUp} textEntryId={newText()} otherControlId={otherControlId} />);
    focusById(otherControlId);

    await userEvent.keyboard(keyStroke(backspaceKey));

    expect(onUp).toHaveBeenCalledOnce();
  });

  it('useEscapeBack_EscapeInsideTextEntry_IsIgnored', async () => {
    const onUp = vi.fn();
    const textEntryId = newText();
    await render(<Harness onUp={onUp} textEntryId={textEntryId} otherControlId={newText()} />);
    focusById(textEntryId);

    await userEvent.keyboard(keyStroke(escapeKey));

    expect(onUp).not.toHaveBeenCalled();
  });

  it('useEscapeBack_BackspaceInsideTextEntry_IsIgnored', async () => {
    const onUp = vi.fn();
    const textEntryId = newText();
    await render(<Harness onUp={onUp} textEntryId={textEntryId} otherControlId={newText()} />);
    focusById(textEntryId);

    await userEvent.keyboard(keyStroke(backspaceKey));

    expect(onUp).not.toHaveBeenCalled();
  });
});
