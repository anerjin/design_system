/**
 * 캘린더(NW-L-CALENDAR) — 달 보기와 시간 격자(주 · 일). owner: 54
 *
 * 달: role=grid, 칸 하나가 탭 정지(←→ 하루 · ↑↓ 한 주 · Home/End 주의 처음·끝 · PageUp/Down 한 달 · Enter 그날 보기).
 *     빈 곳을 누르거나 여러 칸을 끌면 하루 종일 일정 초안, 일정 칩을 끌면 다른 날로 옮긴다.
 * 시간 격자: 빈 시간을 누르면 1시간, 끌면 그 범위가 초안. 일정을 끌어 옮기고(다른 날 칸으로도) 아래 손잡이로 늘린다.
 *     15분 단위. 겹치는 일정은 나란히(shared/lanes).
 * 일정(공통): Enter 자세히 · ↑↓ 15분(Shift 1시간) · ←→ 하루 · Alt+↑↓ 길이 · Delete 삭제. 달에서는 ↑↓가 한 주.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Icon, Status } from '@neowave/core';
import { layoutLanes } from '../shared/lanes';
import { useElementSize } from '../shared/size';
import {
  MINUTES,
  SNAP,
  SOURCES,
  WEEKDAY_NAMES,
  addDays,
  clampMinutes,
  dayDiff,
  dayLong,
  hourLabel,
  parseKey,
  snap,
  spanLabel,
  timeLabel,
  sourceDot,
  weekdayName,
  type CalendarView,
  type Occurrence,
  type Placement,
} from './calendar-app-model';

export interface Draft {
  date: string;
  allDay: boolean;
  days: number;
  start: number;
  end: number;
  /** select: 끄는 중 · edit: 빠른 만들기 칸이 열림 */
  phase: 'select' | 'edit';
}

export interface CalendarViewProps {
  /** 머리 제목 id — 달 격자의 이름 */
  titleId: string;
  /** 기간을 옮긴 쪽(-1 이전 · 1 다음 · 0 보기 바꿈) — 들어오는 날들이 그쪽에서 민다 */
  dir: number;
  view: CalendarView;
  days: string[];
  anchor: string;
  today: string;
  /** 지금 시각(분) — 오늘 칸의 현재 시각 선 */
  nowMinutes: number;
  byDay: Map<string, Occurrence[]>;
  loading: boolean;
  draft: Draft | null;
  /** 방금 만들거나 옮긴 일정 id — 한 번 튄다 */
  fresh: string | null;
  onOpenDay: (day: string) => void;
  onDraft: (draft: Draft) => void;
  onPeek: (occ: Occurrence, element: HTMLElement) => void;
  onPlace: (occ: Occurrence, to: Placement) => void;
  onDelete: (occ: Occurrence) => void;
  onMonthKey: (event: KeyboardEvent<HTMLElement>, day: string) => void;
}

const sourceOf = (occ: Occurrence) => SOURCES.find((s) => s.id === occ.event.source)!;
const readOnly = (occ: Occurrence) => occ.event.source === 'holiday';

function eventLabel(occ: Occurrence) {
  const { event } = occ;
  const parts = [event.title || '(제목 없음)', dayLong(occ.date), spanLabel(event, occ.origin), sourceOf(occ).name];
  if (event.repeat !== 'none') parts.push('반복 일정');
  if (event.place) parts.push(event.place);
  return parts.join(', ');
}

/** 일정 위에서 누른 키 — 옮기기 · 늘리기 · 지우기 */
function onEventKey(event: KeyboardEvent<HTMLElement>, occ: Occurrence, month: boolean, props: CalendarViewProps) {
  if (readOnly(occ) || event.ctrlKey || event.metaKey) return;
  const { event: ev } = occ;
  const key = event.key;
  if (key === 'Delete' || key === 'Backspace') {
    event.preventDefault();
    event.stopPropagation();
    props.onDelete(occ);
    return;
  }
  let to: Placement | null = null;
  const vertical = key === 'ArrowUp' || key === 'ArrowDown';
  if (vertical && !month && !ev.allDay) {
    const step = (event.shiftKey ? 60 : SNAP) * (key === 'ArrowUp' ? -1 : 1);
    if (event.altKey) {
      const end = clampMinutes(ev.end + step);
      if (end - ev.start >= SNAP) to = { date: occ.origin, start: ev.start, end };
    } else {
      const length = ev.end - ev.start;
      const start = Math.max(0, Math.min(MINUTES - length, ev.start + step));
      to = { date: occ.origin, start, end: start + length };
    }
  } else if (key === 'ArrowLeft' || key === 'ArrowRight' || (vertical && month)) {
    const shift = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : key === 'ArrowUp' ? -7 : 7;
    to = { date: addDays(occ.origin, shift), start: ev.start, end: ev.end };
  }
  if (!to) return;
  event.preventDefault();
  event.stopPropagation();
  if (to.date === occ.origin && to.start === ev.start && to.end === ev.end) return;
  props.onPlace(occ, to);
}

