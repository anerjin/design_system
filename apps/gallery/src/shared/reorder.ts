import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

/* 세로 목록 순서 바꾸기 — 손잡이를 끌거나(포인터) 손잡이에서 ↑↓ · Home/End.
 *
 *   const reorder = useReorder({ ids, onMove, name, announce });
 *   <li {...reorder.rowProps(id)}>  <button {...reorder.handleProps(id)} aria-label="… 순서 바꾸기" />  …</li>
 *
 * 끄는 동안 끌리는 줄은 포인터를 따라가고, 사이의 줄은 한 칸씩 비켜선다(translate). 놓으면 onMove(id, 새 자리).
 * 줄의 transition(translate)은 화면 CSS가 정한다 — `[data-reorder-id] { transition: translate … }`,
 * 끌리는 줄 `[data-dragging]`, 놓는 순간 `[data-settling]`에는 transition을 끈다.
 * 키보드로 옮기면 같은 손잡이에 포커스를 돌려주고 새 자리를 알린다. */

export interface ReorderOptions {
  /** 지금 보이는 순서의 id */
  ids: readonly string[];
  /** id를 보이는 목록의 to번째로 옮긴다 */
  onMove: (id: string, to: number) => void;
  /** 알림에 쓸 이름 */
  name?: (id: string) => string;
  announce?: (message: string) => void;
}

interface Drag {
  id: string;
  from: number;
  to: number;
  dy: number;
  startY: number;
  mids: number[];
  step: number;
  pointerId: number;
}

export function useReorder({ ids, onMove, name, announce }: ReorderOptions) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [settling, setSettling] = useState(false);
  const rows = useRef(new Map<string, HTMLElement>());

  const said = (id: string, to: number) => {
    const label = name?.(id);
    announce?.(`${label ? `‘${label}’을(를) ` : ''}${to + 1}번째로 옮겼어요. 전체 ${ids.length}개.`);
  };

  const focusHandle = (id: string) =>
    requestAnimationFrame(() => rows.current.get(id)?.querySelector<HTMLElement>('[data-reorder-handle]')?.focus());

  const settle = () => {
    setSettling(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setSettling(false)));
  };

  const onPointerDown = (id: string, event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || ids.length < 2) return;
    const from = ids.indexOf(id);
    const rects = ids.map((key) => rows.current.get(key)?.getBoundingClientRect());
    if (from < 0 || rects.some((rect) => !rect)) return;
    const boxes = rects as DOMRect[];
    const gap = boxes.length > 1 ? Math.max(0, boxes[1].top - boxes[0].bottom) : 0;
    event.preventDefault();
    // 손잡이 밖으로 나가도 계속 받는다 — 합성 이벤트(테스트)에는 활성 포인터가 없어 던질 수 있다
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      /* 캡처 없이도 손잡이 위에서는 동작한다 */
    }
    setDrag({
      id,
      from,
      to: from,
      dy: 0,
      startY: event.clientY,
      mids: boxes.map((box) => box.top + box.height / 2),
      step: boxes[from].height + gap,
      pointerId: event.pointerId,
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dy = event.clientY - drag.startY;
    const center = drag.mids[drag.from] + dy;
    // 끌리는 줄의 가운데가 지나간 다른 줄의 수 = 새 자리
    const to = drag.mids.filter((mid, i) => i !== drag.from && mid < center).length;
    setDrag({ ...drag, dy, to });
  };

  const finish = (event: PointerEvent<HTMLElement>, cancel = false) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { id, from, to } = drag;
    setDrag(null);
    settle();
    if (!cancel && to !== from) {
      onMove(id, to);
      said(id, to);
    }
  };

  const onKeyDown = (id: string, event: KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const from = ids.indexOf(id);
    const to =
      event.key === 'ArrowUp' ? from - 1 : event.key === 'ArrowDown' ? from + 1 : event.key === 'Home' ? 0 : event.key === 'End' ? ids.length - 1 : null;
    if (to === null) return;
    event.preventDefault();
    if (to < 0 || to >= ids.length || to === from) return;
    settle();
    onMove(id, to);
    said(id, to);
    focusHandle(id);
  };

  /** 줄 — 끄는 동안 비켜서는 거리 */
  const rowProps = (id: string) => {
    let y = 0;
    if (drag) {
      const i = ids.indexOf(id);
      if (id === drag.id) y = drag.dy;
      else if (drag.from < i && i <= drag.to) y = -drag.step;
      else if (drag.to <= i && i < drag.from) y = drag.step;
    }
    return {
      ref: (element: HTMLElement | null) => {
        if (element) rows.current.set(id, element);
        else rows.current.delete(id);
      },
      'data-reorder-id': id,
      'data-dragging': drag?.id === id ? '' : undefined,
      'data-settling': settling ? '' : undefined,
      style: (y ? { translate: `0 ${y}px` } : undefined) as CSSProperties | undefined,
    };
  };

  /** 손잡이 버튼 — aria-label은 화면이 준다 */
  const handleProps = (id: string) => ({
    'data-reorder-handle': '',
    'aria-keyshortcuts': 'ArrowUp ArrowDown Home End',
    onPointerDown: (event: PointerEvent<HTMLElement>) => onPointerDown(id, event),
    onPointerMove,
    onPointerUp: (event: PointerEvent<HTMLElement>) => finish(event),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => finish(event, true),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => onKeyDown(id, event),
  });

  return { rowProps, handleProps, dragging: drag?.id ?? null };
}

/** 보이는 목록(visible)에서 id를 to번째로 옮긴 결과를 전체 목록(all)에 반영한다 — 걸러진 목록에서 끌 때 */
export function moveWithin<T extends { id: string }>(all: readonly T[], visible: readonly string[], id: string, to: number): T[] {
  const item = all.find((entry) => entry.id === id);
  if (!item) return [...all];
  const rest = visible.filter((key) => key !== id);
  const others = all.filter((entry) => entry.id !== id);
  // 새 자리 바로 뒤에 올 항목 앞에 넣는다(없으면 바로 앞 항목 뒤)
  const after = rest[to];
  if (after !== undefined) {
    const at = others.findIndex((entry) => entry.id === after);
    return [...others.slice(0, at), item, ...others.slice(at)];
  }
  const before = rest[rest.length - 1];
  const at = before === undefined ? others.length : others.findIndex((entry) => entry.id === before) + 1;
  return [...others.slice(0, at), item, ...others.slice(at)];
}
