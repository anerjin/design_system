#!/usr/bin/env node
/**
 * NEOWAVE CSS 빌드
 *
 * Tailwind CLI를 돌려 산출물 세 개를 만든다.
 *
 *   dist/neowave.css         Tailwind preflight + 유틸리티 + NEOWAVE 토큰·테마·컴포넌트 전체
 *   dist/neowave.min.css     위와 같은 내용의 압축본
 *   dist/neowave-tokens.css  NEOWAVE 소스 CSS(토큰 + Tailwind 테마 연결 + base + 컴포넌트)를
 *                            가공하지 않고 이어 붙인 것. 이미 Tailwind v4를 쓰는 소비자가
 *                            자기 엔트리에서 @import 한다. @theme이 들어 있어 Tailwind가 필요하다.
 *
 * 사용법:
 *   node scripts/build-css.js
 */

import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const STYLES = path.join(ROOT, 'src/styles');
const ENTRY = path.join(STYLES, 'neowave.css');
const OUT_DIR = path.join(ROOT, 'dist');

/**
 * 소비자에게 따로 내보내는 소스 CSS. 컴포넌트는 `components/index.css`의
 * import 순서를 그대로 따른다(이어 붙인 파일 안에는 상대 경로 @import를 남기지 않는다).
 */
function componentFiles() {
  const index = fs.readFileSync(path.join(STYLES, 'components/index.css'), 'utf8');
  return [...index.matchAll(/@import\s+['"]\.\/([^'"]+)['"]/g)].map((match) =>
    path.join(STYLES, 'components', match[1]),
  );
}

const TOKEN_FILES = [
  path.join(STYLES, 'tokens.css'),
  path.join(STYLES, 'theme.css'),
  path.join(STYLES, 'base.css'),
  ...componentFiles(),
];

/**
 * Tailwind CLI의 JS 진입점.
 *
 * `node_modules/.bin/tailwindcss`를 직접 부르지 않는다 — Windows에서는 그게
 * `.cmd` 래퍼라 셸 없이 실행할 수 없고(Node 20+ EINVAL), 셸을 끼우면 경로에
 * 공백이 있을 때 깨진다. 패키지에서 진입점을 찾아 node로 직접 돌리는 편이
 * 플랫폼을 안 탄다.
 */
const CLI = path.join(path.dirname(require.resolve('@tailwindcss/cli/package.json')), 'dist/index.mjs');

function kb(file) {
  return `${(fs.statSync(file).size / 1024).toFixed(1)} KB`;
}

function tailwind(outFile, { minify = false } = {}) {
  const args = [CLI, '-i', ENTRY, '-o', outFile];
  if (minify) args.push('--minify');

  execFileSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
}

console.log('NEOWAVE CSS 빌드');
console.log('='.repeat(40));

fs.mkdirSync(OUT_DIR, { recursive: true });

const full = path.join(OUT_DIR, 'neowave.css');
const min = path.join(OUT_DIR, 'neowave.min.css');
const tokens = path.join(OUT_DIR, 'neowave-tokens.css');

tailwind(full);
tailwind(min, { minify: true });

// 소스 CSS는 가공하지 않고 이어 붙인다 — 소비자가 자기 Tailwind로 처리한다
fs.writeFileSync(
  tokens,
  TOKEN_FILES.map((file) => fs.readFileSync(file, 'utf8')).join('\n'),
);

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
  '[data-theme="neowave-dark"]',
  'Pretendard',
  '--text-5xl: 3rem',
];

const built = fs.readFileSync(full, 'utf8');
// CSS quote style is formatting, not a missing selector.
const normalized = built.replace(/'/g, '"');
const missing = REQUIRED.filter((needle) => !normalized.includes(needle));

/** daisyUI가 다시 끼어들지 않았는지도 확인한다 */
const forbidden = ['.btn-primary', '.card-body', '.modal-box', '--color-base-100'].filter((needle) =>
  normalized.includes(needle),
);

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
    console.error('빌드된 CSS에 daisyUI 흔적이 있습니다:');
    forbidden.forEach((name) => console.error(`  - ${name}`));
  }
  process.exit(1);
}

console.log('');
console.log('CSS 빌드 완료');
