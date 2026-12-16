#!/usr/bin/env node
/**
 * NEOWAVE CSS 빌드 — Tailwind 없이 esbuild로 @import를 묶는다.
 *
 *   dist/neowave.css         reset + 토큰 + base + 컴포넌트 전체 (한 파일)
 *   dist/neowave.min.css     위와 같은 내용의 압축본
 *   dist/neowave-tokens.css  --nw-* 토큰만: tokens.css + brand.css (테마 변수만 쓰고 싶은 소비자용)
 *   dist/neowave-themes.css  스타일 테마 전부 (themes/index.css). neowave.css 다음에 싣는다
 *   dist/themes/<id>.css     스타일 테마 하나씩
 *
 * 먼저 scripts/check-themes.js(테마 계약·대비 검사)를 돌리고, 실패하면 빌드하지 않는다.
 *
 * 사용법:
 *   node scripts/build-css.js
 */

import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const STYLES = path.join(ROOT, 'src/styles');
const ENTRY = path.join(STYLES, 'neowave.css');
const TOKENS_ENTRY = path.join(STYLES, 'neowave-tokens.css');
const OUT_DIR = path.join(ROOT, 'dist');
const THEMES = path.join(STYLES, 'themes');
// 테마 파일은 @layer themes 블록뿐이다. 단독으로 neowave.css보다 먼저 실려도 레이어 순서가 바뀌지 않게
// 산출물 맨 앞에 순서 선언을 붙인다(같은 선언이 두 번 와도 순서는 그대로다).
const LAYER_ORDER = '@layer tokens, themes, prefs, base, components;';

function kb(file) {
  return `${(fs.statSync(file).size / 1024).toFixed(1)} KB`;
}

async function bundle(outFile, { minify = false, entry = ENTRY, banner } = {}) {
  await build({
    entryPoints: [entry],
    outfile: outFile,
    bundle: true,
    minify,
    banner: banner ? { css: banner } : undefined,
    logLevel: 'warning',
    // 브라우저 기본 지원 범위 — @layer, color-mix(), light-dark(), :has()를 그대로 둔다
    target: ['chrome111', 'edge111', 'firefox113', 'safari16.4'],
  });
}

console.log('NEOWAVE CSS 빌드');
console.log('='.repeat(40));

