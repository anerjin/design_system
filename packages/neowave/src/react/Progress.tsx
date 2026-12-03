import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-progress--neutral',
  primary: 'nw-progress--primary',
  secondary: 'nw-progress--secondary',
  accent: 'nw-progress--accent',
  info: 'nw-progress--info',
  success: 'nw-progress--success',
  warning: 'nw-progress--warning',
  error: 'nw-progress--error',
};

/** 막대 굵기 4 / 6 / 8 / 12 / 16px */
const SIZE: Record<Size, string> = {
  xs: 'nw-progress--xs',
  sm: 'nw-progress--sm',
  md: 'nw-progress--md',
  lg: 'nw-progress--lg',
  xl: 'nw-progress--xl',
};

export interface ProgressProps extends Omit<React.ProgressHTMLAttributes<HTMLProgressElement>, 'value' | 'max'> {
  /**
   * 진행 값
   * @default 0
   */
  value?: number;

  /**
   * 최대 값
   * @default 100
   */
  max?: number;

  /**
   * 굵기
   * @default 'md'
   */
  size?: Size;

  /** 색상 */
  color?: Color;

  /**
   * 진행률을 알 수 없는 상태. 좌우로 움직이는 애니메이션이 된다.
   * @default false
   */
  indeterminate?: boolean;

  /** 막대 위에 표시할 설명 */
  label?: React.ReactNode;

  /**
   * 오른쪽에 퍼센트를 표시한다
   * @default false
   */
  showValue?: boolean;

  /** 퍼센트 표시 형식을 바꾼다 */
  formatValue?: (value: number, max: number) => React.ReactNode;
}

/**
 * NEOWAVE Progress — `nw-progress`
 *
 * 네이티브 `<progress>` 요소를 쓴다. 줄무늬(striped) 스타일은 없어
 * 이전의 `striped` / `animated` 속성은 사라졌고, 값을 주지 않으면 자동으로
 * 진행률 미상 애니메이션이 된다. 색을 고르지 않으면 진행 표시 기본색(accent)을 쓴다.
 *
 * @example
 * ```tsx
 * <Progress value={60} color="primary" />
 * <Progress indeterminate />
 * <Progress value={80} label="업로드 중" showValue />
 * ```
 */
export const Progress = forwardRef<HTMLProgressElement, ProgressProps>(({
  value = 0,
  max = 100,
  size = 'md',
  color,
  indeterminate = false,
  label,
  showValue = false,
  formatValue,
  className,
  ...props
}, ref) => {
  const percentage = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;

  const bar = (
    <progress
      ref={ref}
      className={cx('nw-progress', color && COLOR[color], SIZE[size], className)}
      // value를 주지 않으면 :indeterminate 상태가 되어 진행률 미상 애니메이션이 나온다
      value={indeterminate ? undefined : value}
      max={max}
      {...props}
    />
  );

  if (!label && !showValue) return bar;

  return (
    <div className="nw-progress-field">
      <div className="nw-progress-field__header">
        <span className="nw-progress-field__label">{label}</span>
        {showValue && (
          <span className="nw-progress-field__value">
            {formatValue ? formatValue(value, max) : `${Math.round(percentage)}%`}
          </span>
        )}
      </div>
      {bar}
    </div>
  );
});

Progress.displayName = 'Progress';

export default Progress;
