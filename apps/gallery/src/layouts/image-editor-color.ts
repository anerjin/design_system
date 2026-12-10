/*
 * 이미지 편집기의 색 계산 — 보정 슬라이더와 필터를 3 × 4 행렬 하나로 합쳐 픽셀에 한 번만 곱한다.
 * ctx.filter를 쓰지 않는 까닭: 브라우저마다 지원이 달라 화면과 내보낸 파일의 색이 달라질 수 있다. React · DOM 없음.
 * 값의 범위: 슬라이더 −100…100, 색 0…1(행렬 안) · 0…255(픽셀).
 */

export interface Adjust {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
}

export const NO_ADJUST: Adjust = { brightness: 0, contrast: 0, saturation: 0, temperature: 0 };

export const ADJUSTMENTS: readonly { key: keyof Adjust; label: string }[] = [
  { key: 'brightness', label: '밝기' },
  { key: 'contrast', label: '대비' },
  { key: 'saturation', label: '채도' },
  { key: 'temperature', label: '색온도' },
];

/** 줄마다 [빨강, 초록, 파랑, 더하기] — 새 빨강 · 초록 · 파랑 */
export type Matrix = readonly [number, number, number, number, number, number, number, number, number, number, number, number];

export const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

/** 눈이 느끼는 밝기의 몫 */
const LUMA = [0.2126, 0.7152, 0.0722] as const;

/** first를 먼저, 그다음 second */
export function multiply(second: Matrix, first: Matrix): Matrix {
  const out: number[] = [];
  for (let row = 0; row < 3; row += 1) {
    const [a, b, c, d] = second.slice(row * 4, row * 4 + 4);
    for (let col = 0; col < 4; col += 1) out.push(a * first[col] + b * first[4 + col] + c * first[8 + col] + (col === 3 ? d : 0));
  }
  return out as unknown as Matrix;
}

const chain = (...steps: Matrix[]) => steps.reduce((all, step) => multiply(step, all), IDENTITY);

/* 조각 — 세기 v는 −1…1 */
const brightness = (v: number): Matrix => {
  const k = 2 ** v;
  return [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0];
};
const contrast = (v: number): Matrix => {
  const k = v >= 0 ? 1 + v : 1 + v * 0.8;
  const o = 0.5 * (1 - k);
  return [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o];
};
const saturation = (v: number): Matrix => {
  const k = 1 + v;
  const [r, g, b] = LUMA.map((share) => share * (1 - k));
  return [r + k, g, b, 0, r, g + k, b, 0, r, g, b + k, 0];
};
const temperature = (v: number): Matrix => [1 + 0.22 * v, 0, 0, 0, 0, 1 + 0.03 * v, 0, 0, 0, 0, 1 - 0.22 * v, 0];
/** 가장 어두운 곳을 들어 올려 빛바래게 */
const fade = (v: number): Matrix => {
  const k = 1 - 0.25 * v;
  const o = 0.16 * v;
  return [k, 0, 0, o, 0, k, 0, o, 0, 0, k, o];
};
const tint = (r: number, g: number, b: number): Matrix => [r, 0, 0, 0, 0, g, 0, 0, 0, 0, b, 0];

export type FilterId = 'none' | 'vivid' | 'sun' | 'dawn' | 'faded' | 'brown' | 'mono' | 'noir';

export const FILTERS: readonly { id: FilterId; label: string; matrix: Matrix }[] = [
  { id: 'none', label: '원본', matrix: IDENTITY },
  { id: 'vivid', label: '또렷하게', matrix: chain(contrast(0.18), saturation(0.38)) },
  { id: 'sun', label: '햇살', matrix: chain(brightness(0.05), temperature(0.42), saturation(0.12)) },
  { id: 'dawn', label: '새벽', matrix: chain(temperature(-0.75), saturation(-0.12), contrast(0.08)) },
  { id: 'faded', label: '빛바랜', matrix: chain(saturation(-0.32), fade(1), temperature(0.2)) },
  { id: 'brown', label: '갈색 사진', matrix: chain(saturation(-1), tint(1.08, 0.94, 0.74), fade(0.4)) },
  { id: 'mono', label: '흑백', matrix: saturation(-1) },
  { id: 'noir', label: '진한 흑백', matrix: chain(saturation(-1), contrast(0.45)) },
];

/** 보정 + 필터(세기 0…100) → 행렬 하나. 보정이 먼저, 필터가 나중 */
export function gradeMatrix(adjust: Adjust, filter: FilterId, amount: number): Matrix {
  const look = FILTERS.find((item) => item.id === filter)?.matrix ?? IDENTITY;
  const k = amount / 100;
  return chain(
    brightness(adjust.brightness / 100),
    contrast(adjust.contrast / 100),
    saturation(adjust.saturation / 100),
    temperature(adjust.temperature / 100),
    look.map((value, i) => IDENTITY[i] + (value - IDENTITY[i]) * k) as unknown as Matrix,
  );
}

export const isPlain = (matrix: Matrix) => matrix.every((value, i) => Math.abs(value - IDENTITY[i]) < 1e-6);

/** 0…255로 자르고 반올림(더한 0.5를 버림으로) */
const toByte = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value | 0);

/**
 * RGBA 픽셀에 행렬을 곱한다(제자리에서). 투명도는 그대로.
 * 슬라이더를 끄는 동안 값마다 온 그림에 돈다 — Uint8ClampedArray에 실수를 맡기지 않고 직접 자르면 결과는 같고 더 빠르다.
 */
export function applyMatrix(pixels: Uint8ClampedArray, matrix: Matrix): void {
  const [rr, rg, rb, ro, gr, gg, gb, go, br, bg, bb, bo] = matrix;
  const r0 = ro * 255 + 0.5;
  const g0 = go * 255 + 0.5;
  const b0 = bo * 255 + 0.5;
  const bytes = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.length);
  for (let i = 0; i < bytes.length; i += 4) {
    const r = bytes[i];
    const g = bytes[i + 1];
    const b = bytes[i + 2];
    bytes[i] = toByte(rr * r + rg * g + rb * b + r0);
    bytes[i + 1] = toByte(gr * r + gg * g + gb * b + g0);
    bytes[i + 2] = toByte(br * r + bg * g + bb * b + b0);
  }
}
