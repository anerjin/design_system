import { useState, type RefObject } from 'react';
import { longestMotion, useIsomorphicLayoutEffect } from './shared';
import { useReducedMotion } from './useReducedMotion';

type PresenceStatus = 'unmounted' | 'starting' | 'open' | 'ending';

/** 애니메이션할 루트에 펼치는 속성. 값은 빈 문자열(존재 여부만 의미가 있다). */
export interface PresenceProps {
  'data-starting-style'?: '';
  'data-ending-style'?: '';
}

export interface PresenceResult {
  /** false가 되면 요소를 렌더하지 않는다 */
  isMounted: boolean;
  presenceProps: PresenceProps;
}

/** 진입이 끝났는데 아직 돌고 있는(유한한) 애니메이션이 요소에 남았는가 */
function stillRunning(element: Element): boolean {
  if (typeof element.getAnimations !== 'function') return false;
  return element
    .getAnimations()
    .some((animation) => animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity);
}

/**
 * 언마운트 전에 퇴장 애니메이션을 보여 준다. `presenceProps`를 애니메이션할 루트에 펼치고 `ref`를 같은 요소에 건다.
 *
 * - 진입: 마운트 직후 첫 프레임 동안 `data-starting-style` → 다음 프레임에 지워져 transition이 돈다.
 * - 퇴장: `open`이 false가 되면 `data-ending-style`을 붙이고, 루트 **자신**의 `transitionend`/`animationend`
 *   (자식에서 버블링된 것은 무시) 또는 계산된 최대 지속 시간 + 50ms 타임아웃 뒤에 언마운트한다.
 * - reduced motion이거나 퇴장 지속 시간이 0이면 바로 언마운트한다.
 * - 퇴장 중 다시 열리면 퇴장을 취소한다(요소는 그대로 남고 `data-ending-style`만 빠진다).
 *
 * ```tsx
 * const ref = useRef<HTMLDivElement>(null);
 * const { isMounted, presenceProps } = usePresence(open, ref);
 * return isMounted ? <div ref={ref} className="nw-x" {...presenceProps} /> : null;
 * ```
 */
export function usePresence(open: boolean, ref: RefObject<Element | null>): PresenceResult {
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<PresenceStatus>(open ? 'starting' : 'unmounted');

  // open을 렌더 중에 따라간다(추가 커밋 없이 같은 렌더에서 반영).
  let next = status;
  if (open) {
    if (status === 'unmounted') next = 'starting';
    else if (status === 'ending') next = 'open';
  } else if (status === 'starting' || status === 'open') {
    next = reduced ? 'unmounted' : 'ending';
  }
  if (next !== status) setStatus(next);

  // 진입: 시작 스타일을 한 번 계산시킨 뒤 다음 프레임에 지운다.
  useIsomorphicLayoutEffect(() => {
    if (status !== 'starting') return;
    // 강제 레이아웃 — data-starting-style 상태가 "이전 값"으로 확정되어야 transition이 걸린다
    ref.current?.getBoundingClientRect();
    const frame = requestAnimationFrame(() => {
      setStatus((current) => (current === 'starting' ? 'open' : current));
    });
    return () => cancelAnimationFrame(frame);
  }, [status, ref]);

  // 퇴장: 루트의 끝 이벤트 또는 타임아웃.
  useIsomorphicLayoutEffect(() => {
    if (status !== 'ending') return;
    const element = ref.current;
    const total = element && !reduced ? longestMotion(element) : 0;
    if (!element || total <= 0) {
      setStatus('unmounted');
      return;
    }

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setStatus((current) => (current === 'ending' ? 'unmounted' : current));
    };
    const onEnd = (event: Event) => {
      if (event.target !== element) return; // 자식에서 올라온 이벤트
      if (!stillRunning(element)) finish();
    };

    element.addEventListener('transitionend', onEnd);
    element.addEventListener('animationend', onEnd);
    const timer = setTimeout(finish, total + 50);
    return () => {
      done = true;
      clearTimeout(timer);
      element.removeEventListener('transitionend', onEnd);
      element.removeEventListener('animationend', onEnd);
    };
  }, [status, ref, reduced]);

  const presenceProps: PresenceProps =
    next === 'starting'
      ? { 'data-starting-style': '' }
      : next === 'ending'
        ? { 'data-ending-style': '' }
        : {};

  return { isMounted: next !== 'unmounted', presenceProps };
}
