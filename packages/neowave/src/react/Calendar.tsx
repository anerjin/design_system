import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { cx } from './utils';

export type CalendarMode = 'single' | 'range' | 'multiple';

/** 주의 첫날 — 0 일요일 · 1 월요일 */
export type CalendarWeekStart = 0 | 1;
export type CalendarSize = 'sm' | 'md';

/** 기간 — 시작만 고른 동안은 end가 null */
export interface CalendarRange {
  start: Date | null;
  end: Date | null;
}

const SIZE: Record<CalendarSize, string> = {
  sm: 'nw-calendar--sm',
  md: 'nw-calendar--md',
};

export interface CalendarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /**
   * 하루를 고르나(single), 시작–끝을 고르나(range), 여러 날을 하나씩 켜고 끄나(multiple — 근무 신청 · 수업 날짜)
   * @default 'single'
   */
  mode?: CalendarMode;
  /** single: 고른 날 (제어). 없으면 defaultValue로 비제어 */
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date) => void;
  /** range: 고른 기간 (제어). 없으면 defaultRange로 비제어 */
  range?: CalendarRange;
  defaultRange?: CalendarRange;
  /** range: 시작을 고를 때 `{ start, end: null }`, 끝을 고를 때 `{ start, end }` */
  onRangeChange?: (range: CalendarRange) => void;
  /** multiple: 고른 날들 (제어). 없으면 defaultValues로 비제어 */
  values?: Date[];
  defaultValues?: Date[];
  /** multiple: 날을 켜거나 끌 때 — 날짜순으로 정렬한 새 목록 */
  onValuesChange?: (dates: Date[]) => void;
  /** multiple: 고를 수 있는 날 수. 다 차면 고른 날만 끌 수 있다(남은 수는 화면이 알린다) */
  maxSelections?: number;
  /**
   * 주의 첫날 — 0 일요일, 1 월요일(업무 · 운동 기록). 요일 줄과 Home/End가 따른다
   * @default 0
   */
  weekStartsOn?: CalendarWeekStart;
  /** 보이는 (첫) 달 (제어) — 다른 화면이 달을 넘길 때 따라가게. 날짜는 무시하고 그 달로 본다 */
  month?: Date;
  /** 처음 보이는 달 (비제어) @default 고른 날 · 기간 시작 · 오늘 */
  defaultMonth?: Date;
  /** 이전·다음 달 버튼이나 키보드로 달이 바뀔 때 — 그 달의 1일 */
  onMonthChange?: (month: Date) => void;
  /**
   * 나란히 보이는 달 수
   * @default 1
   */
  months?: 1 | 2;
  minDate?: Date;
  maxDate?: Date;
  /** 고를 수 없는 날(예약된 날 등) — 줄이 그어지고 포커스는 지나간다 */
  isDateDisabled?: (date: Date) => boolean;
  /**
   * range: 시작에서 끝까지 최소 며칠 떨어져야 하나(숙박이면 최소 박 수)
   * @default 1
   */
  minRange?: number;
  /** range: 끝 날은 고를 수 없는 날이어도 된다 — 숙박의 체크아웃 날은 다음 손님의 체크인 날일 수 있다 */
  endOnDisabled?: boolean;
  /** 숫자 아래 작은 줄(가격, 일정 점 …). 스크린리더가 날짜 뒤에 읽는다 — 점만 그리면 nw-sr-only 글을 함께 준다 */
  renderDay?: (date: Date) => React.ReactNode;
  /** 고르기와 상관없이 칠해 두는 기간(지금 주 등) */
  highlight?: CalendarRange;
  /** range: 시작·끝 날 뒤에 읽는 말 @default { start: '시작일', end: '종료일' } */
  rangeLabels?: { start: string; end: string };
  /**
   * 크기 — sm은 옆 칸의 작은 달력. 날 칸 크기만 바꾸려면 조상에 CSS `--nw-calendar-cell`(기본 sm 2rem · md 2.5rem)
   * @default 'md'
   */
  size?: CalendarSize;
  /** @default 'ko' */
  locale?: 'ko' | 'en';
  /** @default '이전 달' */
  prevLabel?: string;
  /** @default '다음 달' */
  nextLabel?: string;
}

/* ---- 날짜 계산 ------------------------------------------------------------ */

