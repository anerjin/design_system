import type { PreviewKind } from './code-start-model';

/**
 * 코드 편집 시작(NW-L-CODE-START) — 오른쪽 패널 '코드' 탭에 보여 줄 예시 소스.
 * 실제로 만들지 않는다. 결과물 종류와 파일 이름으로 짧은 예시를 고른다.
 */

const TIMER = `import { useTimer } from './useTimer';
import './timer.css';

const PHASES = { focus: 25 * 60, rest: 5 * 60 };

export function Timer() {
  const timer = useTimer(PHASES.focus);
  const minutes = String(Math.floor(timer.left / 60)).padStart(2, '0');
  const seconds = String(timer.left % 60).padStart(2, '0');

  return (
    <main className="timer">
      <p className="timer-phase">{timer.phase === 'focus' ? '집중' : '휴식'}</p>
      <output className="timer-clock">
        {minutes}:{seconds}
      </output>
      <div className="timer-actions">
        <button onClick={timer.toggle}>{timer.running ? '일시정지' : '시작'}</button>
        <button onClick={timer.reset}>초기화</button>
      </div>
    </main>
  );
}`;

const USE_TIMER = `import { useEffect, useState } from 'react';

export function useTimer(total: number) {
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'focus' | 'rest'>('focus');

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (left > 0) return;
    setPhase((p) => (p === 'focus' ? 'rest' : 'focus'));
  }, [left]);

  return {
    left,
    running,
    phase,
    toggle: () => setRunning((r) => !r),
    reset: () => {
      setRunning(false);
      setLeft(total);
    },
  };
}`;

const HERO = `export function Hero({ title }: { title: string }) {
  return (
    <section className="hero">
      <p className="hero-eyebrow">곧 공개합니다</p>
      <h1>{title}</h1>
      <p>아이디어를 한 장에 담았습니다. 먼저 써 보고 의견을 들려주세요.</p>
      <a className="hero-cta" href="#signup">
        먼저 써 보기
      </a>
    </section>
  );
}`;

const FEATURES = `const FEATURES = [
  { title: '빠른 시작', text: '가입 없이 바로 써 볼 수 있습니다.' },
  { title: '함께 쓰기', text: '링크 하나로 팀과 나눕니다.' },
  { title: '어디서나', text: '휴대폰에서도 같은 화면입니다.' },
];

export function Features() {
  return (
    <section className="features">
      {FEATURES.map((item) => (
        <article key={item.title}>
          <h2>{item.title}</h2>
          <p>{item.text}</p>
        </article>
      ))}
    </section>
  );
}`;

const ZONES = `export const ZONES = [
  { city: '서울', zone: 'Asia/Seoul' },
  { city: '런던', zone: 'Europe/London' },
  { city: '뉴욕', zone: 'America/New_York' },
];

/** 그 도시의 시각 (0~23) */
export function hourIn(zone: string, at: Date) {
  return Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: zone }).format(at),
  );
}

/** 모두 9시~18시 사이면 회의할 수 있다 */
export const canMeet = (hours: number[]) => hours.every((h) => h >= 9 && h < 18);`;

const ZONES_APP = `import { useState } from 'react';
import { ZONES, canMeet, hourIn } from './zones';
import { ZoneRow } from './ZoneRow';
import './app.css';

export function App() {
  const [offset, setOffset] = useState(0);
  const at = new Date(Date.now() + offset * 3_600_000);
  const hours = ZONES.map((z) => hourIn(z.zone, at));

  return (
    <main>
      <input type="range" min={-12} max={12} value={offset} onChange={(e) => setOffset(+e.target.value)} />
      {ZONES.map((z, i) => <ZoneRow key={z.zone} city={z.city} hour={hours[i]} />)}
      <p>{canMeet(hours) ? '모두 회의할 수 있습니다' : '근무 시간이 아닌 곳이 있습니다'}</p>
    </main>
  );
}`;

const LIST_APP = `import { useState } from 'react';
import { AddItemForm } from './AddItemForm';
import { ItemList } from './ItemList';
import { type Item, newItem } from './items';

export function App() {
  const [items, setItems] = useState<Item[]>([]);

  return (
    <main className="app">
      <AddItemForm onAdd={(title) => setItems((list) => [newItem(title), ...list])} />
      {items.length ? (
        <ItemList items={items} onRemove={(id) => setItems((list) => list.filter((i) => i.id !== id))} />
      ) : (
        <p className="empty">아직 항목이 없습니다. 위에서 추가해 보세요.</p>
      )}
    </main>
  );
}`;

const COUNTER_APP = `import { useState } from 'react';
import './App.css';

export function App() {
  const [count, setCount] = useState(0);

  return (
    <main className="app">
      <h1>{count}</h1>
      <button onClick={() => setCount((n) => n + 1)}>하나 더하기</button>
      <button onClick={() => setCount(0)}>처음으로</button>
    </main>
  );
}`;

const CSS = `.app {
  display: grid;
  gap: 1rem;
  max-width: 40rem;
  margin: 0 auto;
  padding: 2rem 1rem;
  font-family: system-ui, sans-serif;
}

button {
  padding: 0.5rem 1rem;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
}`;

const MAIN = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`;

const HTML = (title: string) => `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;

const README = (title: string) => `# ${title}

## 실행

\`\`\`sh
npm install
npm run dev
\`\`\`

## 구조

- \`src/\` — 화면과 상태
- 데이터는 브라우저에만 저장합니다.`;

/** 이름으로 만든 컴포넌트 틀 — 따로 준비한 예시가 없는 파일용 */
function component(file: string) {
  const name = file.split('/').pop()?.replace(/\.tsx$/, '') ?? 'Component';
  return `export function ${name}() {
  return (
    <section className="${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}">
      <h2>${name}</h2>
    </section>
  );
}`;
}

function module(file: string) {
  const name = file.split('/').pop()?.replace(/\.ts$/, '') ?? 'items';
  return `export interface Item {
  id: string;
  title: string;
  createdAt: number;
}

let seq = 0;

/** ${name}: 새 항목을 만든다 */
export function newItem(title: string): Item {
  seq += 1;
  return { id: \`item-\${seq}\`, title: title.trim(), createdAt: Date.now() };
}`;
}

/** 파일 하나의 예시 소스 */
export function sourceFor(file: string, kind: PreviewKind, title: string): string {
  const base = file.split('/').pop() ?? file;
  if (base === 'README.md') return README(title);
  if (base === 'index.html') return HTML(title);
  if (base === 'main.tsx') return MAIN;
  if (base.endsWith('.css')) return CSS;
  if (base === 'Timer.tsx') return TIMER;
  if (base === 'useTimer.ts') return USE_TIMER;
  if (base === 'Hero.tsx') return HERO;
  if (base === 'Features.tsx') return FEATURES;
  if (base === 'zones.ts') return ZONES;
  if (base === 'App.tsx') return kind === 'zones' ? ZONES_APP : kind === 'list' ? LIST_APP : COUNTER_APP;
  if (base.endsWith('.ts')) return module(file);
  return component(file);
}

/** 파일 이름 → 다운로드 MIME */
export function mimeFor(file: string): string {
  if (file.endsWith('.html')) return 'text/html';
  if (file.endsWith('.css')) return 'text/css';
  if (file.endsWith('.md')) return 'text/markdown';
  return 'text/plain';
}
