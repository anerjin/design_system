#!/usr/bin/env node
/**
 * 스타일 테마 검사 — 계약 + 대비.
 *
 *   node scripts/check-themes.js            위반이 있으면 exit 1
 *   node scripts/check-themes.js --verbose  통과한 쌍까지 출력
 *
 * 계약 (themes/<id>.css):
 *   - 최상위는 `@layer themes { … }` 하나. 안의 규칙 셀렉터는 정확히 `[data-nw-theme='<id>']`(@media로 감싸도 된다)
 *   - <id>는 파일 이름과 같고 src/react/theme/registry.ts의 NEOWAVE_STYLE_THEMES에 있다
 *   - 커스텀 프로퍼티만, `!important` 없음, 컴포넌트 지역 변수(`var(--_…)`) 없음
 *   - 이름은 tokens.css가 선언한 토큰이거나 brand.css가 읽는 입력(`--nw-style-*`)
 *   - 금지: `--nw-motion`, 브랜드 출력(`--nw-primary*`, `--nw-selected*` — brand.css만 선언한다)
 *
 * 대비 (neowave와 테마마다, 라이트·다크 각각):
 *   - 글자 4.5:1 — ink·ink-muted·역할 strong 글자를 canvas·elevated·card 위에, 역할 content를 채움·hover 채움 위에
 *   - 포커스 3:1 — focus-color를 canvas·card 위에
 *   - 범주색은 경고만 — cat-N 3:1(바탕 위), cat-N-strong 4.5:1(cat-N-soft 위), cat-content 4.5:1(cat-N 위). 모든 테마가 0개를 유지한다
 * 값은 tokens.css(neowave) 위에 테마 선언을 얹어 푼다. `light-dark(a, b)`는 모드에 따라 고르고, 반투명 색은 아래 표면에 합성한다.
 * color-mix(in srgb, A p%, B)는 푼다. 그 밖에 풀 수 없는 값은 건너뛰고 알린다.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const STYLES = path.join(ROOT, 'src/styles');
const verbose = process.argv.includes('--verbose');

// ---- CSS 읽기 ----------------------------------------------------------------
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** 최상위 블록들: [{ prelude, body }] (body는 중괄호 안 원문). 블록이 아닌 최상위 문(`@import …;`)은 statement로 담는다 */
function blocks(css) {
  const out = [];
  let depth = 0;
  let start = 0;
  let preludeStart = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '{') {
      if (depth === 0) {
        start = i + 1;
        out.push({ prelude: css.slice(preludeStart, i).trim() });
      }
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) {
        out[out.length - 1].body = css.slice(start, i);
        preludeStart = i + 1;
      }
    } else if (c === ';' && depth === 0) {
      const statement = css.slice(preludeStart, i).trim();
      if (statement) out.push({ prelude: statement, statement: true });
      preludeStart = i + 1; // @import … ; 같은 문
    }
  }
  return out;
}

/** 괄호 깊이 0에서 나눈다 */
function splitTop(text, sep) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const c of text) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === sep && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

function declarations(body) {
  return splitTop(body, ';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(':');
      return { name: d.slice(0, i).trim(), value: d.slice(i + 1).trim() };
    });
}

// ---- 기준 토큰 (neowave) ---------------------------------------------------
/** tokens.css → { light: Map, dark: Map }. 예전 형식(블록별 테마)과 새 형식(light-dark) 모두 읽는다. */
function readBase() {
  const css = stripComments(fs.readFileSync(path.join(STYLES, 'tokens.css'), 'utf8'));
  const env = { light: new Map(), dark: new Map(), names: new Set() };
  const visit = (list) => {
    for (const { prelude, body, statement } of list) {
      if (statement) continue; // `@layer tokens, themes, …;` 같은 최상위 문
      if (prelude.startsWith('@media')) continue; // reduced motion 등 조건부 값은 기준이 아니다
      if (prelude.startsWith('[data-nw-palette=')) continue; // 콘텐츠 범위(neutral)가 분류색을 회색으로 되돌리는 것은 기준이 아니다
      if (/^@layer\s+prefs/.test(prelude)) continue; // 사용자 설정(모션 줄이기 등)은 기준이 아니다
      if (prelude.startsWith('@layer')) {
        visit(blocks(body));
        continue;
      }
      const dark = /neowave-dark|data-nw-mode='dark'/.test(prelude);
      const light = /neowave-light|data-nw-mode='light'/.test(prelude);
      for (const { name, value } of declarations(body)) {
        if (!name.startsWith('--')) continue;
        env.names.add(name);
        if (!dark) env.light.set(name, value);
        if (!light) env.dark.set(name, value);
      }
    }
  };
  visit(blocks(css));
  return env;
}

