import { forwardRef, type MouseEvent } from 'react';
import { nameOf } from '../a11y/messages';

export interface Crumb {
  id: string;
  label: string | null;
}

export interface BreadcrumbProps {
  trail: readonly Crumb[];
  currentId: string;
  onJump: (id: string) => void;
}

export const currentCrumbId = 'zt-crumb-current';
export const currentCrumbAriaValue = 'page';
export const crumbButtonIdPrefix = 'zt-crumb-';

export function crumbButtonId(nodeId: string): string {
  return `${crumbButtonIdPrefix}${nodeId}`;
}

function stop(event: MouseEvent) {
  event.stopPropagation();
}

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  { trail, currentId, onJump },
  ref,
) {
  return (
    <nav
      ref={ref}
      data-ui="true"
      aria-label="Breadcrumb"
      onClick={stop}
      className="absolute top-[max(8px,env(safe-area-inset-top))] right-2 left-2 font-sans"
    >
      <ol className="m-0 box-border flex w-fit max-w-full list-none flex-wrap items-center gap-1.5 bg-[Canvas] p-1 text-[CanvasText]">
        {trail.map((crumb, index) => (
          <li key={crumb.id} className="flex items-center gap-1.5">
            {index > 0 && <span aria-hidden="true">/</span>}
            {crumb.id === currentId ? (
              <span
                id={currentCrumbId}
                aria-current={currentCrumbAriaValue}
                aria-label={crumb.label === null ? nameOf(crumb.label, crumb.id) : undefined}
                className="inline-flex min-h-11 items-center"
              >
                {crumb.label}
              </span>
            ) : (
              <button
                id={crumbButtonId(crumb.id)}
                type="button"
                aria-label={crumb.label === null ? nameOf(crumb.label, crumb.id) : undefined}
                className="min-h-11"
                onClick={(event) => {
                  event.stopPropagation();
                  onJump(crumb.id);
                }}
              >
                {crumb.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
});
