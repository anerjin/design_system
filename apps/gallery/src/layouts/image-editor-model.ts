/*
 * 이미지 편집기 모델 — 그림(폭 · 높이 · 레이어)과 바꾸기. React · DOM 없음(테스트 있음).
 * 레이어는 아래에서 위로 쌓인 배열이고, 모든 바꾸기는 새 객체를 돌려준다(되돌리기가 값을 그대로 쥔다).
 * 좌표: 그림 좌표 = 그림 왼쪽 위가 0,0인 px. 붓 자국은 레이어 안 좌표(nw × nh)라서 레이어를 옮기고 키우고 돌려도 따라간다.
 * 자르기는 픽셀을 버리지 않는다 — 그림 크기를 줄이고 레이어를 밀 뿐이라 바깥이 남아 있다.
 */
import type { Rect } from '../shared/canvas';
import { resizeRect, type Handle } from '../shared/transform.ts';
import { NO_ADJUST, type Adjust, type FilterId } from './image-editor-color.ts';

export type Blend = 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light' | 'darken' | 'lighten';

/** 섞기 — op은 canvas의 globalCompositeOperation */
export const BLENDS: readonly { value: Blend; label: string; op: GlobalCompositeOperation }[] = [
  { value: 'normal', label: '보통', op: 'source-over' },
  { value: 'multiply', label: '곱하기', op: 'multiply' },
  { value: 'screen', label: '스크린', op: 'screen' },
  { value: 'overlay', label: '오버레이', op: 'overlay' },
  { value: 'soft-light', label: '부드러운 빛', op: 'soft-light' },
  { value: 'darken', label: '어둡게', op: 'darken' },
  { value: 'lighten', label: '밝게', op: 'lighten' },
];

export type Point = readonly [x: number, y: number];

export interface Stroke {
  erase: boolean;
  color: string;
  /** 굵기 — 레이어 안 좌표 */
  size: number;
  points: readonly Point[];
}

interface LayerBase extends Rect {
  id: string;
  name: string;
  hidden: boolean;
  locked: boolean;
  /** 0–100 */
  opacity: number;
  blend: Blend;
}

export interface ImageLayer extends LayerBase {
  kind: 'image';
  /** 그림 자료의 열쇠 — 픽셀은 image-editor-render가 쥔다 */
  asset: string;
  nw: number;
  nh: number;
  /** 시계 방향 90° 몇 번 */
  turn: 0 | 1 | 2 | 3;
  /** 돌린 다음 좌우로 뒤집기 */
  flip: boolean;
  strokes: readonly Stroke[];
  adjust: Adjust;
  filter: FilterId;
  /** 필터 세기 0–100 */
  amount: number;
}

export interface PaintLayer extends LayerBase {
  kind: 'paint';
  nw: number;
  nh: number;
  strokes: readonly Stroke[];
}

export type TextAlign = 'left' | 'center' | 'right';

export interface TextLayer extends LayerBase {
  kind: 'text';
  text: string;
  size: number;
  color: string;
  bold: boolean;
  align: TextAlign;
}

export type ShapeKind = 'rect' | 'ellipse' | 'line' | 'arrow';

export interface ShapeLayer extends LayerBase {
  kind: 'shape';
  shape: ShapeKind;
  color: string;
  /** 속을 칠한다(사각형 · 원) */
  fill: boolean;
  /** 선 굵기 */
  stroke: number;
  /** 선 · 화살표의 시작 모서리 — 왼쪽 위가 아니면 뒤집는다 */
  startRight: boolean;
  startBottom: boolean;
}

export type Layer = ImageLayer | PaintLayer | TextLayer | ShapeLayer;

export interface Picture {
  w: number;
  h: number;
  layers: readonly Layer[];
}

export type Tool = 'select' | 'hand' | 'crop' | 'brush' | 'eraser' | 'text' | 'shape';

export const SHAPES: readonly { value: ShapeKind; label: string }[] = [
  { value: 'rect', label: '사각형' },
  { value: 'ellipse', label: '원' },
  { value: 'line', label: '선' },
  { value: 'arrow', label: '화살표' },
];

export const KIND_LABEL: Record<Layer['kind'], string> = { image: '그림', paint: '붓', text: '글', shape: '도형' };

/** 글 한 줄의 높이 = 글자 크기 × */
export const LINE_HEIGHT = 1.3;
const MIN_SIDE = 8;

type NewId = (prefix: string) => string;

