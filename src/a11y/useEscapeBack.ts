import { useEffect, useRef } from 'react';

export const escapeKey = 'Escape';
export const backspaceKey = 'Backspace';

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || target.isContentEditable;
}

export function useEscapeBack(onUp: () => void): void {
  const latest = useRef(onUp);
  latest.current = onUp;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTextEntry(event.target)) {
        return;
      }
      if (event.key === escapeKey || event.key === backspaceKey) {
        event.preventDefault();
        latest.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
