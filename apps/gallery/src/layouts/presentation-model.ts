import type { IconName } from '@neowave/core';
import { bounds, type Rect } from '../shared/canvas.ts';
import type { ArtKind } from './video-editor-model';

/*
 * 프레젠테이션(NW-L-PRESENTATION) — 문서 데이터와 순수 계산(React 없음). 예시 문서는 presentation-data.ts.
 * 슬라이드 한 장은 1280 × 720 좌표다. 썸네일 · 캔버스 · 발표 화면은 같은 좌표를 배율만 바꿔 그린다.
 */

export const SLIDE_W = 1280;
export const SLIDE_H = 720;
export const SLIDE: Rect = { x: 0, y: 0, w: SLIDE_W, h: SLIDE_H };
export const GRID = 8;

/** 슬라이드 안의 색 — 문서의 밝게/어둡게를 따르는 무채 4개 + 분류색 6개 */
export type DeckColor = 'ink' | 'muted' | 'soft' | 'paper' | 'cat-1' | 'cat-2' | 'cat-3' | 'cat-4' | 'cat-5' | 'cat-6';

/** 색 이름은 번호로 — 스타일 테마마다 실제 색이 달라 '파랑'이라고 부를 수 없다 */
export const COLORS: { value: DeckColor; label: string; color: string; on: string }[] = [
  { value: 'ink', label: '진한 글자색', color: 'var(--nw-ink)', on: 'var(--nw-card)' },
  { value: 'muted', label: '흐린 글자색', color: 'var(--nw-ink-muted)', on: 'var(--nw-card)' },
  { value: 'soft', label: '옅은 회색', color: 'var(--nw-surface)', on: 'var(--nw-ink)' },
  { value: 'paper', label: '종이색', color: 'var(--nw-card)', on: 'var(--nw-ink)' },
  { value: 'cat-1', label: '색 1', color: 'var(--nw-cat-1)', on: 'var(--nw-cat-content)' },
  { value: 'cat-2', label: '색 2', color: 'var(--nw-cat-2)', on: 'var(--nw-cat-content)' },
  { value: 'cat-3', label: '색 3', color: 'var(--nw-cat-3)', on: 'var(--nw-cat-content)' },
  { value: 'cat-4', label: '색 4', color: 'var(--nw-cat-4)', on: 'var(--nw-cat-content)' },
  { value: 'cat-5', label: '색 5', color: 'var(--nw-cat-5)', on: 'var(--nw-cat-content)' },
  { value: 'cat-6', label: '색 6', color: 'var(--nw-cat-6)', on: 'var(--nw-cat-content)' },
];
export const colorOf = (value: DeckColor) => COLORS.find((item) => item.value === value) ?? COLORS[0];

/** invert는 문서와 반대 모드(밝은 문서의 어두운 장) */
export type Background = 'paper' | 'soft' | 'invert' | 'tint-1' | 'tint-3' | 'tint-5';
export const BACKGROUNDS: { value: Background; label: string; color: string }[] = [
  { value: 'paper', label: '종이', color: 'var(--nw-card)' },
  { value: 'soft', label: '옅은 회색', color: 'var(--nw-surface)' },
  { value: 'invert', label: '반대 색', color: 'var(--nw-ink)' },
  { value: 'tint-1', label: '옅은 색 1', color: 'var(--nw-cat-1-soft)' },
  { value: 'tint-3', label: '옅은 색 3', color: 'var(--nw-cat-3-soft)' },
  { value: 'tint-5', label: '옅은 색 5', color: 'var(--nw-cat-5-soft)' },
];

export type TextAlign = 'start' | 'center' | 'end';
export interface TextStyle {
  text: string;
  /** 글자 크기(슬라이드 좌표 px) */
  size: number;
  bold: boolean;
  align: TextAlign;
}