/* ---- 만들기 ------------------------------------------------------------------- */
/** rect로 다른 레이어를 줘도 자리만 가져온다 */
const base = (id: string, name: string, { x, y, w, h }: Rect) => ({ id, name, x, y, w, h, hidden: false, locked: false, opacity: 100, blend: 'normal' as const });

export const imageLayer = (id: string, name: string, asset: string, nw: number, nh: number, rect: Rect = { x: 0, y: 0, w: nw, h: nh }): ImageLayer => ({
  ...base(id, name, rect),
  kind: 'image',
  asset,
  nw,
  nh,
  turn: 0,
  flip: false,
  strokes: [],
  adjust: NO_ADJUST,
  filter: 'none',
  amount: 100,
});

export const paintLayer = (id: string, name: string, picture: Pick<Picture, 'w' | 'h'>): PaintLayer => ({
  ...base(id, name, { x: 0, y: 0, w: picture.w, h: picture.h }),
  kind: 'paint',
  nw: picture.w,
  nh: picture.h,
  strokes: [],
});

export type TextStyle = Pick<TextLayer, 'size' | 'color' | 'bold' | 'align'>;
export const textLayer = (id: string, rect: Rect, text: string, style: TextStyle): TextLayer => ({ ...base(id, '글', rect), kind: 'text', text, ...style });

export type ShapeStyle = Pick<ShapeLayer, 'color' | 'fill' | 'stroke'>;
/** 끌기 시작점 → 끝점. 선 · 화살표는 방향을 기억한다 */
export function shapeLayer(id: string, name: string, shape: ShapeKind, from: Point, to: Point, style: ShapeStyle): ShapeLayer {
  return {
    ...base(id, name, { x: Math.min(from[0], to[0]), y: Math.min(from[1], to[1]), w: Math.abs(to[0] - from[0]), h: Math.abs(to[1] - from[1]) }),
    kind: 'shape',
    shape,
    startRight: to[0] < from[0],
    startBottom: to[1] < from[1],
    ...style,
  };
}

export const isLine = (layer: Layer): layer is ShapeLayer & { shape: 'line' | 'arrow' } => layer.kind === 'shape' && (layer.shape === 'line' || layer.shape === 'arrow');

/** 선의 두 끝 */
export const lineEnds = (layer: ShapeLayer): [Point, Point] => {
  const [left, right] = [layer.x, layer.x + layer.w];
  const [top, bottom] = [layer.y, layer.y + layer.h];
  return [
    [layer.startRight ? right : left, layer.startBottom ? bottom : top],
    [layer.startRight ? left : right, layer.startBottom ? top : bottom],
  ];
};

/** 같은 이름이 있으면 번호를 붙인다 — '붓', '붓 2' */
export function layerName(picture: Picture, name: string): string {
  const used = new Set(picture.layers.map((layer) => layer.name));
  if (!used.has(name)) return name;
  let n = 2;
  while (used.has(`${name} ${n}`)) n += 1;
  return `${name} ${n}`;
}

/** 목록에 보이는 이름 — 글 레이어는 적힌 글 */
export const layerTitle = (layer: Layer) => (layer.kind === 'text' && layer.name === '글' ? layer.text.trim().split('\n')[0].slice(0, 24) || '빈 글' : layer.name);

/* ---- 레이어 바꾸기 --------------------------------------------------------------- */
export const layerOf = (picture: Picture, id: string | null | undefined) => picture.layers.find((layer) => layer.id === id);

export function patchLayer<T extends Layer>(picture: Picture, id: string, patch: Partial<T>): Picture {
  return { ...picture, layers: picture.layers.map((layer) => (layer.id === id ? ({ ...layer, ...patch } as Layer) : layer)) };
}

/** 같은 id의 레이어를 통째로 바꾼다 */
export const replaceLayer = (picture: Picture, layer: Layer): Picture => ({ ...picture, layers: picture.layers.map((item) => (item.id === layer.id ? layer : item)) });

/** above 바로 위에(없으면 맨 위에) 넣는다 */
export function addLayer(picture: Picture, layer: Layer, above?: string | null): Picture {
  const at = picture.layers.findIndex((item) => item.id === above);
  const to = at < 0 ? picture.layers.length : at + 1;
  return { ...picture, layers: [...picture.layers.slice(0, to), layer, ...picture.layers.slice(to)] };
}

/** 지우고, 다음에 고를 레이어(바로 아래, 없으면 위) */
export function removeLayer(picture: Picture, id: string): { picture: Picture; next: string | null } {
  const at = picture.layers.findIndex((layer) => layer.id === id);
  if (at < 0) return { picture, next: null };
  const layers = picture.layers.filter((layer) => layer.id !== id);
  return { picture: { ...picture, layers }, next: (layers[at - 1] ?? layers[at])?.id ?? null };
}

