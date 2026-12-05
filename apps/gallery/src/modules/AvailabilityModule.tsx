import './availability.css';
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Badge, Button, EmptyState, FieldsetHint, Icon, Select } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { hourLabel, minuteLabel, minuteSpan } from '../shared/time';

/* 요일 × 30분 칸. 칸 번호 = 요일(월 0 … 일 6) × 48 + 30분 줄. 저장은 늘 '내 시간대' 기준이고, 보는 시간대가 다르면 밀어서 그린다. */
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const ROWS = 48;
const WEEK = DAYS.length * ROWS;
const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface AvailabilityZone {
  id: string;
  label: string;
  /** UTC와의 차(시간) — 서머타임은 무시한다 */
  offset: number;
}

export const AVAILABILITY_ZONES: AvailabilityZone[] = [
  { id: 'seoul', label: '서울', offset: 9 },
  { id: 'singapore', label: '싱가포르', offset: 8 },
  { id: 'berlin', label: '베를린', offset: 1 },
  { id: 'london', label: '런던', offset: 0 },
  { id: 'new-york', label: '뉴욕', offset: -5 },
  { id: 'san-francisco', label: '샌프란시스코', offset: -8 },
];
const gmt = (offset: number) => `GMT${offset >= 0 ? '+' : '−'}${Math.abs(offset)}`;
const zoneOf = (id: string) => AVAILABILITY_ZONES.find((zone) => zone.id === id) ?? AVAILABILITY_ZONES[0];

export interface AvailabilityModuleProps {
  /** 처음 고른 칸(내 시간대 기준 칸 번호). 기본: 평일 오전 10–12시 · 오후 2–5시 */
  initialSlots?: number[];
  /** 내 시간대(저장 기준) @default 'seoul' */
  homeZone?: string;
  /** 저장했을 때 — 내 시간대 기준 칸 번호(오름차순) */
  onSave?: (slots: number[]) => void;
}

const range = (day: number, from: number, to: number) => Array.from({ length: (to - from) * 2 }, (_, i) => day * ROWS + from * 2 + i);
const DEMO = [0, 1, 2, 3, 4].flatMap((day) => [...range(day, 10, 12), ...(day === 2 ? [] : range(day, 14, 17))]);

/* ---- 요약 — 요일마다 이어진 칸을 묶고, 같은 시간인 요일끼리 모은다 ---------------------------- */

export interface AvailabilityLine {
  days: string;
  ranges: string;
}

/** 이어진 요일은 "월–금", 떨어지면 "월·수·금" */
function dayGroup(days: number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < days.length; ) {
    let j = i;
    while (j + 1 < days.length && days[j + 1] === days[j] + 1) j++;
    parts.push(j - i >= 2 ? `${DAYS[days[i]]}–${DAYS[days[j]]}` : days.slice(i, j + 1).map((d) => DAYS[d]).join('·'));
    i = j + 1;
  }
  return parts.join('·');
}

/** 보이는 칸(보는 시간대) → 요약 줄 */
export function summarize(has: (cell: number) => boolean): AvailabilityLine[] {
  const byKey = new Map<string, number[]>();
  for (let day = 0; day < DAYS.length; day++) {
    const runs: string[] = [];
    for (let row = 0; row < ROWS; ) {
      if (!has(day * ROWS + row)) {
        row++;
        continue;
      }
      let end = row;
      while (end < ROWS && has(day * ROWS + end)) end++;
      runs.push(minuteSpan(row * 30, end * 30));
      row = end;
    }
    if (!runs.length) continue;
    const key = runs.join(', ');
    byKey.set(key, [...(byKey.get(key) ?? []), day]);
  }
  return [...byKey].map(([ranges, days]) => ({ days: dayGroup(days), ranges })).sort((a, b) => DAYS.indexOf(a.days[0]) - DAYS.indexOf(b.days[0]));
}

interface Cell {
  day: number;
  row: number;
}
interface Drag {
  anchor: Cell;
  current: Cell;
  /** 칠하면 true, 지우면 false — 누른 칸의 반대 */
  on: boolean;
  pointerId: number;
}

const cellName = ({ day, row }: Cell) => `${DAYS[day]} ${minuteSpan(row * 30, row * 30 + 30)}`;
const inRect = (drag: Drag, day: number, row: number) =>
  day >= Math.min(drag.anchor.day, drag.current.day) &&
  day <= Math.max(drag.anchor.day, drag.current.day) &&
  row >= Math.min(drag.anchor.row, drag.current.row) &&
  row <= Math.max(drag.anchor.row, drag.current.row);

