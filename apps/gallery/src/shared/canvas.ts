import { useEffect, useRef, type RefObject } from 'react';

/*
 * 무한 캔버스 계산 — 화이트보드 · 자동화 워크플로 · 프레젠테이션 · 이미지 편집기가 같이 쓴다.
 * 월드 좌표(개체가 사는 곳)와 화면 좌표(보이는 상자의 왼쪽 위가 0,0): 화면 = 월드 × zoom + (x, y).
 */

export interface View {
  /** 화면 좌표의 이동 */
  x: number;
  y: number;
  zoom: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ZoomRange {
  min: number;
  max: number;
}

export const ZOOM_RANGE: ZoomRange = { min: 0.25, max: 3 };

/** 배율을 1% 단위로, 범위 안으로 */
export const clampZoom = (zoom: number, range: ZoomRange = ZOOM_RANGE) =>
  Math.min(range.max, Math.max(range.min, Math.round(zoom * 100) / 100));

export const snapTo = (value: number, grid: number) => Math.round(value / grid) * grid;

export const toWorld = (view: View, sx: number, sy: number) => ({ x: (sx - view.x) / view.zoom, y: (sy - view.y) / view.zoom });

/** 화면의 한 점(sx, sy)을 고정한 채 zoom을 바꾼다 */
export function zoomAt(view: View, zoom: number, sx: number, sy: number, range?: ZoomRange): View {
  const next = clampZoom(zoom, range);
  const world = toWorld(view, sx, sy);
  return { zoom: next, x: sx - world.x * next, y: sy - world.y * next };
}

type ScreenPoint = { x: number; y: number };

/**
 * 손가락 두 개가 from에서 to로 갔을 때의 화면 — 벌린 만큼 확대하고, 두 손가락 가운데에 있던 곳이 지금 가운데에 온다.
 * 좌표는 보이는 상자의 왼쪽 위가 0,0. start는 두 번째 손가락이 닿았을 때의 화면이라 오차가 쌓이지 않는다.
 * 배율을 1% 단위로 맞추지 않는다 — 작은 배율에서 손가락을 따라오지 못하고 튄다.
 */
export function pinchView(start: View, from: readonly [ScreenPoint, ScreenPoint], to: readonly [ScreenPoint, ScreenPoint], range: ZoomRange = ZOOM_RANGE): View {
  const spread = ([a, b]: readonly [ScreenPoint, ScreenPoint]) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  const middle = ([a, b]: readonly [ScreenPoint, ScreenPoint]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const zoom = Math.min(range.max, Math.max(range.min, (start.zoom * spread(to)) / spread(from)));
  const held = middle(from);
  const world = toWorld(start, held.x, held.y);
  const now = middle(to);
  return { zoom, x: now.x - world.x * zoom, y: now.y - world.y * zoom };
}

/** 모두를 감싸는 상자. 비었으면 null */
export function bounds(rects: readonly Rect[]): Rect | null {
  if (!rects.length) return null;
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.w));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.h));
  return { x, y, w: right - x, h: bottom - y };
}

/** 보이는 영역(width × height) 가운데에 rect가 다 들어가게. max는 맞추면서 커지는 한계(작은 내용이 화면을 꽉 채우지 않게) */
export function fitView(
  rect: Rect | null,
  width: number,
  height: number,
  { padding = 48, max = 1.25, range }: { padding?: number; max?: number; range?: ZoomRange } = {},
): View {
  if (!rect || width <= 0 || height <= 0) return { x: width / 2, y: height / 2, zoom: 1 };
  const zoom = clampZoom(Math.min(max, (width - padding * 2) / rect.w, (height - padding * 2) / rect.h), range);
  return { zoom, x: (width - rect.w * zoom) / 2 - rect.x * zoom, y: (height - rect.h * zoom) / 2 - rect.y * zoom };
}

