import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-radial-progress--neutral',
  primary: 'nw-radial-progress--primary',
  secondary: 'nw-radial-progress--secondary',
  accent: 'nw-radial-progress--accent',
  info: 'nw-radial-progress--info',
  success: 'nw-radial-progress--success',
  warning: 'nw-radial-progress--warning',
  error: 'nw-radial-progress--error',
};

export interface RadialProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 진행 값 (0~100). @default 0 */
  value?: number;
  /** 진행 링 색상. 주지 않으면 테마의 선택 색(--nw-selected). @default undefined */
  color?: Color;
  /**
   * 역할 이름이 아닌 CSS 색(`var(--nw-cat-2)`, 종류마다 정한 색 …). `color`보다 앞선다. 배경 링은 그대로 회색
   */
  fill?: string;
  /** 지름 (CSS 길이). @default '5rem' */
  size?: string;
  /** 링 두께 (CSS 길이). 기본값은 지름의 1/14. */
  thickness?: string;
  /** 가운데 퍼센트 표시 여부. children이 우선한다. @default true */
  showValue?: boolean;
  /** 가운데 표시할 내용 */
  children?: React.ReactNode;
}

/**
 * NEOWAVE RadialProgress — `nw-radial-progress`
 *
 * 둥근 SVG 선 하나가 양 끝 둥근 캡까지 그린다. 배경 링은 가라앉은 표면색이다.
 * 지름·두께·값은 인라인 변수(`--size`, `--thickness`, `--value`)로 CSS에 넘긴다.
 * 링은 마운트 때 0부터, 값이 바뀌면 이전 값부터 채워지고 가운데 숫자(CSS 카운터)가 함께 센다.
 *
 * ```tsx
 * <RadialProgress value={70} color="success" />           // 상태
 * <RadialProgress value={40} fill="var(--nw-cat-3)" />    // 종류(분류색)
 * ```
 */
export const RadialProgress = forwardRef<HTMLDivElement, RadialProgressProps>(
  (
    {
      value = 0,
      color,
      fill,
      size = '5rem',
      thickness,
      showValue = true,
      className,
      style,
      children,
      'aria-label': ariaLabel = '진행률',
      ...props
    },
    ref,
  ) => {
    const clamped = Number.isFinite(value) ? Math.min(Math.max(value, 0), 100) : 0;
    return (
      <div
        ref={ref}
        className={cx('nw-radial-progress', color && COLOR[color], className)}
        style={
          {
            '--value': clamped,
            '--size': size,
            '--thickness': thickness ?? 'calc(var(--size) / 14)',
            ...(fill ? { '--_tone': fill } : null),
            ...style,
          } as React.CSSProperties
        }
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={clamped}
        aria-valuetext={`${Math.round(clamped)}%`}
        aria-valuemin={0}
        aria-valuemax={100}
        {...props}
      >
        <svg className="nw-radial-progress__ring" aria-hidden="true" focusable="false">
          <circle className="nw-radial-progress__track" cx="50%" cy="50%" />
          {/* Always rendered so it can shrink back to 0; CSS hides it at 0 and closes it at 100 */}
          <circle className="nw-radial-progress__fill" cx="50%" cy="50%" strokeLinecap="round" />
        </svg>
        {children != null ? (
          <span className="nw-radial-progress__value">{children}</span>
        ) : (
          showValue && (
            // The real text stays in the DOM (copy, find-in-page) under a CSS counter that counts
            // along with the ring. aria-hidden: aria-valuenow / aria-valuetext already speak the value.
            <span className="nw-radial-progress__value nw-radial-progress__value--count" aria-hidden="true">
              <span className="nw-radial-progress__final">{`${Math.round(clamped)}%`}</span>
            </span>
          )
        )}
      </div>
    );
  },
);
RadialProgress.displayName = 'RadialProgress';
export default RadialProgress;
