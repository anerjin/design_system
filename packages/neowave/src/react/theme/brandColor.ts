/**
 * 브랜드 색 파생 공식의 JS 판.
 *
 * `src/styles/brand.css`가 CSS 상대 색 문법(`color(from … srgb-linear …)`)으로 하는 계산을 그대로 옮겼다.
 * 쓰임: ① 대비 테스트(CSS 엔진이 없는 jsdom에서 AA 검증) ② 브랜드 색 고르개가 "이 색은 대비가 약하다"를
 * 미리 보여 줄 때. 값을 바꿀 때는 brand.css와 이 파일을 **같이** 바꾼다.
 */

/**
 * 계산은 모두 **선형 sRGB**에서 WCAG 휘도 Y로 한다. CSS에서는 `color(from X srgb-linear …)`의 r g b가 그대로 쓰인다.
 * (OKLCH 명도로 흑/백을 고르면 빨강·초록에서 AA를 놓친다: OKLab L이 WCAG 휘도를 잘 예측하지 못한다.)
 */
/** 흰 글자와 검은 글자의 대비가 같아지는 휘도 (√0.0525 − 0.05). 이 이상이면 검은 글자. 어느 쪽이든 대비 ≥ 4.58. */
export const BRAND_CONTENT_Y = 0.1791;
/** 라이트 모드 역할색 글자(-strong)의 최대 휘도: 면 위에서, 그리고 자기 색 tint(12·14·22%)를 깐 면 위에서도 AA */
export const BRAND_STRONG_LIGHT_Y = 0.085;
/** 다크 모드 역할색 글자(-strong)의 최소 휘도: 면 위에서, 그리고 다크 채움의 tint(12·14·22%)를 깐 면 위에서도 AA */
export const BRAND_STRONG_DARK_Y = 0.45;
/** 다크 모드 채움색의 최소 휘도(`--nw-brand-dark`를 주지 않았을 때). OKLCH 명도 0.7쯤 */
export const BRAND_FILL_DARK_Y = 0.343;

export interface Oklch {
  l: number;
  c: number;
  h: number;
}
export type Rgb = [number, number, number];

const srgbToLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const linearToSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** `#rgb`·`#rrggbb` → 0–1 sRGB. 형식이 틀리면 null. */
export function parseHex(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as Rgb;
}

export function toHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
}

export function rgbToOklch([r, g, b]: Rgb): Oklch {
  const [lr, lg, lb] = [r, g, b].map(srgbToLinear);
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const c = Math.hypot(a, bb);
  const h = c < 1e-6 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return { l: L, c, h };
}

/** 감마 보정 전 선형값까지(범위 밖일 수 있음) */
function oklchToLinear({ l, c, h }: Oklch): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

const inGamut = (lin: Rgb) => lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/**
 * OKLCH → sRGB. 범위 밖이면 명도·색상은 두고 채도만 줄인다(CSS Color 4 gamut mapping과 같은 방향).
 */
export function oklchToRgb(color: Oklch): Rgb {
  if (color.l >= 1) return [1, 1, 1];
  if (color.l <= 0) return [0, 0, 0];
  let lin = oklchToLinear(color);
  if (!inGamut(lin)) {
    let lo = 0;
    let hi = color.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear({ ...color, c: mid }))) lo = mid;
      else hi = mid;
    }
    lin = oklchToLinear({ ...color, c: lo });
  }
  return lin.map((v) => linearToSrgb(Math.min(1, Math.max(0, v)))) as Rgb;
}

/** WCAG 2 상대 휘도 */
export function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 대비 (1–21) */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lin = (rgb: Rgb): Rgb => rgb.map(srgbToLinear) as Rgb;
const unlin = (l: Rgb): Rgb => l.map((v) => linearToSrgb(clamp01(v))) as Rgb;
const yOf = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
/** 선형 공간에서 흰색 쪽으로 t만큼 (`calc(r + t * (1 - r))`) */
const towardWhite = (l: Rgb, t: number): Rgb => l.map((v) => v + t * (1 - v)) as Rgb;

/** 흰 글자면 1, 검은 글자면 0. 기울기 10⁶이라 중간값이 나오는 구간은 8비트 색에서 사실상 없다. */
const whiteText = (y: number) => clamp01((BRAND_CONTENT_Y - y) * 1e6);

/** 채움색 위 글자: 흑 또는 백 (`color(from X srgb-linear v v v)`, v = clamp(0, (0.1791 − Y) × 10⁶, 1)) */
export function contentFor(fill: Rgb): Rgb {
  const v = whiteText(yOf(lin(fill)));
  return [v, v, v];
}

/** 라이트 모드 글자: 휘도가 0.085를 넘으면 선형 채널을 같은 비율로 줄인다(색상은 그대로). */
export function strongLightFor(color: Rgb): Rgb {
  const l = lin(color);
  const k = Math.min(1, BRAND_STRONG_LIGHT_Y / Math.max(yOf(l), 1e-6));
  return unlin(l.map((v) => v * k) as Rgb);
}

