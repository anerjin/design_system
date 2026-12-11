#!/usr/bin/env node
/**
 * 한 화면 스크린샷 + 페이지 오류 — 헤드리스 Edge(없으면 Chrome)를 CDP로 몰아 PNG 하나를 남긴다.
 * 이 컴퓨터에서는 Chrome 확장 브라우저가 localhost를 못 연다. 그래서 이 스크립트를 쓴다.
 * 개발 서버가 떠 있어야 한다: 갤러리 `npm run gallery`(5180), Storybook `npm run storybook`(6006).
 *
 *   node .claude/skills/neowave-design/scripts/shot.mjs <URL | PAGE-ID> [옵션]
 *
 *   PAGE-ID     NW-L-TEAM-CHAT · NW-M-FAQ · NW-C-BUTTON 을 갤러리 주소로 바꾼다
 *   --out f.png      저장 위치 (기본: 시스템 임시 폴더)
 *   --width 1440 --height 900
 *   --mode light|dark      --theme neowave|swiss|brutalism|aero|luxury|glass
 *   --reduced              prefers-reduced-motion: reduce
 *   --selector "#NW-L-…"   그 요소만 잘라 찍는다 (기본: 화면)
 *   --full                 페이지 전체 길이
 *   --wait 800             화면이 다 뜬 뒤 더 기다릴 ms — 진입 애니메이션이 자리 잡는 시간 (차트는 2500)
 *   --timeout 20000        화면이 다 뜨기를 기다리는 최대 ms. 넘기면 경고하고 그대로 찍는다
 *   --eval "js"            찍기 전에 페이지에서 실행할 식(async 가능). 결과를 출력한다 — 클릭·입력 시나리오용.
 *                          `a; b`처럼 문장이면 함수 본문으로 돌린다 — 값은 `return x`로
 *
 * "다 떴다" = 모든 같은 출처 iframe(컴포넌트 예제 미리보기)의 문서가 불러와졌고, React가 #root를 그렸고,
 * 지연 로딩 대기 화면(Preview의 "미리보기를 불러오는 중", Layout의 "레이아웃을 불러오는 중")이 없고, 글꼴이 준비됐다.
 *
 * 한 번에 하나만 돌린다(브라우저 여러 개는 메모리를 다 쓴다). 끝나면 브라우저와 임시 프로필을 지운다.
 */
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const VALUE_OPTIONS = ['--out', '--width', '--height', '--mode', '--theme', '--selector', '--wait', '--timeout', '--eval'];
let target = args.find((a, i) => !a.startsWith('--') && !VALUE_OPTIONS.includes(args[i - 1]));
if (!target) {
  console.log('사용법: shot.mjs <URL | NW-L-… | NW-M-… | NW-C-…> [--out f.png] [--width 1440] [--mode dark] [--theme swiss] [--reduced] [--selector css] [--full] [--wait ms] [--eval js]');
  process.exit(2);
}
const GALLERY = 'http://localhost:5180';
if (/^NW-L-/.test(target)) target = `${GALLERY}/#/layout?layout=${target}`;
else if (/^NW-MB-/.test(target)) target = `${GALLERY}/#/mobile?screen=${target}`;
else if (/^NW-M-/.test(target)) target = `${GALLERY}/#/modules?module=${target}`;
else if (/^NW-C-/.test(target)) target = `${GALLERY}/#/c/${target.slice(5).toLowerCase()}`;

const width = Number(opt('width', 1440));
const height = Number(opt('height', 900));
const mode = opt('mode');
const theme = opt('theme');
const wait = Number(opt('wait', 800));
const timeout = Number(opt('timeout', 20000));
const out = path.resolve(opt('out', path.join(os.tmpdir(), `nw-shot-${Date.now()}.png`)));
const PORT = 9300 + Math.floor(Math.random() * 90);
const PROFILE = path.join(os.tmpdir(), `nw-shot-profile-${PORT}-${process.pid}`);

