/*
 * SVG 스튜디오(NW-L-SVG-STUDIO)의 모델 — React 없이 테스트한다(svg-studio-model.test.mjs).
 *
 *   디자인    레이어(SVG 묶음) 여러 개 + 색 견본(slot → 색). 도형은 견본 이름으로 칠해서 색을 한 번에 바꾼다
 *   움직임    레이어마다 기본 동작 하나(MOTIONS) + 시작 · 길이 · 곡선. 전체 길이(total) 한 바퀴 안에 놓인다
 *   키프레임  motionFrames — 미리보기(Web Animations)와 내보낸 SVG(CSS @keyframes)가 같은 값을 쓴다
 *   요청      applyRequest — "눈을 깜빡이게", "색을 따뜻하게"처럼 채팅으로 고치기(데모: 낱말로 알아듣는다)
 */

/* ---- 디자인 ----------------------------------------------------------------------------- */

export type DesignKind = 'logo' | 'character' | 'icon';
export type DesignStyle = 'flat' | 'line' | 'duo';

export const KINDS: { value: DesignKind; label: string }[] = [
  { value: 'logo', label: '로고' },
  { value: 'character', label: '캐릭터' },
  { value: 'icon', label: '아이콘' },
];
export const STYLES: { value: DesignStyle; label: string }[] = [
  { value: 'flat', label: '면' },
  { value: 'line', label: '선' },
  { value: 'duo', label: '두 색' },
];

/** 칠하기 — 색 견본의 이름, 또는 칠하지 않음 */
export type Paint = string | 'none';

interface ShapeBase {
  fill?: Paint;
  stroke?: Paint;
  /** 선 굵기(그림 좌표) */
  width?: number;
  opacity?: number;
}
export type Shape =
  | (ShapeBase & { tag: 'circle'; cx: number; cy: number; r: number })
  | (ShapeBase & { tag: 'ellipse'; cx: number; cy: number; rx: number; ry: number })
  | (ShapeBase & { tag: 'rect'; x: number; y: number; w: number; h: number; rx?: number })
  | (ShapeBase & { tag: 'path'; d: string })
  | (ShapeBase & { tag: 'text'; x: number; y: number; text: string; size: number; weight?: number });

export interface Swatch {
  slot: string;
  label: string;
  /** #rrggbb */
  color: string;
}

export interface Layer {
  id: string;
  name: string;
  /** 이 레이어를 품은 묶음 — 묶음이 움직이면 같이 움직인다(얼굴이 떠오르는 동안 눈은 깜빡인다) */
  parent?: string;
  shapes: Shape[];
  /** 움직임의 중심 — 묶음 상자 안의 비율(0–1) */
  origin?: [number, number];
  hidden?: boolean;
  motion: Motion | null;
}

export interface Design {
  /** 어느 밑그림에서 왔나(art) */
  base: string;
  title: string;
  kind: DesignKind;
  style: DesignStyle;
  /** 정사각 그림판 한 변 */
  size: number;
  palette: Swatch[];
  /** 아래에서 위로 그린다. 묶음 안의 레이어는 묶음의 도형 위에, 같은 묶음끼리는 이 순서로 */
  layers: Layer[];
  /** 한 바퀴의 길이(ms) */
  total: number;
}

/* ---- 움직임 ----------------------------------------------------------------------------- */

export type MotionPreset = 'float' | 'bounce' | 'pulse' | 'wiggle' | 'spin' | 'blink' | 'pop' | 'fade' | 'draw';
export type MotionEasing = 'smooth' | 'spring' | 'linear' | 'inout';

export interface Motion {
  preset: MotionPreset;
  /** 한 바퀴 안에서 시작하는 때(ms) */
  delay: number;
  duration: number;
  easing: MotionEasing;
}

export interface MotionInfo {
  id: MotionPreset;
  label: string;
  /** 처음 고를 때의 길이 · 곡선 · 중심 */
  duration: number;
  easing: MotionEasing;
  origin: [number, number];
}

