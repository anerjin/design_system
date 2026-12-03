#!/usr/bin/env node
/**
 * NEOWAVE CSS 빌드 — Tailwind 없이 esbuild로 @import를 묶는다.
 *
 *   dist/neowave.css         reset + 토큰 + base + 컴포넌트 전체 (한 파일)
 *   dist/neowave.min.css     위와 같은 내용의 압축본
 *   dist/neowave-tokens.css  --nw-* 토큰만 (테마 변수만 쓰고 싶은 소비자용)
 *
 * 사용법:
 *   node scripts/build-css.js
 */

import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const STYLES = path.join(ROOT, 'src/styles');
const ENTRY = path.join(STYLES, 'neowave.css');
const OUT_DIR = path.join(ROOT, 'dist');

function kb(file) {
  return `${(fs.statSync(file).size / 1024).toFixed(1)} KB`;
}

async function bundle(outFile, { minify = false } = {}) {
  await build({
    entryPoints: [ENTRY],
    outfile: outFile,
    bundle: true,
    minify,
    logLevel: 'warning',
    // 브라우저 기본 지원 범위 — @layer, color-mix(), :has()를 그대로 둔다
    target: ['chrome111', 'edge111', 'firefox113', 'safari16.4'],
  });
}

console.log('NEOWAVE CSS 빌드');
console.log('='.repeat(40));

fs.mkdirSync(OUT_DIR, { recursive: true });

const full = path.join(OUT_DIR, 'neowave.css');
const min = path.join(OUT_DIR, 'neowave.min.css');
const tokens = path.join(OUT_DIR, 'neowave-tokens.css');

await bundle(full);
await bundle(min, { minify: true });
fs.copyFileSync(path.join(STYLES, 'tokens.css'), tokens);

/**
 * 안전장치.
 *
 * 컴포넌트 CSS 파일이 빠지거나 index.css 등록이 누락되면 산출 CSS가 조용히
 * 비어버린다. 컴포넌트군마다 대표 클래스와 핵심 토큰이 실제로 들어갔는지 확인한다.
 */
const REQUIRED = [
  '.nw-button--primary',
  '.nw-loading--spinner',
  '.nw-card',
  '.nw-modal',
  '.nw-input',
  '.nw-badge',
  '.nw-tabs',
  '.nw-menu',
  '.nw-table',
  '--nw-radius-md: 12px',
  '--nw-text-5xl: 3rem',
  'neowave-dark]', // esbuild drops the quotes: [data-theme=neowave-dark]
  'Pretendard',
  'box-sizing: border-box',
];

const built = fs.readFileSync(full, 'utf8');
// CSS quote style is formatting, not a missing selector.
const normalized = built.replace(/'/g, '"');
const missing = REQUIRED.filter((needle) => !normalized.includes(needle));

/** daisyUI·Tailwind가 다시 끼어들지 않았는지도 확인한다 */
const forbidden = [
  '.btn-primary',
  '.card-body',
  '.modal-box',
  '--color-base-100',
  '--tw-',
  'tailwindcss',
  '@tailwind',
  '@apply',
  '@theme',
].filter((needle) => normalized.includes(needle));

console.log('');
console.log(`  dist/neowave.css         ${kb(full)}`);
console.log(`  dist/neowave.min.css     ${kb(min)}`);
console.log(`  dist/neowave-tokens.css  ${kb(tokens)}`);

if (missing.length > 0 || forbidden.length > 0) {
  console.error('');
  if (missing.length > 0) {
    console.error('빌드된 CSS에 다음 항목이 없습니다:');
    missing.forEach((name) => console.error(`  - ${name}`));
    console.error('src/styles/components/에 파일이 있고 components/index.css에 등록됐는지 확인하세요.');
  }
  if (forbidden.length > 0) {
    console.error('빌드된 CSS에 daisyUI/Tailwind 흔적이 있습니다:');
    forbidden.forEach((name) => console.error(`  - ${name}`));
  }
  process.exit(1);
}

console.log('');
console.log('CSS 빌드 완료');
