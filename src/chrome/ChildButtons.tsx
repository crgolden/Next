import { createFocusManager } from '@react-aria/focus';
import { useMemo, useRef, type KeyboardEvent } from 'react';
import { nodeButtonId } from '../a11y/focus';
import { childAria, listAria, nameOf } from '../a11y/messages';
import { hintsId } from './CaptionPanel';

export interface ChildView {
  id: string;
  label: string | null;
  childCount: number;
  x: number;
  y: number;
  r: number;
}

export interface ChildButtonsProps {
  ownerName: string;
  kids: readonly ChildView[];
  onActivate: (id: string) => void;
}

export function inviteRingId(nodeId: string): string {
  return `${nodeButtonId(nodeId)}-invite`;
}

type FocusMove = 'focusNext' | 'focusPrevious' | 'focusFirst' | 'focusLast';

export const ChildButtonKeys = {
  nextAcross: 'ArrowRight',
  nextDown: 'ArrowDown',
  previousAcross: 'ArrowLeft',
  previousUp: 'ArrowUp',
  first: 'Home',
  last: 'End',
} as const;

const keyMoves: Readonly<Record<string, FocusMove>> = {
  [ChildButtonKeys.nextAcross]: 'focusNext',
  [ChildButtonKeys.nextDown]: 'focusNext',
  [ChildButtonKeys.previousAcross]: 'focusPrevious',
  [ChildButtonKeys.previousUp]: 'focusPrevious',
  [ChildButtonKeys.first]: 'focusFirst',
  [ChildButtonKeys.last]: 'focusLast',
};

export const minimumTarget = 44;
export const labelRadius = 20;

export function ChildButtons({ ownerName, kids, onActivate }: ChildButtonsProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const focusManager = useMemo(() => {
    try {
      return createFocusManager(listRef, { wrap: true });
    } catch {
      return null;
    }
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const move = keyMoves[event.key];
    if (focusManager === null || move === undefined) {
      return;
    }
    event.preventDefault();
    focusManager[move]();
  };

  return (
    <ul
      ref={listRef}
      onKeyDown={onKeyDown}
      aria-label={listAria(ownerName)}
      aria-describedby={hintsId}
      className="m-0 list-none p-0 font-sans select-none"
    >
      {kids.map((kid) => {
        const diameter = Math.max(minimumTarget, kid.r * 2);
        return (
          <li key={kid.id}>
            <button
              type="button"
              id={nodeButtonId(kid.id)}
              aria-label={childAria(nameOf(kid.label, kid.id), kid.childCount)}
              onClick={(event) => {
                event.stopPropagation();
                onActivate(kid.id);
              }}
              style={{ left: kid.x - diameter / 2, top: kid.y - diameter / 2, width: diameter, height: diameter }}
              className="absolute m-0 box-border cursor-pointer rounded-full border border-solid border-[CanvasText] bg-transparent p-0 [font:inherit] text-[CanvasText]"
            >
              {kid.childCount > 0 && (
                <span
                  id={inviteRingId(kid.id)}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 animate-pulse rounded-full border border-solid border-[GrayText] motion-reduce:animate-none"
                />
              )}
              <span
                aria-hidden="true"
                style={{ opacity: kid.r > labelRadius ? 1 : 0 }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center"
              >
                <span
                  style={{
                    maxWidth: Math.max(80, kid.r * 1.6),
                    fontSize: Math.min(20, Math.max(12, kid.r * 0.14)),
                  }}
                  className="bg-[Canvas]"
                >
                  {kid.label}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
