import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-status--neutral',
  primary: 'nw-status--primary',
  secondary: 'nw-status--secondary',
  accent: 'nw-status--accent',
  info: 'nw-status--info',
  success: 'nw-status--success',
  warning: 'nw-status--warning',
  error: 'nw-status--error',
};

export type StatusVariant = 'solid' | 'outline';

const VARIANT: Record<StatusVariant, string | undefined> = {
  solid: undefined,
  outline: 'nw-status--outline',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-status--xs',
  sm: 'nw-status--sm',
  md: 'nw-status--md',
  lg: 'nw-status--lg',
  xl: 'nw-status--xl',
};

export interface StatusProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 색상 */
  color?: Color;

  /**
   * 역할 이름이 아닌 CSS 색(`var(--nw-cat-3)`, 분류마다 정한 색 …). `color`보다 앞선다
   */
  fill?: string;

  /**
   * `outline`은 속이 빈 고리 — 멈춤 · 꺼짐처럼 "있지만 쉬는" 상태. 바뀌면 색 · 모양이 짧게 옮겨 간다
   * @default 'solid'
   */
  variant?: StatusVariant;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 숨 쉬듯 깜박이게 한다 (진행 중·연결됨 표현)
   * @default false
   */
  pulse?: boolean;

  /** 스크린리더용 설명. 점만 있으면 의미가 전달되지 않으므로 넣어주는 편이 좋다 */
  label?: string;
}

/**
 * NEOWAVE Status — `nw-status`
 *
 * 작은 점 하나로 상태를 나타낸다. 글자를 곁들이려면 `Badge`를 쓴다.
 *
 * @example
 * ```tsx
 * <Status color="success" label="온라인" />
 * <Status color="warning" pulse label="배포 중" />
 * <Status fill="var(--nw-cat-3)" aria-hidden="true" />   // 분류 색
 * <Status variant="outline" aria-hidden="true" />        // 일시 중지
 * ```
 */
export const Status = forwardRef<HTMLSpanElement, StatusProps>(({
  color,
  fill,
  variant = 'solid',
  size = 'md',
  pulse = false,
  label,
  className,
  style,
  ...props
}, ref) => (
  <span
    ref={ref}
    role="status"
    aria-label={label}
    className={cx(
      'nw-status',
      color && COLOR[color],
      VARIANT[variant],
      SIZE[size],
      pulse && 'nw-status--pulse',
      className,
    )}
    style={fill ? ({ '--_tone': fill, ...style } as React.CSSProperties) : style}
    {...props}
  />
));

Status.displayName = 'Status';

export default Status;