export function duplicateLayer(picture: Picture, id: string, newId: NewId): { picture: Picture; id: string | null } {
  const source = layerOf(picture, id);
  if (!source) return { picture, id: null };
  const shift = source.kind === 'paint' ? 0 : 24;
  const copy = { ...source, id: newId('layer'), name: source.kind === 'text' ? source.name : layerName(picture, source.name), x: source.x + shift, y: source.y + shift, locked: false };
  return { picture: addLayer(picture, copy, id), id: copy.id };
}

/** 쌓인 순서 바꾸기 — to는 아래에서부터의 자리 */
export function moveLayer(picture: Picture, id: string, to: number): Picture {
  const layer = layerOf(picture, id);
  const rest = picture.layers.filter((item) => item.id !== id);
  const at = Math.min(rest.length, Math.max(0, to));
  if (!layer || picture.layers[at]?.id === id) return picture;
  return { ...picture, layers: [...rest.slice(0, at), layer, ...rest.slice(at)] };
}

/* ---- 돌리기 · 뒤집기 --------------------------------------------------------------- */
const fills = (picture: Picture, layer: Layer) => layer.x === 0 && layer.y === 0 && layer.w === picture.w && layer.h === picture.h;

/** 시계 방향 90°. 그림을 꽉 채운 레이어(배경 사진)면 그림의 폭 · 높이도 바뀌고, 나머지는 가운데에서 떨어진 만큼 그대로 */
export function turnLayer(picture: Picture, id: string): Picture {
  const layer = layerOf(picture, id);
  if (layer?.kind !== 'image') return picture;
  const turn = ((layer.turn + (layer.flip ? 3 : 1)) % 4) as ImageLayer['turn'];
  if (!fills(picture, layer)) {
    const cx = layer.x + layer.w / 2;
    const cy = layer.y + layer.h / 2;
    return patchLayer<ImageLayer>(picture, id, { turn, x: cx - layer.h / 2, y: cy - layer.w / 2, w: layer.h, h: layer.w });
  }
  const [w, h] = [picture.h, picture.w];
  const [dx, dy] = [(w - picture.w) / 2, (h - picture.h) / 2];
  return {
    w,
    h,
    layers: picture.layers.map((item) => (item.id === id ? { ...layer, turn, w, h } : { ...item, x: item.x + dx, y: item.y + dy })),
  };
}

export function flipLayer(picture: Picture, id: string): Picture {
  const layer = layerOf(picture, id);
  return layer?.kind === 'image' ? patchLayer<ImageLayer>(picture, id, { flip: !layer.flip }) : picture;
}

/** 그림 좌표 → 레이어 안 좌표(붓 자국이 사는 곳) */
export function toLayer(layer: ImageLayer | PaintLayer, x: number, y: number): Point {
  let px = x - (layer.x + layer.w / 2);
  let py = y - (layer.y + layer.h / 2);
  let [w, h] = [layer.w, layer.h];
  if (layer.kind === 'image') {
    if (layer.flip) px = -px;
    for (let i = 0; i < layer.turn; i += 1) [px, py] = [py, -px];
    if (layer.turn % 2) [w, h] = [h, w];
  }
  return [(px / w + 0.5) * layer.nw, (py / h + 0.5) * layer.nh];
}

/** 레이어 안 1px이 그림에서 몇 px인지 */
export const layerScale = (layer: ImageLayer | PaintLayer) => (layer.kind === 'image' && layer.turn % 2 ? layer.h : layer.w) / layer.nw;

/* ---- 붓 · 지우개 ------------------------------------------------------------------ */
/** 점 사이가 너무 가까우면 건너뛴다 */
export function addPoint(points: readonly Point[], point: Point, gap: number): readonly Point[] {
  const last = points[points.length - 1];
  return last && Math.hypot(point[0] - last[0], point[1] - last[1]) < gap ? points : [...points, point];
}

/** 붓이 칠할 레이어 — 고른 붓 레이어면 거기, 아니면 null(새로 만든다) */
export const brushTarget = (picture: Picture, id: string | null): PaintLayer | null => {
  const layer = layerOf(picture, id);
  return layer?.kind === 'paint' && !layer.locked && !layer.hidden ? layer : null;
};

