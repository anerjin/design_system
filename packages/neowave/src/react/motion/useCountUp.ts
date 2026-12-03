import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './shared';
import { useReducedMotion } from './useReducedMotion';

export type CountUpStart = 'mount' | 'visible';

export interface CountUpOptions {
  /** 한 번 세는 시간(ms) @default 1200 (`--nw-duration-count`) */
  duration?: number;
  /** `Intl.NumberFormat` 옵션 */
  format?: Intl.NumberFormatOptions;
  /** `Intl.NumberFormat` 로캘. 생략하면 런타임 기본값 */
  locale?: string | string[];
  /** `visible`이면 `ref` 요소가 30% 보일 때 시작한다 @default 'mount' */
  start?: CountUpStart;
  /** `start: 'visible'`에서 관찰할 요소 */
  ref?: RefObject<Element | null>;
  /** 처음 셀 때 출발 값 @default 0 */
  from?: number;
}

/** ease-out-expo — `--nw-ease-out`과 같은 느낌으로 빨리 출발해 길게 멈춘다 */
function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/** 목표값의 소수 자릿수. 중간값을 이 자릿수로 반올림해 자리 수가 흔들리지 않게 한다 */
function decimalsOf(value: number): number {
  const match = /\.(\d+)/.exec(String(value));
  return match ? Math.min(match[1].length, 20) : 0;
}

/**
 * 숫자를 세어 올라가는 문자열을 돌려준다(rAF, ease-out-expo).
 *
 * - 마운트하면 `from`(0)에서 `value`까지, 값이 바뀌면 지금 보이는 값에서 새 값까지 센다(중간에 바뀌어도 끊기지 않음).
 * - `start: 'visible'`이면 `ref` 요소가 30% 보일 때까지 `from`에 머문다(IntersectionObserver).
 * - reduced motion이면 바로 최종값. 서버 렌더와 hydration 첫 렌더도 최종값이다.
 *
 * ```ts
 * const text = useCountUp(1234, { format: { style: 'currency', currency: 'KRW' }, locale: 'ko-KR' });
 * ```
 */
export function useCountUp(value: number, options: CountUpOptions = {}): string {
  const { duration = 1200, format, locale, start = 'mount', ref, from = 0 } = options;
  const reduced = useReducedMotion();

  const formatKey = `${JSON.stringify(locale ?? null)}|${JSON.stringify(format ?? null)}`;
  // 옵션 객체의 동일성이 아니라 내용으로 메모한다(인라인 `format={{…}}`이 렌더마다 새로 만들지 않게)
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [formatKey]);

  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);
  const primedRef = useRef(false);
  const [seen, setSeen] = useState(false);
  const ready = start === 'mount' || seen;

  useEffect(() => {
    if (ready) return;
    const element = ref?.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setSeen(true);
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready, ref]);

  useIsomorphicLayoutEffect(() => {
    if (reduced) {
      primedRef.current = true;
      currentRef.current = value;
      setDisplay(value);
      return;
    }
    // 첫 페인트 전에 출발 값으로 되돌린다(서버 HTML은 최종값)
    if (!primedRef.current) {
      primedRef.current = true;
      currentRef.current = from;
      setDisplay(from);
    }
    if (!ready) return;

    const origin = currentRef.current;
    if (origin === value) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    let startedAt: number | null = null;
    const step = (now: number) => {
      if (startedAt === null) startedAt = now;
      const progress = duration > 0 ? Math.min(1, (now - startedAt) / duration) : 1;
      const next = progress >= 1 ? value : origin + (value - origin) * easeOutExpo(progress);
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ready, reduced, duration]);

  const decimals = decimalsOf(value);
  // + 0: -0을 0으로 (Intl은 "-0"을 찍는다)
  return formatter.format(Number(display.toFixed(decimals)) + 0);
}
