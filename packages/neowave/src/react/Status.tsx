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
 * ```
 */
export const Status = forwardRef<HTMLSpanElement, StatusProps>(({
  color,
  size = 'md',
  pulse = false,
  label,
  className,
  ...props
}, ref) => (
  <span
    ref={ref}
    role="status"
    aria-label={label}
    className={cx(
      'nw-status',
      color && COLOR[color],
      SIZE[size],
      pulse && 'nw-status--pulse',
      className,
    )}
    {...props}
  />
));

Status.displayName = 'Status';

export default Status;