/**
 * NW-M-AVAILABILITY — 가능한 시간.
 * 요일 × 30분 칸을 끌어서 칠하거나 지운다(누른 칸의 반대로 사각형 전체). 키보드: 화살표 이동, Space 바꾸기,
 * Shift+화살표 같은 값으로 이어 칠하기, Home/End 줄 끝, PageUp/Down 2시간, Ctrl+Z 되돌리기.
 * 아래에 "매주 월–금 오전 10:00 – 12:00" 같은 반복 요약. 보는 시간대를 바꾸면 같은 칸이 그 시간대로 밀려 보인다.
 */
export function AvailabilityModule({ initialSlots = DEMO, homeZone = 'seoul', onSave }: AvailabilityModuleProps) {
  const id = useId();
  const [slots, setSlots] = useState(() => new Set(initialSlots));
  const [saved, setSaved] = useState(() => new Set(initialSlots));
  const [history, setHistory] = useState<Set<number>[]>([]);
  const [view, setView] = useState(homeZone);
  const [focus, setFocus] = useState<Cell>({ day: 0, row: 18 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const scroller = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  const home = zoneOf(homeZone);
  const shown = zoneOf(view);
  const shift = (shown.offset - home.offset) * 2;
  const toBase = (cell: number) => mod(cell - shift, WEEK);
  const has = (cell: number) => slots.has(toBase(cell));
  const dirty = slots.size !== saved.size || [...slots].some((cell) => !saved.has(cell));
  const lines = summarize(has);

  // 처음에는 오전 8시가 맨 위
  useLayoutEffect(() => {
    const el = scroller.current;
    const row = body.current?.querySelector<HTMLElement>('[data-row="16"]');
    // 줄의 offsetTop은 body(position: relative) 기준 — 머리줄(sticky) 아래에 8시가 온다
    if (el && row) el.scrollTop = row.offsetTop - 8;
  }, []);

  // 포커스 칸이 보이게
  useEffect(() => {
    if (!grid.current?.contains(document.activeElement)) return;
    grid.current.querySelector<HTMLElement>(`[data-cell="${focus.day}-${focus.row}"]`)?.focus({ preventScroll: false });
  }, [focus]);

  /** 칸들을 on/off로 — 되돌리기 기록을 남긴다 */
  const apply = (cells: number[], on: boolean) => {
    const next = new Set(slots);
    for (const cell of cells) {
      if (on) next.add(toBase(cell));
      else next.delete(toBase(cell));
    }
    if (next.size === slots.size && [...next].every((cell) => slots.has(cell))) return false;
    setHistory((list) => [...list.slice(-19), slots]);
    setSlots(next);
    setError(null);
    return true;
  };

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((list) => list.slice(0, -1));
    setSlots(last);
    announce('되돌렸어요.');
  };

  /* ---- 끌기 ---- */
  const cellAt = (x: number, y: number): Cell | null => {
    const rect = body.current?.getBoundingClientRect();
    if (!rect) return null;
    const day = Math.floor(((x - rect.left) / rect.width) * DAYS.length);
    const row = Math.floor(((y - rect.top) / rect.height) * ROWS);
    return { day: Math.max(0, Math.min(DAYS.length - 1, day)), row: Math.max(0, Math.min(ROWS - 1, row)) };
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (!cell) return;
    // 마우스 · 펜은 끌어서 사각형, 터치는 누른 칸 하나(끌면 스크롤)
    if (event.pointerType !== 'touch') {
      event.preventDefault();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* 합성 이벤트 */
      }
    }
    setFocus(cell);
    setDrag({ anchor: cell, current: cell, on: !has(cell.day * ROWS + cell.row), pointerId: event.pointerId });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId || event.pointerType === 'touch') return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell && (cell.day !== drag.current.day || cell.row !== drag.current.row)) setDrag({ ...drag, current: cell });
    // 위아래 끝에 닿으면 스크롤
    const box = scroller.current?.getBoundingClientRect();
    if (box && scroller.current) {
      if (event.clientY < box.top + 24) scroller.current.scrollTop -= 12;
      else if (event.clientY > box.bottom - 24) scroller.current.scrollTop += 12;
    }
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { anchor, current, on } = drag;
    setDrag(null);
    setFocus(current);
    body.current?.querySelector<HTMLElement>(`[data-cell="${current.day}-${current.row}"]`)?.focus({ preventScroll: true });
    const cells: number[] = [];
    for (let day = Math.min(anchor.day, current.day); day <= Math.max(anchor.day, current.day); day++)
      for (let row = Math.min(anchor.row, current.row); row <= Math.max(anchor.row, current.row); row++) cells.push(day * ROWS + row);
    if (!apply(cells, on)) return;
    const days = anchor.day === current.day ? DAYS[anchor.day] : `${DAYS[Math.min(anchor.day, current.day)]}–${DAYS[Math.max(anchor.day, current.day)]}`;
    const top = Math.min(anchor.row, current.row);
    const bottom = Math.max(anchor.row, current.row) + 1;
    announce(`${days} ${minuteSpan(top * 30, bottom * 30)}을(를) ${on ? '가능' : '불가'}으로 표시했어요.`);
  };
  const onPointerCancel = () => setDrag(null);

  /* ---- 키보드 ---- */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    const mod1 = event.ctrlKey || event.metaKey;
    if (mod1 && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
      return;
    }
    const { day, row } = focus;
    const cell = day * ROWS + row;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      const on = !has(cell);
      apply([cell], on);
      announce(`${cellName(focus)} ${on ? '가능' : '불가'}`);
      return;
    }
    const moves: Record<string, Cell> = {
      ArrowUp: { day, row: row - 1 },
      ArrowDown: { day, row: row + 1 },
      ArrowLeft: { day: day - 1, row },
      ArrowRight: { day: day + 1, row },
      Home: mod1 ? { day: 0, row: 0 } : { day: 0, row },
      End: mod1 ? { day: DAYS.length - 1, row: ROWS - 1 } : { day: DAYS.length - 1, row },
      PageUp: { day, row: row - 4 },
      PageDown: { day, row: row + 4 },
    };
    const target = moves[event.key];
    if (!target) return;
    event.preventDefault();
    const next = { day: Math.max(0, Math.min(DAYS.length - 1, target.day)), row: Math.max(0, Math.min(ROWS - 1, target.row)) };
    if (next.day === day && next.row === row) return;
    // Shift: 지금 칸의 값으로 지나간 칸을 칠한다
    if (event.shiftKey && event.key.startsWith('Arrow')) {
      const on = has(cell);
      apply([next.day * ROWS + next.row], on);
      announce(`${cellName(next)} ${on ? '가능' : '불가'}`);
    }
    setFocus(next);
  };

  /* ---- 빠른 채우기 · 저장 ---- */
  const fillWeekdays = () => {
    const cells = [0, 1, 2, 3, 4].flatMap((day) => range(day, 9, 18));
    if (apply(cells, true)) announce(`월–금 오전 9:00 – 오후 6:00을(를) 가능으로 채웠어요(${shown.label} 기준).`);
  };
  const clear = () => {
    if (!slots.size) return;
    setHistory((list) => [...list.slice(-19), slots]);
    setSlots(new Set());
    announce('모든 칸을 지웠어요. Ctrl+Z로 되돌릴 수 있어요.');
  };
  const save = () => {
    if (!slots.size) {
      setError('가능한 시간을 한 칸 이상 골라 주세요.');
      announce('가능한 시간을 한 칸 이상 골라 주세요.');
      grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setSaved(new Set(slots));
      onSave?.([...slots].sort((a, b) => a - b));
      announce(`저장했어요. 매주 ${slots.size / 2}시간.`);
    }, 600);
  };

  const hours = slots.size / 2;

  return (
    <div className="availability">
      <div className="availability-bar">
        <Select
          size="sm"
          className="availability-zone"
          aria-label="보는 시간대"
          value={view}
          onChange={(event) => {
            setView(event.target.value);
            const zone = zoneOf(event.target.value);
            announce(`${zone.label}(${gmt(zone.offset)}) 시간으로 보여 줘요.`);
          }}
          options={AVAILABILITY_ZONES.map((zone) => ({ value: zone.id, label: `${zone.label} (${gmt(zone.offset)})` }))}
        />
        <div className="availability-tools">
          <Button size="sm" variant="ghost" leftIcon={<Icon name="calendar-range" size={14} />} onClick={fillWeekdays}>
            평일 9–6
          </Button>
          <Button size="sm" variant="ghost" shape="square" aria-label="되돌리기 (Ctrl+Z)" disabled={!history.length} onClick={undo}>
            <Icon name="undo-2" size={16} />
          </Button>
          <Button size="sm" variant="ghost" shape="square" aria-label="모두 지우기" disabled={!slots.size} onClick={clear}>
            <Icon name="trash-2" size={16} />
          </Button>
        </div>
      </div>

      {view !== homeZone && (
        <p className="availability-note module-small">
          <Icon name="globe" size={14} />
          {shown.label} 시간으로 보는 중이에요. 저장은 내 시간대({home.label}, {gmt(home.offset)}) 기준이에요.
        </p>
      )}

      <div className="availability-scroller" ref={scroller}>
        <div
          ref={grid}
          className="availability-grid"
          role="grid"
          aria-label={`가능한 시간 — ${shown.label} 기준, 칸마다 30분`}
          aria-multiselectable="true"
          aria-rowcount={ROWS + 1}
          aria-describedby={error ? `${id}-error` : `${id}-keys`}
          onKeyDown={onKeyDown}
        >
          <div className="availability-head" role="row" aria-rowindex={1}>
            <span className="availability-corner" role="columnheader">
              <span className="nw-sr-only">시각</span>
            </span>
            {DAYS.map((day, index) => (
              <span key={day} className="availability-day" role="columnheader" data-weekend={index > 4 || undefined}>
                {day}
              </span>
            ))}
          </div>
          <div
            ref={body}
            className="availability-body"
            data-dragging={drag ? '' : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onLostPointerCapture={onPointerCancel}
          >
            {Array.from({ length: ROWS }, (_, row) => (
              <div key={row} className="availability-row" role="row" aria-rowindex={row + 2} data-row={row} data-hour={row % 2 === 0 || undefined}>
                <span className="availability-time" role="rowheader">
                  {row % 2 === 0 ? <span aria-hidden="true">{hourLabel(row / 2)}</span> : null}
                  <span className="nw-sr-only">{minuteLabel(row * 30)}</span>
                </span>
                {DAYS.map((dayName, day) => {
                  const cell = day * ROWS + row;
                  const on = has(cell);
                  const preview = drag && inRect(drag, day, row) ? (drag.on ? 'on' : 'off') : undefined;
                  const current = focus.day === day && focus.row === row;
                  return (
                    <span
                      key={dayName}
                      className="availability-cell"
                      role="gridcell"
                      aria-selected={on}
                      aria-label={`${cellName({ day, row })}, ${on ? '가능' : '불가'}`}
                      tabIndex={current ? 0 : -1}
                      data-cell={`${day}-${row}`}
                      data-on={on || undefined}
                      data-preview={preview}
                      data-above={on && row > 0 && has(cell - 1) ? '' : undefined}
                      data-below={on && row < ROWS - 1 && has(cell + 1) ? '' : undefined}
                      onFocus={() => !current && setFocus({ day, row })}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p id={`${id}-keys`} className="availability-keys module-small module-muted">
        끌어서 칠하고, 칠한 칸에서 시작하면 지워요. 키보드: 화살표 · Space · Shift+화살표 이어 칠하기 · Ctrl+Z.
      </p>

      <section className="availability-summary" aria-labelledby={`${id}-summary`}>
        <div className="availability-summary-head">
          <h3 id={`${id}-summary`} className="availability-summary-title">
            매주 반복
          </h3>
          <Badge size="sm" variant="soft">
            주 {Number.isInteger(hours) ? hours : hours.toFixed(1)}시간
          </Badge>
        </div>
        {lines.length ? (
          <ul className="availability-lines">
            {lines.map((line, index) => (
              <li key={`${line.days}|${line.ranges}`} className="availability-line" style={{ '--i': index } as CSSProperties}>
                <strong className="availability-line-days">{line.days}</strong>
                <span>{line.ranges}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState size="sm" variant="dashed" icon={<Icon name="calendar-range" />} title="아직 고른 시간이 없어요" description="칸을 끌어 가능한 시간을 칠해 보세요." />
        )}
        {error && (
          <FieldsetHint id={`${id}-error`} color="error" icon>
            {error}
          </FieldsetHint>
        )}
        <div className="availability-actions">
          <span className="module-small module-muted" aria-hidden={!dirty}>
            {dirty ? '저장하지 않은 변경이 있어요' : '저장됨'}
          </span>
          <Button size="sm" color="primary" loading={saving} disabled={!dirty && !error} onClick={save}>
            저장
          </Button>
        </div>
      </section>
      <LiveRegion message={announcement} />
    </div>
  );
}