interface ElementBase extends Rect {
  id: string;
}
export interface TextElement extends ElementBase, TextStyle {
  kind: 'text';
  color: DeckColor;
  /** 줄마다 점을 붙인다 */
  list: boolean;
}
export type ShapeKind = 'rect' | 'round' | 'ellipse' | 'triangle' | 'arrow' | 'line';
export interface ShapeElement extends ElementBase, TextStyle {
  kind: 'shape';
  shape: ShapeKind;
  color: DeckColor;
}
export type SlideArt = Extract<ArtKind, 'ocean' | 'road' | 'mountain' | 'city' | 'forest' | 'portrait'>;
export interface ImageElement extends ElementBase {
  kind: 'image';
  art: SlideArt;
  rounded: boolean;
}
export type ChartKind = 'bar' | 'line' | 'donut';
export interface ChartRow {
  id: string;
  label: string;
  value: number;
}
export interface ChartElement extends ElementBase {
  kind: 'chart';
  chart: ChartKind;
  rows: ChartRow[];
  /** 막대 · 선의 색. 원은 조각마다 분류색 */
  color: DeckColor;
}
export type SlideElement = TextElement | ShapeElement | ImageElement | ChartElement;
export type ElementPatch = Partial<Omit<TextElement, 'kind' | 'id'>> &
  Partial<Omit<ShapeElement, 'kind' | 'id'>> &
  Partial<Omit<ImageElement, 'kind' | 'id'>> &
  Partial<Omit<ChartElement, 'kind' | 'id'>>;

export type Transition = 'none' | 'fade' | 'push' | 'zoom';
export const TRANSITIONS: { value: Transition; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'fade', label: '서서히' },
  { value: 'push', label: '밀어내기' },
  { value: 'zoom', label: '확대' },
];

export interface Slide {
  id: string;
  background: Background;
  elements: SlideElement[];
  /** 발표자 메모 */
  notes: string;
  /** 발표할 때 건너뛴다 */
  hidden: boolean;
  transition: Transition;
}

export interface Deck {
  mode: 'light' | 'dark';
  slides: Slide[];
}

export const SHAPES: { shape: ShapeKind; label: string; icon: IconName; size: [number, number] }[] = [
  { shape: 'rect', label: '사각형', icon: 'square', size: [320, 180] },
  { shape: 'round', label: '둥근 사각형', icon: 'app-window', size: [320, 160] },
  { shape: 'ellipse', label: '원', icon: 'circle', size: [220, 220] },
  { shape: 'triangle', label: '삼각형', icon: 'triangle', size: [240, 208] },
  { shape: 'arrow', label: '화살표', icon: 'move-right', size: [280, 120] },
  { shape: 'line', label: '선', icon: 'minus', size: [400, 16] },
];
export const ARTS: { art: SlideArt; label: string }[] = [
  { art: 'mountain', label: '산' },
  { art: 'ocean', label: '해변' },
  { art: 'road', label: '도로' },
  { art: 'city', label: '도시' },
  { art: 'forest', label: '숲' },
  { art: 'portrait', label: '인물' },
];
export const CHARTS: { chart: ChartKind; label: string; icon: IconName }[] = [
  { chart: 'bar', label: '막대', icon: 'chart-column' },
  { chart: 'line', label: '선', icon: 'chart-line' },
  { chart: 'donut', label: '원', icon: 'chart-pie' },
];

export const shapeInfo = (shape: ShapeKind) => SHAPES.find((item) => item.shape === shape) ?? SHAPES[0];
export const hasText = (element: SlideElement): element is TextElement | ShapeElement =>
  element.kind === 'text' || (element.kind === 'shape' && element.shape !== 'line');

const short = (text: string, length = 40) => {
  const flat = text.trim().replace(/\s+/g, ' ');
  return flat.length > length ? `${flat.slice(0, length)}…` : flat;
};

/** 화면 낭독기 · 알림용 이름 */
export function describe(element: SlideElement): string {
  if (element.kind === 'image') return `${ARTS.find((item) => item.art === element.art)?.label ?? ''} 그림`;
  if (element.kind === 'chart') return `${CHARTS.find((item) => item.chart === element.chart)?.label ?? ''} 차트`;
  const name = element.kind === 'text' ? '글상자' : shapeInfo(element.shape).label;
  return element.text.trim() ? `${name} "${short(element.text)}"` : element.kind === 'text' ? `빈 ${name}` : name;
}

/** 슬라이드 이름 — 제목 크기(32 이상)의 글 가운데 맨 위, 그런 글이 없으면 가장 큰 글. 글이 없으면 빈 문자열 */
export function slideTitle(slide: Slide): string {
  const texts = slide.elements.filter((element): element is TextElement | ShapeElement => hasText(element) && Boolean(element.text.trim()));
  if (!texts.length) return '';
  const heads = texts.filter((element) => element.size >= 32);
  const title = heads.length ? heads.reduce((best, element) => (element.y < best.y ? element : best)) : texts.reduce((best, element) => (element.size > best.size ? element : best));
  return short(title.text);
}

/* ---- 만들기 -------------------------------------------------------------------- */

export type MakeId = (prefix: string) => string;

