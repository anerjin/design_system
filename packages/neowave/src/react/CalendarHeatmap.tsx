import React, { forwardRef, useMemo, useRef, useState } from 'react';
import { cx, type StatusColor } from './utils';

export type CalendarHeatmapSize = 'sm' | 'md';
export type CalendarHeatmapColor = 'neutral' | 'primary' | StatusColor;

const SIZE: Record<CalendarHeatmapSize, string> = {
  sm: 'nw-calendar-heatmap--sm',
  md: 'nw-calendar-heatmap--md',
};
const COLOR: Record<CalendarHeatmapColor, string> = {
  neutral: 'nw-calendar-heatmap--neutral',
  primary: 'nw-calendar-heatmap--primary',
  info: 'nw-calendar-heatmap--info',
  success: 'nw-calendar-heatmap--success',
  warning: 'nw-calendar-heatmap--warning',
  error: 'nw-calendar-heatmap--error',
};

export interface CalendarHeatmapDay {
  /** 날짜 `YYYY-MM-DD` (지역 시간) */
  date: string;
  /** 그날의 값(건수·분 …). 0 이하는 "기록 없음" */
  value: number;
}

export interface CalendarHeatmapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** 날짜별 값. 없는 날은 0 */
  data: readonly CalendarHeatmapDay[];
  /** 첫날 (`YYYY-MM-DD` 또는 Date). 기본: 끝날에서 52주 전 */
  start?: string | Date;
  /** 끝날. 기본: 오늘 */
  end?: string | Date;
  /**
   * 한 주의 첫 요일 — 0 일요일, 1 월요일
   * @default 0
   */
  weekStart?: 0 | 1;
  /**
   * 1~4단계의 하한값 4개(오름차순). 없으면 기간의 최댓값을 4등분한다
   */
  thresholds?: readonly [number, number, number, number];
  /** 단계 색 — 기본은 초록 잔디(success). neutral은 회색 @default 'success' */
  color?: CalendarHeatmapColor;
  /** 칸 크기 — sm 10px, md 12px @default 'md' */
  size?: CalendarHeatmapSize;
  /** 값 글자 @default 3 → "3건", 0 → "기록 없음" */
  formatValue?: (value: number) => string;
  /** 날짜 글자(말풍선·스크린리더) @default "2026년 3월 4일 수요일" */
  formatDate?: (date: Date) => string;
  /** 고른 날 (`YYYY-MM-DD`). onSelect가 있을 때 aria-selected로 표시 */
  selected?: string;
  /** 칸을 누르거나 Enter·Space — 있으면 칸이 고를 수 있는 칸이 된다 */
  onSelect?: (date: string, value: number) => void;
  /** 격자 이름 @default '활동 기록' */
  label?: string;
  /** 단계 범례(적음 ■■■■■ 많음) @default true */
  legend?: boolean;
  /** 범례 양 끝 글자 @default ['적음', '많음'] */
  legendLabels?: readonly [string, string];
  /** 범례 옆(왼쪽)에 둘 것 — 합계 문장 등 */
  footer?: React.ReactNode;
  /** 월 이름 12개 @default ['1월', …] */
  monthLabels?: readonly string[];
  /** 요일 이름 7개, 일요일부터 @default ['일', '월', …] */
  dayLabels?: readonly string[];
}

const DAY = 86_400_000;
const MONTHS = Array.from({ length: 12 }, (_, i) => `${i + 1}월`);
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const DAYS_LONG = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

const pad = (n: number) => String(n).padStart(2, '0');
/** 지역 날짜 → `YYYY-MM-DD` */
export const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const toDate = (value: string | Date) => {
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** 하루씩 — 서머타임이 있는 곳에서도 자정이 밀리지 않게 날짜로 더한다 */
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);
const defaultValue = (value: number) => (value > 0 ? `${value.toLocaleString('ko-KR')}건` : '기록 없음');
const defaultDate = (date: Date) => `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${DAYS_LONG[date.getDay()]}`;

