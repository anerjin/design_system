import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

/**
 * 방향 이름은 "요소가 놓이는 방향" 기준이다. 헷갈리기 쉬우니 주의:
 * - `vertical`  : 위아래로 쌓인 요소 사이의 **가로선** (기본값)
 * - `horizontal`: 좌우로 놓인 요소 사이의 **세로선**
 */
export type DividerDirection = 'vertical' | 'horizontal';
export type DividerPlacement = 'start' | 'center' | 'end';

const DIRECTION: Record<DividerDirection, string> = {
  vertical: 'nw-divider--vertical',
  horizontal: 'nw-divider--horizontal',
};

const PLACEMENT: Record<DividerPlacement, string> = {
  start: 'nw-divider--start',
  center: '',
  end: 'nw-divider--end',
};

const COLOR: Record<Color, string> = {
  neutral: 'nw-divider--neutral',
  primary: 'nw-divider--primary',
  secondary: 'nw-divider--secondary',
  accent: 'nw-divider--accent',
  info: 'nw-divider--info',
  success: 'nw-divider--success',
  warning: 'nw-divider--warning',
  error: 'nw-divider--error',
};

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 선의 방향
   * @default 'vertical'
   */
  direction?: DividerDirection;

  /**
   * 가운데 글자의 위치
   * @default 'center'
   */
  placement?: DividerPlacement;

  /** 선 색상 */
  color?: Color;

  /** 가운데에 넣을 글자. 없으면 선만 그린다 */
  children?: React.ReactNode;
}

/**
 * NEOWAVE Divider — `nw-divider`
 *
 * @example
 * ```tsx
 * <Divider>또는</Divider>
 * <div style={{ display: 'flex' }}><div>왼쪽</div><Divider direction="horizontal" /><div>오른쪽</div></div>
 * ```
 */
export const Divider = forwardRef<HTMLDivElement, DividerProps>(({
  direction = 'vertical',
  placement = 'center',
  color,
  className,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx(
      'nw-divider',
      DIRECTION[direction],
      PLACEMENT[placement],
      color && COLOR[color],
      className,
    )}
    {...props}
  >
    {children}
  </div>
));

Divider.displayName = 'Divider';

export default Divider;
