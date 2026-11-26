import type { RefObject } from 'react';

export const nodeButtonIdPrefix = 'node-';

export function nodeButtonId(nodeId: string): string {
  return `${nodeButtonIdPrefix}${nodeId}`;
}

export function focusNodeButton(nodeId: string): boolean {
  const button = document.getElementById(nodeButtonId(nodeId));
  if (!button) {
    return false;
  }
  button.focus({ preventScroll: true });
  return true;
}

export function focusTitle(titleRef: RefObject<HTMLHeadingElement | null>): void {
  titleRef.current?.focus({ preventScroll: true });
}
