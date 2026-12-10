import type { IconName } from '@neowave/core';
import { snapTo } from '../shared/canvas';

/*
 * 화이트보드(NW-L-WHITEBOARD) — 보드 데이터와 순수 계산(React 없음).
 * 좌표는 보드(월드) 좌표 px. 화면 계산은 shared/canvas, 되돌리기는 shared/history.
 */

export type ShapeKind = 'sticky' | 'text' | 'rect' | 'ellipse' | 'diamond';
export type Tool = 'select' | 'hand' | ShapeKind | 'connector';
/** 0 = 종이(카드색), 1–6 = 분류색 연한 바탕(--nw-cat-n-soft) — 포스트잇 · 도형 색은 사용자가 고르는 콘텐츠 */
export type Tone = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface BoardItem {
  id: string;
  kind: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  tone: Tone;
}

export interface BoardLink {
  id: string;
  from: string;
  to: string;
}

export interface Board {
  items: BoardItem[];
  links: BoardLink[];
}

export const GRID = 8;
export const MIN_SIZE = 40;

export const KIND: Record<ShapeKind, { label: string; icon: IconName; size: [number, number]; tone: Tone }> = {
  sticky: { label: '포스트잇', icon: 'sticky-note', size: [176, 152], tone: 2 },
  text: { label: '글상자', icon: 'type', size: [240, 48], tone: 0 },
  rect: { label: '사각형', icon: 'square', size: [176, 96], tone: 0 },
  ellipse: { label: '원', icon: 'circle', size: [152, 104], tone: 0 },
  diamond: { label: '마름모', icon: 'diamond', size: [152, 120], tone: 0 },
};

export const TONES: { value: Tone; label: string; color: string }[] = [
  { value: 0, label: '종이', color: 'var(--nw-card)' },
  { value: 2, label: '노랑', color: 'var(--nw-cat-2-soft)' },
  { value: 4, label: '분홍', color: 'var(--nw-cat-4-soft)' },
  { value: 3, label: '청록', color: 'var(--nw-cat-3-soft)' },
  { value: 1, label: '파랑', color: 'var(--nw-cat-1-soft)' },
  { value: 5, label: '보라', color: 'var(--nw-cat-5-soft)' },
  { value: 6, label: '연두', color: 'var(--nw-cat-6-soft)' },
];

export const TOOLS: { tool: Tool; label: string; icon: IconName; key: string }[] = [
  { tool: 'select', label: '선택', icon: 'mouse-pointer-2', key: 'V' },
  { tool: 'hand', label: '화면 이동', icon: 'hand', key: 'H' },
  { tool: 'sticky', label: '포스트잇', icon: 'sticky-note', key: 'N' },
  { tool: 'text', label: '글상자', icon: 'type', key: 'T' },
  { tool: 'rect', label: '사각형', icon: 'square', key: 'R' },
  { tool: 'ellipse', label: '원', icon: 'circle', key: 'O' },
  { tool: 'diamond', label: '마름모', icon: 'diamond', key: 'D' },
  { tool: 'connector', label: '연결선', icon: 'spline', key: 'C' },
];

export const isShapeTool = (tool: Tool): tool is ShapeKind => tool in KIND;

export const snap = (value: number) => snapTo(value, GRID);

/** 이름표 — 화면 낭독기와 개체 목록 */
export function describe(item: BoardItem) {
  const text = item.text.trim().replace(/\s+/g, ' ');
  return text ? `${KIND[item.kind].label} "${text.length > 40 ? `${text.slice(0, 40)}…` : text}"` : `빈 ${KIND[item.kind].label}`;
}

/** 가운데에서 (dx, dy) 쪽으로 나간 선이 상자 테두리와 만나는 점 */
function edgePoint(item: BoardItem, dx: number, dy: number) {
  const cx = item.x + item.w / 2;
  const cy = item.y + item.h / 2;
  if (!dx && !dy) return { x: cx, y: cy };
  const hw = item.w / 2 + 6;
  const hh = item.h / 2 + 6;
  if (item.kind === 'ellipse') {
    const t = 1 / Math.sqrt((dx * dx) / (hw * hw) + (dy * dy) / (hh * hh));
    return { x: cx + dx * t, y: cy + dy * t };
  }
  if (item.kind === 'diamond') {
    const t = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
    return { x: cx + dx * t, y: cy + dy * t };
  }
  const t = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
  return { x: cx + dx * t, y: cy + dy * t };
}

/** 두 개체를 잇는 선의 양 끝(테두리 바깥 6px) */
export function linkEnds(from: BoardItem, to: BoardItem) {
  const dx = to.x + to.w / 2 - (from.x + from.w / 2);
  const dy = to.y + to.h / 2 - (from.y + from.h / 2);
  const a = edgePoint(from, dx, dy);
  const b = edgePoint(to, -dx, -dy);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}

