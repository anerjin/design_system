import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/* 보드(열 여러 개) 카드 끌기 — 포인터로 끌면 떠 있는 사본(overlay)이 따라오고, 지나가는 자리로 카드가 바로 옮겨진다.
 *
 *   const drag = useBoardDrag({ rootRef, scrollerRef, onMove, onDrop, onCancel });
 *   <section data-drop-column="lead"> <ol data-drop-list> <li data-card-id={id} onPointerDown={(e) => drag.onPointerDown(e, id)}>…
 *   {drag.dragging && createPortal(<div ref={drag.overlayRef} className="…-overlay">…</div>, document.body)}
 *
 * DOM 약속: 놓는 열 `[data-drop-column="<열>"]`, 그 안(또는 그 자신)의 목록 `[data-drop-list]`(position: relative —
 * 카드의 offsetTop으로 자리를 잰다, FLIP translate와 무관), 목록의 직계 자식 카드 `[data-card-id]`.
 * overlay는 `position: fixed; inset: 0 auto auto 0; pointer-events: none` — 훅이 translate만 쓴다.
 * 마우스는 5px 움직이면, 터치는 320ms 길게 누르면 시작(그 전에 움직이면 스크롤로 넘긴다). Esc · pointercancel은 취소.
 * 보드와 지나가는 목록의 가장자리에서 저절로 스크롤한다.
 *
 * 화면이 하는 일: onMove(동기 렌더 안에서 불린다)로 데이터를 옮기고, onDrop · onCancel의 from(overlay가 있던 사각형)으로
 * FLIP을 시작하고, 놓은 뒤 포커스와 알림. 끈 직후의 click은 `consumeClick()`으로 걸러 낸다.
 * 키보드 들어 옮기기는 화면이 `boardKeyTarget`과 `placeInColumn`으로 만든다.
 * 레인이 있는 보드는 열 이름에 레인을 넣는다(칸반: `data-drop-column="<레인>|<열>"`, 열 탭은 `"*|<열>|tab"`). */

export interface BoardHit {
  column: string;
  /** 이 카드 앞에 놓는다. null이면 열 끝 */
  beforeId: string | null;
}

export interface BoardDragOptions {
  rootRef: RefObject<HTMLElement>;
  /** 가로로 스크롤하는 보드 — 가장자리 자동 스크롤 */
  scrollerRef?: RefObject<HTMLElement>;
  /** 보드가 스크롤하는 방향 — 레인을 세로로 쌓은 보드는 'both' @default 'x' */
  scrollAxis?: 'x' | 'both';
  /** 끌기가 시작됐다 */
  onStart?: (id: string) => void;
  /** 다른 자리 위로 왔다 — 데이터를 그 자리로 옮긴다(flushSync 안) */
  onMove: (id: string, hit: BoardHit) => void;
  /** 놓았다 */
  onDrop: (id: string, from: DOMRect) => void;
  /** Esc · pointercancel — 처음 자리로 되돌린다 */
  onCancel: (id: string, from: DOMRect) => void;
  disabled?: boolean;
}

interface Session {
  id: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  active: boolean;
  timer: number;
  frame: number;
  lastKey: string;
}

/** 포인터가 가장자리 가까이 있으면 그쪽으로 스크롤한다. 실제로 움직였으면 true */
export function edgeScroll(element: HTMLElement, x: number, y: number, axis: 'x' | 'y' | 'both'): boolean {
  const rect = element.getBoundingClientRect();
  const edge = Math.min(64, rect.width / 4, rect.height / 4);
  if (x < rect.left - 24 || x > rect.right + 24 || y < rect.top - 24 || y > rect.bottom + 24) return false;
  const speed = (distance: number) => Math.round(Math.min(1, distance / edge) * 14);
  const beforeLeft = element.scrollLeft;
  const beforeTop = element.scrollTop;
  if (axis !== 'y') {
    if (x < rect.left + edge) element.scrollLeft -= speed(rect.left + edge - x);
    else if (x > rect.right - edge) element.scrollLeft += speed(x - (rect.right - edge));
  }
  if (axis !== 'x') {
    if (y < rect.top + edge) element.scrollTop -= speed(rect.top + edge - y);
    else if (y > rect.bottom - edge) element.scrollTop += speed(y - (rect.bottom - edge));
  }
  return element.scrollLeft !== beforeLeft || element.scrollTop !== beforeTop;
}

