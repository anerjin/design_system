import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

export type LegendShape = 'dot' | 'rect' | 'line' | 'dash';
export type LegendDirection = 'horizontal' | 'vertical';

const SHAPE: Record<LegendShape, string> = {
  dot: 'nw-legend__swatch--dot',
  rect: 'nw-legend__swatch--rect',
  line: 'nw-legend__swatch--line',
  dash: 'nw-legend__swatch--dash',
};

const DIRECTION: Record<LegendDirection, string> = {
  horizontal: 'nw-legend--horizontal',
  vertical: 'nw-legend--vertical',
};

const TONE: Record<Color, string> = {
  neutral: 'var(--nw-neutral)',
  primary: 'var(--nw-primary)',
  secondary: 'var(--nw-secondary-strong)',
  accent: 'var(--nw-accent)',
  info: 'var(--nw-info)',
  success: 'var(--nw-success)',
  warning: 'var(--nw-warning)',
  error: 'var(--nw-error)',
};

/** Chart의 기본 계열 색(`--nw-cat-1…6`) 순서. 색을 주지 않은 항목은 순서대로 이 색을 받는다 */
const SERIES = [
  'var(--nw-cat-1)',
  'var(--nw-cat-2)',
  'var(--nw-cat-3)',
  'var(--nw-cat-4)',
  'var(--nw-cat-5)',
  'var(--nw-cat-6)',
];

/** `index`번째 차트 계열 색(Chart 기본 테마와 같은 순서) */
export const legendSeriesColor = (index: number) => SERIES[((index % SERIES.length) + SERIES.length) % SERIES.length];

export interface LegendItem {
  /** 고유 키. 없으면 순서 */
  key?: string;
  /** 이름 */
  label: React.ReactNode;
  /** 색 — CSS 색 값(`var(--nw-success)` 등). `tone`보다 앞선다 */
  color?: string;
  /** 역할 색 */
  tone?: Color;
  /** 이 항목만 다른 모양 */
  shape?: LegendShape;
  /** 색 칸 대신 그릴 아이콘(장식) */
  icon?: React.ReactNode;
  /** 이름 뒤의 값(“42%”) */
  value?: React.ReactNode;
  /** 숨긴 계열 — `onToggle`이 있을 때 꺼진 버튼으로 그린다 */
  hidden?: boolean;
}

export interface LegendProps extends React.HTMLAttributes<HTMLUListElement> {
  items: readonly LegendItem[];
  /**
   * 색 칸 모양. 막대·영역 = rect, 선 그래프 = line, 기준선·이전 기간·목표(점선) = dash, 점·상태 = dot
   * @default 'dot'
   */
  shape?: LegendShape;
  /**
   * 늘어놓는 방향
   * @default 'horizontal'
   */
  direction?: LegendDirection;
  /** 주면 항목이 켜고 끄는 버튼(aria-pressed = 보이는 중)이 된다 */
  onToggle?: (item: LegendItem, index: number) => void;
}

/**
 * NEOWAVE Legend — `nw-legend`
 *
 * 색 칸(또는 아이콘) + 이름(+ 값) 목록. 차트·상태 막대·달력의 색 뜻을 알린다.
 * 색을 주지 않으면 Chart 기본 계열 색을 순서대로 받으므로 차트와 손으로 맞출 필요가 없다.
 * `onToggle`을 주면 항목이 버튼이 되어 계열을 켜고 끈다(Tab으로 이동, Space·Enter로 전환).
 *
 * @example
 * ```tsx
 * <Legend items={[{ label: '정상', tone: 'success' }, { label: '장애', tone: 'error' }]} shape="rect" />
 * <Legend items={series.map((s) => ({ key: s.id, label: s.name, hidden: off.has(s.id) }))} onToggle={toggle} />
 * ```
 */
export const Legend = forwardRef<HTMLUListElement, LegendProps>(
  ({ items, shape = 'dot', direction = 'horizontal', onToggle, className, ...props }, ref) => (
    <ul ref={ref} className={cx('nw-legend', DIRECTION[direction], className)} {...props}>
      {items.map((item, index) => {
        const color = item.color ?? (item.tone ? TONE[item.tone] : legendSeriesColor(index));
        const content = (
          <>
            {item.icon ? (
              <span className="nw-legend__icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : (
              <span className={cx('nw-legend__swatch', SHAPE[item.shape ?? shape])} aria-hidden="true" />
            )}
            <span className="nw-legend__label">{item.label}</span>
            {item.value !== undefined && <span className="nw-legend__value">{item.value}</span>}
          </>
        );
        const style = { '--_color': color } as React.CSSProperties;
        return (
          <li key={item.key ?? index} className="nw-legend__item">
            {onToggle ? (
              <button
                type="button"
                className="nw-legend__entry nw-legend__toggle"
                style={style}
                aria-pressed={!item.hidden}
                onClick={() => onToggle(item, index)}
              >
                {content}
              </button>
            ) : (
              <span className="nw-legend__entry" style={style}>
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  ),
);

Legend.displayName = 'Legend';

export default Legend;
