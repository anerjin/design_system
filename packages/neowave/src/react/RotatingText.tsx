import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from './motion/shared';
import { cx } from './utils';

/** 낱말이 바뀌는 모양 — rise: 아래에서 올라오며 흐림이 걷힌다 · drop: 위에서 내려온다 · fade: 겹쳐 바뀐다 · flip: 위아래로 뒤집힌다 */
export type RotatingTextEffect = 'rise' | 'drop' | 'fade' | 'flip';

/** 낱말 강조 — box: 주요 색 상자(폭이 낱말을 따라간다) · marker: 글자 아래쪽 형광펜 띠 */
export type RotatingTextEmphasis = 'none' | 'box' | 'marker';

const EMPHASIS: Record<RotatingTextEmphasis, string | undefined> = {
  none: undefined,
  box: 'nw-rotating-text--box',
  marker: 'nw-rotating-text--marker',
};

const EFFECT: Record<RotatingTextEffect, string | undefined> = {
  rise: undefined,
  drop: 'nw-rotating-text--drop',
  fade: 'nw-rotating-text--fade',
  flip: 'nw-rotating-text--flip',
};

export interface RotatingTextProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 차례로 바꿔 보여 줄 낱말 */
  words: string[];
  /**
   * 한 낱말이 머무는 시간(ms)
   * @default 2500
   */
  interval?: number;
  /**
   * 바뀌는 모양
   * @default 'rise'
   */
  effect?: RotatingTextEffect;
  /**
   * 낱말 강조 — box: 주요 색 상자(폭이 낱말을 따라 늘고 준다) · marker: 형광펜 띠(랜딩 제목)
   * @default 'none'
   */
  emphasis?: RotatingTextEmphasis;
}

/** 나가는 낱말을 치우는 안전 시간(ms) — animationend가 오지 않을 때 */
const LEAVE_FALLBACK = 600;

/**
 * NEOWAVE RotatingText — `nw-rotating-text`
 *
 * 낱말을 일정 간격으로 바꾼다. 새 낱말은 아래에서 올라오며 흐림이 걷히고, 이전 낱말은 위로 빠지며 사라진다.
 * 상자 너비는 새 낱말 너비로 부드럽게 맞춰진다(`--nw-transition-base`). 첫 낱말은 움직이지 않고 그대로 보인다.
 * 바뀔 때마다 읽지 않도록 `aria-live="off"`이고, 낱말 목록 전체가 `.nw-sr-only`로 한 번 읽힌다.
 * reduced motion이면 이동·흐림 없이 서로 겹쳐 바뀌기만(crossfade) 한다.
 *
 * @example
 * ```tsx
 * <h2>더 <RotatingText words={['빠르게', '가볍게', '아름답게']} /> 만드세요</h2>
 * ```
 */
export const RotatingText = forwardRef<HTMLSpanElement, RotatingTextProps>(({
  words,
  interval = 2500,
  effect = 'rise',
  emphasis = 'none',
  className,
  style,
  ...props
}, ref) => {
  const count = words.length;
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const indexRef = useRef(0);
  const currentRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (count < 2) return;
    const timer = setInterval(() => {
      const current = indexRef.current % count;
      const next = (current + 1) % count;
      indexRef.current = next;
      setLeaving(current);
      setIndex(next);
    }, interval);
    return () => clearInterval(timer);
  }, [count, interval]);

  useEffect(() => {
    if (leaving === null) return;
    const timer = setTimeout(() => setLeaving(null), LEAVE_FALLBACK);
    return () => clearTimeout(timer);
  }, [leaving, index]);

  // 목록이 줄어 지금 위치가 사라지면 처음으로
  const safeIndex = index < count ? index : 0;
  const word = words[safeIndex] ?? '';

  // 지금 낱말의 너비로 상자를 맞춘다(transform·filter는 너비에 영향이 없다)
  useIsomorphicLayoutEffect(() => {
    const element = currentRef.current;
    if (!element) return;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [safeIndex, word]);

  const previous = leaving !== null && leaving !== safeIndex ? words[leaving] : undefined;
  // 한 번이라도 바뀐 뒤에만 진입 애니메이션을 건다 — 첫 낱말은 제자리
  const rotated = leaving !== null || index !== 0;

  return (
    <span
      ref={ref}
      className={cx('nw-rotating-text', EFFECT[effect], EMPHASIS[emphasis], className)}
      aria-live="off"
      data-ready={width !== null ? '' : undefined}
      style={width !== null ? { width: `${width}px`, ...style } : style}
      {...props}
    >
      <span className="nw-rotating-text__viewport" aria-hidden="true">
        {previous !== undefined && (
          <span
            key={`leave-${leaving}`}
            className="nw-rotating-text__word nw-rotating-text__word--leaving"
            onAnimationEnd={() => setLeaving(null)}
          >
            {previous}
          </span>
        )}
        <span
          key={`word-${safeIndex}`}
          ref={currentRef}
          className={cx('nw-rotating-text__word', rotated && 'nw-rotating-text__word--entering')}
        >
          {word}
        </span>
      </span>
      <span className="nw-sr-only">{words.join(', ')}</span>
    </span>
  );
});

RotatingText.displayName = 'RotatingText';

export default RotatingText;