/** rect가 화면 안에 들어오게만 옮긴다(zoom 그대로). 이미 보이면 같은 view를 돌려준다 */
export function revealView(view: View, rect: Rect, width: number, height: number, margin = 64): View {
  const left = rect.x * view.zoom + view.x;
  const top = rect.y * view.zoom + view.y;
  const right = left + rect.w * view.zoom;
  const bottom = top + rect.h * view.zoom;
  let dx = 0;
  let dy = 0;
  if (left < margin) dx = margin - left;
  else if (right > width - margin) dx = width - margin - right;
  if (top < margin) dy = margin - top;
  else if (bottom > height - margin) dy = height - margin - bottom;
  return dx || dy ? { ...view, x: view.x + dx, y: view.y + dy } : view;
}

export const intersects = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** 끌기 시작점과 지금 점으로 만든 상자(어느 방향으로 끌어도 폭 · 높이는 양수) */
export function rectFromPoints(x1: number, y1: number, x2: number, y2: number): Rect {
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
}

/**
 * 휠 = 화면 이동, Ctrl · ⌘ + 휠(트랙패드 벌리기) = 포인터 자리에서 확대/축소.
 * 페이지 스크롤을 막아야 해서 passive가 아닌 리스너를 직접 단다.
 *
 * @param options.ignore 안에서 스스로 스크롤하는 것 — 이 위의 휠은 건드리지 않는다
 */
export function useCanvasWheel(
  viewportRef: RefObject<HTMLElement | null>,
  view: View,
  onView: (view: View) => void,
  { range, ignore = 'textarea' }: { range?: ZoomRange; ignore?: string } = {},
) {
  const latest = useRef({ view, onView, range, ignore });
  latest.current = { view, onView, range, ignore };
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const onWheel = (event: WheelEvent) => {
      const now = latest.current;
      if ((event.target as Element).closest(now.ignore)) return;
      event.preventDefault();
      let next: View;
      if (event.ctrlKey || event.metaKey) {
        const box = viewport.getBoundingClientRect();
        const zoom = now.view.zoom * Math.exp(-event.deltaY * 0.0015);
        next = zoomAt(now.view, zoom, event.clientX - box.left, event.clientY - box.top, now.range);
      } else {
        next = { ...now.view, x: now.view.x - event.deltaX, y: now.view.y - event.deltaY };
      }
      // 다시 그리기 전에 휠이 또 와도 이어지게
      latest.current = { ...now, view: next };
      now.onView(next);
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [viewportRef]);
}

/**
 * 손가락 두 개 = 화면 이동 · 확대. 그리고 캔버스에는 **한 번에 한 포인터의 이벤트만** 가게 한다.
 * 캔버스의 포인터 처리보다 먼저(capture) 받으므로 캔버스는 pointerId를 볼 필요가 없다.
 *
 * - 끄는 중에 두 번째 손가락이 닿으면 `onInterrupt`를 부르고(하던 끌기를 버린다) 두 손가락이 화면을 잡는다.
 * - 한 손가락을 먼저 떼도 남은 손가락은 아무것도 하지 않는다 — 다 떼고 새로 눌러야 다시 끌기다. 다시 둘이 되면 이어서 확대한다.
 * - 마우스 · 펜으로 끄는 중에 닿은 다른 포인터(손바닥)는 무시한다.
 *
 * 보이는 상자에 `touch-action: none`이 있어야 브라우저가 손가락을 가져가지 않는다.
 *
 * @param onInterrupt 끌기 상태 · 미리보기를 지우고, 누를 때 바꾼 것(고른 것)을 되돌린다. 기록에는 아무것도 남기지 않는다.
 *   되돌릴 값은 onPointerDown의 맨 앞에서 적는다 — 캔버스가 일찍 return한 누르기에도 불리므로, 뒤에서 적으면 예전 값으로 돌아간다
 * @param options.ignore 이 위에서 시작한 포인터는 건드리지 않는다(떠 있는 막대, 글 고치는 칸)
 *
 * @example
 * useCanvasTouch(viewportRef, view, onView, () => {
 *   drag.current = null;
 *   setPreview(null);
 *   onSelect(before.current);
 * });
 */