/** 끈 뒤 따라오는 click을 한 번 무시 */
function useSuppressClick() {
  const flag = useRef(false);
  return {
    arm: () => {
      flag.current = true;
      window.setTimeout(() => (flag.current = false), 0);
    },
    blocked: () => flag.current,
  };
}

function capture(element: Element, pointerId: number) {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // 합성 이벤트 등 활성 포인터가 없을 때 — 끌기는 그래도 된다
  }
}

/** 포인터를 누른 뒤 움직임 · 뗌을 듣는다. 4px 넘게 움직여야 끌기로 친다 */
function track(
  down: ReactPointerEvent<HTMLElement>,
  handlers: { move: (event: PointerEvent, started: boolean) => void; end: (started: boolean, cancelled: boolean) => void },
) {
  const element = down.currentTarget;
  const x0 = down.clientX;
  const y0 = down.clientY;
  let started = false;
  capture(element, down.pointerId);
  const move = (event: PointerEvent) => {
    if (!started && Math.hypot(event.clientX - x0, event.clientY - y0) < 4) return;
    started = true;
    handlers.move(event, started);
  };
  const finish = (cancelled: boolean) => () => {
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
    handlers.end(started, cancelled);
  };
  const up = finish(false);
  const cancel = finish(true);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
}

/* ==== 달 ============================================================================ */

