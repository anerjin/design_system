import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-range--neutral',
  primary: 'nw-range--primary',
  secondary: 'nw-range--secondary',
  accent: 'nw-range--accent',
  info: 'nw-range--info',
  success: 'nw-range--success',
  warning: 'nw-range--warning',
  error: 'nw-range--error',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-range--xs',
  sm: 'nw-range--sm',
  md: 'nw-range--md',
  lg: 'nw-range--lg',
  xl: 'nw-range--xl',
};

/** 눈금이 손잡이 중심에 맞도록 감싸는 요소에도 크기를 준다 */
const FIELD_SIZE: Record<Size, string> = {
  xs: 'nw-range-field--xs',
  sm: 'nw-range-field--sm',
  md: 'nw-range-field--md',
  lg: 'nw-range-field--lg',
  xl: 'nw-range-field--xl',
};

export interface RangeProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** 색상 */
  color?: Color;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 눈금을 표시한다. `step`이 지정돼 있어야 의미가 있다.
   * @default false
   */
  showTicks?: boolean;

  /** 눈금 아래 표시할 라벨. 개수는 눈금 수와 맞춰야 한다 */
  tickLabels?: React.ReactNode[];
}

/**
 * NEOWAVE Range — `nw-range`
 *
 * 네이티브 `<input type="range">`다. 채워진 구간은 CSS만으로 그려진다.
 *
 * @example
 * ```tsx
 * <Range defaultValue={40} color="primary" />
 * <Range min={0} max={100} step={25} showTicks tickLabels={['0', '25', '50', '75', '100']} />
 * ```
 */
export const Range = forwardRef<HTMLInputElement, RangeProps>(({
  color,
  size = 'md',
  showTicks = false,
  tickLabels,
  min = 0,
  max = 100,
  step,
  className,
  ...props
}, ref) => {
  const tickCount = step
    ? Math.floor((Number(max) - Number(min)) / Number(step)) + 1
    : 0;

  return (
    <div className={cx('nw-range-field', FIELD_SIZE[size])}>
      <input
        ref={ref}
        type="range"
        min={min}
        max={max}
        step={step}
        className={cx('nw-range', color && COLOR[color], SIZE[size], className)}
        {...props}
      />

      {showTicks && tickCount > 1 && (
        <div className="nw-range-field__ticks" aria-hidden="true">
          {Array.from({ length: tickCount }, (_, i) => (
            <span key={i} className="nw-range-field__tick" />
          ))}
        </div>
      )}

      {tickLabels && tickLabels.length > 0 && (
        <div className="nw-range-field__labels">
          {tickLabels.map((label, i) => <span key={i} className="nw-range-field__label">{label}</span>)}
        </div>
      )}
    </div>
  );
});

Range.displayName = 'Range';

export default Range;