export const MOTIONS: MotionInfo[] = [
  { id: 'float', label: '떠오르기', duration: 2000, easing: 'inout', origin: [0.5, 0.5] },
  { id: 'bounce', label: '통통', duration: 900, easing: 'smooth', origin: [0.5, 1] },
  { id: 'pulse', label: '두근', duration: 1000, easing: 'inout', origin: [0.5, 0.5] },
  { id: 'wiggle', label: '흔들기', duration: 1200, easing: 'inout', origin: [0.5, 1] },
  { id: 'spin', label: '회전', duration: 2400, easing: 'linear', origin: [0.5, 0.5] },
  { id: 'blink', label: '깜빡임', duration: 400, easing: 'inout', origin: [0.5, 0.5] },
  { id: 'pop', label: '튀어나오기', duration: 700, easing: 'spring', origin: [0.5, 0.5] },
  { id: 'fade', label: '나타나기', duration: 800, easing: 'smooth', origin: [0.5, 0.5] },
  { id: 'draw', label: '선 그리기', duration: 1600, easing: 'inout', origin: [0.5, 0.5] },
];
export const motionInfo = (preset: MotionPreset) => MOTIONS.find((item) => item.id === preset)!;

export const EASINGS: { value: MotionEasing; label: string; css: string }[] = [
  { value: 'smooth', label: '부드럽게', css: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  { value: 'inout', label: '천천히 시작 · 끝', css: 'cubic-bezier(0.65, 0, 0.35, 1)' },
  { value: 'spring', label: '튕기듯', css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { value: 'linear', label: '일정하게', css: 'linear' },
];
export const easingCss = (easing: MotionEasing) => EASINGS.find((item) => item.value === easing)!.css;

export const TOTAL_RANGE = { min: 1000, max: 8000, step: 100 };
export const DURATION_RANGE = { min: 200, max: 6000, step: 100 };

/** 한 동작의 키프레임(자기 시간 0–1). 처음과 끝은 쉬는 모양 — 한 바퀴가 이어 붙는다 */
type Frame = { at: number; props: Record<string, string> };
const PRESET_FRAMES: Record<MotionPreset, Frame[]> = {
  float: [
    { at: 0, props: { transform: 'translateY(0px)' } },
    { at: 0.5, props: { transform: 'translateY(-10px)' } },
    { at: 1, props: { transform: 'translateY(0px)' } },
  ],
  bounce: [
    { at: 0, props: { transform: 'translateY(0px) scale(1, 1)' } },
    { at: 0.15, props: { transform: 'translateY(0px) scale(1.08, 0.92)' } },
    { at: 0.45, props: { transform: 'translateY(-22px) scale(0.96, 1.05)' } },
    { at: 0.75, props: { transform: 'translateY(0px) scale(1.06, 0.94)' } },
    { at: 1, props: { transform: 'translateY(0px) scale(1, 1)' } },
  ],
  pulse: [
    { at: 0, props: { transform: 'scale(1)' } },
    { at: 0.3, props: { transform: 'scale(1.12)' } },
    { at: 0.55, props: { transform: 'scale(0.98)' } },
    { at: 1, props: { transform: 'scale(1)' } },
  ],
  wiggle: [
    { at: 0, props: { transform: 'rotate(0deg)' } },
    { at: 0.25, props: { transform: 'rotate(-9deg)' } },
    { at: 0.5, props: { transform: 'rotate(8deg)' } },
    { at: 0.75, props: { transform: 'rotate(-4deg)' } },
    { at: 1, props: { transform: 'rotate(0deg)' } },
  ],
  spin: [
    { at: 0, props: { transform: 'rotate(0deg)' } },
    { at: 1, props: { transform: 'rotate(360deg)' } },
  ],
  blink: [
    { at: 0, props: { transform: 'scaleY(1)' } },
    { at: 0.5, props: { transform: 'scaleY(0.1)' } },
    { at: 1, props: { transform: 'scaleY(1)' } },
  ],
  pop: [
    { at: 0, props: { transform: 'scale(0)', opacity: '0' } },
    { at: 0.6, props: { transform: 'scale(1.12)', opacity: '1' } },
    { at: 1, props: { transform: 'scale(1)', opacity: '1' } },
  ],
  fade: [
    { at: 0, props: { transform: 'translateY(8px)', opacity: '0' } },
    { at: 1, props: { transform: 'translateY(0px)', opacity: '1' } },
  ],
  // 도형은 pathLength="1" · stroke-dasharray 1 — 묶음의 dashoffset이 자식에게 물려진다
  draw: [
    { at: 0, props: { strokeDashoffset: '1', fillOpacity: '0' } },
    { at: 0.75, props: { strokeDashoffset: '0', fillOpacity: '0' } },
    { at: 1, props: { strokeDashoffset: '0', fillOpacity: '1' } },
  ],
};

/** 나타나는 동작은 한 바퀴의 처음(시작 전)에 숨어 있다 — 쉬는 모양이 다르다 */
const ENTERS: readonly MotionPreset[] = ['pop', 'fade', 'draw'];
export const isEntrance = (preset: MotionPreset) => ENTERS.includes(preset);

export interface Keyframe {
  /** 한 바퀴 안의 자리(0–1) */
  offset: number;
  /** 다음 키프레임까지의 곡선(CSS) */
  easing: string;
  props: Record<string, string>;
}

const round = (value: number, digits = 4) => Number(value.toFixed(digits));

/**
 * 한 바퀴(total) 안에 놓은 키프레임 — 시작 전에는 첫 모양, 끝난 뒤에는 마지막 모양으로 멈춘다.
 * 미리보기는 모든 레이어를 같은 길이(total)로 돌리므로 이리저리 옮겨 보기(currentTime)만으로 맞는다.
 */
export function motionFrames(motion: Motion, total: number): Keyframe[] {
  const frames = PRESET_FRAMES[motion.preset];
  const start = Math.min(motion.delay, total) / total;
  const end = Math.min(motion.delay + motion.duration, total) / total;
  const easing = easingCss(motion.easing);
  const out: Keyframe[] = [];
  if (start > 0) out.push({ offset: 0, easing: 'linear', props: frames[0].props });
  frames.forEach((frame, index) =>
    out.push({ offset: round(start + (end - start) * frame.at), easing: index === frames.length - 1 ? 'linear' : easing, props: frame.props }),
  );
  if (end < 1) out.push({ offset: 1, easing: 'linear', props: frames[frames.length - 1].props });
  // 같은 자리의 키프레임이 겹치면(길이 0) 뒤의 것만
  return out.filter((frame, index) => index === out.length - 1 || frame.offset !== out[index + 1].offset || frame.offset === 0);
}

/** 이 레이어의 움직임이 한 바퀴 안에서 차지하는 자리(ms) */
export const motionSpan = (motion: Motion, total: number) => ({
  from: Math.min(motion.delay, total),
  to: Math.min(motion.delay + motion.duration, total),
});

/** 새 움직임 — 동작의 기본 길이, 한 바퀴를 넘지 않게 */
export function makeMotion(preset: MotionPreset, total: number, delay = 0): Motion {
  const info = motionInfo(preset);
  const duration = Math.min(info.duration, total);
  return { preset, delay: Math.max(0, Math.min(delay, total - duration)), duration, easing: info.easing };
}

/** 시작 · 길이를 한 바퀴 안으로(100ms 단위) */
export function fitMotion(motion: Motion, total: number): Motion {
  const step = (value: number) => Math.round(value / 100) * 100;
  const duration = Math.max(DURATION_RANGE.min, Math.min(step(motion.duration), total));
  return { ...motion, duration, delay: Math.max(0, Math.min(step(motion.delay), total - duration)) };
}

export type RetimeEdge = 'move' | 'start' | 'end';

/**
 * 타임라인에서 움직임 막대를 끌거나 키로 옮기기(100ms 단위). move = 길이는 그대로 시작만,
 * start = 끝은 그대로 시작만(길이가 따라 바뀜), end = 시작은 그대로 길이만. 한 바퀴 밖으로 나가지 않는다.
 */
export function retime(motion: Motion, edge: RetimeEdge, shift: number, total: number): Motion {
  const step = (value: number) => Math.round(value / 100) * 100;
  const { delay, duration } = motion;
  if (edge === 'move') return { ...motion, delay: Math.max(0, Math.min(step(delay + shift), total - duration)) };
  if (edge === 'end') return { ...motion, duration: Math.max(DURATION_RANGE.min, Math.min(step(duration + shift), total - delay)) };
  const end = delay + duration;
  const start = Math.max(0, Math.min(step(delay + shift), end - DURATION_RANGE.min));
  return { ...motion, delay: start, duration: end - start };
}

export const sameTiming = (a: Motion, b: Motion) => a.delay === b.delay && a.duration === b.duration;

/** 한 바퀴의 길이를 바꾸면 움직임을 비율대로. 슬라이더처럼 이어서 바꿀 때는 처음 디자인에서 매번 계산한다(반올림이 쌓이지 않게) */
export function setTotal(design: Design, total: number): Design {
  const next = Math.max(TOTAL_RANGE.min, Math.min(TOTAL_RANGE.max, Math.round(total / 100) * 100));
  const ratio = next / design.total;
  return {
    ...design,
    total: next,
    layers: design.layers.map((layer) =>
      layer.motion ? { ...layer, motion: fitMotion({ ...layer.motion, delay: layer.motion.delay * ratio, duration: layer.motion.duration * ratio }, next) } : layer,
    ),
  };
}

/* ---- 고치기 ----------------------------------------------------------------------------- */

export const layerOf = (design: Design, id: string | null) => design.layers.find((layer) => layer.id === id) ?? null;

/** 바로 아래 레이어들(그리는 순서). parent가 없으면 맨 위 묶음 */
export const childrenOf = (design: Design, parent: string | undefined) => design.layers.filter((layer) => layer.parent === parent);

/** 묶음 안 깊이 — 맨 위가 0 */
export function depthOf(design: Design, layer: Layer): number {
  let depth = 0;
  for (let up = layerOf(design, layer.parent ?? null); up && depth < design.layers.length; up = layerOf(design, up.parent ?? null)) depth += 1;
  return depth;
}

/** 자기나 품은 묶음이 숨겨졌나 */
export function isHiddenIn(design: Design, layer: Layer): boolean {
  for (let at: Layer | null = layer, guard = 0; at && guard <= design.layers.length; at = layerOf(design, at.parent ?? null), guard += 1) if (at.hidden) return true;
  return false;
}

/** 목록 · 타임라인의 줄 — 위에 그려지는 것이 먼저, 묶음 안의 것은 묶음 바로 아래 */
export function layerRows(design: Design): { layer: Layer; depth: number }[] {
  const rows: { layer: Layer; depth: number }[] = [];
  const walk = (parent: string | undefined, depth: number) => {
    for (const layer of [...childrenOf(design, parent)].reverse()) {
      rows.push({ layer, depth });
      walk(layer.id, depth + 1);
    }
  };
  walk(undefined, 0);
  return rows;
}

export function updateLayer(design: Design, id: string, change: (layer: Layer) => Layer): Design {
  return { ...design, layers: design.layers.map((layer) => (layer.id === id ? change(layer) : layer)) };
}

export function setMotion(design: Design, id: string, motion: Motion | null): Design {
  return updateLayer(design, id, (layer) => ({ ...layer, motion: motion && fitMotion(motion, design.total), origin: motion ? (layer.origin ?? motionInfo(motion.preset).origin) : layer.origin }));
}

export function recolor(design: Design, slot: string, color: string): Design {
  return { ...design, palette: design.palette.map((swatch) => (swatch.slot === slot ? { ...swatch, color: color.toLowerCase() } : swatch)) };
}

/** 이 레이어가 쓰는 색 견본 */
export function slotsOf(layer: Layer): string[] {
  const slots = new Set<string>();
  for (const shape of layer.shapes) for (const paint of [shape.fill, shape.stroke]) if (paint && paint !== 'none') slots.add(paint);
  return [...slots];
}

export const colorOf = (design: Design, paint: Paint | undefined) =>
  !paint || paint === 'none' ? 'none' : (design.palette.find((swatch) => swatch.slot === paint)?.color ?? 'none');

/* ---- 색 계산 ---------------------------------------------------------------------------- */

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((value) => value / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * clamp01(l) - 1)) * clamp01(s);
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = clamp01(l) - c / 2;
  const [r, g, b] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((value) => Math.round((value + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** 흰색 · 크림색 · 검은색처럼 색이라기보다 밝기인 색 */
export function isNeutral(hex: string): boolean {
  const [, s, l] = hexToHsl(hex);
  return s < 0.12 || l > 0.92 || l < 0.12;
}

/** 톤 · 스타일을 바꿀 때 두는 견본 — 선 · 눈(ink)과 밝은 색(light)은 이름으로, 나머지는 밝기로. 눈이 몸 색에 묻히지 않게 */
export const isFixed = (swatch: Swatch) => swatch.slot === 'ink' || swatch.slot === 'light' || isNeutral(swatch.color);

export type Tone = 'warm' | 'cool' | 'pastel' | 'dark' | 'vivid';
export const TONES: Record<Tone, string> = { warm: '따뜻하게', cool: '시원하게', pastel: '파스텔로', dark: '어둡게', vivid: '선명하게' };

/** 색 견본 전체를 한 방향으로 — 흰색 · 검은색에 가까운 색(채도 낮음)은 둔다 */
export function shiftTone(palette: Swatch[], tone: Tone): Swatch[] {
  return palette.map((swatch) => {
    const [h, s, l] = hexToHsl(swatch.color);
    if (isFixed(swatch)) return tone === 'dark' && l > 0.9 ? { ...swatch, color: hslToHex(h, s, l - 0.08) } : swatch;
    const toward = (target: number) => h + ((((target - h) % 360) + 540) % 360 - 180) * 0.75;
    const next: Record<Tone, [number, number, number]> = {
      warm: [toward(28), s, l],
      cool: [toward(205), s, l],
      pastel: [h, s * 0.65, l + (0.86 - l) * 0.55],
      dark: [h, s * 0.9, l * 0.68],
      vivid: [h, Math.min(1, s * 1.3 + 0.08), l + (0.52 - l) * 0.3],
    };
    return { ...swatch, color: hslToHex(...next[tone]) };
  });
}

/** 참고 그림의 대표 색을 주인공 색(첫 견본)으로 — 밝기는 원래 견본을 따른다 */
export function tintPalette(palette: Swatch[], accent: string): Swatch[] {
  const [h, s] = hexToHsl(accent);
  if (isNeutral(accent)) return palette;
  return palette.map((swatch, index) => {
    if (index > 1 || isFixed(swatch)) return swatch;
    const [, ss, sl] = hexToHsl(swatch.color);
    return { ...swatch, color: hslToHex(h + index * 12, Math.max(ss, Math.min(0.85, s)), sl) };
  });
}

/** 스타일: 면(그대로) · 선(면을 비우고 선으로) · 두 색(견본을 두 색으로 모은다) */
export function applyStyle(design: Design, style: DesignStyle): Design {
  if (style === 'flat') return { ...design, style };
  if (style === 'line') {
    const ink = design.palette[design.palette.length - 1]?.slot ?? 'ink';
    return {
      ...design,
      style,
      layers: design.layers.map((layer) => ({
        ...layer,
        shapes: layer.shapes.map((shape) =>
          shape.tag === 'text' || !shape.fill || shape.fill === 'none'
            ? shape
            : { ...shape, stroke: shape.stroke && shape.stroke !== 'none' ? shape.stroke : ink, width: shape.width ?? 4, fill: 'none' },
        ),
      })),
    };
  }
  const colored = design.palette.filter((swatch) => !isFixed(swatch));
  const [first, second = first] = colored;
  if (!first) return { ...design, style };
  return {
    ...design,
    style,
    palette: design.palette.map((swatch) => (isFixed(swatch) ? swatch : { ...swatch, color: colored.indexOf(swatch) % 2 === 0 ? first.color : second.color })),
  };
}

/* ---- 채팅 요청 -------------------------------------------------------------------------- */

export interface RequestResult {
  design: Design;
  /** 바뀐 것 — 답장 한 줄씩. 비면 고칠 말을 못 알아들은 것(새 시안을 만든다) */
  changes: string[];
}

const has = (text: string, words: string[]) => words.some((word) => text.includes(word));

/** 이름에 낱말이 든 레이어 */
function layerNamed(design: Design, words: string[]): Layer | null {
  return design.layers.find((layer) => has(layer.name, words)) ?? null;
}
/** 전체를 움직일 레이어 — 다른 레이어를 품은 묶음, 없으면 맨 위 레이어 */
const mainLayer = (design: Design) => design.layers.find((layer) => !layer.parent && childrenOf(design, layer.id).length > 0) ?? design.layers[design.layers.length - 1] ?? null;

const MOTION_WORDS: { preset: MotionPreset; words: string[]; target: (design: Design) => Layer | null }[] = [
  { preset: 'blink', words: ['깜빡', '윙크'], target: (design) => layerNamed(design, ['눈']) },
  { preset: 'bounce', words: ['통통', '점프', '뛰어', '튀게', '튀어 오'], target: mainLayer },
  { preset: 'wiggle', words: ['흔들', '살랑', '꼬리', '파닥'], target: (design) => layerNamed(design, ['꼬리', '잎', '날개', '종']) ?? mainLayer(design) },
  { preset: 'spin', words: ['회전', '빙글', '돌려', '돌게'], target: (design) => layerNamed(design, ['별', '빛', '바퀴']) ?? mainLayer(design) },
  { preset: 'float', words: ['둥실', '떠다', '떠오', '떠 있'], target: mainLayer },
  { preset: 'pulse', words: ['두근', '심장', '쿵쾅'], target: (design) => layerNamed(design, ['하트', '불꽃']) ?? mainLayer(design) },
  { preset: 'pop', words: ['튀어나', '등장', '뿅'], target: mainLayer },
];

/**
 * 채팅으로 고치기 — 낱말을 알아듣는 데모. 색(따뜻하게 · 시원하게 · 파스텔 · 어둡게 · 선명하게),
 * 움직임(깜빡 · 통통 · 흔들 · 회전 · 둥실 · 두근 · 등장 · 선 그리기), 빠르게 · 느리게, 멈춰.
 */
export function applyRequest(design: Design, request: string): RequestResult {
  const text = request.replace(/\s+/g, ' ');
  let next = design;
  const changes: string[] = [];

  const tone = (Object.keys(TONES) as Tone[]).find((key) =>
    has(text, { warm: ['따뜻', '따듯', '노을'], cool: ['시원', '차갑', '차가', '파랗'], pastel: ['파스텔', '부드러운 색', '연하게'], dark: ['어둡', '진하게', '밤'], vivid: ['선명', '쨍', '화사'] }[key]),
  );
  if (tone) {
    next = { ...next, palette: shiftTone(next.palette, tone) };
    changes.push(`색을 ${TONES[tone]} 바꿨어요.`);
  }

  if (has(text, ['멈춰', '멈추', '정지', '움직임 없', '움직이지'])) {
    next = { ...next, layers: next.layers.map((layer) => ({ ...layer, motion: null })) };
    changes.push('움직임을 모두 뺐어요.');
  } else {
    if (has(text, ['그려지', '그리듯', '선 그리기', '선이 그려'])) {
      let order = 0;
      next = { ...next, layers: next.layers.map((layer) => (layer.shapes.length ? { ...layer, motion: makeMotion('draw', next.total, order++ * 150) } : layer)) };
      changes.push('선이 그려지며 나타나게 했어요.');
    }
    for (const { preset, words, target } of MOTION_WORDS) {
      if (!has(text, words)) continue;
      const layer = target(next);
      if (!layer) continue;
      next = setMotion(next, layer.id, makeMotion(preset, next.total, layer.motion?.delay ?? 0));
      changes.push(`‘${layer.name}’에 ${motionInfo(preset).label}을 붙였어요.`);
    }
    const speed = has(text, ['빠르게', '빨리', '경쾌']) ? 0.7 : has(text, ['느리게', '천천히', '여유']) ? 1.4 : 0;
    if (speed && next.layers.some((layer) => layer.motion)) {
      next = setTotal(next, next.total * speed);
      changes.push(speed < 1 ? '전체를 조금 빠르게 했어요.' : '전체를 조금 느리게 했어요.');
    }
  }

  if (has(text, ['선으로', '라인으로', '라인 스타일', '외곽선'])) {
    next = applyStyle(next, 'line');
    changes.push('면을 비우고 선으로 그렸어요.');
  }
  return { design: next, changes };
}

/* ---- 내보내기 --------------------------------------------------------------------------- */

const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cssProp = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** 도형 하나의 SVG 속성(그리는 쪽 React와 같은 값) */
export function shapeAttrs(design: Design, shape: Shape, draw = false): Record<string, string | number> {
  const paint: Record<string, string | number> = { fill: colorOf(design, shape.fill ?? 'none') };
  if (shape.stroke && shape.stroke !== 'none') {
    paint.stroke = colorOf(design, shape.stroke);
    paint['stroke-width'] = shape.width ?? 2;
    paint['stroke-linecap'] = 'round';
    paint['stroke-linejoin'] = 'round';
  }
  if (shape.opacity !== undefined) paint.opacity = shape.opacity;
  if (draw && shape.tag !== 'text') paint.pathLength = 1;
  switch (shape.tag) {
    case 'circle':
      return { cx: shape.cx, cy: shape.cy, r: shape.r, ...paint };
    case 'ellipse':
      return { cx: shape.cx, cy: shape.cy, rx: shape.rx, ry: shape.ry, ...paint };
    case 'rect':
      return { x: shape.x, y: shape.y, width: shape.w, height: shape.h, rx: shape.rx ?? 0, ...paint };
    case 'path':
      return { d: shape.d, ...paint };
    default:
      return { x: shape.x, y: shape.y, 'font-size': shape.size, 'font-weight': shape.weight ?? 800, 'text-anchor': 'middle', 'font-family': 'Pretendard, system-ui, sans-serif', ...paint };
  }
}

/** 묶음의 움직임 기준(transform-box: fill-box 안의 비율) */
export const originOf = (layer: Layer) => {
  const [x, y] = layer.origin ?? (layer.motion ? motionInfo(layer.motion.preset).origin : [0.5, 0.5]);
  return `${round(x * 100, 2)}% ${round(y * 100, 2)}%`;
};

/** 레이어 id → CSS 이름에 쓸 수 있는 글자 */
export const layerClass = (layer: Layer) => `l-${layer.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

/** 내보낸 SVG의 뿌리 id — 밑그림 이름 + 내용의 짧은 해시. 같은 페이지에 두 개를 붙여 넣어도 이름이 겹치지 않는다 */
export function svgRootId(design: Design): string {
  let hash = 0x811c9dc5;
  for (const char of JSON.stringify(design)) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return `${design.base.replace(/[^a-zA-Z0-9_-]/g, '') || 'svg'}-${hash.toString(16).padStart(8, '0').slice(0, 6)}`;
}

/**
 * 파일로 내보낼 SVG. animated면 CSS @keyframes가 함께 들어간다(움직임 줄이기 설정이면 멈춘다).
 * 규칙 · 키프레임 · id는 모두 뿌리 id 아래에 있어서 HTML에 그대로 붙여 넣어도 페이지의 다른 것에 닿지 않는다.
 * 글자는 사용자의 글꼴로 보인다(Pretendard → 시스템 글꼴).
 */
export function toSvg(design: Design, { animated = true, size = design.size }: { animated?: boolean; size?: number } = {}): string {
  const root = svgRootId(design);
  const visible = design.layers.filter((layer) => !isHiddenIn(design, layer));
  const moving = animated ? visible.filter((layer) => layer.motion) : [];
  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" id="${root}" viewBox="0 0 ${design.size} ${design.size}" width="${size}" height="${size}" role="img" aria-label="${esc(design.title)}">`,
  ];
  if (moving.length) {
    lines.push('  <style>');
    for (const layer of moving) {
      const name = layerClass(layer);
      lines.push(`    @keyframes ${root}-${name} {`);
      for (const frame of motionFrames(layer.motion!, design.total)) {
        const body = Object.entries(frame.props).map(([key, value]) => `${cssProp(key)}: ${value};`);
        lines.push(`      ${round(frame.offset * 100, 2)}% { ${body.join(' ')} animation-timing-function: ${frame.easing}; }`);
      }
      lines.push('    }');
      const dash = layer.motion!.preset === 'draw' ? ' stroke-dasharray: 1;' : '';
      lines.push(`    #${root} .${name} { transform-box: fill-box; transform-origin: ${originOf(layer)};${dash} animation: ${root}-${name} ${design.total}ms linear infinite both; }`);
    }
    lines.push(`    @media (prefers-reduced-motion: reduce) { #${root} * { animation: none !important; } }`);
    lines.push('  </style>');
  }
  const write = (parent: string | undefined, indent: string, drawing: boolean) => {
    for (const layer of childrenOf(design, parent)) {
      if (!visible.includes(layer)) continue;
      const draw = drawing || (animated && layer.motion?.preset === 'draw');
      const cls = moving.includes(layer) ? ` class="${layerClass(layer)}"` : '';
      lines.push(`${indent}<g id="${root}-${esc(layer.id)}"${cls}>`);
      for (const shape of layer.shapes) {
        const attrs = Object.entries(shapeAttrs(design, shape, draw))
          .map(([key, value]) => `${key}="${esc(String(value))}"`)
          .join(' ');
        lines.push(shape.tag === 'text' ? `${indent}  <text ${attrs}>${esc(shape.text)}</text>` : `${indent}  <${shape.tag} ${attrs}/>`);
      }
      write(layer.id, `${indent}  `, draw);
      lines.push(`${indent}</g>`);
    }
  };
  write(undefined, '  ', false);
  lines.push('</svg>');
  return lines.join('\n');
}

/** 파일 이름 — 글자만 남긴다 */
export const fileStem = (title: string) => title.trim().replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '') || 'design';

/** "1.2초" */
export const seconds = (ms: number) => `${(Math.round(ms / 100) / 10).toFixed(1)}초`;