export function useCanvasTouch(
  viewportRef: RefObject<HTMLElement | null>,
  view: View,
  onView: (view: View) => void,
  onInterrupt: () => void,
  { range, ignore = '[data-ui], textarea' }: { range?: ZoomRange; ignore?: string } = {},
) {
  const latest = useRef({ view, onView, onInterrupt, range, ignore });
  latest.current = { view, onView, onInterrupt, range, ignore };
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    /** 캔버스 위에 닿아 있는 손가락 */
    const touches = new Map<number, ScreenPoint>();
    /** 캔버스가 다루는 포인터 */
    let owner: number | null = null;
    let pinch: { ids: [number, number]; from: [ScreenPoint, ScreenPoint]; view: View } | null = null;
    /** 두 손가락이 화면을 잡은 뒤 모두 뗄 때까지 */
    let held = false;

    const at = (event: PointerEvent): ScreenPoint => {
      const box = viewport.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const inside = (event: PointerEvent) => viewport.contains(event.target as Node);

    const onDown = (event: PointerEvent) => {
      if ((event.target as Element).closest(latest.current.ignore)) return;
      const touch = event.pointerType === 'touch';
      // 첫 손가락이면 앞의 기록은 낡은 것 — 떼는 이벤트를 놓쳤어도 여기서 새로 시작한다
      if (touch && event.isPrimary) {
        if (owner !== null && touches.has(owner)) owner = null;
        touches.clear();
        pinch = null;
        held = false;
      }
      if (owner !== null && owner !== event.pointerId && !(touch && touches.has(owner))) {
        event.stopPropagation();
        return;
      }
      if (touch) touches.set(event.pointerId, at(event));
      if (touch && touches.size > 1) {
        event.stopPropagation();
        if (pinch || touches.size > 2) return;
        if (owner !== null) latest.current.onInterrupt();
        owner = null;
        held = true;
        const [first, second] = [...touches.keys()];
        pinch = { ids: [first, second], from: [touches.get(first)!, touches.get(second)!], view: latest.current.view };
        return;
      }
      owner = event.pointerId;
    };

    const onMove = (event: PointerEvent) => {
      const { pointerId } = event;
      // 창 밖에서 마우스를 떼면 pointerup이 오지 않는다
      if (owner === pointerId && event.buttons === 0) owner = null;
      if (touches.has(pointerId)) touches.set(pointerId, at(event));
      if (held && touches.has(pointerId)) {
        event.stopPropagation();
        if (!pinch?.ids.includes(pointerId)) return;
        const to: [ScreenPoint, ScreenPoint] = [touches.get(pinch.ids[0])!, touches.get(pinch.ids[1])!];
        latest.current.onView(pinchView(pinch.view, pinch.from, to, latest.current.range));
      } else if (owner !== null && owner !== pointerId && inside(event)) event.stopPropagation();
    };

    const onEnd = (event: PointerEvent) => {
      const { pointerId } = event;
      const touched = touches.delete(pointerId);
      if (held && touched) {
        event.stopPropagation();
        if (pinch?.ids.includes(pointerId)) pinch = null;
        held = touches.size > 0;
      } else if (owner === pointerId) owner = null;
      else if (owner !== null && inside(event)) event.stopPropagation();
    };

    viewport.addEventListener('pointerdown', onDown, true);
    // 누른 요소가 사라지거나 밖에서 떼도 놓치지 않게 창에서 받는다
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onEnd, true);
    window.addEventListener('pointercancel', onEnd, true);
    return () => {
      viewport.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onEnd, true);
      window.removeEventListener('pointercancel', onEnd, true);
    };
  }, [viewportRef]);
}
