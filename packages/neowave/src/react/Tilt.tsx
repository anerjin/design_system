import React, { forwardRef, useRef } from 'react';
import { usePointerVars, useReducedMotion } from './motion';
import { useComposedRef } from './motion/shared';
import { cx } from './utils';

/** glare가 넘치지 않게 자를 모서리 — 감싼 요소의 라운드와 맞춘다 */
export type TiltRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl';

const RADIUS: Record<TiltRadius, string> = {
  none: 'nw-tilt--radius-none',
  sm: 'nw-tilt--radius-sm',
  md: 'nw-tilt--radius-md',
  lg: 'nw-tilt--radius-lg',
  xl: 'nw-tilt--radius-xl',
};

export interface TiltProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 가장자리에서의 최대 기울기(도). 0~6으로 제한한다
   * @default 6
   */
  max?: number;
  /**
   * 원근 거리(px). 작을수록 입체감이 세다
   * @default 800
   */
  perspective?: number;
  /**
   * 포인터 쪽에 번지는 반사광 — 어두운 면(사진 · 어두운 카드)에서 보인다
   * @default false
   */
  glare?: boolean;
  /**
   * 포인터가 올라오면 살짝 커지며 떠오른다(3%)
   * @default false
   */
  lift?: boolean;
  /**
   * 반사광을 자를 모서리(glare에서만)
   * @default 'lg'
   */
  radius?: TiltRadius;
}

/**
 * NEOWAVE Tilt — `nw-tilt`
 *
 * 포인터 위치를 따라 내용이 살짝(최대 6°) 기울어진다. 포인터가 떠나면 `--nw-spring-pop`으로 제자리에 돌아온다.
 * 마우스·펜 같은 정밀 포인터(`pointer: fine`)에서만 동작하고, 터치에서는 아무것도 하지 않는다.
 * reduced motion이면 기울이지 않는다. 장식 효과라 접근성 트리에는 영향이 없다.
 *
 * @example
 * ```tsx
 * <Tilt><Card>…</Card></Tilt>
 * ```
 */
export const Tilt = forwardRef<HTMLDivElement, TiltProps>(({
  max = 6,
  perspective = 800,
  glare = false,
  lift = false,
  radius = 'lg',
  className,
  style,
  children,
  ...props
}, ref) => {
  const inner = useRef<HTMLDivElement | null>(null);
  const setRef = useComposedRef(inner, ref);
  const reduced = useReducedMotion();
  usePointerVars(inner, !reduced);

  const angle = Math.min(Math.max(max, 0), 6);

  return (
    <div
      ref={setRef}
      className={cx('nw-tilt', glare && 'nw-tilt--glare', glare && RADIUS[radius], lift && 'nw-tilt--lift', className)}
      style={{ '--_max': `${angle}deg`, '--_perspective': `${perspective}px`, ...style } as React.CSSProperties}
      {...props}
    >
      {children}
    </div>
  );
});

Tilt.displayName = 'Tilt';

export default Tilt;
