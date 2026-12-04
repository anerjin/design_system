/**
 * 토큰 색을 JS에서 읽는 유일한 길.
 *
 * `getComputedStyle(el).getPropertyValue('--nw-ink')`는 토큰의 **글자 그대로**를 돌려준다.
 * 토큰이 `light-dark(#171717, #fafafa)`나 `color-mix(…)`, `oklch(from …)`이면 차트 라이브러리가 읽지 못한다.
 * 그래서 탐침 요소의 `color`에 토큰을 넣고 **계산된** 값을 읽는다. 탐침은 `el` 안에 두므로
 * 그 자리의 테마·모드(`color-scheme`)·브랜드·팔레트 범위가 그대로 반영된다.
 * 계산된 값도 `oklch(…)`·`color(srgb …)`일 수 있으니, 1×1 캔버스에 칠해 sRGB 바이트로 맞춘다.
 *
 * 결과는 `rgb(r, g, b)` 또는 `rgba(r, g, b, a)` — Chart.js 등 어떤 라이브러리도 읽는 형식이다.
 */

/** `--nw-x` → `var(--nw-x)`. `var(…)`나 색 리터럴은 그대로. */
function toColorValue(input: string): string {
  const value = input.trim();
  return value.startsWith('--') ? `var(${value})` : value;
}

const RGB_RE = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)(?:\s*[,/]\s*(\d*(?:\.\d+)?)(%?))?\s*\)$/i;

function format(r: number, g: number, b: number, a: number): string {
  const [R, G, B] = [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))));
  return a >= 1 ? `rgb(${R}, ${G}, ${B})` : `rgba(${R}, ${G}, ${B}, ${Math.round(a * 1000) / 1000})`;
}

/** 이미 sRGB(`rgb()`/`rgba()`)면 캔버스 없이 맞춘다. */
function fromRgbString(value: string): string | null {
  const m = RGB_RE.exec(value);
  if (!m) return null;
  const alpha = m[4] === undefined || m[4] === '' ? 1 : Number(m[4]) / (m[5] ? 100 : 1);
  return format(Number(m[1]), Number(m[2]), Number(m[3]), alpha);
}

let ctx: CanvasRenderingContext2D | null | undefined;
function canvas(): CanvasRenderingContext2D | null {
  if (ctx !== undefined) return ctx;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    ctx = c.getContext('2d', { willReadFrequently: true });
  } catch {
    ctx = null; // jsdom: 캔버스가 없다
  }
  return ctx;
}

/** 어떤 CSS 색 문자열이든 sRGB로. 캔버스가 없거나 못 읽는 값이면 null. */
function normalize(value: string): string | null {
  const direct = fromRgbString(value);
  if (direct) return direct;
  const c = canvas();
  if (!c) return null;
  c.clearRect(0, 0, 1, 1);
  // 못 읽는 값을 넣으면 fillStyle이 이전 값으로 남는다 — 표지 색으로 먼저 채워 둔 뒤 바뀌었는지 본다
  c.fillStyle = '#010203';
  c.fillStyle = value;
  if (c.fillStyle === '#010203' && !/^#010203$/i.test(value)) return null;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data;
  return format(r, g, b, a / 255);
}

/**
 * 여러 토큰을 한 번에 읽는다(탐침을 한꺼번에 붙여 스타일 계산이 한 번만 일어난다).
 * @param el 색을 읽을 자리. 이 요소의 테마·모드 범위가 적용된다. 문서에 붙어 있어야 한다.
 * @param values `--nw-accent`, `var(--nw-accent, #000)`, `#ff0000`, `light-dark(…)` 등
 * @returns 같은 순서의 `rgb(…)`/`rgba(…)`. 정의되지 않은 토큰·잘못된 값은 null.
 */
export function resolveColors(el: Element, values: readonly string[]): (string | null)[] {
  if (!el.isConnected || values.length === 0) return values.map(() => null);
  const doc = el.ownerDocument;
  const view = doc.defaultView;
  if (!view) return values.map(() => null);

  const probes = values.map((input) => {
    const probe = doc.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.display = 'none';
    probe.style.color = toColorValue(input);
    el.appendChild(probe);
    return probe;
  });
  try {
    return probes.map((probe, i) => {
      // 문법이 틀린 리터럴은 CSSOM이 받지 않는다(빈 값으로 남는다)
      if (!probe.style.color) return null;
      const input = values[i].trim();
      // 정의되지 않은 토큰은 계산 시점에 무효 → 부모 색을 물려받으므로, 토큰이 비었으면 null
      if (input.startsWith('--') && !view.getComputedStyle(probe).getPropertyValue(input).trim()) return null;
      return normalize(view.getComputedStyle(probe).color);
    });
  } finally {
    for (const probe of probes) probe.remove();
  }
}

/** 토큰 하나를 읽는다. 여러 개면 `resolveColors`가 빠르다. */
export function resolveColor(el: Element, value: string): string | null {
  return resolveColors(el, [value])[0];
}
