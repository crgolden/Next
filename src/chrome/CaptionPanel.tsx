import { forwardRef, type MouseEvent, type RefObject } from 'react';
import { backAria, homeAria, metaLine, nameOf } from '../a11y/messages';

export interface CaptionPanelProps {
  stack: boolean;
  showHints: boolean;
  closed: boolean;
  depth: number;
  childCount: number | null;
  focusId: string;
  label: string | null;
  description: string | null;
  rootName: string;
  parentName: string | null;
  titleRef: RefObject<HTMLHeadingElement | null>;
  onHome: () => void;
  onBack: () => void;
  reduceMotion: boolean;
  onToggleMotion: () => void;
}

function stop(event: MouseEvent) {
  event.stopPropagation();
}

export const hintsId = 'zt-hints';
export const titleId = 'zt-title';
export const homeButtonId = 'zt-home';
export const backButtonId = 'zt-back';
export const closeButtonId = 'zt-close';
export const errorMessageId = 'zt-error';
export const failureKindAttribute = 'data-failure-kind';

export const CaptionPanel = forwardRef<HTMLDivElement, CaptionPanelProps>(function CaptionPanel(
  {
    stack,
    showHints,
    closed,
    depth,
    childCount,
    focusId,
    label,
    description,
    rootName,
    parentName,
    titleRef,
    onHome,
    onBack,
    reduceMotion,
    onToggleMotion,
  },
  ref,
) {
  const placement = stack
    ? 'right-0 bottom-0 left-0 w-auto pb-[max(8px,env(safe-area-inset-bottom))]'
    : 'bottom-2 left-2 w-[340px] pb-2';

  return (
    <div
      ref={ref}
      data-ui="true"
      onClick={stop}
      className={`absolute box-border bg-[Canvas] px-2 pt-2 font-sans text-[CanvasText] ${placement}`}
    >
      {parentName !== null && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            id={homeButtonId}
            className="min-h-11"
            aria-label={homeAria(rootName)}
            onClick={(event) => {
              event.stopPropagation();
              onHome();
            }}
          >
            <span aria-hidden="true">|← </span>Home
          </button>
          <button
            type="button"
            id={backButtonId}
            className="min-h-11"
            aria-label={backAria(parentName)}
            onClick={(event) => {
              event.stopPropagation();
              onBack();
            }}
          >
            <span aria-hidden="true">← </span>Back
          </button>
        </div>
      )}
      {parentName === null && !closed && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            id={closeButtonId}
            className="min-h-11"
            aria-label={homeAria(rootName)}
            onClick={(event) => {
              event.stopPropagation();
              onBack();
            }}
          >
            <span aria-hidden="true">← </span>Close
          </button>
        </div>
      )}
      <p className="mt-2 mb-0">{metaLine(closed, depth, childCount)}</p>
      <h1
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        aria-label={label === null ? nameOf(label, focusId) : undefined}
        className="my-1 outline-none"
      >
        {label}
      </h1>
      {description !== null && <p className="m-0">{description}</p>}
      <label className="mt-2 flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={reduceMotion} onChange={onToggleMotion} />
        Reduce motion
      </label>
      {showHints && (
        <p id={hintsId} className="mt-1 mb-0">
          Tab to reach items, Enter to open. Arrow keys move between items. Esc or Backspace goes back.
          Scroll, pinch or drag to explore.
        </p>
      )}
    </div>
  );
});