/**
 * NEOWAVE CalendarHeatmap — `nw-calendar-heatmap`
 *
 * 날짜별 값을 주(열) × 요일(행) 칸으로 보여 주는 달력형 히트맵. 활동 기록·학습 연속·커밋·출석처럼
 * 하루 단위로 쌓이는 값에 쓴다. 칸은 값의 크기에 따라 0~4단계로 칠한다.
 *
 * `role="grid"` 한 탭 정지(로빙 포커스): ←→ 한 주, ↑↓ 하루, PageUp/PageDown 한 달, Home/End 처음·끝 날.
 * 칸에 올리거나 키보드로 옮기면 말풍선에 날짜와 값이 나온다. `onSelect`가 있으면 Enter·Space·누름으로 고른다.
 * 좁으면 격자가 자기 상자 안에서 가로로 스크롤하고 처음에는 끝(최근) 쪽을 보여 준다.
 *
 * Motion: 칸이 주 순서대로 작게 커지며 들어온다, 말풍선은 칸 사이를 미끄러진다.
 *
 * @example
 * ```tsx
 * <CalendarHeatmap data={days} start="2026-01-01" end="2026-12-31" onSelect={(date) => open(date)} />
 * ```
 */
export const CalendarHeatmap = forwardRef<HTMLDivElement, CalendarHeatmapProps>(
  (
    {
      data,
      start,
      end,
      weekStart = 0,
      thresholds,
      color = 'success',
      size = 'md',
      formatValue = defaultValue,
      formatDate = defaultDate,
      selected,
      onSelect,
      label = '활동 기록',
      legend = true,
      legendLabels = ['적음', '많음'],
      footer,
      monthLabels = MONTHS,
      dayLabels = DAYS,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const scroller = useRef<HTMLDivElement>(null);
    const last = useMemo(() => toDate(end ?? new Date()), [end]);
    const first = useMemo(() => (start ? toDate(start) : addDays(last, -364)), [start, last]);
    const firstKey = dateKey(first);
    const lastKey = dateKey(last);

    const values = useMemo(() => new Map(data.map((day) => [day.date, day.value])), [data]);
    const gridStart = addDays(first, -((first.getDay() - weekStart + 7) % 7));
    const weeks = Math.max(1, Math.ceil((daysBetween(gridStart, last) + 1) / 7));

    // 단계 — 경계를 주지 않으면 기간 최댓값을 4등분
    const max = useMemo(() => {
      let top = 0;
      for (let d = first; d <= last; d = addDays(d, 1)) top = Math.max(top, values.get(dateKey(d)) ?? 0);
      return top;
    }, [values, first, last]);
    const levelOf = (value: number) =>
      value <= 0 ? 0 : thresholds ? thresholds.filter((t) => value >= t).length : Math.min(4, Math.ceil((value / max) * 4));

    const [active, setActive] = useState<string | null>(null);
    const [hover, setHover] = useState<string | null>(null);
    const [keyboard, setKeyboard] = useState(false);
    const clamp = (date: Date) => (date < first ? first : date > last ? last : date);
    const focusKey = active && active >= firstKey && active <= lastKey ? active : selected && selected >= firstKey && selected <= lastKey ? selected : lastKey;

    // 처음에는 최근(끝) 쪽이 보이게
    const scrolledFor = useRef('');
    React.useLayoutEffect(() => {
      const box = scroller.current;
      if (!box || scrolledFor.current === lastKey) return;
      scrolledFor.current = lastKey;
      box.scrollLeft = box.scrollWidth;
    }, [lastKey]);

    const moveTo = (date: Date) => {
      const key = dateKey(clamp(date));
      setActive(key);
      const cell = scroller.current?.querySelector<HTMLElement>(`[data-date="${key}"]`);
      cell?.focus({ preventScroll: true });
      cell?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLElement>, date: Date) => {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      const step: Record<string, () => Date> = {
        ArrowRight: () => addDays(date, 7),
        ArrowLeft: () => addDays(date, -7),
        ArrowDown: () => addDays(date, 1),
        ArrowUp: () => addDays(date, -1),
        PageDown: () => new Date(date.getFullYear(), date.getMonth() + 1, date.getDate()),
        PageUp: () => new Date(date.getFullYear(), date.getMonth() - 1, date.getDate()),
        Home: () => first,
        End: () => last,
      };
      if (step[event.key]) {
        event.preventDefault();
        setKeyboard(true);
        moveTo(step[event.key]());
        return;
      }
      if ((event.key === 'Enter' || event.key === ' ') && onSelect) {
        event.preventDefault();
        onSelect(dateKey(date), values.get(dateKey(date)) ?? 0);
      }
    };

    // 말풍선 — 올린 칸, 없으면 키보드로 옮긴 칸
    const tipKey = hover ?? (keyboard ? focusKey : null);
    const tipDate = tipKey ? toDate(tipKey) : null;
    const tipCol = tipDate ? Math.floor(daysBetween(gridStart, tipDate) / 7) : 0;
    const tipRow = tipDate ? (tipDate.getDay() - weekStart + 7) % 7 : 0;

    // 월 이름 — 그 달 1일이 든 주에. 앞 달 이름과 두 주 안이면 앞 것을 뺀다
    const months: { col: number; text: string }[] = [];
    for (let w = 0; w < weeks; w += 1) {
      const top = addDays(gridStart, w * 7);
      const firstOfMonth = Array.from({ length: 7 }, (_, r) => addDays(top, r)).find((d) => d.getDate() === 1 && d >= first && d <= last);
      const marker = firstOfMonth ?? (w === 0 ? (first > top ? first : top) : null);
      if (!marker) continue;
      const prev = months[months.length - 1];
      if (prev && w - prev.col < 2) months.pop();
      months.push({ col: w, text: monthLabels[marker.getMonth()] });
    }

    const rows = Array.from({ length: 7 }, (_, r) => (r + weekStart) % 7);

    return (
      <div
        ref={ref}
        className={cx('nw-calendar-heatmap', SIZE[size], COLOR[color], className)}
        style={{ '--_weeks': weeks, ...style } as React.CSSProperties}
        {...props}
      >
        <div ref={scroller} className="nw-calendar-heatmap__scroll">
          <div
            key={`${firstKey}|${lastKey}`}
            role="grid"
            aria-label={label}
            aria-readonly={onSelect ? undefined : true}
            className="nw-calendar-heatmap__grid"
            onPointerLeave={() => setHover(null)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboard(false);
            }}
          >
            <div className="nw-calendar-heatmap__months" aria-hidden="true">
              {months.map((month) => (
                <span key={month.col} className="nw-calendar-heatmap__month" style={{ gridColumnStart: month.col + 2 }}>
                  {month.text}
                </span>
              ))}
            </div>
            {rows.map((weekday, r) => (
              <div key={weekday} role="row" className="nw-calendar-heatmap__row">
                <span role="rowheader" className="nw-calendar-heatmap__day">
                  <span aria-hidden={r % 2 === 0 || undefined}>{r % 2 === 1 ? dayLabels[weekday] : ''}</span>
                  {r % 2 === 0 && <span className="nw-sr-only">{dayLabels[weekday]}</span>}
                </span>
                {Array.from({ length: weeks }, (_, w) => {
                  const date = addDays(gridStart, w * 7 + r);
                  const key = dateKey(date);
                  if (date < first || date > last) return <span key={w} role="gridcell" className="nw-calendar-heatmap__cell" data-out="" />;
                  const value = values.get(key) ?? 0;
                  return (
                    <span
                      key={w}
                      role="gridcell"
                      tabIndex={key === focusKey ? 0 : -1}
                      className="nw-calendar-heatmap__cell"
                      data-date={key}
                      data-level={levelOf(value)}
                      aria-label={`${formatDate(date)}, ${formatValue(value)}`}
                      aria-selected={onSelect ? key === selected : undefined}
                      style={{ '--_w': w } as React.CSSProperties}
                      onPointerEnter={() => setHover(key)}
                      onPointerDown={() => setKeyboard(false)}
                      onFocus={(event) => {
                        setActive(key);
                        if (event.currentTarget.matches(':focus-visible')) setKeyboard(true);
                      }}
                      onClick={() => {
                        setActive(key);
                        onSelect?.(key, value);
                      }}
                      onKeyDown={(event) => onKeyDown(event, date)}
                    />
                  );
                })}
              </div>
            ))}
            {tipDate && (
              <span
                aria-hidden="true"
                className="nw-calendar-heatmap__tip"
                data-below={tipRow < 4 || undefined}
                data-align={tipCol < 3 ? 'start' : tipCol > weeks - 4 ? 'end' : undefined}
                style={{ '--_col': tipCol, '--_row': tipRow } as React.CSSProperties}
              >
                <strong>{formatValue(values.get(tipKey!) ?? 0)}</strong> {formatDate(tipDate)}
              </span>
            )}
          </div>
        </div>
        {(legend || footer) && (
          <div className="nw-calendar-heatmap__footer">
            {footer && <div className="nw-calendar-heatmap__summary">{footer}</div>}
            {legend && (
              <div className="nw-calendar-heatmap__legend" aria-hidden="true">
                <span>{legendLabels[0]}</span>
                {[0, 1, 2, 3, 4].map((level) => (
                  <span key={level} className="nw-calendar-heatmap__swatch" data-level={level} />
                ))}
                <span>{legendLabels[1]}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);

CalendarHeatmap.displayName = 'CalendarHeatmap';

export default CalendarHeatmap;
