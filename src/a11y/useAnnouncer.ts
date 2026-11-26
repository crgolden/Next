import { announce as ariaAnnounce } from '@react-aria/live-announcer';
import { useCallback, useState } from 'react';

export interface Announcer {
  announce: (message: string) => void;
  fallbackText: string | null;
}

export function useAnnouncer(): Announcer {
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  const announce = useCallback((message: string) => {
    try {
      ariaAnnounce(message, 'polite');
    } catch {
      setFallbackText(message);
    }
  }, []);

  return { announce, fallbackText };
}
