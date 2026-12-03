import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';
import { useCountUp } from './motion';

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

/** Plain ASCII integers, so the counted text parses back to the number it shows. */
const COUNT_OPTIONS = { locale: 'en-US', format: { useGrouping: false } };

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

  /** 퍼센트 표시 형식을 바꾼다. `value`가 정수면 세어 올라가는 동안 중간 정수로도 불린다 */
  formatValue?: (value: number, max: number) => React.ReactNode;
}

/**
 * NEOWAVE Progress — `nw-progress`
 *
 * 네이티브 `<progress>` 요소를 쓴다. 줄무늬(striped) 스타일은 없어
 * 이전의 `striped` / `animated` 속성은 사라졌고, 값을 주지 않으면 자동으로
 * 진행률 미상 애니메이션이 된다. 색을 고르지 않으면 진행 표시 기본색(accent)을 쓴다.
 *
 * 보이는 막대는 `<progress>`를 감싼 `span.nw-progress`(트랙)와 그 `::before`(채움)이고,
 * `<progress>`는 투명하게 겹쳐 역할·값을 알린다. 채움은 마운트 때 0부터, 값이 바뀌면 이전 값부터 차오른다.
 * `className`·`style`은 트랙에, 나머지 속성과 `ref`는 `<progress>`에 붙는다.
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
  style,
  ...props
}, ref) => {
  const percentage = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;
  // The label counts in step with the bar (same 1.2s, ease-out). Integers only, so every
  // intermediate label is one a reader could see at rest.
  const target = formatValue ? value : Math.round(percentage);
  const countable = showValue && !indeterminate && Number.isSafeInteger(target);
  const counted = Number(useCountUp(countable ? target : 0, COUNT_OPTIONS));
  const counting = countable && counted !== target;
  const valueText = (shown: number) => (formatValue ? formatValue(shown, max) : `${shown}%`);

  const bar = (
    <span
      className={cx(
        'nw-progress',
        color && COLOR[color],
        SIZE[size],
        indeterminate && 'nw-progress--indeterminate',
        className,
      )}
      style={{ '--value': percentage, ...style } as React.CSSProperties}
    >
      <progress
        ref={ref}
        className="nw-progress__native"
        // value를 주지 않으면 :indeterminate 상태가 되어 보조 기술에 진행률 미상으로 알려진다
        value={indeterminate ? undefined : value}
        max={max}
        {...props}
      />
    </span>
  );

  if (!label && !showValue) return bar;

  return (
    <div className="nw-progress-field">
      <div className="nw-progress-field__header">
        <span className="nw-progress-field__label">{label}</span>
        {showValue && (
          // While counting, the final text (transparent: keeps the width, read by assistive tech)
          // sits under an aria-hidden counting copy. Once it lands only the final text remains.
          <span className={cx('nw-progress-field__value', counting && 'is-counting')}>
            <span className="nw-progress-field__final">{valueText(formatValue ? value : Math.round(percentage))}</span>
            {counting && (
              <span className="nw-progress-field__live" aria-hidden="true">
                {valueText(counted)}
              </span>
            )}
          </span>
        )}
      </div>
      {bar}
    </div>
  );
});

Progress.displayName = 'Progress';

export default Progress;
