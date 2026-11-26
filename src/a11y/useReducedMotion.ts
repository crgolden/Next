import { useCallback, useEffect, useState } from 'react';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function systemPrefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia(reducedMotionQuery).matches;
}

export function useReducedMotion(): [boolean, () => void] {
  const [reduce, setReduce] = useState(systemPrefersReducedMotion);

  useEffect(() => {
    if (typeof matchMedia !== 'function') {
      return undefined;
    }
    const query = matchMedia(reducedMotionQuery);
    const onChange = (event: MediaQueryListEvent) => setReduce(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => setReduce((current) => !current), []);
  return [reduce, toggle];
}