const CANDIDATES = [
  process.env.NW_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const BROWSER = CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) {
  console.error('Edge/Chrome을 찾지 못했다. NW_BROWSER=<경로>로 알려 준다.');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let browser;
function cleanup() {
  try {
    browser?.kill();
  } catch {}
  // Windows: 띄운 런처가 끝나도 진짜 브라우저가 남는다 → 이 프로필을 쓰는 프로세스를 모두 끈다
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

browser = spawn(BROWSER, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  'about:blank',
]);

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
const page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((p) => p.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

let seq = 0;
const pending = new Map();
const problems = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    problems.push(`예외: ${d.exception?.description ?? d.text}`.slice(0, 400));
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    problems.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`.slice(0, 400));
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error' && !/^chrome-extension:|favicon\.ico$/.test(msg.params.entry.url ?? '')) {
    problems.push(`log: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`.slice(0, 400));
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
const loaded = async () => {
  for (let i = 0; i < 100; i++) {
    if ((await evaluate('document.readyState')) === 'complete') return;
    await sleep(100);
  }
};

// 아직 안 뜬 것이 있으면 그 이유(문자열), 다 떴으면 ''. 대기 화면 셀렉터는 갤러리 소스에서 온다:
// apps/gallery/src/pages/Preview.tsx(.preview-loading), pages/Layout.tsx(Loading의 aria-label).
const PENDING_CHECK = `(() => {
  const PENDING = ['.preview-loading', '[aria-label="레이아웃을 불러오는 중…"]'];
  const docs = [document];
  for (const frame of document.querySelectorAll('iframe[src]')) {
    const doc = frame.contentDocument; // 다른 출처면 null — 볼 수 없으니 건너뛴다
    if (!doc) continue;
    if (doc.URL === 'about:blank' || doc.readyState !== 'complete') return 'iframe 문서를 불러오는 중';
    docs.push(doc);
  }
  for (const doc of docs) {
    if (doc.readyState !== 'complete') return '문서를 불러오는 중';
    const root = doc.getElementById('root');
    if (root && !root.childElementCount) return 'React가 아직 그리지 않음';
    if (PENDING.some((s) => doc.querySelector(s))) return '지연 로딩 대기 화면';
  }
  return '';
})()`;
const ready = async () => {
  const started = Date.now();
  let reason = 'iframe 문서를 불러오는 중';
  while (Date.now() - started < timeout) {
    try {
      reason = await evaluate(PENDING_CHECK);
    } catch {
      reason = '페이지가 바뀌는 중'; // 탐색 중에는 평가가 실패할 수 있다
    }
    if (!reason) break;
    await sleep(150);
  }
  if (reason) console.log(`△ ${timeout / 1000}초 안에 화면이 다 뜨지 않았다(${reason}) — 그대로 찍는다. 느리면 --timeout을 늘린다`);
  // 글꼴이 늦게 오면 글자 폭이 바뀐다
  await evaluate(`Promise.all([document, ...[...document.querySelectorAll('iframe')].map((f) => f.contentDocument).filter(Boolean)].map((d) => d.fonts?.ready)).then(() => true)`).catch(() => {});
};

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
if (flag('reduced')) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

await send('Page.navigate', { url: target });
await loaded();
if ((mode || theme) && target.startsWith(GALLERY)) {
  // 갤러리는 첫 페인트 전에 저장값(neowave-appearance)을 적는다 → 저장하고 다시 불러온다
  await evaluate(`localStorage.setItem('neowave-appearance', JSON.stringify({ theme: ${JSON.stringify(theme ?? 'neowave')}, mode: ${JSON.stringify(mode ?? 'light')}, brand: null }))`);
  await sleep(400); // 너무 빨리 reload하면 이전 해시로 돌아간다
  await send('Page.reload');
  await loaded();
}
if (mode || theme) {
  // Storybook이나 저장을 안 읽는 화면을 위해 속성도 직접 적는다
  await evaluate(`(() => {
    const r = document.documentElement;
    ${theme ? `r.setAttribute('data-nw-theme', ${JSON.stringify(theme)});` : ''}
    ${mode ? `r.setAttribute('data-nw-mode', ${JSON.stringify(mode)}); r.setAttribute('data-theme', ${JSON.stringify(mode === 'dark' ? 'neowave-dark' : 'neowave-light')});` : ''}
  })()`);
}
await ready();
await sleep(wait);

const script = opt('eval');
if (script) {
  try {
    // 식이면 그 값을, 문장(`a; b`)이라 식으로 읽히지 않으면 함수 본문으로 돌린다(값은 return으로).
    // 구문 오류는 아무것도 실행하지 않은 상태라 두 번째 시도가 부작용을 겹치지 않는다.
    let value;
    try {
      value = await evaluate(`(async () => (${script}))()`);
    } catch (error) {
      if (!/SyntaxError/.test(error.message)) throw error;
      value = await evaluate(`(async () => {\n${script}\n})()`);
    }
    console.log('eval →', typeof value === 'string' ? value : JSON.stringify(value));
  } catch (error) {
    console.log('eval 실패:', error.message);
  }
  await sleep(300);
  await ready(); // 클릭이 지연 로딩(대화상자·레이아웃)을 불렀을 수 있다
}

const overflow = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
const capture = { format: 'png' };
const selector = opt('selector');
if (selector) {
  const box = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    el.scrollIntoView({ block: 'start' });
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height };
  })()`);
  if (!box) console.log(`선택자 ${selector}를 찾지 못했다 — 화면 전체를 찍는다`);
  else Object.assign(capture, { clip: { ...box, scale: 1 }, captureBeyondViewport: true });
} else if (flag('full')) capture.captureBeyondViewport = true;
if (flag('full') && !selector) {
  const h = await evaluate('document.documentElement.scrollHeight');
  capture.clip = { x: 0, y: 0, width, height: h, scale: 1 };
}

const { data } = await send('Page.captureScreenshot', capture);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(data, 'base64'));
console.log(`PNG: ${out}`);
console.log(`가로 넘침(문서): ${overflow}px${overflow > 0 ? '  ← 넘친다' : ''}`);
console.log(problems.length ? `페이지 오류 ${problems.length}개:\n  ${problems.join('\n  ')}` : '페이지 오류 없음');
ws.close();
process.exit(0);
