import React, { forwardRef, useId, useRef, useState } from 'react';
import { cx, type Color } from './utils';

export type DotMatrixSize = 'xs' | 'sm' | 'md' | 'lg' | 'fluid';
export type DotMatrixShape = 'circle' | 'square';

const SIZE: Record<DotMatrixSize, string> = {
  xs: 'nw-dot-matrix--xs',
  sm: 'nw-dot-matrix--sm',
  md: 'nw-dot-matrix--md',
  lg: 'nw-dot-matrix--lg',
  fluid: 'nw-dot-matrix--fluid',
};
const SHAPE: Record<DotMatrixShape, string> = {
  circle: 'nw-dot-matrix--circle',
  square: 'nw-dot-matrix--square',
};
const COLOR: Record<Color, string> = {
  neutral: 'nw-dot-matrix--neutral',
  primary: 'nw-dot-matrix--primary',
  secondary: 'nw-dot-matrix--secondary',
  accent: 'nw-dot-matrix--accent',
  info: 'nw-dot-matrix--info',
  success: 'nw-dot-matrix--success',
  warning: 'nw-dot-matrix--warning',
  error: 'nw-dot-matrix--error',
};

export interface DotMatrixProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 열 수. 행 수는 `values.length / cols`(올림) */
  cols: number;
  /**
   * 칸마다의 밝기 0~1. 0은 꺼진 점(바탕 회색), 1은 켜진 점(`color`), 그 사이는 섞인 색.
   * 히트맵은 단계 값을, LED 표시는 0과 1만 준다
   */
  values: readonly number[];
  /** 강조할 칸의 순서(지금 · 오늘 · 최고) — primary 색으로 칠하고 살짝 키운다 */
  marks?: readonly number[];
  /** 켜진 점의 역할 색. 주지 않으면 글자색(ink) */
  color?: Color;
  /** 역할 이름이 아닌 CSS 색(`var(--nw-cat-2)` …). `color`보다 앞선다. 꺼진 점은 그대로 회색 */
  fill?: string;
  /**
   * 점 크기 6 · 8 · 12 · 16px. `fluid`는 부모 폭을 열 수로 나눠 점이 칸을 채운다(부모보다 좁게 쓰려면 CSS `width`)
   * @default 'sm'
   */
  size?: DotMatrixSize;
  /** @default 'circle' */
  shape?: DotMatrixShape;
  /** 켜진 점 둘레에 같은 색 번짐(LED처럼). 강조 칸은 늘 번진다 */
  glow?: boolean;
  /**
   * 칠할 수 있는 판. 누르거나 끌면 칸을 켜고 끈다(처음 누른 칸이 켜져 있으면 지우개).
   * 키보드: 화살표 · Home · End로 옮기고 Space · Enter로 켜고 끈다. `onValuesChange`와 함께 쓴다
   */
  editable?: boolean;
  /** 칠한 뒤의 값 전체 */
  onValuesChange?: (values: number[]) => void;
  /** 행 이름(시간대 · 항목) — 왼쪽, 그 행 점의 가운데 높이에 놓인다. 12px 글이라 점이 `md`보다 작으면 겹친다 */
  rowLabels?: readonly React.ReactNode[];
  /** 열 이름(요일 · 시각) — 아래, 그 열 점의 가운데에 놓인다. 몇 개만 이름을 붙이려면 나머지를 빈 글로 둔다 */
  colLabels?: readonly React.ReactNode[];
  /** 판 전체의 이름(스크린리더). 읽기 전용이면 그림 하나로 읽힌다 */
  label?: string;
  /** 칸 하나의 이름(편집할 때). 기본 "3행 5열" — `rowLabels` · `colLabels`가 글이면 그 이름("오후 목") */
  cellLabel?: (index: number, value: number) => string;
}

const names = (labels: readonly React.ReactNode[], count: number) =>
  Array.from({ length: Math.min(labels.length, count) }, (_, index) => (
    <span key={index} className="nw-dot-matrix__name" style={{ '--i': index } as React.CSSProperties}>
      {labels[index]}
    </span>
  ));

const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0);

/**
 * NEOWAVE DotMatrix — `nw-dot-matrix`
 *
 * 점을 격자로 늘어놓은 LED 판. 히트맵(시간대별 집중), 1년 52주, 수면 단계, 진행 띠, 그림을 그리는 판이 모두 이것이다.
 * 각 점은 0~1 밝기를 받아 꺼진 회색과 `color` 사이를 섞는다. `marks` 칸은 primary로 칠해 지금 · 오늘을 가리킨다.
 *
 * 처음 그려질 때 점이 왼쪽 위에서 대각선으로 켜지고, 값이 바뀌면 색이 이어진다. `editable`이면 칸이 버튼이 되어
 * 끌어서 칠하고, 판 전체가 Tab 한 번에 서는 자리(로빙 포커스)다.
 *
 * @example
 * ```tsx
 * <DotMatrix cols={7} values={hours} marks={[today]} label="이번 주 집중 시간" />
 * <DotMatrix cols={7} values={hours} rowLabels={['오전', '오후', '밤']} colLabels={['월', '화', '수', '목', '금', '토', '일']} />
 * <DotMatrix cols={11} values={pixels} editable onValuesChange={setPixels} glow color="primary" />
 * ```
 */
