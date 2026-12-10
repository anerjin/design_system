import type { Rect } from './canvas';

/*
 * 캔버스 개체의 크기 바꾸기와 정렬 안내선 — 프레젠테이션 · 이미지 편집기가 같이 쓴다(순수 계산).
 * 좌표는 모두 월드(개체) 좌표다. 화면 px로 정한 거리(안내선이 붙는 거리)는 zoom으로 나눠서 준다.
 */

export type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
export const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

const HANDLE_X: Record<Handle, -1 | 0 | 1> = { nw: -1, n: 0, ne: 1, e: 1, se: 1, s: 0, sw: -1, w: -1 };
const HANDLE_Y: Record<Handle, -1 | 0 | 1> = { nw: -1, n: -1, ne: -1, e: 0, se: 1, s: 1, sw: 1, w: 0 };

export interface ResizeOptions {
  /** 가장 작은 폭 · 높이 */
  min?: number;
  /** 폭 ÷ 높이를 지킨다(그림, Shift). 변 손잡이는 반대 변의 가운데를 축으로 */
  ratio?: number | null;
}

/** 손잡이를 (dx, dy)만큼 끌었을 때의 상자. 반대쪽 모서리(변)는 제자리 */
export function resizeRect(start: Rect, handle: Handle, dx: number, dy: number, { min = 16, ratio = null }: ResizeOptions = {}): Rect {
  const sx = HANDLE_X[handle];
  const sy = HANDLE_Y[handle];
  let w = Math.max(min, start.w + dx * sx);
  let h = Math.max(min, start.h + dy * sy);
  if (ratio) {
    if (sx && sy) {
      // 더 많이 끈 쪽을 따른다
      if (Math.abs(w - start.w) >= Math.abs(h - start.h) * ratio) h = w / ratio;
      else w = h * ratio;
    } else if (sx) h = w / ratio;
    else w = h * ratio;
    const grow = Math.max(1, min / w, min / h);
    w *= grow;
    h *= grow;
  }
  return {
    x: sx === -1 ? start.x + start.w - w : sx === 1 ? start.x : start.x - (w - start.w) / 2,
    y: sy === -1 ? start.y + start.h - h : sy === 1 ? start.y : start.y - (h - start.h) / 2,
    w,
    h,
  };
}

/** 정수 좌표로. 폭이 아니라 변을 반올림해서 움직이지 않은 변은 제자리에 남는다 */
export function roundRect({ x, y, w, h }: Rect): Rect {
  const [left, top] = [Math.round(x), Math.round(y)];
  return { x: left, y: top, w: Math.round(x + w) - left, h: Math.round(y + h) - top };
}

/** 안내선 한 줄 — x축 선은 세로선(at = x), from~to는 선이 뻗는 범위 */
export interface Guide {
  axis: 'x' | 'y';
  at: number;
  from: number;
  to: number;
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: Guide[];
}

type Edge = 'start' | 'center' | 'end';
const ALL_EDGES: readonly Edge[] = ['start', 'center', 'end'];

/** 손잡이가 움직이는 변만 — 크기를 바꿀 때 붙일 곳 */
export const handleEdges = (handle: Handle): { x: readonly Edge[]; y: readonly Edge[] } => ({
  x: HANDLE_X[handle] === -1 ? ['start'] : HANDLE_X[handle] === 1 ? ['end'] : [],
  y: HANDLE_Y[handle] === -1 ? ['start'] : HANDLE_Y[handle] === 1 ? ['end'] : [],
});

const line = (start: number, size: number, edge: Edge) => start + (edge === 'start' ? 0 : edge === 'center' ? size / 2 : size);

/**
 * 움직이는 상자의 왼쪽 · 가운데 · 오른쪽(위 · 가운데 · 아래)이 다른 상자의 그것과 threshold 안이면 붙인다.
 * 돌려준 dx · dy를 더하면 딱 맞고, guides는 맞은 선들(한 축에 하나의 거리만).
 */
export function snapToRects(
  moving: Rect,
  others: readonly Rect[],
  threshold: number,
  edges: { x: readonly Edge[]; y: readonly Edge[] } = { x: ALL_EDGES, y: ALL_EDGES },
): SnapResult {
  const nearest = (axis: 'x' | 'y') => {
    const [pos, size] = axis === 'x' ? (['x', 'w'] as const) : (['y', 'h'] as const);
    let best: number | null = null;
    for (const other of others) {
      for (const mine of edges[axis]) {
        for (const theirs of ALL_EDGES) {
          const diff = line(other[pos], other[size], theirs) - line(moving[pos], moving[size], mine);
          if (Math.abs(diff) <= threshold && (best === null || Math.abs(diff) < Math.abs(best))) best = diff;
        }
      }
    }
    return best;
  };
  const dx = nearest('x');
  const dy = nearest('y');
  const placed = { ...moving, x: moving.x + (dx ?? 0), y: moving.y + (dy ?? 0) };

  const guides: Guide[] = [];
  const collect = (axis: 'x' | 'y') => {
    const [pos, size, cross, crossSize] = axis === 'x' ? (['x', 'w', 'y', 'h'] as const) : (['y', 'h', 'x', 'w'] as const);
    const found = new Map<number, Guide>();
    for (const other of others) {
      for (const mine of edges[axis]) {
        const at = line(placed[pos], placed[size], mine);
        for (const theirs of ALL_EDGES) {
          if (Math.abs(line(other[pos], other[size], theirs) - at) > 0.01) continue;
          const key = Math.round(at * 100);
          const from = Math.min(placed[cross], other[cross], found.get(key)?.from ?? Infinity);
          const to = Math.max(placed[cross] + placed[crossSize], other[cross] + other[crossSize], found.get(key)?.to ?? -Infinity);
          found.set(key, { axis, at, from, to });
        }
      }
    }
    guides.push(...found.values());
  };
  if (dx !== null) collect('x');
  if (dy !== null) collect('y');
  return { dx: dx ?? 0, dy: dy ?? 0, guides };
}
