export interface LiveRegionProps {
  text: string | null;
}

export function LiveRegion({ text }: LiveRegionProps) {
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {text}
    </div>
  );
}
