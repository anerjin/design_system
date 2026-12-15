import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

export type SparklineVariant = 'line' | 'area' | 'bar';
export type SparklineAlign = 'bottom' | 'center';

const VARIANT: Record<SparklineVariant, string> = {
  line: 'nw-sparkline--line',
  area: 'nw-sparkline--area',
  bar: 'nw-sparkline--bar',
};
const ALIGN: Record<SparklineAlign, string> = {
  bottom: 'nw-sparkline--bottom',
  center: 'nw-sparkline--center',
};
const COLOR: Record<Color, string> = {
  neutral: 'nw-sparkline--neutral',
  primary: 'nw-sparkline--primary',
  secondary: 'nw-sparkline--secondary',
  accent: 'nw-sparkline--accent',
  info: 'nw-sparkline--info',
  success: 'nw-sparkline--success',
  warning: 'nw-sparkline--warning',
  error: 'nw-sparkline--error',
};

export interface SparklineProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 값들(왼쪽 → 오른쪽) */
  values: readonly number[];
  /**
   * 선 · 선 아래 면 · 막대
   * @default 'line'
   */
  variant?: SparklineVariant;
  /** 세로 범위 아래 끝. 기본: 선은 가장 작은 값, 막대는 0과 가장 작은 값 중 작은 것 */
  min?: number;
  /** 세로 범위 위 끝. 기본: 가장 큰 값 */
  max?: number;
  /** 역할 색. 주지 않으면 계열 하나뿐인 차트의 색(분류색 1) */
  color?: Color;
  /** 역할 이름이 아닌 CSS 색(`var(--nw-cat-3)` …). `color`보다 앞선다 */
  fill?: string;
  /**
   * 그림 높이(CSS 길이). 폭은 부모를 채운다
   * @default '2rem'
   */
  height?: string;
  /**
   * 강조할 값의 순서. 막대는 이 막대만 꽉 찬 색이고 나머지는 옅다(오늘 · 선택).
   * 선은 여기에 점을 찍는다(기본은 마지막 값)
   */
  highlight?: number;
  /**
   * 선 · 면: 강조 값(없으면 마지막 값)에 점을 찍는다
   * @default true
   */
  marker?: boolean;
  /**
   * 막대를 아래에 세울지 가운데에서 위아래로 펼칠지(음성 파형)
   * @default 'bottom'
   */
  align?: SparklineAlign;
  /**
   * 그림 아래 이름(요일 · 시간). 막대는 같은 칸에, 선 · 면은 그 값의 점 바로 아래에 놓인다.
   * 선 · 면은 양 끝 이름이 들어가게 좌우를 0.75rem씩 들인다(CSS `--nw-sparkline-inset`으로 바꾼다)
   */
  labels?: readonly React.ReactNode[];
  /** 그림 전체의 설명(스크린리더). 예: "최근 7일 방문 수, 마지막 1,240" */
  label?: string;
}

const PAD = 6; // % of the height kept free above and below the line, so the stroke and marker are not clipped

/**
 * NEOWAVE Sparkline — `nw-sparkline`
 *
 * 축 없는 작은 차트. 지표 옆 추이(선 · 면), 요일별 막대, 오디오 이퀄라이저 · 음성 파형(막대 `align="center"`)을 그린다.
 * 폭은 부모를 채우고 높이는 `height`. 선은 늘어나는 SVG라 크기를 재지 않으며, 굵기는 화면 픽셀로 일정하다.
 *
 * 처음 그려질 때 선이 왼쪽에서 오른쪽으로 그어지고 막대가 바닥에서 자란다. 값이 바뀌면(실시간 시세 · 파형) 선의 모양과
 * 막대 높이가 새 값으로 이어지고, 끝 점이 따라간다. Reduced motion이면 바로 바뀐다.
 *
 * @example
 * ```tsx
 * <Sparkline values={[12, 18, 15, 22, 30]} label="최근 5일 매출" />
 * <Sparkline variant="bar" values={hours} highlight={today} labels={['월', '화', '수', '목', '금', '토', '일']} />
 * <Sparkline values={temps} highlight={0} labels={['지금', '13시', '14시', '15시']} />
 * <Sparkline variant="bar" align="center" values={levels} min={0} max={1} color="primary" />
 * ```
 */
export const Sparkline = forwardRef<HTMLDivElement, SparklineProps>(
  (
    {
      values,
      variant = 'line',
      min,
      max,
      color,
      fill,
      height = '2rem',
      highlight,
      marker = true,
      align = 'bottom',
      labels,
      label,
      className,
      style,
      'aria-label': ariaLabel,
      ...props
    },
    ref,
  ) => {
    const finite = values.map((value) => (Number.isFinite(value) ? value : 0));
    const count = finite.length;
    const isBar = variant === 'bar';
    const low = min ?? (count ? Math.min(...finite, ...(isBar ? [0] : [])) : 0);
    const high = max ?? (count ? Math.max(...finite) : 1);
    const span = high - low || 1;
    const level = (value: number) => Math.min(Math.max((value - low) / span, 0), 1);
    const across = (index: number) => (count === 1 ? 50 : (index / (count - 1)) * 100);
    const named = count > 0 && labels !== undefined && labels.length > 0;

    let graphic: React.ReactNode = null;
    if (isBar) {
      graphic = (
        <div className="nw-sparkline__bars" aria-hidden="true">
          {finite.map((value, index) => (
            <span
              key={index}
              className="nw-sparkline__bar"
              data-highlight={highlight === index ? '' : undefined}
              style={{ '--_level': level(value), '--i': index } as React.CSSProperties}
            />
          ))}
        </div>
      );
    } else if (count) {
      const points = finite.map((value, index) => ({
        x: across(index),
        y: PAD + (100 - PAD * 2) * (1 - level(value)),
      }));
      const line = points.map((point, index) => `${index ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');
      const area = `${line} L100 100 L0 100 Z`;
      const end = points[highlight !== undefined && points[highlight] ? highlight : points.length - 1];
      graphic = (
        <>
          <svg className="nw-sparkline__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {variant === 'area' && (
              <path className="nw-sparkline__area" d={area} style={{ d: `path("${area}")` } as React.CSSProperties} />
            )}
            <path
              className="nw-sparkline__line"
              d={line}
              vectorEffect="non-scaling-stroke"
              style={{ d: `path("${line}")` } as React.CSSProperties}
            />
          </svg>
          {marker && (
            <span
              className="nw-sparkline__marker"
              aria-hidden="true"
              style={{ '--_x': end.x, '--_y': end.y } as React.CSSProperties}
            />
          )}
        </>
      );
    }

    return (
      <div
        ref={ref}
        className={cx(
          'nw-sparkline',
          VARIANT[variant],
          isBar && ALIGN[align],
          named && 'nw-sparkline--named',
          color && COLOR[color],
          className,
        )}
        role="img"
        aria-label={ariaLabel ?? label ?? '추이'}
        style={
          {
            '--_height': height,
            '--_count': Math.max(count, 1),
            ...(fill ? { '--_tone': fill } : null),
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        <div className="nw-sparkline__plot">{graphic}</div>
        {named && (
          <div className="nw-sparkline__labels" aria-hidden="true">
            {finite.map((_, index) => (
              <span
                key={index}
                className="nw-sparkline__label"
                data-highlight={highlight === index ? '' : undefined}
                style={isBar ? undefined : ({ '--_x': across(index) } as React.CSSProperties)}
              >
                {labels[index]}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  },
);

Sparkline.displayName = 'Sparkline';

export default Sparkline;