export function useBoardDrag(options: BoardDragOptions) {
  const [dragging, setDragging] = useState<{ id: string; width: number } | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  const suppress = useRef(false);
  const latest = useRef(options);
  latest.current = options;

  const fromRect = (s: Session) => new DOMRect(s.x - s.offsetX, s.y - s.offsetY, s.width, s.height);

  const hitTest = (x: number, y: number, id: string): BoardHit | null => {
    const zone = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-column]');
    if (!zone || !latest.current.rootRef.current?.contains(zone)) return null;
    const list = zone.matches('[data-drop-list]') ? zone : zone.querySelector<HTMLElement>('[data-drop-list]');
    if (!list) return { column: zone.dataset.dropColumn!, beforeId: null };
    const rect = list.getBoundingClientRect();
    const pointer = y - rect.top - list.clientTop + list.scrollTop;
    const items = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-card-id]')).filter((item) => item.dataset.cardId !== id);
    const before = items.find((item) => item.offsetTop + item.offsetHeight / 2 > pointer);
    return { column: zone.dataset.dropColumn!, beforeId: before?.dataset.cardId ?? null };
  };

  const handlers = {
    placeOverlay() {
      const s = session.current;
      if (s && overlayRef.current) overlayRef.current.style.translate = `${s.x - s.offsetX}px ${s.y - s.offsetY}px`;
    },
    retarget() {
      const s = session.current;
      if (!s?.active) return;
      const hit = hitTest(s.x, s.y, s.id);
      if (!hit) return;
      const key = `${hit.column}|${hit.beforeId}`;
      if (key === s.lastKey) return;
      s.lastKey = key;
      flushSync(() => {
        setOverColumn(hit.column);
        latest.current.onMove(s.id, hit);
      });
    },
    tick() {
      const s = session.current;
      if (!s?.active) return;
      let scrolled = false;
      const scroller = latest.current.scrollerRef?.current;
      if (scroller && edgeScroll(scroller, s.x, s.y, latest.current.scrollAxis ?? 'x')) scrolled = true;
      const list = document.elementFromPoint(s.x, s.y)?.closest('[data-drop-column]')?.querySelector<HTMLElement>('[data-drop-list]');
      if (list && edgeScroll(list, s.x, s.y, 'y')) scrolled = true;
      if (scrolled) handlers.retarget();
      s.frame = requestAnimationFrame(() => current.current.tick());
    },
    activate() {
      const s = session.current;
      if (!s || s.active) return;
      const card = latest.current.rootRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(s.id)}"]`);
      if (!card) return handlers.end();
      const rect = card.getBoundingClientRect();
      s.width = rect.width;
      s.height = rect.height;
      s.active = true;
      s.lastKey = '';
      window.getSelection()?.removeAllRanges();
      flushSync(() => setDragging({ id: s.id, width: rect.width }));
      handlers.placeOverlay();
      latest.current.onStart?.(s.id);
      s.frame = requestAnimationFrame(() => current.current.tick());
    },
    end() {
      const s = session.current;
      if (s) {
        window.clearTimeout(s.timer);
        cancelAnimationFrame(s.frame);
      }
      session.current = null;
      window.removeEventListener('pointermove', stable.move);
      window.removeEventListener('pointerup', stable.up);
      window.removeEventListener('pointercancel', stable.cancel);
      window.removeEventListener('keydown', stable.key, true);
      window.removeEventListener('touchmove', stable.touch);
    },
    move(event: PointerEvent) {
      const s = session.current;
      if (!s || event.pointerId !== s.pointerId) return;
      s.x = event.clientX;
      s.y = event.clientY;
      if (!s.active) {
        const distance = Math.hypot(s.x - s.startX, s.y - s.startY);
        if (s.pointerType === 'touch') {
          if (distance > 10) handlers.end();
          return;
        }
        if (distance < 5) return;
        handlers.activate();
      }
      handlers.placeOverlay();
      handlers.retarget();
    },
    up(event: PointerEvent) {
      const s = session.current;
      if (!s || event.pointerId !== s.pointerId) return;
      if (!s.active) return handlers.end();
      const from = fromRect(s);
      const id = s.id;
      handlers.end();
      suppress.current = true;
      window.setTimeout(() => (suppress.current = false), 0);
      setDragging(null);
      setOverColumn(null);
      latest.current.onDrop(id, from);
    },
    cancel() {
      const s = session.current;
      if (!s) return;
      const wasActive = s.active;
      const from = fromRect(s);
      handlers.end();
      if (!wasActive) return;
      setDragging(null);
      setOverColumn(null);
      latest.current.onCancel(s.id, from);
    },
    key(event: KeyboardEvent) {
      if (event.key === 'Escape' && session.current?.active) {
        event.preventDefault();
        event.stopPropagation();
        handlers.cancel();
      }
    },
    touch(event: TouchEvent) {
      if (session.current?.active && event.cancelable) event.preventDefault();
    },
  };
  // 창에 붙이는 리스너는 한 번 만든 함수, 그 안에서 이번 렌더의 처리기를 부른다
  const current = useRef(handlers);
  current.current = handlers;
  const stable = useMemo(
    () => ({
      move: (event: PointerEvent) => current.current.move(event),
      up: (event: PointerEvent) => current.current.up(event),
      cancel: () => current.current.cancel(),
      key: (event: KeyboardEvent) => current.current.key(event),
      touch: (event: TouchEvent) => current.current.touch(event),
    }),
    [],
  );

  useEffect(() => () => current.current.end(), []);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0 || latest.current.disabled || session.current) return;
    // 카드 안의 버튼 · 링크 · 입력은 끌기 대신 제 일을 한다
    if ((event.target as HTMLElement).closest('button, a, input, select, textarea') && event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const s: Session = {
      id,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      active: false,
      timer: 0,
      frame: 0,
      lastKey: '',
    };
    session.current = s;
    if (event.pointerType === 'touch') s.timer = window.setTimeout(() => current.current.activate(), 320);
    window.addEventListener('pointermove', stable.move);
    window.addEventListener('pointerup', stable.up);
    window.addEventListener('pointercancel', stable.cancel);
    window.addEventListener('keydown', stable.key, true);
    window.addEventListener('touchmove', stable.touch, { passive: false });
  };

  return {
    /** 끌고 있는 카드와 그 폭(overlay 폭) */
    dragging,
    /** 포인터가 지나가는 열 */
    overColumn,
    overlayRef,
    onPointerDown,
    /** 끈 직후의 click이면 true(그 click은 무시한다) */
    consumeClick: () => suppress.current,
  };
}