/**
 * 다크 모드 글자: 휘도 0.45까지 올린다. 먼저 색도를 그대로 둔 채 선형 채널을 같은 비율로 키우고
 * (한 채널이 1에 닿으면 멈춘다), 그래도 모자라는 만큼만 흰색과 섞는다 — 흰색부터 섞으면 초록·청록·남색이 회색이 된다.
 */
export function strongDarkFor(color: Rgb): Rgb {
  const l0 = lin(color);
  const k = Math.min(Math.max(1, BRAND_STRONG_DARK_Y / Math.max(yOf(l0), 1e-6)), 1 / Math.max(...l0, 1e-6));
  const l = l0.map((v) => v * k) as Rgb;
  const y = yOf(l);
  return unlin(towardWhite(l, Math.max(0, (BRAND_STRONG_DARK_Y - y) / (1 - y))));
}

/** 다크 모드 채움: 휘도가 0.343보다 낮으면 흰색과 섞어 밝힌다. */
export function fillDarkFor(color: Rgb): Rgb {
  const l = lin(color);
  const y = yOf(l);
  return unlin(towardWhite(l, Math.max(0, (BRAND_FILL_DARK_Y - y) / (1 - y))));
}

/**
 * hover 채움. 대비가 줄지 않는 쪽으로, 눈에 보이게 움직인다.
 * - 검은 글자 위(밝은 채움): 선형 공간에서 흰색 쪽 12%
 * - 아주 밝은 채움(Y > 0.8): ×0.82로 어둡게(흰색 쪽은 남은 거리가 없다. 검은 글자 대비는 여전히 15:1 이상)
 * - 아주 어두운 채움(Y < 0.03): 흰색 쪽 3.5%(선형 혼합은 어두운 쪽에서 눈에 크게 보이므로 작게)
 * - 그 밖의 흰 글자 위 채움: 선형값 ×0.82
 */
export function hoverFor(fill: Rgb): Rgb {
  const l = lin(fill);
  const y = yOf(l);
  // 글자색 판단(contentFor)과 같은 식을 써야 경계에서 둘이 엇갈리지 않는다
  const pale = clamp01((y - 0.8) * 1e6);
  const up = 1 - whiteText(y) - pale;
  const deep = clamp01((0.03 - y) * 1e6);
  return unlin(l.map((v) => up * (v + 0.12 * (1 - v)) + deep * (v + 0.035 * (1 - v)) + (1 - up - deep) * v * 0.82) as Rgb);
}

export interface BrandModeColors {
  fill: string;
  content: string;
  strong: string;
  hover: string;
}
export interface DerivedBrand {
  light: BrandModeColors;
  dark: BrandModeColors;
}

/**
 * 브랜드 색 하나(+선택적인 다크용 색)에서 라이트·다크 역할색을 계산한다.
 * brand.css의 `[data-nw-brand]` 블록과 같은 결과를 낸다(8비트 반올림 차이만 있다).
 */
export function deriveBrand(brand: string, brandDark?: string): DerivedBrand | null {
  const base = parseHex(brand);
  if (!base) return null;
  const darkBase = (brandDark && parseHex(brandDark)) || null;
  const fillDark = darkBase ?? fillDarkFor(base);
  const mode = (fill: Rgb, strong: Rgb): BrandModeColors => ({
    fill: toHex(fill),
    content: toHex(contentFor(fill)),
    strong: toHex(strong),
    hover: toHex(hoverFor(fill)),
  });
  return {
    light: mode(base, strongLightFor(base)),
    dark: mode(fillDark, strongDarkFor(darkBase ?? base)),
  };
}

/** 고른 색의 대비 요약. 고르개가 경고를 띄울 때 쓴다(값은 모두 4.5 이상이어야 AA). */
export function brandContrast(brand: string, brandDark?: string) {
  const derived = deriveBrand(brand, brandDark);
  if (!derived) return null;
  const rgb = (hex: string) => parseHex(hex) as Rgb;
  // 자기 색의 옅은 tint: 선택 항목 12%, soft 버튼·배지 14%, soft 버튼 hover 22% (sRGB에서 섞는다 — color-mix(in srgb …)와 같다)
  const TINTS = [0.12, 0.14, 0.22];
  const tint = (fill: Rgb, surface: Rgb, p: number) => fill.map((v, i) => v * p + surface[i] * (1 - p)) as Rgb;
  const pair = (m: BrandModeColors, surfaces: string[]) => ({
    content: contrastRatio(rgb(m.content), rgb(m.fill)),
    strong: Math.min(...surfaces.map((s) => contrastRatio(rgb(m.strong), rgb(s)))),
    /** 진한 글자가 자기 tint 위에 놓일 때의 최솟값 */
    tint: Math.min(...surfaces.flatMap((s) => TINTS.map((p) => contrastRatio(rgb(m.strong), tint(rgb(m.fill), rgb(s), p))))),
  });
  // neowave의 canvas·elevated·card (라이트 / 다크)
  return {
    light: pair(derived.light, ['#fafafa', '#f3f3f3', '#ffffff']),
    dark: pair(derived.dark, ['#0a0a0a', '#262626', '#171717']),
  };
}
