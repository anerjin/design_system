import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function mediaQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null;
}

/** 지금 reduced motion인지 (훅 밖에서 쓰는 버전). 서버·matchMedia 없는 환경에서는 false. */
export function prefersReducedMotion(): boolean {
  return mediaQuery()?.matches ?? false;
}

function subscribe(onChange: () => void): () => void {
  const query = mediaQuery();
  if (!query) return () => {};
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }
  // Safari 13 이하
  query.addListener(onChange);
  return () => query.removeListener(onChange);
}

const serverSnapshot = () => false;

/**
 * SSR 안전한 reduced motion 여부. 서버와 hydration 첫 렌더에서는 false이고,
 * 사용자가 설정을 바꾸면 다시 렌더한다.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, serverSnapshot);
}