export const makeSlide = (id: string, elements: SlideElement[], rest: Partial<Omit<Slide, 'id' | 'elements'>> = {}): Slide => ({
  background: 'paper',
  notes: '',
  hidden: false,
  transition: 'fade',
  ...rest,
  id,
  elements,
});

export const textElement = (id: string, rect: Rect, text: string, style: Partial<Omit<TextElement, 'id' | 'kind' | keyof Rect>> = {}): TextElement => ({
  size: 28,
  bold: false,
  align: 'start',
  color: 'ink',
  list: false,
  ...style,
  id,
  kind: 'text',
  ...rect,
  text,
});

export const shapeElement = (
  id: string,
  rect: Rect,
  shape: ShapeKind,
  style: Partial<Omit<ShapeElement, 'id' | 'kind' | 'shape' | keyof Rect>> = {},
): ShapeElement => ({
  text: '',
  size: 24,
  bold: false,
  align: 'center',
  color: 'cat-1',
  ...style,
  id,
  kind: 'shape',
  shape,
  ...rect,
});

export const chartElement = (id: string, rect: Rect, chart: ChartKind, rows: [string, number][], newId: MakeId): ChartElement => ({
  id,
  kind: 'chart',
  ...rect,
  chart,
  color: 'cat-1',
  rows: rows.map(([label, value]) => ({ id: newId('row'), label, value })),
});

export const STARTER_ROWS: [string, number][] = [
  ['1분기', 42],
  ['2분기', 58],
  ['3분기', 51],
  ['4분기', 76],
];

/** 가운데 놓는 자리. 이미 같은 자리에 무언가 있으면 24px씩 비켜선다 */
export function freeSpot(slide: Slide, w: number, h: number): Rect {
  let x = Math.round((SLIDE_W - w) / 2);
  let y = Math.round((SLIDE_H - h) / 2);
  while (slide.elements.some((element) => element.x === x && element.y === y) && x + w + 24 <= SLIDE_W && y + h + 24 <= SLIDE_H) {
    x += 24;
    y += 24;
  }
  return { x, y, w, h };
}

export type TemplateId = 'title' | 'body' | 'columns' | 'image' | 'chart' | 'section' | 'blank';

export const TEMPLATES: { id: TemplateId; label: string }[] = [
  { id: 'title', label: '제목' },
  { id: 'body', label: '제목과 본문' },
  { id: 'columns', label: '두 칸' },
  { id: 'image', label: '그림과 글' },
  { id: 'chart', label: '차트' },
  { id: 'section', label: '구역 나누기' },
  { id: 'blank', label: '빈 슬라이드' },
];

/** 본문 슬라이드의 제목 자리 */
export const HEAD: Rect = { x: 80, y: 64, w: 1120, h: 80 };

export function buildTemplate(template: TemplateId, newId: MakeId): Slide {
  const id = () => newId('el');
  const head = (text = '제목') => textElement(id(), HEAD, text, { size: 48, bold: true });
  const slide = (elements: SlideElement[], rest?: Partial<Omit<Slide, 'id' | 'elements'>>) => makeSlide(newId('slide'), elements, rest);
  switch (template) {
    case 'title':
      return slide([
        textElement(id(), { x: 80, y: 256, w: 1120, h: 112 }, '발표 제목', { size: 80, bold: true }),
        textElement(id(), { x: 80, y: 392, w: 1120, h: 56 }, '부제목 · 발표자 · 날짜', { color: 'muted' }),
      ]);
    case 'body':
      return slide([head(), textElement(id(), { x: 80, y: 184, w: 1120, h: 440 }, '첫 번째 내용\n두 번째 내용\n세 번째 내용', { size: 32, list: true })]);
    case 'columns':
      return slide([
        head(),
        textElement(id(), { x: 80, y: 192, w: 536, h: 440 }, '왼쪽 내용', { list: true }),
        textElement(id(), { x: 664, y: 192, w: 536, h: 440 }, '오른쪽 내용', { list: true }),
      ]);
    case 'image':
      return slide([
        { id: id(), kind: 'image', x: 664, y: 64, w: 536, h: 592, art: 'mountain', rounded: true },
        textElement(id(), { x: 80, y: 216, w: 528, h: 128 }, '그림과 함께\n말할 제목', { size: 48, bold: true }),
        textElement(id(), { x: 80, y: 368, w: 528, h: 160 }, '그림이 말하지 못하는 것을 한두 문장으로 덧붙이세요.', { size: 26, color: 'muted' }),
      ]);
    case 'chart':
      return slide([head('숫자로 보기'), chartElement(id(), { x: 80, y: 184, w: 1120, h: 464 }, 'bar', STARTER_ROWS, newId)]);
    case 'section':
      return slide([textElement(id(), { x: 80, y: 296, w: 1120, h: 128 }, '새 구역', { size: 72, bold: true, align: 'center' })], { background: 'invert' });
    case 'blank':
      return slide([]);
  }
}