/** 지우개가 지울 레이어와, 지울 수 없을 때의 까닭 */
export function eraseTarget(picture: Picture, id: string | null): { layer: ImageLayer | PaintLayer | null; problem: string | null } {
  const layer = layerOf(picture, id);
  if (!layer) return { layer: null, problem: '지울 레이어를 먼저 골라 주세요.' };
  if (layer.kind !== 'image' && layer.kind !== 'paint') return { layer: null, problem: '글과 도형은 지우개로 지울 수 없어요. 레이어를 지워 주세요.' };
  if (layer.hidden) return { layer: null, problem: '숨긴 레이어예요. 보이게 한 다음 지워 주세요.' };
  if (layer.locked) return { layer: null, problem: '잠긴 레이어예요. 잠금을 풀고 지워 주세요.' };
  return { layer, problem: null };
}

export const addStroke = (picture: Picture, id: string, stroke: Stroke): Picture => {
  const layer = layerOf(picture, id);
  return layer?.kind === 'image' || layer?.kind === 'paint' ? patchLayer<ImageLayer | PaintLayer>(picture, id, { strokes: [...layer.strokes, stroke] }) : picture;
};

/** 칠한 곳을 감싸는 상자(그림 좌표) — 붓 레이어를 골랐을 때의 테두리 */
export function paintedRect(layer: PaintLayer): Rect | null {
  const drawn = layer.strokes.filter((stroke) => !stroke.erase);
  if (!drawn.length) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const stroke of drawn) {
    for (const [x, y] of stroke.points) {
      left = Math.min(left, x - stroke.size / 2);
      top = Math.min(top, y - stroke.size / 2);
      right = Math.max(right, x + stroke.size / 2);
      bottom = Math.max(bottom, y + stroke.size / 2);
    }
  }
  const [sx, sy] = [layer.w / layer.nw, layer.h / layer.nh];
  return { x: layer.x + left * sx, y: layer.y + top * sy, w: (right - left) * sx, h: (bottom - top) * sy };
}

/** 고른 레이어의 테두리 */
export const outlineOf = (layer: Layer): Rect => (layer.kind === 'paint' ? paintedRect(layer) : null) ?? { x: layer.x, y: layer.y, w: layer.w, h: layer.h };