const day0 = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth() + n, 1);
const monthKey = (date: Date) => date.getFullYear() * 12 + date.getMonth();
const sameDay = (a: Date | null | undefined, b: Date | null | undefined) => !!a && !!b && day0(a).getTime() === day0(b).getTime();
const dayDiff = (a: Date, b: Date) => Math.round((day0(b).getTime() - day0(a).getTime()) / 86400000);
const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const fromIso = (text: string) => {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const between = (date: Date, start: Date | null, end: Date | null) =>
  !!start && !!end && day0(date) > day0(start) && day0(date) < day0(end);

/** 주 안에서 몇 번째 칸인가(weekStart가 0번) */
const weekIndex = (date: Date, weekStart: CalendarWeekStart) => (date.getDay() - weekStart + 7) % 7;

/** 그 달의 주 — 칸마다 날짜(앞뒤 빈칸은 null) */
function weeksOf(month: Date, weekStart: CalendarWeekStart): (Date | null)[][] {
  const first = monthStart(month);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: weekIndex(first, weekStart) }, () => null);
  for (let d = 1; d <= days; d++) cells.push(new Date(first.getFullYear(), first.getMonth(), d));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/**
 * NEOWAVE Calendar — `nw-calendar`
 *
 * 펼쳐 둔 달력. 하루(single), 기간(range — 시작을 누르고 끝을 누른다, 끝을 고르는 동안 가리킨 날까지 미리 칠한다),
 * 여러 날(multiple — 누를 때마다 켜고 끈다, `maxSelections`)을 고른다. 주는 일요일 또는 월요일부터(`weekStartsOn`).
 * 두 달을 나란히(`months={2}`), 고를 수 없는 날(`isDateDisabled` — 기간이 그 날을 넘지 못한다), 숫자 아래 작은 줄(`renderDay`),
 * 칠해 두기만 하는 기간(`highlight`), 보이는 달 제어(`month`·`onMonthChange`).
 *
 * 키보드: 달력이 한 탭 정지(로빙). ←→ 하루, ↑↓ 한 주, Home/End 주의 처음·끝, PageUp/PageDown 한 달(Shift는 한 해),
 * Enter·Space 고르기. 보이는 달 밖으로 가면 달이 넘어간다. 그리드는 `role="grid"`, 고른 날은 `aria-selected`, 오늘은 `aria-current="date"`.
 *
 * Motion: 달이 바뀌면 그 쪽에서 미끄러져 들어오고(× --nw-motion), 고른 날은 튀어 오르며(--nw-spring-bounce),
 * 기간 띠는 흐려졌다 나타난다. reduced: 페이드만.
 *
 * @example
 * ```tsx
 * <Calendar mode="range" months={2} range={range} onRangeChange={setRange} isDateDisabled={isBooked} minDate={today} />
 * ```
 */
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
  (
    {
      mode = 'single',
      value,
      defaultValue = null,
      onChange,
      range,
      defaultRange,
      onRangeChange,
      values,
      defaultValues,
      onValuesChange,
      maxSelections,
      weekStartsOn = 0,
      month,
      defaultMonth,
      onMonthChange,
      months = 1,
      minDate,
      maxDate,
      isDateDisabled,
      minRange = 1,
      endOnDisabled = false,
      renderDay,
      highlight,
      rangeLabels = { start: '시작일', end: '종료일' },
      size = 'md',
      locale = 'ko',
      prevLabel = locale === 'ko' ? '이전 달' : 'Previous month',
      nextLabel = locale === 'ko' ? '다음 달' : 'Next month',
      className,
      ...props
    },
    ref,
  ) => {
    const baseId = useId();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRefs = (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    // 값 — 제어/비제어
    const [innerValue, setInnerValue] = useState<Date | null>(defaultValue);
    const selected = value !== undefined ? value : innerValue;
    const [innerRange, setInnerRange] = useState<CalendarRange>(defaultRange ?? { start: null, end: null });
    const picked = range ?? innerRange;
    const [innerValues, setInnerValues] = useState<Date[]>(defaultValues ?? []);
    const many = values ?? innerValues;

    // 보이는 달 — 제어/비제어
    const [innerMonth, setInnerMonth] = useState(() =>
      monthStart(defaultMonth ?? selected ?? picked.start ?? (values ?? defaultValues)?.[0] ?? new Date()),
    );
    const first = monthStart(month ?? innerMonth);
    const key = monthKey(first);
    // 달이 바뀐 방향(미끄러짐) — 제어로 바뀌어도 따라간다
    const [shown, setShown] = useState<{ key: number; dir?: 'next' | 'prev' }>({ key });
    if (shown.key !== key) setShown({ key, dir: key > shown.key ? 'next' : 'prev' });

    const visible = Array.from({ length: months }, (_, i) => addMonths(first, i));
    const lastVisible = visible[visible.length - 1];

    const [hover, setHover] = useState<Date | null>(null);
    const [focusDate, setFocusDate] = useState<Date | null>(null);
    const pendingFocus = useRef(false);

    const min = minDate ? day0(minDate) : null;
    const max = maxDate ? day0(maxDate) : null;
    const outOfBounds = (date: Date) => (!!min && day0(date) < min) || (!!max && day0(date) > max);
    const blocked = (date: Date) => outOfBounds(date) || !!isDateDisabled?.(date);

    // 끝을 고르는 중: 시작에서 그 날까지 막힌 날이 없고 최소 간격을 넘는가
    const choosingEnd = mode === 'range' && !!picked.start && !picked.end;
    const endAllowed = (date: Date) => {
      if (!picked.start || dayDiff(picked.start, date) < minRange) return false;
      if (outOfBounds(date) || (!endOnDisabled && blocked(date))) return false;
      for (let d = addDays(picked.start, 1); day0(d) < day0(date); d = addDays(d, 1)) if (blocked(d)) return false;
      return true;
    };
    // 막힌 날이라도 끝으로 고를 수 있으면(endOnDisabled) 누를 수 있게 둔다
    const unavailable = (date: Date) => blocked(date) && !(choosingEnd && endOnDisabled && endAllowed(date));

    const goMonth = (next: Date) => {
      const start = monthStart(next);
      if (monthKey(start) === key) return;
      if (month === undefined) setInnerMonth(start);
      onMonthChange?.(start);
    };
    const prevDisabled = !!min && monthKey(addMonths(first, -1)) < monthKey(min);
    const nextDisabled = !!max && monthKey(addMonths(lastVisible, 1)) > monthKey(max);

    const pick = (date: Date) => {
      if (mode === 'multiple') {
        if (blocked(date)) return;
        const on = many.some((d) => sameDay(d, date));
        if (!on && maxSelections !== undefined && many.length >= maxSelections) return;
        const next = on
          ? many.filter((d) => !sameDay(d, date))
          : [...many, date].sort((a, b) => day0(a).getTime() - day0(b).getTime());
        if (values === undefined) setInnerValues(next);
        onValuesChange?.(next);
        return;
      }
      if (mode === 'single') {
        if (blocked(date)) return;
        if (value === undefined) setInnerValue(date);
        onChange?.(date);
        return;
      }
      let next: CalendarRange;
      if (choosingEnd && day0(date) > day0(picked.start!) && endAllowed(date)) next = { start: picked.start, end: date };
      else if (blocked(date)) return;
      else next = { start: date, end: null };
      if (range === undefined) setInnerRange(next);
      setHover(null);
      onRangeChange?.(next);
    };

    // 미리 칠하는 끝(끝을 고르는 동안 가리킨 날)
    const previewEnd = choosingEnd && hover && day0(hover) > day0(picked.start!) && endAllowed(hover) ? hover : null;
    const bandEnd = picked.end ?? previewEnd;

    // 탭 정지가 될 날 — 포커스했던 날 · 고른 날 · 오늘 · 첫 달 1일 중 보이는 것
    const isVisible = (date: Date) => monthKey(date) >= key && monthKey(date) <= monthKey(lastVisible);
    const today = day0(new Date());
    const tabDate =
      [focusDate, ...(mode === 'multiple' ? many : [mode === 'single' ? selected : picked.start]), today].find(
        (d): d is Date => !!d && isVisible(d),
      ) ?? first;

    useEffect(() => {
      if (!pendingFocus.current || !focusDate) return;
      pendingFocus.current = false;
      rootRef.current?.querySelector<HTMLButtonElement>(`[data-date="${iso(focusDate)}"]`)?.focus();
    });

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      const from = (event.target as HTMLElement).dataset?.date;
      if (!from) return;
      const date = fromIso(from);
      let to: Date | null = null;
      switch (event.key) {
        case 'ArrowLeft': to = addDays(date, -1); break;
        case 'ArrowRight': to = addDays(date, 1); break;
        case 'ArrowUp': to = addDays(date, -7); break;
        case 'ArrowDown': to = addDays(date, 7); break;
        case 'Home': to = addDays(date, -weekIndex(date, weekStartsOn)); break;
        case 'End': to = addDays(date, 6 - weekIndex(date, weekStartsOn)); break;
        case 'PageUp':
        case 'PageDown': {
          const step = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
          const target = addMonths(date, step);
          const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
          to = new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), last));
          break;
        }
        default:
          return;
      }
      event.preventDefault();
      if (min && to < min) to = min;
      if (max && to > max) to = max;
      if (monthKey(to) < key) goMonth(to);
      else if (monthKey(to) > monthKey(lastVisible)) goMonth(addMonths(to, -(months - 1)));
      setFocusDate(to);
      if (choosingEnd) setHover(to);
      pendingFocus.current = true;
    };

    const fmt = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    const titleFmt = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long' });
    const weekdayFmt = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { weekday: 'long' });
    const weekdayShort = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { weekday: 'narrow' });
    const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + weekStartsOn + i)); // 2023-01-01은 일요일

    const rangeStart = mode === 'range' ? picked.start : selected;
    const rangeEnd = mode === 'range' ? bandEnd : null;

    return (
      <div
        ref={setRefs}
        className={cx('nw-calendar', SIZE[size], className)}
        data-months={months}
        onKeyDown={onKeyDown}
        onPointerLeave={() => setHover(null)}
        {...props}
      >
        {visible.map((m, index) => {
          const titleId = `${baseId}-title-${index}`;
          return (
            <div key={index} className="nw-calendar__month">
              <div className="nw-calendar__head">
                {index === 0 ? (
                  <Button variant="ghost" size={size === 'sm' ? 'xs' : 'sm'} shape="circle" aria-label={prevLabel} disabled={prevDisabled} onClick={() => goMonth(addMonths(first, -1))}>
                    <Icon name="chevron-left" size="1em" />
                  </Button>
                ) : (
                  <span />
                )}
                <span id={titleId} className="nw-calendar__title" aria-live="polite" key={monthKey(m)} data-slide={shown.dir}>
                  {titleFmt.format(m)}
                </span>
                {index === visible.length - 1 ? (
                  <Button variant="ghost" size={size === 'sm' ? 'xs' : 'sm'} shape="circle" aria-label={nextLabel} disabled={nextDisabled} onClick={() => goMonth(addMonths(first, 1))}>
                    <Icon name="chevron-right" size="1em" />
                  </Button>
                ) : (
                  <span />
                )}
              </div>
              <div role="grid" aria-labelledby={titleId} aria-multiselectable={mode === 'multiple' || undefined} className="nw-calendar__grid" key={monthKey(m)} data-slide={shown.dir}>
                <div role="row" className="nw-calendar__row nw-calendar__weekdays">
                  {weekdays.map((w) => (
                    <span key={w.getDay()} role="columnheader" className="nw-calendar__weekday" aria-label={weekdayFmt.format(w)}>
                      <span aria-hidden="true">{weekdayShort.format(w)}</span>
                    </span>
                  ))}
                </div>
                {weeksOf(m, weekStartsOn).map((week, row) => (
                  <div key={row} role="row" className="nw-calendar__row">
                    {week.map((date, col) => {
                      if (!date) return <span key={col} role="gridcell" className="nw-calendar__cell" />;
                      const isStart = mode !== 'multiple' && sameDay(date, rangeStart);
                      const isEnd = sameDay(date, rangeEnd);
                      const inBand = mode === 'range' && between(date, rangeStart, rangeEnd);
                      const isPicked = mode === 'multiple' && many.some((d) => sameDay(d, date));
                      const isSelected =
                        mode === 'multiple' ? isPicked : mode === 'range' ? isStart || (!!picked.end && (isEnd || inBand)) : isStart;
                      const off = unavailable(date);
                      const lit = !!highlight?.start && !!highlight.end && day0(date) >= day0(highlight.start) && day0(date) <= day0(highlight.end);
                      const extra = renderDay?.(date);
                      return (
                        <span
                          key={col}
                          role="gridcell"
                          className="nw-calendar__cell"
                          aria-selected={isSelected}
                          data-range={mode === 'range' && rangeEnd && !sameDay(rangeStart, rangeEnd) ? (isStart ? 'start' : isEnd ? 'end' : inBand ? 'middle' : undefined) : undefined}
                          data-preview={previewEnd && (inBand || isEnd) ? '' : undefined}
                          data-highlight={lit ? (sameDay(date, highlight!.start) ? 'start' : sameDay(date, highlight!.end) ? 'end' : 'middle') : undefined}
                        >
                          <button
                            type="button"
                            className="nw-calendar__day"
                            data-date={iso(date)}
                            data-picked={isPicked || isStart || (isEnd && !!rangeEnd) ? '' : undefined}
                            tabIndex={sameDay(date, tabDate) ? 0 : -1}
                            aria-disabled={off || undefined}
                            data-blocked={off && !outOfBounds(date) ? '' : undefined}
                            aria-current={sameDay(date, today) ? 'date' : undefined}
                            onClick={() => {
                              setFocusDate(date);
                              pick(date);
                            }}
                            onPointerEnter={() => choosingEnd && setHover(date)}
                            onFocus={() => choosingEnd && setHover(date)}
                          >
                            <span className="nw-sr-only">
                              {fmt.format(date)}
                              {mode === 'range' && isStart && `, ${rangeLabels.start}`}
                              {mode === 'range' && isEnd && picked.end && `, ${rangeLabels.end}`}
                            </span>
                            <span className="nw-calendar__num" aria-hidden="true">
                              {date.getDate()}
                            </span>
                            {/* renderDay가 있으면 모든 날에 줄 자리를 둔다 — 줄 높이가 고르게 */}
                            {renderDay &&
                              (extra != null && extra !== false ? (
                                <span className="nw-calendar__extra">{extra}</span>
                              ) : (
                                <span className="nw-calendar__extra" aria-hidden="true">
                                  {' '}
                                </span>
                              ))}
                          </button>
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  },
);

Calendar.displayName = 'Calendar';

export default Calendar;