export function MonthView(props: CalendarViewProps) {
  const { days, anchor, today, byDay, loading, draft, fresh } = props;
  const grid = useRef<HTMLDivElement>(null);
  const { height } = useElementSize(grid, { width: 1000, height: 720 });
  const [drop, setDrop] = useState<{ key: string; date: string } | null>(null);
  const click = useSuppressClick();
  const month = anchor.slice(0, 7);
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  // 칸 높이에 들어가는 칩 수 — 날짜 줄 28px, 칩 22px
  const rowHeight = (height - 32) / 6;
  const fit = Math.max(1, Math.floor((rowHeight - 30) / 22));
  const selected = (day: string) => !!draft && draft.allDay && day >= draft.date && day <= addDays(draft.date, draft.days - 1);

  const cellAt = (event: PointerEvent) =>
    document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('.calendar-app-cell')?.dataset.date;

  const startCreate = (down: ReactPointerEvent<HTMLElement>, day: string) => {
    if (down.button !== 0 || (down.target as Element).closest('button')) return;
    down.preventDefault();
    let current: Draft = { date: day, allDay: true, days: 1, start: 9 * 60, end: 10 * 60, phase: 'select' };
    props.onDraft(current);
    track(down, {
      move: (event) => {
        const over = cellAt(event);
        if (!over) return;
        const [a, b] = over < day ? [over, day] : [day, over];
        current = { ...current, date: a, days: dayDiff(a, b) + 1 };
        props.onDraft(current);
      },
      end: (_started, cancelled) => props.onDraft({ ...current, phase: cancelled ? 'select' : 'edit' }),
    });
  };

  const startMove = (down: ReactPointerEvent<HTMLElement>, occ: Occurrence) => {
    if (down.button !== 0 || readOnly(occ)) return;
    down.stopPropagation();
    let target: string | null = null;
    track(down, {
      move: (event) => {
        target = cellAt(event) ?? target;
        if (target) setDrop({ key: occ.key, date: target });
      },
      end: (started, cancelled) => {
        setDrop(null);
        if (!started) return;
        click.arm();
        if (cancelled || !target || target === occ.date) return;
        props.onPlace(occ, { date: addDays(occ.origin, dayDiff(occ.date, target)), start: occ.event.start, end: occ.event.end });
      },
    });
  };

  return (
    <div
      ref={grid}
      role="grid"
      aria-labelledby={props.titleId}
      className="calendar-app-month calendar-app-slide"
      data-dir={props.dir}
      data-loading={loading || undefined}
    >
      <div role="row" className="calendar-app-month-head">
        {WEEKDAY_NAMES.map((name) => (
          <div key={name} role="columnheader" className="calendar-app-month-weekday">
            {name}
          </div>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={week[0]} role="row" className="calendar-app-month-row">
          {week.map((day) => {
            const list = loading ? [] : (byDay.get(day) ?? []);
            const shown = list.length > fit ? list.slice(0, fit - 1) : list;
            const more = list.length - shown.length;
            const active = day === anchor;
            return (
              <div
                key={day}
                role="gridcell"
                className="calendar-app-cell"
                data-date={day}
                data-outside={day.slice(0, 7) !== month || undefined}
                data-today={day === today || undefined}
                data-weekend={[0, 6].includes(parseKey(day).getDay()) || undefined}
                data-selected={selected(day) || undefined}
                data-drop={drop?.date === day || undefined}
                aria-selected={active}
                aria-label={`${dayLong(day)}${day === today ? ', 오늘' : ''}, 일정 ${list.length}개`}
                tabIndex={active ? 0 : -1}
                onPointerDown={(event) => startCreate(event, day)}
                onKeyDown={(event) => {
                  if (event.target === event.currentTarget) props.onMonthKey(event, day);
                }}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  className="calendar-app-daynum"
                  aria-label={`${dayLong(day)} 보기`}
                  onClick={() => props.onOpenDay(day)}
                >
                  {parseKey(day).getDate()}
                </button>
                <div className="calendar-app-chips">
                  {shown.map((occ, index) => (
                    <button
                      key={occ.key}
                      type="button"
                      className="calendar-app-chip"
                      data-occ={occ.key}
                      data-cat={sourceOf(occ).category}
                      data-all-day={occ.event.allDay || undefined}
                      data-cont-start={!occ.first || undefined}
                      data-cont-end={!occ.last || undefined}
                      data-fresh={fresh === occ.event.id || undefined}
                      data-dragging={drop?.key === occ.key || undefined}
                      style={{ '--i': index } as CSSProperties}
                      tabIndex={active ? 0 : -1}
                      aria-label={eventLabel(occ)}
                      onPointerDown={(event) => startMove(event, occ)}
                      onClick={(event) => !click.blocked() && props.onPeek(occ, event.currentTarget)}
                      onKeyDown={(event) => onEventKey(event, occ, true, props)}
                    >
                      {!occ.event.allDay && <Status size="sm" {...sourceDot(sourceOf(occ).category)} aria-hidden="true" />}
                      {!occ.event.allDay && <span className="calendar-app-chip-time">{timeLabel(occ.event.start).replace(':00', '')}</span>}
                      <span className="calendar-app-chip-title">{occ.event.title || '(제목 없음)'}</span>
                    </button>
                  ))}
                  {more > 0 && (
                    <button type="button" tabIndex={active ? 0 : -1} className="calendar-app-more" onClick={() => props.onOpenDay(day)}>
                      {more}개 더
                    </button>
                  )}
                  {draft?.phase && selected(day) && day === draft.date && (
                    <span className="calendar-app-chip calendar-app-draft-chip" data-draft="" aria-hidden="true">
                      (제목 없음)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ==== 시간 격자(주 · 일) ============================================================== */

const HOURS = Array.from({ length: 24 }, (_, h) => h);

export function TimeGridView(props: CalendarViewProps) {
  const { view, days, today, byDay, loading, draft, fresh, nowMinutes } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<({ key: string } & Placement) | null>(null);
  const click = useSuppressClick();

  // 처음 · 보기를 바꿀 때 오전 7시 반쯤으로
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const hour = element.scrollHeight / 24;
    element.scrollTop = hour * 7.5;
  }, [view]);

  const minuteAt = (column: HTMLElement, clientY: number) => {
    const box = column.getBoundingClientRect();
    return clampMinutes(Math.floor((((clientY - box.top) / box.height) * MINUTES) / SNAP) * SNAP);
  };

  const startCreate = (down: ReactPointerEvent<HTMLElement>, day: string) => {
    if (down.button !== 0 || (down.target as Element).closest('.calendar-app-event')) return;
    down.preventDefault();
    const column = down.currentTarget;
    const from = Math.min(minuteAt(column, down.clientY), MINUTES - SNAP);
    let current: Draft = { date: day, allDay: false, days: 1, start: from, end: Math.min(MINUTES, from + 60), phase: 'select' };
    props.onDraft(current);
    track(down, {
      move: (event) => {
        const at = minuteAt(column, event.clientY);
        current = { ...current, start: Math.min(from, at), end: Math.min(MINUTES, Math.max(from, at) + SNAP) };
        props.onDraft(current);
      },
      end: (_started, cancelled) => props.onDraft({ ...current, phase: cancelled ? 'select' : 'edit' }),
    });
  };

  const startDrag = (down: ReactPointerEvent<HTMLElement>, occ: Occurrence, mode: 'move' | 'resize') => {
    if (down.button !== 0 || readOnly(occ)) return;
    down.stopPropagation();
    const ev = occ.event;
    const column = down.currentTarget.closest<HTMLElement>('.calendar-app-col');
    if (!column) return;
    const perMinute = column.getBoundingClientRect().height / MINUTES;
    const y0 = down.clientY;
    const length = ev.end - ev.start;
    let latest: Placement | null = null;
    track(down, {
      move: (event) => {
        const delta = snap((event.clientY - y0) / perMinute);
        if (mode === 'resize') {
          latest = { date: occ.origin, start: ev.start, end: clampMinutes(Math.max(ev.start + SNAP, ev.end + delta)) };
        } else {
          const over = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('.calendar-app-col')?.dataset.date;
          const start = Math.max(0, Math.min(MINUTES - length, ev.start + delta));
          latest = { date: over ?? latest?.date ?? occ.origin, start, end: start + length };
        }
        setDrag({ key: occ.key, ...latest });
      },
      end: (started, cancelled) => {
        setDrag(null);
        if (!started) return;
        click.arm();
        if (cancelled || !latest) return;
        if (latest.date === occ.origin && latest.start === ev.start && latest.end === ev.end) return;
        props.onPlace(occ, latest);
      },
    });
  };

  const allDayClick = (event: ReactPointerEvent<HTMLElement>, day: string) => {
    if (event.button !== 0 || (event.target as Element).closest('button')) return;
    props.onDraft({ date: day, allDay: true, days: 1, start: 9 * 60, end: 10 * 60, phase: 'edit' });
  };

  const draggedOcc = drag ? days.flatMap((day) => byDay.get(day) ?? []).find((occ) => occ.key === drag.key) : undefined;

  return (
    <div className="calendar-app-time" data-view={view} style={{ '--_days': days.length } as CSSProperties}>
      <div className="calendar-app-time-head">
        <div className="calendar-app-corner" aria-hidden="true">
          GMT+9
        </div>
        <div key={days[0]} className="calendar-app-days calendar-app-slide" data-dir={props.dir}>
          {days.map((day) =>
            view === 'week' ? (
              <button
                key={day}
                type="button"
                className="calendar-app-dayhead"
                data-today={day === today || undefined}
                aria-current={day === today ? 'date' : undefined}
                aria-label={`${dayLong(day)} 보기`}
                onClick={() => props.onOpenDay(day)}
              >
                <span className="calendar-app-dayhead-weekday">{weekdayName(day)}</span>
                <span className="calendar-app-dayhead-date">{parseKey(day).getDate()}</span>
              </button>
            ) : (
              <div key={day} className="calendar-app-dayhead" data-today={day === today || undefined}>
                <span className="calendar-app-dayhead-weekday">{weekdayName(day)}</span>
                <span className="calendar-app-dayhead-date">{parseKey(day).getDate()}</span>
              </div>
            ),
          )}
        </div>
        <div className="calendar-app-corner calendar-app-allday-label">하루 종일</div>
        <div key={`${days[0]}-all`} className="calendar-app-days calendar-app-slide" data-dir={props.dir}>
          {days.map((day) => {
            const list = loading ? [] : (byDay.get(day) ?? []).filter((occ) => occ.event.allDay);
            return (
              <div key={day} className="calendar-app-allday" data-date={day} onPointerDown={(event) => allDayClick(event, day)}>
                {list.map((occ, index) => (
                  <button
                    key={occ.key}
                    type="button"
                    className="calendar-app-chip"
                    data-occ={occ.key}
                    data-all-day=""
                    data-cat={sourceOf(occ).category}
                    data-cont-start={!occ.first || undefined}
                    data-cont-end={!occ.last || undefined}
                    data-fresh={fresh === occ.event.id || undefined}
                    style={{ '--i': index } as CSSProperties}
                    aria-label={eventLabel(occ)}
                    onClick={(event) => props.onPeek(occ, event.currentTarget)}
                    onKeyDown={(event) => onEventKey(event, occ, false, props)}
                  >
                    <span className="calendar-app-chip-title">{occ.event.title || '(제목 없음)'}</span>
                  </button>
                ))}
                {draft?.allDay && draft.date === day && (
                  <span className="calendar-app-chip calendar-app-draft-chip" data-draft="" aria-hidden="true">
                    (제목 없음)
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div ref={scroller} className="calendar-app-scroller">
        <div className="calendar-app-body">
          <div className="calendar-app-gutter" aria-hidden="true">
            {HOURS.map((hour) => (
              <span key={hour} className="calendar-app-hour" style={{ '--_h': hour } as CSSProperties}>
                {hour ? hourLabel(hour) : ''}
              </span>
            ))}
          </div>
          <div key={days[0]} className="calendar-app-cols calendar-app-slide" data-dir={props.dir}>
            {days.map((day) => {
              const timed = loading ? [] : (byDay.get(day) ?? []).filter((occ) => !occ.event.allDay);
              const lanes = layoutLanes(timed.map((occ) => ({ id: occ.key, start: occ.event.start, end: occ.event.end })));
              return (
                <div
                  key={day}
                  className="calendar-app-col"
                  data-date={day}
                  data-today={day === today || undefined}
                  role="group"
                  aria-label={`${dayLong(day)}, 시간 일정 ${timed.length}개`}
                  onPointerDown={(event) => startCreate(event, day)}
                >
                  {timed.map((occ, index) => {
                    const { event } = occ;
                    const place = lanes.get(occ.key)!;
                    const length = event.end - event.start;
                    return (
                      <button
                        key={occ.key}
                        type="button"
                        className="calendar-app-event"
                        data-occ={occ.key}
                        data-cat={sourceOf(occ).category}
                        data-short={length < 45 || undefined}
                        data-fresh={fresh === event.id || undefined}
                        data-dragging={drag?.key === occ.key || undefined}
                        data-readonly={readOnly(occ) || undefined}
                        style={
                          {
                            '--_start': event.start,
                            '--_len': length,
                            '--_lane': place.lane,
                            '--_lanes': place.lanes,
                            '--i': index,
                          } as CSSProperties
                        }
                        aria-label={eventLabel(occ)}
                        onPointerDown={(down) => startDrag(down, occ, 'move')}
                        onClick={(click_) => !click.blocked() && props.onPeek(occ, click_.currentTarget)}
                        onKeyDown={(key) => onEventKey(key, occ, false, props)}
                      >
                        <span className="calendar-app-event-title">
                          {event.repeat !== 'none' && <Icon name="repeat" size={11} className="calendar-app-event-repeat" />}
                          {event.title || '(제목 없음)'}
                        </span>
                        <span className="calendar-app-event-time">{spanLabel(event)}</span>
                        {!readOnly(occ) && (
                          <span
                            className="calendar-app-resize"
                            aria-hidden="true"
                            onPointerDown={(down) => startDrag(down, occ, 'resize')}
                          />
                        )}
                      </button>
                    );
                  })}
                  {drag && draggedOcc && drag.date === day && (
                    <div
                      className="calendar-app-event calendar-app-ghost"
                      data-cat={sourceOf(draggedOcc).category}
                      aria-hidden="true"
                      style={{ '--_start': drag.start, '--_len': drag.end - drag.start, '--_lane': 0, '--_lanes': 1 } as CSSProperties}
                    >
                      <span className="calendar-app-event-title">{draggedOcc.event.title || '(제목 없음)'}</span>
                      <span className="calendar-app-event-time">
                        {spanLabel({ ...draggedOcc.event, start: drag.start, end: drag.end })}
                      </span>
                    </div>
                  )}
                  {draft && !draft.allDay && draft.date === day && (
                    <div
                      className="calendar-app-event calendar-app-draft"
                      data-draft=""
                      aria-hidden="true"
                      style={{ '--_start': draft.start, '--_len': draft.end - draft.start, '--_lane': 0, '--_lanes': 1 } as CSSProperties}
                    >
                      <span className="calendar-app-event-title">(제목 없음)</span>
                      <span className="calendar-app-event-time">{spanLabel(draft)}</span>
                    </div>
                  )}
                  {day === today && (
                    <span className="calendar-app-now" aria-hidden="true" style={{ '--_m': nowMinutes } as CSSProperties} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