/* ---- 순수 함수(키보드 · 데이터) ------------------------------------------------ */

function lastIndex<T>(list: readonly T[], test: (item: T) => boolean) {
  for (let index = list.length - 1; index >= 0; index -= 1) if (test(list[index])) return index;
  return -1;
}

/**
 * id를 column 열의 beforeId 앞(없으면 그 열 끝)으로 옮긴 새 배열. 바뀐 게 없으면 받은 배열 그대로.
 * columnOf · withColumn으로 항목의 열을 읽고 바꾼다.
 */
export function placeInColumn<T extends { id: string }>(
  list: readonly T[],
  id: string,
  column: string,
  beforeId: string | null,
  columnOf: (item: T) => string,
  withColumn: (item: T, column: string) => T,
): T[] {
  const item = list.find((entry) => entry.id === id);
  if (!item) return list as T[];
  const rest = list.filter((entry) => entry.id !== id);
  const moved = columnOf(item) === column ? item : withColumn(item, column);
  let index = beforeId ? rest.findIndex((entry) => entry.id === beforeId) : -1;
  if (index < 0) {
    const last = lastIndex(rest, (entry) => columnOf(entry) === column);
    index = last >= 0 ? last + 1 : rest.length;
  }
  rest.splice(index, 0, moved);
  return moved === item && rest.every((entry, at) => entry.id === list[at].id) ? (list as T[]) : rest;
}

export interface BoardSpot {
  column: string;
  index: number;
}

/**
 * 키로 갈 자리. mode 'move'(들어 올린 카드 옮기기): sizeOf는 그 카드를 뺀 개수, 자리는 0…size.
 * mode 'focus'(카드 사이 포커스): sizeOf는 열의 카드 수, 빈 열은 건너뛴다.
 * ←→ 옆 열(같은 순번까지), ↑↓ 한 칸, Home · End 열의 처음 · 끝. 갈 곳이 없으면 null.
 */
export function boardKeyTarget(
  columns: readonly string[],
  sizeOf: (column: string) => number,
  at: BoardSpot,
  key: string,
  mode: 'move' | 'focus' = 'move',
): BoardSpot | null {
  const last = (column: string) => (mode === 'move' ? sizeOf(column) : sizeOf(column) - 1);
  const column = columns.indexOf(at.column);
  if (key === 'ArrowUp') return at.index > 0 ? { column: at.column, index: at.index - 1 } : null;
  if (key === 'ArrowDown') return at.index < last(at.column) ? { column: at.column, index: at.index + 1 } : null;
  if (key === 'Home') return at.index > 0 ? { column: at.column, index: 0 } : null;
  if (key === 'End') return at.index < last(at.column) ? { column: at.column, index: last(at.column) } : null;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const step = key === 'ArrowRight' ? 1 : -1;
    for (let next = column + step; next >= 0 && next < columns.length; next += step) {
      const end = last(columns[next]);
      if (end < 0) continue; // focus: 빈 열은 건너뛴다
      return { column: columns[next], index: Math.min(at.index, end) };
    }
  }
  return null;
}