// 테마 계약·대비 검사 — 실패하면 빌드하지 않는다
const check = spawnSync(process.execPath, [path.join(ROOT, 'scripts/check-themes.js')], { stdio: 'inherit' });
if (check.status !== 0) {
  console.error('테마 검사 실패 — node scripts/check-themes.js --verbose 로 자세히 본다');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const full = path.join(OUT_DIR, 'neowave.css');
const min = path.join(OUT_DIR, 'neowave.min.css');
const tokens = path.join(OUT_DIR, 'neowave-tokens.css');

await bundle(full);
await bundle(min, { minify: true });
// 토큰만: primary·selected는 brand.css가 선언하므로 둘을 함께 묶는다(레이어 순서 선언 포함)
await bundle(tokens, { entry: TOKENS_ENTRY });

// 스타일 테마: 전부 한 파일 + 하나씩
const themeIds = fs
  .readdirSync(THEMES)
  .filter((f) => f.endsWith('.css') && f !== 'index.css')
  .map((f) => f.replace(/\.css$/, ''))
  .sort();
const themesAll = path.join(OUT_DIR, 'neowave-themes.css');
await bundle(themesAll, { entry: path.join(THEMES, 'index.css'), banner: LAYER_ORDER });
fs.mkdirSync(path.join(OUT_DIR, 'themes'), { recursive: true });
for (const id of themeIds) {
  await bundle(path.join(OUT_DIR, 'themes', `${id}.css`), { entry: path.join(THEMES, `${id}.css`), banner: LAYER_ORDER });
}

/**
 * 안전장치.
 *
 * 컴포넌트 CSS 파일이 빠지거나 index.css 등록이 누락되면 산출 CSS가 조용히
 * 비어버린다. 컴포넌트군마다 대표 클래스와 핵심 토큰이 실제로 들어갔는지 확인한다.
 */
const REQUIRED = [
  '.nw-button--primary',
  '.nw-loading--spinner',
  '.nw-empty-state__icon',
  '.nw-shortcut-list__row',
  '.nw-copy-button__label',
  '.nw-section-heading__title',
  '.nw-attachment__name',
  '.nw-highlight-text__mark',
  '.nw-legend__swatch',
  '.nw-action-bar__bar',
  '.nw-chip__label',
  '.nw-choice-card__text',
  '.nw-setting-row__label',
  '.nw-description-list__label',
  '.nw-filter-bar__search',
  '.nw-code-input__digit',
  '.nw-step-panel__body',
  '.nw-resend-button__wait',
  '.nw-zoom-control__value',
  '.nw-drop-overlay__label',
  '.nw-card',
  '.nw-modal',
  '.nw-input',
  '.nw-badge',
  '.nw-tabs',
  '.nw-menu',
  '.nw-mention--self',
  '.nw-table',
  '.nw-swatch__chip',
  '.nw-tag-input__field',
  '.nw-color-picker__area',
  '.nw-rating-summary__row',
  '.nw-countdown-timer__unit',
  '.nw-calendar__day',
  '.nw-calendar-heatmap__cell',
  '.nw-command__item',
  '.nw-suggestions__item',
  '.nw-tree__item',
  '.nw-number-input__step',
  '.nw-composer__field',
  '.nw-comment__body',
  '.nw-comment-list__item',
  '.nw-popover__title',
  '.nw-app-bar__bar',
  '.nw-bottom-sheet__handle',
  '.nw-dock__item',
  '.nw-icon-tile',
  '.nw-accordion__item',
  '.nw-alert__icon',
  '.nw-auto-height__content',
  '.nw-avatar__frame',
  '.nw-breadcrumb__list',
  '.nw-carousel__item',
  '.nw-chart__title',
  '.nw-chat-bubble__avatar',
  '.nw-checkbox',
  '.nw-collapse__trigger',
  '.nw-context-menu__trigger',
  '.nw-counting-number__unit',
  '.nw-date-picker__field',
  '.nw-diff__label--before',
  '.nw-divider',
  '.nw-dot-matrix__dot',
  '.nw-dot-number__dot',
  '.nw-drawer__toggle',
  '.nw-dropdown__content',
  '.nw-fab__trigger',
  '.nw-fieldset__legend',
  '.nw-file-input',
  '.nw-footer__title',
  '.nw-hero__overlay',
  '.nw-icon',
  '.nw-indicator__item',
  '.nw-join__item',
  '.nw-kbd',
  '.nw-link__mark',
  '.nw-list__title',
  '.nw-mask',
  '.nw-mockup__toolbar',
  '.nw-navbar__inner',
  '.nw-pagination__info',
  '.nw-progress__segment',
  '.nw-radial-progress__ring',
  '.nw-radio',
  '.nw-range',
  '.nw-resizable__panel',
  '.nw-rotating-text__viewport',
  '.nw-scroll-progress__bar',
  '.nw-select',
  '.nw-shimmering-text__char',
  '.nw-shine',
  '.nw-skeleton',
  '.nw-sliding-number__track',
  '.nw-sparkline__bar',
  '.nw-stack',
  '.nw-stat__item',
  '.nw-status',
  '.nw-steps__step',
  '.nw-swap__input',
  '.nw-theme-controller__icon',
  '.nw-tilt',
  '.nw-timeline__item',
  '.nw-toast',
  '.nw-toggle__input',
  '.nw-tooltip__content',
  '.nw-typing-text__caret',
  '.nw-typography',
  '.nw-validator__hint',
  '--nw-radius-md: 12px',
  '--nw-text-5xl: 3rem',
  'neowave-dark]', // esbuild drops the quotes: [data-theme=neowave-dark] (legacy mode alias)
  '@layer tokens, themes, prefs, base, components',
  'light-dark(',
  'data-nw-mode=dark]',
  '--nw-style-primary:',
  '--_nw-brand-fill',
  '--nw-primary:',
  'Pretendard',
  'box-sizing: border-box',
];

const built = fs.readFileSync(full, 'utf8');
// CSS quote style is formatting, not a missing selector.
const normalized = built.replace(/'/g, '"');
const missing = REQUIRED.filter((needle) => !normalized.includes(needle));

/** 토큰만 묶은 파일에도 브랜드 출력(primary·selected)과 레이어 순서가 있어야 한다 */
const tokensBuilt = fs.readFileSync(tokens, 'utf8');
for (const needle of ['@layer tokens, themes, prefs, base, components', '--nw-style-primary:', '--nw-primary:', '--nw-selected:']) {
  if (!tokensBuilt.includes(needle)) missing.push(`neowave-tokens.css: ${needle}`);
}

/** 테마 파일이 themes/index.css에 빠짐없이 등록돼 묶였는지, 하나씩 묶은 파일에도 들어 있는지 */
const themesBuilt = fs.readFileSync(themesAll, 'utf8').replace(/'/g, '"');
for (const id of themeIds) {
  const selector = `[data-nw-theme=${id}]`; // esbuild drops the quotes
  if (!themesBuilt.includes(selector)) missing.push(`neowave-themes.css: ${selector} (themes/index.css에 @import가 있는지)`);
  const one = fs.readFileSync(path.join(OUT_DIR, 'themes', `${id}.css`), 'utf8').replace(/'/g, '"');
  if (!one.includes(selector) || !one.startsWith(LAYER_ORDER)) missing.push(`themes/${id}.css: ${selector} 또는 레이어 순서 선언`);
}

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
console.log(`  dist/neowave-themes.css  ${kb(themesAll)}  (${themeIds.join(', ')})`);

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
