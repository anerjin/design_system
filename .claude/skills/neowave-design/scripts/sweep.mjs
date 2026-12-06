#!/usr/bin/env node
/**
 * NEOWAVE 화면 점검 — 갤러리의 레이아웃 · 모듈을 브라우저 하나로 차례로 열어 '깨진 배치'를 찾는다.
 * 개발 서버(npm run gallery, 5180)가 떠 있어야 한다. 화면 하나에 2초쯤 — 전체 두 폭은 10분 남짓, 백그라운드로 돌린다.
 *
 *   node .claude/skills/neowave-design/scripts/sweep.mjs                    레이아웃 + 모듈, 1440 · 420
 *   node .claude/skills/neowave-design/scripts/sweep.mjs layout             레이아웃만 (module: 모듈만)
 *   node .claude/skills/neowave-design/scripts/sweep.mjs --only NW-L-CALENDAR,NW-M-PHOTO-GALLERY
 *   node .claude/skills/neowave-design/scripts/sweep.mjs --widths 768 --mode dark --theme swiss
 *   --verbose   문제없는 화면도 한 줄씩
 *
 * 찾는 것(화면이 처음 열린 상태만 — 대화상자 · 서랍을 연 상태는 shot.mjs --eval로 따로 본다):
 *   작음          늘어나야 할 core 부품이 글자 폭으로 쪼그라듦(달력 129px, 날 칸 18px 같은 것)
 *   가운데 쪼그라듦  그 부품이 align-self: center · fit-content 상자 안에서 부모 폭의 70% 밑
 *   꺾임          글이 한두 글자씩 세로로 꺾임(좁은 칸에 긴 글)
 *   삐져나옴       테두리 있는 상자(카드) 밖으로 내용이 4px 넘게 나와 보임(잘리지 않고)
 *   대비          개수 · 배지 알약의 글자가 바탕과 대비 3 밑(고른 · 눌린 항목 안의 개수가 흔하다) — --mode light · dark로 둘 다
 *   넘침          레이아웃 예제 상자의 가로 넘침
 *   오류          console.error · 예외
 * 고치는 법은 references/styling.md 5절(늘이기 · grid minmax(0, 1fr)), 대비는 2절(개수 · 숫자 표시). 종료 코드는 늘 0이다(판단은 사람이 한다).
 */
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const GALLERY_SRC = path.join(ROOT, 'apps/gallery/src');
const GALLERY = 'http://localhost:5180';

const args = process.argv.slice(2);
const VALUE_OPTIONS = ['--widths', '--only', '--mode', '--theme'];
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const kind = args.find((a, i) => !a.startsWith('--') && !VALUE_OPTIONS.includes(args[i - 1])) ?? 'all';
const widths = opt('widths', '1440,420').split(',').map(Number);
const verbose = args.includes('--verbose');
const mode = opt('mode');
const theme = opt('theme');

const catalogIds = (file, prefix) =>
  [...fs.readFileSync(path.join(GALLERY_SRC, file), 'utf8').matchAll(new RegExp(`pageId: '(${prefix}-[A-Z0-9-]+)'`, 'g'))].map((m) => m[1]);
const ids = opt('only')
  ? opt('only').split(',')
  : [
      ...(kind !== 'module' ? catalogIds('layouts/catalog.ts', 'NW-L') : []),
      ...(kind !== 'layout' ? catalogIds('modules/catalog.ts', 'NW-M') : []),
    ];
const urlOf = (id) => (id.startsWith('NW-L-') ? `${GALLERY}/#/layout?layout=${id}` : `${GALLERY}/#/modules?module=${id}`);

try {
  await fetch(GALLERY);
} catch {
  console.error(`갤러리가 꺼져 있다 — npm run gallery 뒤 다시(${GALLERY})`);
  process.exit(2);
}