/* ---- 슬라이드 바꾸기(모두 새 Deck) ------------------------------------------------- */

export const patchSlide = (deck: Deck, id: string, change: (slide: Slide) => Partial<Slide>): Deck => ({
  ...deck,
  slides: deck.slides.map((slide) => (slide.id === id ? { ...slide, ...change(slide) } : slide)),
});

/** after 바로 뒤에(없으면 맨 끝) */
export function insertSlide(deck: Deck, slide: Slide, after: string | null): Deck {
  const at = deck.slides.findIndex((item) => item.id === after);
  const index = at < 0 ? deck.slides.length : at + 1;
  return { ...deck, slides: [...deck.slides.slice(0, index), slide, ...deck.slides.slice(index)] };
}

const copyElement = (element: SlideElement, newId: MakeId): SlideElement =>
  element.kind === 'chart'
    ? { ...element, id: newId('el'), rows: element.rows.map((row) => ({ ...row, id: newId('row') })) }
    : { ...element, id: newId('el') };

export function duplicateSlide(deck: Deck, id: string, newId: MakeId): { deck: Deck; id: string } {
  const source = deck.slides.find((slide) => slide.id === id);
  if (!source) return { deck, id };
  const copy: Slide = { ...source, id: newId('slide'), elements: source.elements.map((element) => copyElement(element, newId)) };
  return { deck: insertSlide(deck, copy, id), id: copy.id };
}

/** 지운 뒤 볼 슬라이드(다음, 없으면 앞). 마지막 한 장은 지우지 않는다 */
export function removeSlide(deck: Deck, id: string): { deck: Deck; next: string } {
  const at = deck.slides.findIndex((slide) => slide.id === id);
  if (at < 0 || deck.slides.length === 1) return { deck, next: id };
  const slides = deck.slides.filter((slide) => slide.id !== id);
  return { deck: { ...deck, slides }, next: slides[Math.min(at, slides.length - 1)].id };
}

export function moveSlide(deck: Deck, id: string, to: number): Deck {
  const from = deck.slides.findIndex((slide) => slide.id === id);
  const target = Math.min(deck.slides.length - 1, Math.max(0, to));
  if (from < 0 || from === target) return deck;
  const slides = deck.slides.filter((slide) => slide.id !== id);
  slides.splice(target, 0, deck.slides[from]);
  return { ...deck, slides };
}

/** 발표할 때 보이는 장 */
export const shownSlides = (deck: Deck) => deck.slides.filter((slide) => !slide.hidden);

/** 이 장부터 발표할 때의 시작 번호 — 숨긴 장이면 그다음 보이는 장 */
export function showStart(deck: Deck, id: string): number {
  const shown = shownSlides(deck);
  const at = deck.slides.findIndex((slide) => slide.id === id);
  const next = deck.slides.slice(Math.max(0, at)).find((slide) => !slide.hidden);
  return Math.max(0, next ? shown.indexOf(next) : shown.length - 1);
}

/* ---- 개체 바꾸기(한 장 안) ---------------------------------------------------------- */

/** 바뀐 값이 없으면 같은 slide를 돌려준다 — 되돌리기에 빈 단계가 남지 않게 */
/** 되돌리기 · 다시 하기로 달라진 장 — 보던 장이 달라졌으면 그 장, 아니면 되살아났거나 내용이 바뀐 첫 장. 순서 · 종이 색만 바뀌었으면 null */
export function changedSlide(before: Deck, after: Deck, current: string): string | null {
  const changed = after.slides.filter((slide) => !before.slides.includes(slide)).map((slide) => slide.id);
  return changed.includes(current) ? current : (changed[0] ?? null);
}

export function patchElements(slide: Slide, ids: readonly string[], change: (element: SlideElement) => ElementPatch): Slide {
  const elements = slide.elements.map((element) => {
    if (!ids.includes(element.id)) return element;
    const next = { ...element, ...change(element) } as SlideElement;
    return (Object.keys(next) as (keyof SlideElement)[]).every((key) => next[key] === element[key]) ? element : next;
  });
  return elements.every((element, index) => element === slide.elements[index]) ? slide : { ...slide, elements };
}

