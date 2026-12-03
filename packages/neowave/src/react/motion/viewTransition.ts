import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './useReducedMotion';

/**
 * 상태 변경을 View Transition으로 감싼다. React 업데이트는 `flushSync`로 콜백 안에서 끝내야
 * 브라우저가 "새" 스냅숏을 찍을 수 있다.
 *
 * 미지원 브라우저·SSR·reduced motion이면 `update`를 그냥 실행하고 `undefined`를 돌려준다.
 *
 * ```ts
 * withViewTransition(() => setSort(next));
 * ```
 */
export function withViewTransition(update: () => void): ViewTransition | undefined {
  if (
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function' ||
    prefersReducedMotion()
  ) {
    update();
    return undefined;
  }
  return document.startViewTransition(() => {
    flushSync(update);
  });
}
