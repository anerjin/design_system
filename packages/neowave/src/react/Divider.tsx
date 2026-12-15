import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

/**
 * 방향 이름은 "요소가 놓이는 방향" 기준이다. 헷갈리기 쉬우니 주의:
 * - `vertical`  : 위아래로 쌓인 요소 사이의 **가로선** (기본값)
 * - `horizontal`: 좌우로 놓인 요소 사이의 **세로선**
 */
export type DividerDirection = 'vertical' | 'horizontal';
export type DividerPlacement = 'start' | 'center' | 'end';
/** 선 모양 — solid: 실선 · dashed: 짧은 줄 · dotted: 점 */
export type DividerVariant = 'solid' | 'dashed' | 'dotted';
/** 선 앞뒤 여백 — none 0 · xs 4 · sm 8 · md 16 · lg 24px (horizontal이면 좌우) */
export type DividerSpacing = 'none' | 'xs' | 'sm' | 'md' | 'lg';
/** 가운데 글자 크기 — sm: 대화의 날짜 줄처럼 작은 글자(12px)와 옅은 선 */
export type DividerSize = 'sm' | 'md';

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

  /**
   * 선 모양
   * @default 'solid'
   */
  variant?: DividerVariant;

  /**
   * 선 앞뒤 여백. none이고 글자가 없으면 선 두께만큼만 차지한다
   * @default 'md'
   */
  spacing?: DividerSpacing;

  /**
   * 글자 크기. sm은 12px 글자에 옅은 선 — 대화 · 기록의 날짜 줄
   * @default 'md'
   */
  size?: DividerSize;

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
const VARIANT: Record<DividerVariant, string | undefined> = {
  solid: undefined,
  dashed: 'nw-divider--dashed',
  dotted: 'nw-divider--dotted',
};

const SIZE: Record<DividerSize, string | undefined> = {
  sm: 'nw-divider--sm',
  md: undefined,
};

const SPACING: Record<DividerSpacing, string | undefined> = {
  none: 'nw-divider--spacing-none',
  xs: 'nw-divider--spacing-xs',
  sm: 'nw-divider--spacing-sm',
  md: undefined,
  lg: 'nw-divider--spacing-lg',
};

export const Divider = forwardRef<HTMLDivElement, DividerProps>(({
  direction = 'vertical',
  placement = 'center',
  color,
  variant = 'solid',
  spacing = 'md',
  size = 'md',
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
      VARIANT[variant],
      SPACING[spacing],
      SIZE[size],
      className,
    )}
    {...props}
  >
    {children}
  </div>
));

Divider.displayName = 'Divider';

export default Divider;
