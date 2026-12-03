import { useCallback, useEffect, useLayoutEffect, type ForwardedRef, type MutableRefObject } from 'react';

/** 브라우저에서는 useLayoutEffect(첫 페인트 전), 서버에서는 경고 없는 useEffect. */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** forwardRef로 받은 ref와 내부 ref를 한 요소에 함께 건다. */
export function useComposedRef<T>(inner: MutableRefObject<T | null>, forwarded: ForwardedRef<T>) {
  return useCallback(
    (node: T | null) => {
      inner.current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [inner, forwarded],
  );
}

/** `"0.2s, 120ms"` → `[200, 120]` */
function toMs(list: string): number[] {
  return (list || '0s').split(',').map((part) => {
    const value = parseFloat(part);
    if (!Number.isFinite(value)) return 0;
    return part.trim().endsWith('ms') ? value : value * 1000;
  });
}

function longest(durations: string, delays: string, iterations = '1'): number {
  const duration = toMs(durations);
  const delay = toMs(delays);
  // infinite는 한 바퀴로 친다 — 퇴장을 무한히 기다리지 않는다
  const count = iterations.split(',').map((part) => {
    const value = parseFloat(part);
    return Number.isFinite(value) ? value : 1;
  });
  return duration.reduce(
    (max, value, i) => Math.max(max, value * count[i % count.length] + delay[i % delay.length]),
    0,
  );
}

/** 요소 자신의 transition·animation 중 가장 늦게 끝나는 시점(ms, 지연 포함). */
export function longestMotion(element: Element): number {
  const style = getComputedStyle(element);
  const transition =
    style.transitionProperty === 'none' ? 0 : longest(style.transitionDuration, style.transitionDelay);
  const animation =
    !style.animationName || style.animationName === 'none'
      ? 0
      : longest(style.animationDuration, style.animationDelay, style.animationIterationCount);
  return Math.max(transition, animation);
}