/** brand.css가 var()로 읽는 입력 이름 */
function brandInputs() {
  const css = stripComments(fs.readFileSync(path.join(STYLES, 'brand.css'), 'utf8'));
  return new Set([...css.matchAll(/var\((--nw-style-[a-z-]+)/g)].map((m) => m[1]));
}

function registryIds() {
  const ts = fs.readFileSync(path.join(ROOT, 'src/react/theme/registry.ts'), 'utf8');
  const start = ts.indexOf('export const NEOWAVE_STYLE_THEMES');
  const end = ts.indexOf('] as const', start);
  return [...ts.slice(start, end).matchAll(/\bid: '([a-z0-9-]+)'/g)].map((m) => m[1]);
}

// ---- 계약 ------------------------------------------------------------------
const OUTPUTS = /^--nw-(primary|selected)(-content|-strong|-hover|-soft)?$/;

function checkContract(id, css, known) {
  const errors = [];
  const decls = [];
  const top = blocks(stripComments(css));
  if (top.length !== 1 || top[0].prelude !== '@layer themes' || top[0].statement) {
    errors.push(`최상위는 \`@layer themes { … }\` 하나여야 합니다 (지금: ${top.map((b) => b.prelude).join(' · ') || '없음'})`);
  }
  const media = []; // @media 안 선언 묶음 — 기본 값 위에 얹어서 따로 대비를 본다
  const want = `[data-nw-theme='${id}']`;
  const visit = (list, where) => {
    for (const { prelude, body, statement } of list) {
      if (statement) {
        errors.push(`\`${prelude}\` — 블록 밖 문은 쓸 수 없습니다`);
        continue;
      }
      if (prelude.startsWith('@media') || prelude.startsWith('@supports')) {
        visit(blocks(body), prelude);
        continue;
      }
      if (prelude !== want) {
        errors.push(`셀렉터 \`${prelude}\` — \`${want}\`만 쓸 수 있습니다`);
        continue;
      }
      for (const d of declarations(body)) {
        if (!d.name.startsWith('--nw-')) errors.push(`${d.name}: 커스텀 프로퍼티(--nw-*)만 선언합니다`);
        else if (d.name === '--nw-motion') errors.push('--nw-motion은 테마가 바꿀 수 없습니다');
        else if (OUTPUTS.test(d.name)) errors.push(`${d.name}: 브랜드 출력입니다. --nw-style-* 입력을 바꾸세요`);
        else if (!known.has(d.name)) errors.push(`${d.name}: tokens.css에 없는 토큰입니다(오타이거나 역할 토큰 추가가 먼저입니다)`);
        if (/!\s*important/i.test(d.value)) errors.push(`${d.name}: !important 금지`);
        if (/var\(--_/.test(d.value)) errors.push(`${d.name}: 컴포넌트 지역 변수(--_…)를 토큰 값에 쓸 수 없습니다`);
        if (!where) decls.push(d);
        else {
          let group = media.find((g) => g.where === where);
          if (!group) media.push((group = { where, decls: [] }));
          group.decls.push(d);
        }
      }
    }
  };
  const layer = top.find((b) => !b.statement && b.prelude === '@layer themes');
  if (layer) visit(blocks(layer.body), null);
  return { errors, decls, media };
}

// ---- 색 --------------------------------------------------------------------
function resolve(env, value, depth = 0) {
  if (depth > 20) return null;
  let v = value;
  // var(--x, fallback) — 안쪽부터
  for (let guard = 0; guard < 50 && v.includes('var('); guard++) {
    const i = v.lastIndexOf('var(');
    let j = i + 4;
    let d = 1;
    while (j < v.length && d > 0) {
      if (v[j] === '(') d++;
      if (v[j] === ')') d--;
      j++;
    }
    const inner = v.slice(i + 4, j - 1);
    const [name, ...rest] = splitTop(inner, ',');
    const fallback = rest.join(',').trim();
    const raw = env.get(name.trim());
    const sub = raw !== undefined && raw !== 'initial' ? resolve(env, raw, depth + 1) : fallback || null;
    if (sub === null) return null;
    v = v.slice(0, i) + sub + v.slice(j);
  }
  return v.trim();
}

function pickMode(v, mode) {
  for (let guard = 0; guard < 20 && v.includes('light-dark('); guard++) {
    const i = v.indexOf('light-dark(');
    let j = i + 11;
    let d = 1;
    while (j < v.length && d > 0) {
      if (v[j] === '(') d++;
      if (v[j] === ')') d--;
      j++;
    }
    const [a, b] = splitTop(v.slice(i + 11, j - 1), ',');
    v = v.slice(0, i) + (mode === 'light' ? a : b).trim() + v.slice(j);
  }
  return v;
}

/** → [r, g, b, a] (0–255, 0–1) 또는 null */
function parseColor(v) {
  v = v.trim().toLowerCase();
  // color-mix(in srgb, A p%, B) — 분류색 짝(-soft, -strong)처럼 tokens.css가 만든 색. srgb 섞기만 읽는다
  const mixed = v.match(/^color-mix\(\s*in srgb\s*,(.*)\)$/);
  if (mixed) {
    const [a, b] = splitTop(mixed[1], ',').map((s) => s.trim());
    const pa = a.match(/^(.*\S)\s+([\d.]+)%$/);
    const ca = parseColor(pa ? pa[1] : a);
    const cb = parseColor(b);
    if (!ca || !cb) return null;
    const p = pa ? Number(pa[2]) / 100 : 0.5;
    if (cb[3] === 0) return [ca[0], ca[1], ca[2], ca[3] * p];
    return [0, 1, 2, 3].map((k) => ca[k] * p + cb[k] * (1 - p));
  }
  if (v === 'white') return [255, 255, 255, 1];
  if (v === 'black') return [0, 0, 0, 1];
  if (v === 'transparent') return [0, 0, 0, 0];
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const n = (k) => parseInt(h.slice(k, k + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = v.match(/^rgba?\((.*)\)$/);
  if (m) {
    const parts = m[1].replace(/\//, ',').split(/[\s,]+/).filter(Boolean);
    const num = (p, max) => (p.endsWith('%') ? (parseFloat(p) / 100) * max : parseFloat(p));
    const rgba = [num(parts[0], 255), num(parts[1], 255), num(parts[2], 255), parts[3] !== undefined ? num(parts[3], 1) : 1];
    // rgb(from …), none, calc() 같은 값은 숫자로 읽히지 않는다 — 못 읽은 것으로 본다(NaN < 4.5는 false라 통과해 버린다)
    return parts.length >= 3 && parts.length <= 4 && rgba.every(Number.isFinite) ? rgba : null;
  }
  return null;
}

const over = (fg, bg) => {
  const a = fg[3];
  return [0, 1, 2].map((k) => fg[k] * a + bg[k] * (1 - a)).concat(1);
};
const lum = (c) => {
  const l = c.slice(0, 3).map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// ---- 대비 쌍 ----------------------------------------------------------------
const SURFACES = ['--nw-canvas', '--nw-elevated', '--nw-card'];
const ROLES = ['secondary', 'neutral', 'info', 'success', 'warning', 'error', 'accent'];
// 스타일 입력이 아직 없는 tokens.css(1a-③ 이전)에서는 공개 역할로 대신 읽는다
const STYLE = (role, part = '') => [`--nw-style-${role}${part}`, `--nw-${role}${part}`];

function pairs() {
  const list = [];
  const text = (fg, bgs, min = 4.5) => bgs.forEach((bg) => list.push({ fg, bg, min, kind: 'text' }));
  text(['--nw-ink'], SURFACES);
  text(['--nw-ink-muted'], SURFACES);
  for (const role of ['primary', 'selected']) {
    text(STYLE(role, '-content'), [STYLE(role), STYLE(role, '-hover')]);
    text(STYLE(role, '-strong'), SURFACES);
  }
  for (const role of ROLES) {
    text([`--nw-${role}-content`], [[`--nw-${role}`]]);
    text([`--nw-${role}-strong`], SURFACES);
  }
  text(['--nw-inverse-content'], [['--nw-inverse']]);
  text(['--nw-ink'], [STYLE('selected', '-soft')]);
  // -strong 글자는 자기 색의 옅은 tint 위에도 놓인다: 선택 항목(selected-soft), soft 버튼·배지(14%), soft 버튼 hover(22%).
  // button.css·badge.css의 color-mix(in srgb, tone N%, transparent)를 canvas·elevated(사이드바·섹션)·card 위에 합성한 것과 같다
  for (const surface of ['--nw-canvas', '--nw-elevated', '--nw-card']) {
    list.push({ fg: STYLE('selected', '-strong'), bg: STYLE('selected', '-soft'), on: surface, min: 4.5, kind: 'text' });
    for (const pct of [14, 22]) list.push({ fg: STYLE('primary', '-strong'), bg: STYLE('primary'), tint: pct / 100, on: surface, min: 4.5, kind: 'text' });
  }
  ['--nw-canvas', '--nw-card'].forEach((bg) => list.push({ fg: ['--nw-focus-color'], bg, min: 3, kind: 'focus' }));
  for (let i = 1; i <= 6; i++) ['--nw-canvas', '--nw-card'].forEach((bg) => list.push({ fg: [`--nw-cat-${i}`], bg, min: 3, kind: 'warn' }));
  // 분류 태그: 옅은 tint 위의 -strong 글자(AA), 꽉 찬 분류색 위의 -content 글자
  for (let i = 1; i <= 6; i++) {
    for (const surface of ['--nw-canvas', '--nw-elevated', '--nw-card'])
      list.push({ fg: [`--nw-cat-${i}-strong`], bg: [`--nw-cat-${i}-soft`], on: surface, min: 4.5, kind: 'warn' });
    list.push({ fg: ['--nw-cat-content'], bg: [`--nw-cat-${i}`], min: 4.5, kind: 'warn' });
  }
  return list.map((p) => ({ ...p, bg: Array.isArray(p.bg) ? p.bg : [p.bg] }));
}

function checkContrast(env, mode) {
  const color = (names) => {
    for (const name of names) {
      const raw = env.get(name);
      if (raw === undefined) continue;
      const v = resolve(env, raw);
      return v === null ? null : parseColor(pickMode(v, mode));
    }
    return null;
  };
  const canvas = color(['--nw-canvas']);
  const card = color(['--nw-card']) ?? canvas;
  const results = [];
  for (const p of pairs()) {
    let bg = color(p.bg);
    let fg = color(p.fg);
    if (!fg || !bg || !canvas) {
      results.push({ ...p, skipped: true });
      continue;
    }
    // tint: 역할 색을 N%로 깔아 on(캔버스·카드) 위에 합성한다
    if (p.tint !== undefined) bg = [bg[0], bg[1], bg[2], p.tint];
    // 반투명 배경은 지정한 면(on) 위에, 없으면 카드 위(soft 행)나 캔버스 위에 합성한다
    const under = p.on ? over(color([p.on]) ?? canvas, canvas) : p.bg[0].includes('soft') ? over(card, canvas) : canvas;
    if (bg[3] < 1) bg = over(bg, under);
    fg = over(fg, bg);
    results.push({ ...p, value: ratio(fg, bg) });
  }
  return results.concat(checkGlass(env, mode, color, canvas));
}

/**
 * 배경 그림(--nw-canvas-image)과 반투명 상자(--nw-box-fill). 위의 쌍은 canvas 한 색만 본다.
 * 그림의 색 하나하나를 canvas 위에 합성하고(흐린 배경 · 그라데이션은 그 색들 사이에 있으므로 가장 진한 · 밝은 색이 최악),
 * 그 위에 바로 놓인 글자, 그 위의 반투명 상자, 어두운 막(overlay) 위의 반투명 상자(모달 · 서랍)에서 글자와 포커스를 본다.
 */
function checkGlass(env, mode, color, canvas) {
  if (!canvas) return [];
  const raw = env.get('--nw-canvas-image');
  const image = raw ? resolve(env, raw) : null;
  const stops = image ? [...pickMode(image, mode).matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^()]*\)/gi)].map((m) => parseColor(m[0])).filter(Boolean) : [];
  const box = color(['--nw-box-fill']);
  const translucent = box && box[3] < 1;
  if (!stops.length && !translucent) return [];
  const pages = [{ label: '--nw-canvas', color: canvas }, ...stops.map((c, i) => ({ label: `--nw-canvas-image #${i + 1}`, color: over(c, canvas) }))];
  const overlay = color(['--nw-overlay']);
  const grounds = [];
  for (const page of pages) {
    if (page.label !== '--nw-canvas') grounds.push({ label: page.label, color: page.color });
    if (translucent) {
      grounds.push({ label: `--nw-box-fill over ${page.label}`, color: over(box, page.color) });
      if (overlay) grounds.push({ label: `--nw-box-fill over --nw-overlay over ${page.label}`, color: over(box, over(overlay, page.color)) });
    }
  }
  const texts = [['--nw-ink'], ['--nw-ink-muted'], STYLE('primary', '-strong'), STYLE('selected', '-strong'), ...ROLES.map((role) => [`--nw-${role}-strong`])];
  const out = [];
  for (const ground of grounds) {
    const check = (names, min, kind) => {
      const fg = color(names);
      out.push(fg ? { fg: names, bg: [ground.label], min, kind, value: ratio(over(fg, ground.color), ground.color) } : { fg: names, bg: [ground.label], min, kind, skipped: true });
    };
    texts.forEach((names) => check(names, 4.5, 'text'));
    check(['--nw-focus-color'], 3, 'focus');
  }
  return out;
}

// ---- 실행 ------------------------------------------------------------------
const base = readBase();
const known = new Set([...base.names, ...brandInputs()]);
const ids = registryIds();
const dir = path.join(STYLES, 'themes');
// index.css는 테마 묶음 진입 파일이다(@import만 있다)
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.css') && f !== 'index.css') : [];

let failed = 0;
let warned = 0;
const report = (theme, mode, results, { strict = true } = {}) => {
  for (const r of results) {
    const tint = r.tint !== undefined ? ` ${Math.round(r.tint * 100)}%` : '';
    const label = `${theme.padEnd(10)} ${mode.padEnd(5)} ${r.fg[0]} on ${r.bg[0]}${tint}${r.on ? ` over ${r.on}` : ''}`;
    if (r.skipped) {
      // 테마의 색은 이 스크립트가 읽을 수 있게 hex·rgb()·light-dark()·var()로 쓴다. 못 읽으면 대비를 보장할 수 없다
      if (strict && r.kind !== 'warn') {
        failed++;
        console.log(`  FAIL ${label}: 대비를 확인할 수 없는 값입니다(hex·rgb()로 쓰세요)`);
      } else if (verbose) console.log(`  skip ${label} (풀 수 없는 값)`);
    } else if (r.value < r.min) {
      if (r.kind === 'warn') {
        warned++;
        if (verbose) console.log(`  warn ${label} ${r.value.toFixed(2)} < ${r.min}`);
      } else {
        failed++;
        console.log(`  FAIL ${label} ${r.value.toFixed(2)} < ${r.min}`);
      }
    } else if (verbose) console.log(`  ok   ${label} ${r.value.toFixed(2)}`);
  }
};

console.log('NEOWAVE 테마 검사');
console.log('='.repeat(40));
for (const mode of ['light', 'dark']) report('neowave', mode, checkContrast(base[mode], mode), { strict: false });

for (const file of files) {
  const id = file.replace(/\.css$/, '');
  const css = fs.readFileSync(path.join(dir, file), 'utf8');
  if (!ids.includes(id)) {
    failed++;
    console.log(`  FAIL ${file}: registry.ts의 NEOWAVE_STYLE_THEMES에 '${id}'가 없습니다`);
  }
  const { errors, decls, media } = checkContract(id, css, known);
  for (const e of errors) {
    failed++;
    console.log(`  FAIL ${file}: ${e}`);
  }
  for (const mode of ['light', 'dark']) {
    const env = new Map(base[mode]);
    for (const d of decls) env.set(d.name, d.value);
    report(id, mode, checkContrast(env, mode));
    for (const group of media) {
      const inner = new Map(env);
      for (const d of group.decls) inner.set(d.name, d.value);
      report(`${id} ${group.where}`, mode, checkContrast(inner, mode));
    }
  }
}
for (const id of ids) {
  if (id !== 'neowave' && !files.includes(`${id}.css`)) console.log(`  note registry의 '${id}'에 themes/${id}.css가 아직 없습니다`);
}

console.log(`\n테마 ${files.length}개 + neowave · 실패 ${failed} · 범주색 경고 ${warned}`);
process.exit(failed ? 1 : 0);
