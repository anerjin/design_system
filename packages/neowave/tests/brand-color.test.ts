import { describe, expect, it } from 'vitest';
import {
  BRAND_STRONG_DARK_Y,
  BRAND_STRONG_LIGHT_Y,
  brandContrast,
  contrastRatio,
  deriveBrand,
  oklchToRgb,
  parseHex,
  rgbToOklch,
  toHex,
} from '../src/react/theme/brandColor';
import { BRAND_PRESETS } from '../src/react/theme/registry';

const AA = 4.5;

describe('brandColor — 색 변환', () => {
  it('hex → OKLCH → hex가 되돌아온다', () => {
    for (const hex of ['#171717', '#e30613', '#2563eb', '#ffd60a', '#16a34a', '#fafafa']) {
      expect(toHex(oklchToRgb(rgbToOklch(parseHex(hex)!)))).toBe(hex);
    }
  });

  it('WCAG 대비: 흑백은 21', () => {
    expect(contrastRatio([0, 0, 0], [1, 1, 1])).toBeCloseTo(21, 5);
  });
});

describe('brandColor — 파생색이 AA를 지킨다', () => {
  it('기본 neowave 프라이머리(#171717)는 흰 글자, 진한 글자는 그대로', () => {
    const d = deriveBrand('#171717')!;
    expect(d.light.content).toBe('#ffffff');
    expect(d.light.strong).toBe('#171717');
  });

  it('밝은 노랑은 검은 글자, 빨강은 흰 글자', () => {
    expect(deriveBrand('#ffd60a')!.light.content).toBe('#000000');
    expect(deriveBrand('#e30613')!.light.content).toBe('#ffffff');
  });

  it.each(BRAND_PRESETS.map((p) => [p.id, p.color] as const))('프리셋 %s (%s)', (_id, color) => {
    const c = brandContrast(color)!;
    expect(c.light.content).toBeGreaterThanOrEqual(AA);
    expect(c.light.strong).toBeGreaterThanOrEqual(AA);
    expect(c.dark.content).toBeGreaterThanOrEqual(AA);
    expect(c.dark.strong).toBeGreaterThanOrEqual(AA);
  });

  it('색상환 전체(색상 5°, 명도 0.05–0.98, 채도 5단계)에서 글자 대비가 AA', () => {
    const failures: string[] = [];
    for (let h = 0; h < 360; h += 5) {
      for (let l = 0.05; l <= 0.981; l += 0.01) {
        for (const c of [0, 0.05, 0.1, 0.18, 0.3]) {
          const hex = toHex(oklchToRgb({ l, c, h }));
          const r = brandContrast(hex)!;
          const d = deriveBrand(hex)!;
          // hover도 원래 글자색과 AA를 지켜야 한다
          const hl = contrastRatio(parseHex(d.light.content)!, parseHex(d.light.hover)!);
          const hd = contrastRatio(parseHex(d.dark.content)!, parseHex(d.dark.hover)!);
          // 진한 글자는 자기 색의 옅은 tint(12·14·22%) 위에서도 AA — 선택 항목, soft 버튼·배지
          const worst = Math.min(r.light.content, r.light.strong, r.light.tint, r.dark.content, r.dark.strong, r.dark.tint, hl, hd);
          if (worst < AA) failures.push(`${hex} (l=${l.toFixed(2)} c=${c} h=${h}) → ${worst.toFixed(2)}`);
        }
      }
    }
    expect(failures).toEqual([]);
    // 3만 색 × (면 대비 + tint 9개) — 전체 실행에서 병렬로 돌면 15초를 넘는다
  }, 60_000);
});

describe('brand.css — 프리셋이 레지스트리와 같다', () => {
  it('[data-nw-brand=id] { --nw-brand: color } 목록이 BRAND_PRESETS와 같다', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const css = fs.readFileSync(path.resolve(__dirname, '../src/styles/brand.css'), 'utf8');
    const inCss = [...css.matchAll(/\[data-nw-brand='([a-z]+)'\]\s*\{\s*--nw-brand:\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]);
    expect(inCss).toEqual(BRAND_PRESETS.map((p) => [p.id, p.color]));
  });
});

describe('brand.css — JS와 같은 상수를 쓴다', () => {
  it('진한 글자의 휘도 목표가 BRAND_STRONG_LIGHT_Y·BRAND_STRONG_DARK_Y와 같다', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const css = fs.readFileSync(path.resolve(__dirname, '../src/styles/brand.css'), 'utf8');
    const light = [...css.matchAll(/min\(1, ([0-9.]+) \/ max\(/g)].map((m) => Number(m[1]));
    expect(light).toEqual([BRAND_STRONG_LIGHT_Y, BRAND_STRONG_LIGHT_Y, BRAND_STRONG_LIGHT_Y]);
    // --_nw-brand-strong: light-dark(라이트, 다크) — 다크 쪽의 흰색 쪽 목표
    const dark = css.slice(css.indexOf('--_nw-brand-strong: light-dark('));
    const lift = [...dark.matchAll(/max\(0, \(([0-9.]+) - \(/g)].slice(0, 3).map((m) => Number(m[1]));
    expect(lift).toEqual([BRAND_STRONG_DARK_Y, BRAND_STRONG_DARK_Y, BRAND_STRONG_DARK_Y]);
    // 1단계(색도를 둔 채 밝히기)의 목표도 같다
    const base = css.slice(css.indexOf('--_nw-brand-strong-base-d: color('));
    const brighten = [...base.matchAll(/max\(1, ([0-9.]+) \/ max\(/g)].slice(0, 3).map((m) => Number(m[1]));
    expect(brighten).toEqual([BRAND_STRONG_DARK_Y, BRAND_STRONG_DARK_Y, BRAND_STRONG_DARK_Y]);
  });
});

describe('brandColor — 다크 진한 글자는 색을 잃지 않는다', () => {
  it('초록·청록·남색이 회색이 되지 않는다(OKLCH 채도 0.1 이상)', () => {
    for (const hex of ['#15803d', '#0f766e', '#0b1f4d', '#2563eb', '#dc2626']) {
      const strong = deriveBrand(hex)!.dark.strong;
      expect(rgbToOklch(parseHex(strong)!).c, `${hex} → ${strong}`).toBeGreaterThan(0.1);
    }
  });
});