/* ---- 브라우저(shot.mjs와 같은 방식, 하나만) ---------------------------------------------------- */
const BROWSER = [
  process.env.NW_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
  .filter(Boolean)
  .find((p) => fs.existsSync(p));
if (!BROWSER) {
  console.error('Edge/Chrome을 찾지 못했다. NW_BROWSER=<경로>로 알려 준다.');
  process.exit(2);
}
const PORT = 9400 + Math.floor(Math.random() * 90);
const PROFILE = path.join(os.tmpdir(), `nw-sweep-profile-${PORT}-${process.pid}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = spawn(BROWSER, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  'about:blank',
]);
function cleanup() {
  try {
    browser.kill();
  } catch {}
  if (process.platform === 'win32') {
    try {
      execSync(
        `powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${path.basename(PROFILE)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"`,
        { stdio: 'ignore' },
      );
    } catch {}
  }
  try {
    fs.rmSync(PROFILE, { recursive: true, force: true, maxRetries: 3 });
  } catch {}
}
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(1));

let version;
for (let i = 0; i < 80 && !version; i++) {
  try {
    version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  } catch {
    await sleep(250);
  }
}
if (!version) {
  console.error('브라우저가 뜨지 않았다(메모리 부족이거나 다른 헤드리스 브라우저가 돌고 있다).');
  process.exit(1);
}
const target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((p) => p.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const pending = new Map();
let pageErrors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    pageErrors.push(`예외: ${d.exception?.description ?? d.text}`.split('\n')[0].slice(0, 200));
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    pageErrors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`.split('\n')[0].slice(0, 200));
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
await send('Page.enable');
await send('Runtime.enable');

/* ---- 페이지 안에서 도는 식 --------------------------------------------------------------------- */
// 다 떴나 — 대기 화면 셀렉터는 shot.mjs와 같다(pages/Preview.tsx, pages/Layout.tsx)
const READY = `(() => {
  const docs = [document];
  for (const f of document.querySelectorAll('iframe[src]')) {
    const d = f.contentDocument;
    if (!d) continue;
    if (d.URL === 'about:blank' || d.readyState !== 'complete') return 'iframe';
    docs.push(d);
  }
  for (const d of docs) {
    if (d.readyState !== 'complete') return 'doc';
    const r = d.getElementById('root');
    if (r && !r.childElementCount) return 'react';
    if (d.querySelector('.preview-loading, [aria-label="레이아웃을 불러오는 중…"]')) return 'lazy';
  }
  return '';
})()`;

const DETECT = (id) => `(() => {
  const out = [];
  const scope = ${id.startsWith('NW-M-') ? `document.getElementById(${JSON.stringify(id)})` : `document.querySelector('.layout-example')`};
  if (!scope) return ['찾지 못함 ' + ${JSON.stringify(id)}];
  const win = window;
  const name = (el) => {
    const c = typeof el.className === 'string' ? el.className.trim().split(/\\s+/).filter((x) => x && !/^is-|^nw-[a-z-]+--/.test(x)).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + (c ? '.' + c : '');
  };
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    const cs = win.getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const inOverlay = (el) => el.closest('dialog, [popover], [role=dialog], .nw-popover, .nw-dropdown__menu, .nw-tooltip');
  const all = [...scope.querySelectorAll('*')];

  // 작음 — 늘어나야 할 core 부품의 바닥 폭
  const MIN = [['.nw-calendar', 190], ['.nw-calendar__day', 22], ['.nw-progress', 40], ['.nw-range', 60], ['.nw-input', 56], ['.nw-select', 56],
    ['.nw-textarea', 80], ['.nw-table', 120], ['.nw-tabs__list', 60], ['.nw-steps', 80], ['.nw-filter-bar', 120], ['.nw-card', 100], ['.nw-empty-state', 120], ['.nw-alert', 120]];
  for (const [sel, min] of MIN) {
    for (const el of scope.querySelectorAll(sel)) {
      if (!shown(el) || inOverlay(el)) continue;
      const w = el.getBoundingClientRect().width;
      if (w < min) {
        const p = el.parentElement;
        out.push('작음 ' + sel + ' ' + Math.round(w) + 'px (부모 ' + name(p) + ' ' + Math.round(p.getBoundingClientRect().width) + 'px)');
        break;
      }
    }
  }

  // 가운데 쪼그라듦 — 내용 폭으로 줄이는 자리에서 부모 폭의 70% 밑
  const FLUID = '.nw-calendar, .nw-progress, .nw-range, .nw-input, .nw-select, .nw-textarea, .nw-table, .nw-steps, .nw-filter-bar, .nw-empty-state, .nw-alert, .nw-timeline, .nw-description-list, .nw-rating-summary, .nw-setting-row, .nw-fieldset, .nw-list, .nw-tree, .nw-accordion, .nw-file-input, .nw-code-input, .nw-number-input, .nw-date-picker, .nw-color-picker, .nw-composer, .nw-suggestions';
  for (const el of scope.querySelectorAll(FLUID)) {
    if (!shown(el) || inOverlay(el)) continue;
    const p = el.parentElement;
    const ps = win.getComputedStyle(p), es = win.getComputedStyle(el);
    const pw = p.getBoundingClientRect().width - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    const w = el.getBoundingClientRect().width;
    if (pw < 160 || w > pw * 0.7) continue;
    const shrink = /center/.test(es.alignSelf) || /center/.test(es.justifySelf)
      || (ps.display.includes('flex') && ps.flexDirection.startsWith('column') && /center/.test(ps.alignItems) && !/stretch/.test(es.alignSelf))
      || (ps.display.includes('grid') && /center/.test(ps.justifyItems)) || /fit-content|max-content|min-content/.test(es.width);
    if (shrink) out.push('가운데 쪼그라듦 ' + name(el) + ' ' + Math.round(w) + 'px / 부모 ' + name(p) + ' ' + Math.round(pw) + 'px');
  }

  // 꺾임 — 3줄 넘게 한 줄에 두세 글자
  for (const el of all) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (text.length < 3 || !shown(el)) continue;
    const cs = win.getComputedStyle(el);
    if (cs.writingMode !== 'horizontal-tb') continue;
    const r = el.getBoundingClientRect();
    const fs = parseFloat(cs.fontSize);
    const lh = cs.lineHeight === 'normal' ? fs * 1.3 : parseFloat(cs.lineHeight);
    const lines = Math.round(r.height / lh);
    if (lines >= 3 && text.length / lines < 2.6 && r.width < fs * 3) out.push('꺾임 ' + name(el) + ' "' + text.slice(0, 16) + '" ' + Math.round(r.width) + 'px ' + lines + '줄');
  }

  // 삐져나옴 — 테두리 + 바탕이 있는 상자 밖으로(사이에 잘라 주는 상자가 없을 때)
  const boxy = (n) => { const cs = win.getComputedStyle(n); return parseFloat(cs.borderLeftWidth) >= 1 && parseFloat(cs.borderRightWidth) >= 1 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)'; };
  let poked = 0;
  for (const el of all) {
    if (poked >= 4 || el instanceof win.SVGElement || !shown(el)) continue;
    const cs = win.getComputedStyle(el);
    if (cs.position === 'absolute' || cs.position === 'fixed' || cs.position === 'sticky') continue;
    // 위로 올라가며 처음 만나는 상자(점검 범위 자신 — 모듈 카드 — 까지). 그 전에 잘라 주는 상자가 있으면 넘어간다
    let a = el.parentElement, clipped = false, box = null;
    while (a) {
      const as = win.getComputedStyle(a);
      if (as.overflowX !== 'visible' || as.position === 'absolute' || as.position === 'fixed') { clipped = true; break; }
      if (boxy(a)) { box = a; break; }
      if (a === scope) break;
      a = a.parentElement;
    }
    if (clipped || !box) continue;
    const r = el.getBoundingClientRect(), ar = box.getBoundingClientRect();
    const over = Math.max(r.right - ar.right, ar.left - r.left);
    if (over > 4 && r.width > 0) { out.push('삐져나옴 ' + name(el) + ' ' + Math.round(over) + 'px 밖 / 상자 ' + name(box)); poked++; }
  }

  // 대비 — 개수 · 배지처럼 작은 숫자 알약이 바탕 위에서 보이나(고른 · 눌린 항목 안 포함). 그림 위는 잴 수 없어 넘어간다
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (s) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = s; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const mix = (top, base) => top.slice(0, 3).map((c, i) => c * top[3] + base[i] * (1 - top[3])).concat(1);
  const lum = (c) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const behind = (el) => {
    const layers = [];
    const chosen = el.closest('[aria-selected="true"], [aria-pressed="true"], [aria-checked="true"], [aria-current], .is-active');
    for (let n = el.parentElement; n; n = n.parentElement) {
      const cs = win.getComputedStyle(n);
      if (cs.backgroundImage !== 'none') return null;
      // 고른 칸의 표시(::before)는 글자를 덮을 만큼 높을 때만 바탕 — 밑줄형(2px)은 글자 뒤에 없다
      if (chosen && n.hasAttribute('data-indicator') && n.contains(chosen)) {
        const ps = win.getComputedStyle(n, '::before'), ind = rgba(ps.backgroundColor);
        if (ind[3] > 0 && parseFloat(ps.height) >= el.getBoundingClientRect().height) layers.push(ind);
      }
      const bg = rgba(cs.backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] === 1) break;
    }
    let base = [255, 255, 255, 1];
    for (const l of layers.reverse()) base = mix(l, base);
    return base;
  };
  let faint = 0;
  for (const el of scope.querySelectorAll('.nw-tabs__count, .nw-badge, .nw-menu__count, .nw-action-bar__count, .nw-rating-summary__count, [class$="-count"]')) {
    if (faint >= 4 || !shown(el) || inOverlay(el) || el.closest('[aria-disabled="true"], :disabled')) continue;
    const text = el.textContent.trim();
    if (!text || text.length > 12) continue;
    const cs = win.getComputedStyle(el);
    if (cs.backgroundImage !== 'none' || parseFloat(cs.opacity) < 1) continue;
    const base = behind(el);
    if (!base) continue;
    const pill = mix(rgba(cs.backgroundColor), base);
    const r = ratio(mix(rgba(cs.color), pill), pill);
    if (r < 3) { out.push('대비 ' + name(el) + ' "' + text.slice(0, 8) + '" ' + r.toFixed(2) + (el.closest('[aria-selected="true"], [aria-pressed="true"], .is-active') ? ' (고른 항목 안)' : '')); faint++; }
  }

  // 넘침 — 레이아웃 예제 상자
  if (scope.classList.contains('layout-example') && scope.scrollWidth - scope.clientWidth > 1) out.push('넘침 .layout-example ' + (scope.scrollWidth - scope.clientWidth) + 'px');
  return [...new Set(out)].slice(0, 12);
})()`;

/* ---- 돌기 ------------------------------------------------------------------------------------ */
if (mode || theme) {
  await send('Page.navigate', { url: GALLERY });
  await sleep(1500);
  await evaluate(
    `localStorage.setItem('neowave-appearance', JSON.stringify({ theme: ${JSON.stringify(theme ?? 'neowave')}, mode: ${JSON.stringify(mode ?? 'light')}, brand: null }))`,
  );
}
console.log(`화면 ${ids.length}개 × 폭 ${widths.join(' · ')}${mode ? ` · ${mode}` : ''}${theme ? ` · ${theme}` : ''}`);
let flagged = 0;
for (const width of widths) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const id of ids) {
    try {
      await send('Page.navigate', { url: 'about:blank' });
      await sleep(80);
      pageErrors = [];
      await send('Page.navigate', { url: urlOf(id) });
      const started = Date.now();
      let reason = 'x';
      while (Date.now() - started < 20000) {
        try {
          reason = await evaluate(READY);
        } catch {
          reason = 'navigating';
        }
        if (!reason) break;
        await sleep(150);
      }
      await sleep(900);
      const found = await evaluate(DETECT(id));
      if (reason) found.push(`△ 20초 안에 다 뜨지 않음(${reason}) — 처음 여는 화면이면 다시`);
      found.push(...[...new Set(pageErrors)].slice(0, 3).map((e) => `오류 ${e}`));
      if (found.length) {
        flagged++;
        console.log(`${width} ${id}\n  ${found.join('\n  ')}`);
      } else if (verbose) console.log(`${width} ${id} ok`);
    } catch (error) {
      flagged++;
      console.log(`${width} ${id} 실패 ${String(error.message).split('\n')[0].slice(0, 160)}`);
    }
  }
}
console.log(flagged ? `\n걸린 곳 ${flagged}번 — 고치는 법은 references/styling.md 5절 · 대비는 2절` : '\n걸린 곳 없음');
process.exit(0);