export const DotMatrix = forwardRef<HTMLDivElement, DotMatrixProps>(
  (
    {
      cols,
      values,
      marks,
      color,
      fill,
      size = 'sm',
      shape = 'circle',
      glow = false,
      editable = false,
      onValuesChange,
      rowLabels,
      colLabels,
      label,
      cellLabel,
      className,
      style,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
      ...props
    },
    ref,
  ) => {
    const columns = Math.max(1, Math.floor(cols));
    const rows = Math.ceil(values.length / columns);
    const marked = new Set(marks ?? []);
    const [focusIndex, setFocusIndex] = useState(0);
    const paint = useRef<{ value: number; last: number } | null>(null);
    const baseId = useId();

    const set = (index: number, value: number) => {
      if (index < 0 || index >= values.length || clamp01(values[index]) === value) return;
      const next = values.map(clamp01);
      next[index] = value;
      onValuesChange?.(next);
    };
    const cellAt = (event: React.PointerEvent) => {
      const hit = document.elementFromPoint?.(event.clientX, event.clientY);
      const cell = hit instanceof HTMLElement ? hit.closest<HTMLElement>('[data-dot-index]') : null;
      if (!cell || !event.currentTarget.contains(cell)) return -1;
      return Number(cell.dataset.dotIndex);
    };
    const move = (from: number, key: string) => {
      const row = Math.floor(from / columns);
      const last = values.length - 1;
      switch (key) {
        case 'ArrowRight':
          return Math.min(from + 1, last);
        case 'ArrowLeft':
          return Math.max(from - 1, 0);
        case 'ArrowDown':
          return from + columns <= last ? from + columns : from;
        case 'ArrowUp':
          return from - columns >= 0 ? from - columns : from;
        case 'Home':
          return row * columns;
        case 'End':
          return Math.min(row * columns + columns - 1, last);
        default:
          return -1;
      }
    };

    const cellName = (index: number) => {
      const row = Math.floor(index / columns);
      const col = index % columns;
      const rowName = rowLabels?.[row];
      const colName = colLabels?.[col];
      return `${typeof rowName === 'string' && rowName ? rowName : `${row + 1}행`} ${typeof colName === 'string' && colName ? colName : `${col + 1}열`}`;
    };

    const dots = values.map((raw, index) => {
      const value = clamp01(raw);
      const dotStyle = {
        '--_v': value,
        '--_order': Math.floor(index / columns) + (index % columns),
      } as React.CSSProperties;
      const mark = marked.has(index) ? '' : undefined;
      if (!editable) {
        return <span key={index} className="nw-dot-matrix__dot" data-mark={mark} data-on={value > 0 ? '' : undefined} style={dotStyle} />;
      }
      return (
        <button
          key={index}
          type="button"
          id={`${baseId}-${index}`}
          className="nw-dot-matrix__dot"
          data-dot-index={index}
          data-mark={mark}
          data-on={value > 0 ? '' : undefined}
          style={dotStyle}
          tabIndex={index === Math.min(focusIndex, values.length - 1) ? 0 : -1}
          aria-pressed={value > 0}
          aria-label={cellLabel ? cellLabel(index, value) : cellName(index)}
          onFocus={() => setFocusIndex(index)}
          onPointerDown={(event) => {
            if (event.button > 0) return; // main button (jsdom leaves it undefined)
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            const next = value > 0 ? 0 : 1;
            paint.current = { value: next, last: index };
            set(index, next);
          }}
          onKeyDown={(event) => {
            if (event.key === ' ' || event.key === 'Enter') {
              event.preventDefault();
              set(index, value > 0 ? 0 : 1);
              return;
            }
            const target = move(index, event.key);
            if (target < 0) return;
            event.preventDefault();
            setFocusIndex(target);
            event.currentTarget.parentElement
              ?.querySelector<HTMLElement>(`[data-dot-index="${target}"]`)
              ?.focus();
          }}
        />
      );
    });

    const endPaint = () => {
      paint.current = null;
    };

    return (
      <div
        ref={ref}
        className={cx(
          'nw-dot-matrix',
          SIZE[size],
          SHAPE[shape],
          color && COLOR[color],
          glow && 'nw-dot-matrix--glow',
          editable && 'nw-dot-matrix--editable',
          className,
        )}
        role={editable ? 'group' : 'img'}
        aria-label={label}
        style={
          {
            '--_cols': columns,
            '--_rows': rows,
            ...(fill ? { '--_tone': fill } : null),
            ...style,
          } as React.CSSProperties
        }
        onPointerMove={(event) => {
          onPointerMove?.(event);
          const stroke = paint.current;
          if (!editable || !stroke || !(event.buttons & 1)) return;
          const index = cellAt(event);
          if (index < 0 || index === stroke.last) return;
          stroke.last = index;
          set(index, stroke.value);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          endPaint();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          endPaint();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          endPaint();
        }}
        {...props}
      >
        {rowLabels && rowLabels.length > 0 && (
          <div className="nw-dot-matrix__rows" aria-hidden="true">
            {names(rowLabels, rows)}
          </div>
        )}
        <div className="nw-dot-matrix__grid">{dots}</div>
        {colLabels && colLabels.length > 0 && (
          <div className="nw-dot-matrix__cols" aria-hidden="true">
            {names(colLabels, columns)}
          </div>
        )}
      </div>
    );
  },
);

DotMatrix.displayName = 'DotMatrix';

export default DotMatrix;