/* ---- 누른 곳의 레이어 ---------------------------------------------------------------- */
/** 점에서 선분까지의 거리 */
export function distanceToLine([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

function covers(layer: Layer, x: number, y: number, reach: number): boolean {
  if (layer.kind === 'paint') {
    const point = toLayer(layer, x, y);
    const slack = reach / layerScale(layer);
    return layer.strokes.some((stroke) => !stroke.erase && stroke.points.some((at, i) => distanceToLine(point, stroke.points[Math.max(0, i - 1)], at) <= stroke.size / 2 + slack));
  }
  if (isLine(layer)) return distanceToLine([x, y], ...lineEnds(layer)) <= layer.stroke / 2 + reach;
  const inside = x >= layer.x - reach && x <= layer.x + layer.w + reach && y >= layer.y - reach && y <= layer.y + layer.h + reach;
  if (!inside || layer.kind !== 'shape') return inside;
  const edge = layer.stroke / 2 + reach;
  if (layer.shape === 'ellipse') {
    const [rx, ry] = [layer.w / 2, layer.h / 2];
    const [dx, dy] = [x - layer.x - rx, y - layer.y - ry];
    const outer = Math.hypot(dx / (rx + edge), dy / (ry + edge)) <= 1;
    return outer && (layer.fill || rx <= edge || ry <= edge || Math.hypot(dx / (rx - edge), dy / (ry - edge)) >= 1);
  }
  return layer.fill || Math.min(x - layer.x, layer.x + layer.w - x, y - layer.y, layer.y + layer.h - y) <= edge;
}

/** 맨 위에서부터 그 점에 닿는 레이어. 숨긴 것 · 잠긴 것은 지나친다 */
export function hitLayer(picture: Picture, x: number, y: number, reach = 0): Layer | null {
  for (let i = picture.layers.length - 1; i >= 0; i -= 1) {
    const layer = picture.layers[i];
    if (!layer.hidden && !layer.locked && covers(layer, x, y, reach)) return layer;
  }
  return null;
}

/* ---- 자르기 ---------------------------------------------------------------------- */
export interface CropRatio {
  id: string;
  label: string;
  /** 폭 ÷ 높이. null = 자유, 'original' = 지금 그림의 비율 */
  ratio: number | 'original' | null;
}

export const CROP_RATIOS: readonly CropRatio[] = [
  { id: 'free', label: '자유', ratio: null },
  { id: 'original', label: '원본', ratio: 'original' },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

export const ratioValue = (picture: Pick<Picture, 'w' | 'h'>, id: string): number | null => {
  const ratio = CROP_RATIOS.find((item) => item.id === id)?.ratio ?? null;
  return ratio === 'original' ? picture.w / picture.h : ratio;
};

/** around의 가운데에 그 비율로 들어가는 가장 큰 상자 */
export function fitRatio(around: Rect, ratio: number | null): Rect {
  if (!ratio) return around;
  const w = Math.min(around.w, around.h * ratio);
  const h = w / ratio;
  return { x: around.x + (around.w - w) / 2, y: around.y + (around.h - h) / 2, w, h };
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(min, max), Math.max(min, value));

/** 크기는 그대로, 그림 안으로 */
export const keepInside = (rect: Rect, picture: Pick<Picture, 'w' | 'h'>): Rect => {
  const w = clamp(rect.w, 1, picture.w);
  const h = clamp(rect.h, 1, picture.h);
  return { w, h, x: clamp(rect.x, 0, picture.w - w), y: clamp(rect.y, 0, picture.h - h) };
};

/** 자르기 손잡이를 끈다 — 그림 밖으로 나가지 않고, 비율이 있으면 지킨다(비율일 때는 모서리 손잡이만 쓴다) */
export function resizeCrop(start: Rect, handle: Handle, dx: number, dy: number, picture: Pick<Picture, 'w' | 'h'>, ratio: number | null): Rect {
  const west = handle.includes('w');
  const north = handle.includes('n');
  const next = resizeRect(start, handle, dx, dy, { min: MIN_SIDE, ratio });
  if (!ratio) {
    const left = clamp(next.x, 0, picture.w);
    const top = clamp(next.y, 0, picture.h);
    return { x: left, y: top, w: Math.min(picture.w, next.x + next.w) - left, h: Math.min(picture.h, next.y + next.h) - top };
  }
  const roomW = west ? start.x + start.w : picture.w - start.x;
  const roomH = north ? start.y + start.h : picture.h - start.y;
  const w = Math.min(next.w, roomW, roomH * ratio);
  const h = w / ratio;
  return { w, h, x: west ? start.x + start.w - w : start.x, y: north ? start.y + start.h - h : start.y };
}

export function cropPicture(picture: Picture, rect: Rect): Picture {
  const inside = keepInside(rect, picture);
  const [x, y, w, h] = [Math.round(inside.x), Math.round(inside.y), Math.max(1, Math.round(inside.w)), Math.max(1, Math.round(inside.h))];
  if (x === 0 && y === 0 && w === picture.w && h === picture.h) return picture;
  return { w, h, layers: picture.layers.map((layer) => ({ ...layer, x: layer.x - x, y: layer.y - y })) };
}

/* ---- 글 -------------------------------------------------------------------------- */
/** 폭에 맞춰 줄을 나눈다 — 낱말에서, 낱말이 폭보다 길면 글자에서 */
export function wrapText(text: string, width: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/(?<=\s)/)) {
      if (measure((line + word).trimEnd()) <= width) {
        line += word;
        continue;
      }
      if (line.trim()) lines.push(line.trimEnd());
      line = '';
      for (const letter of word) {
        if (line && measure((line + letter).trimEnd()) > width) {
          lines.push(line);
          line = '';
        }
        line += letter;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/* ---- 들여오기 --------------------------------------------------------------------- */
/** 그림 가운데에, 80% 안에 들어가게 */
export function importRect(picture: Pick<Picture, 'w' | 'h'>, nw: number, nh: number, at?: Point): Rect {
  const k = Math.min(1, (picture.w * 0.8) / nw, (picture.h * 0.8) / nh);
  const [w, h] = [Math.round(nw * k), Math.round(nh * k)];
  const [cx, cy] = at ?? [picture.w / 2, picture.h / 2];
  return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
}

/** 비교의 '전' — 같은 크기로 자른 원래 그림만(보정 · 필터 · 지우개 없이, 얹은 것 없이) */
export function beforePicture(picture: Picture): Picture {
  const photo = picture.layers.find((layer): layer is ImageLayer => layer.kind === 'image');
  return {
    ...picture,
    layers: photo ? [{ ...photo, hidden: false, opacity: 100, blend: 'normal', strokes: [], adjust: NO_ADJUST, filter: 'none' }] : [],
  };
}

/** 보정할 그림 — 고른 그림, 아니면 맨 아래 그림 */
export const gradeTarget = (picture: Picture, id: string | null): ImageLayer | null => {
  const picked = layerOf(picture, id);
  return picked?.kind === 'image' ? picked : (picture.layers.find((layer): layer is ImageLayer => layer.kind === 'image') ?? null);
};