export const addElements = (slide: Slide, elements: SlideElement[]): Slide => ({ ...slide, elements: [...slide.elements, ...elements] });

export const removeElements = (slide: Slide, ids: readonly string[]): Slide => ({
  ...slide,
  elements: slide.elements.filter((element) => !ids.includes(element.id)),
});

/** 붙여넣기 · 복제 — 같은 자리에 있으면 빈 자리가 나올 때까지 24px씩 비켜서 */
export function pasteElements(slide: Slide, elements: readonly SlideElement[], newId: MakeId): { slide: Slide; ids: string[] } {
  let shift = 0;
  while (elements.some((element) => slide.elements.some((item) => item.x === element.x + shift && item.y === element.y + shift))) shift += 24;
  const copies = elements.map((element) => {
    const copy = copyElement(element, newId);
    return { ...copy, x: copy.x + shift, y: copy.y + shift };
  });
  return { slide: addElements(slide, copies), ids: copies.map((element) => element.id) };
}

export type Order = 'front' | 'forward' | 'backward' | 'back';

/** 그리는 순서(배열의 끝이 맨 앞). 여러 개를 함께 옮겨도 서로의 순서는 그대로 */
export function reorderElements(slide: Slide, ids: readonly string[], order: Order): Slide {
  const picked = slide.elements.filter((element) => ids.includes(element.id));
  const rest = slide.elements.filter((element) => !ids.includes(element.id));
  if (!picked.length || !rest.length) return slide;
  let elements: SlideElement[];
  if (order === 'front') elements = [...rest, ...picked];
  else if (order === 'back') elements = [...picked, ...rest];
  else {
    // 한 칸 — 고른 것이 고르지 않은 이웃 하나를 넘는다
    elements = [...slide.elements];
    const isPicked = (index: number) => ids.includes(elements[index].id);
    const swap = (a: number, b: number) => {
      [elements[a], elements[b]] = [elements[b], elements[a]];
    };
    if (order === 'forward') {
      for (let i = elements.length - 2; i >= 0; i -= 1) if (isPicked(i) && !isPicked(i + 1)) swap(i, i + 1);
    } else {
      for (let i = 1; i < elements.length; i += 1) if (isPicked(i) && !isPicked(i - 1)) swap(i, i - 1);
    }
  }
  return elements.every((element, index) => element === slide.elements[index]) ? slide : { ...slide, elements };
}

export type Align = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

/** 하나면 슬라이드에, 여럿이면 서로를 감싸는 상자에 맞춘다 */
export function alignElements(slide: Slide, ids: readonly string[], align: Align): Slide {
  const picked = slide.elements.filter((element) => ids.includes(element.id));
  const frame = picked.length > 1 ? bounds(picked) : SLIDE;
  if (!picked.length || !frame) return slide;
  return patchElements(slide, ids, (element) => {
    switch (align) {
      case 'left':
        return { x: frame.x };
      case 'center':
        return { x: Math.round(frame.x + (frame.w - element.w) / 2) };
      case 'right':
        return { x: frame.x + frame.w - element.w };
      case 'top':
        return { y: frame.y };
      case 'middle':
        return { y: Math.round(frame.y + (frame.h - element.h) / 2) };
      case 'bottom':
        return { y: frame.y + frame.h - element.h };
    }
  });
}

/** 양 끝은 두고 사이 간격을 같게. 셋부터 */
export function distributeElements(slide: Slide, ids: readonly string[], axis: 'x' | 'y'): Slide {
  const size = axis === 'x' ? 'w' : 'h';
  const picked = slide.elements.filter((element) => ids.includes(element.id)).sort((a, b) => a[axis] - b[axis]);
  if (picked.length < 3) return slide;
  const last = picked[picked.length - 1];
  const span = last[axis] + last[size] - picked[0][axis];
  const gap = (span - picked.reduce((sum, element) => sum + element[size], 0)) / (picked.length - 1);
  const place = new Map<string, number>();
  let at = picked[0][axis];
  for (const element of picked) {
    place.set(element.id, Math.round(at));
    at += element[size] + gap;
  }
  return patchElements(slide, ids, (element) => ({ [axis]: place.get(element.id) ?? element[axis] }));
}

/* ---- 발표 시간 ------------------------------------------------------------------- */

/** 메모를 소리 내어 읽는 시간(초) — 한국어 발표는 1분에 330자쯤 */
export const talkSeconds = (notes: string) => Math.round((notes.replace(/\s/g, '').length / 330) * 60);
