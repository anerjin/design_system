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