/* ---- 바꾸기(모두 새 Board를 돌려준다) ------------------------------------------ */

export const addItems = (board: Board, items: BoardItem[]): Board => ({ ...board, items: [...board.items, ...items] });

export const patchItems = (board: Board, ids: string[], change: (item: BoardItem) => Partial<BoardItem>): Board => ({
  ...board,
  items: board.items.map((item) => (ids.includes(item.id) ? { ...item, ...change(item) } : item)),
});

export const moveItems = (board: Board, ids: string[], dx: number, dy: number): Board =>
  patchItems(board, ids, (item) => ({ x: item.x + dx, y: item.y + dy }));

export function removeItems(board: Board, ids: string[]): Board {
  return {
    items: board.items.filter((item) => !ids.includes(item.id)),
    links: board.links.filter((link) => !ids.includes(link.from) && !ids.includes(link.to)),
  };
}

export function addLink(board: Board, link: BoardLink): Board {
  if (link.from === link.to) return board;
  const exists = board.links.some(
    (item) => (item.from === link.from && item.to === link.to) || (item.from === link.to && item.to === link.from),
  );
  return exists ? board : { ...board, links: [...board.links, link] };
}

/** 고른 것을 맨 앞으로(그리는 순서의 끝) */
export function bringToFront(board: Board, ids: string[]): Board {
  const picked = board.items.filter((item) => ids.includes(item.id));
  return { ...board, items: [...board.items.filter((item) => !ids.includes(item.id)), ...picked] };
}

/** 복제 — 24px 비켜서, 고른 것끼리의 연결선도 함께 */
export function duplicate(board: Board, ids: string[], newId: (prefix: string) => string): { board: Board; ids: string[] } {
  const map = new Map<string, string>();
  const copies = board.items
    .filter((item) => ids.includes(item.id))
    .map((item) => {
      const id = newId('item');
      map.set(item.id, id);
      return { ...item, id, x: item.x + 24, y: item.y + 24 };
    });
  const links = board.links
    .filter((link) => map.has(link.from) && map.has(link.to))
    .map((link) => ({ id: newId('link'), from: map.get(link.from)!, to: map.get(link.to)! }));
  return { board: { items: [...board.items, ...copies], links: [...board.links, ...links] }, ids: copies.map((item) => item.id) };
}

/* ---- 샘플 보드: 가입 흐름 기획 회의 ---------------------------------------------- */

const item = (id: string, kind: ShapeKind, x: number, y: number, text: string, tone?: Tone, size?: [number, number]): BoardItem => ({
  id,
  kind,
  x,
  y,
  w: size?.[0] ?? KIND[kind].size[0],
  h: size?.[1] ?? KIND[kind].size[1],
  text,
  tone: tone ?? KIND[kind].tone,
});

export function sampleBoard(): Board {
  return {
    items: [
      item('title', 'text', 0, -8, '가입 흐름 다시 그리기 — 12월 기획 회의', 0, [480, 48]),
      item('f1', 'ellipse', 0, 96, '랜딩 방문'),
      item('f2', 'rect', 224, 96, '이메일로 가입', 0, [176, 104]),
      item('f3', 'diamond', 456, 88, '이메일 확인?'),
      item('f4', 'rect', 664, 96, '첫 프로젝트 만들기', 0, [176, 104]),
      item('f5', 'ellipse', 896, 96, '동료 초대', 3),
      item('f6', 'rect', 456, 272, '확인 메일 다시 보내기', 1, [176, 88]),
      item('s1', 'sticky', 0, 432, '가입 버튼이 첫 화면 아래에 숨어 있음', 4),
      item('s2', 'sticky', 192, 432, '이메일 확인을 나중에 해도 되게?', 2),
      item('s3', 'sticky', 384, 432, '템플릿으로 첫 프로젝트를 바로 시작', 6),
      item('s4', 'sticky', 576, 432, '초대 단계는 건너뛰기 가능', 6),
      item('note', 'text', 768, 448, '다음 회의까지:\n· 확인 메일 문구 A/B\n· 템플릿 3종 시안', 0, [272, 104]),
    ],
    links: [
      { id: 'l1', from: 'f1', to: 'f2' },
      { id: 'l2', from: 'f2', to: 'f3' },
      { id: 'l3', from: 'f3', to: 'f4' },
      { id: 'l4', from: 'f4', to: 'f5' },
      { id: 'l5', from: 'f3', to: 'f6' },
    ],
  };
}
