import { useCallback, useState } from 'react';

/**
 * Screen-reader announcements for gallery demos.
 *
 *   const [message, announce] = useAnnouncer();
 *   announce('카드를 진행 중으로 옮겼습니다.');
 *   …
 *   <LiveRegion message={message} />
 *
 * Announcing the same sentence twice still reads it twice: a repeat gets a trailing no-break space,
 * alternately added and removed, so the live region's text actually changes.
 * Keep the region outside anything that becomes `inert` or `aria-hidden` (a Drawer's page content).
 */
export function useAnnouncer(): [message: string, announce: (message: string) => void] {
  const [message, setMessage] = useState('');
  const announce = useCallback((next: string) => {
    setMessage((current) => (current === next ? `${next} ` : next));
  }, []);
  return [message, announce];
}

export interface LiveRegionProps {
  message: string;
  /** `assertive` interrupts; use it only for errors or moves the user must hear at once. */
  politeness?: 'polite' | 'assertive';
}

/** Visually hidden live region (core `nw-sr-only`). Render it once per screen, always mounted. */
export function LiveRegion({ message, politeness = 'polite' }: LiveRegionProps) {
  return (
    <p className="nw-sr-only" role={politeness === 'assertive' ? 'alert' : 'status'} aria-live={politeness} aria-atomic="true">
      {message}
    </p>
  );
}
