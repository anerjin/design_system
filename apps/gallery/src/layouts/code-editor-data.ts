/**
 * The sample project the code editor opens: a small React + TypeScript task app.
 * Everything lives in memory for the mounted example; nothing is written or sent anywhere.
 */

export const CODE_EDITOR_PROJECT = 'neowave-tasks';
export const CODE_EDITOR_BRANCH = 'main';

const packageJson = `{
  "name": "neowave-tasks",
  "private": true,
  "version": "0.4.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "test": "vitest run",
    "preview": "vite preview"
  },
  "dependencies": {
    "@neowave/core": "^3.3.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.3",
    "typescript": "^5.7.3",
    "vite": "^5.4.11",
    "vitest": "^2.1.8"
  }
}
`;

const tsconfig = `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noEmit": true
  },
  "include": ["src"]
}
`;

const readme = `# neowave-tasks

할 일을 모아 보는 작은 React + TypeScript 앱입니다.
NEOWAVE 코드 편집기 레이아웃의 예제 프로젝트예요.

## 시작하기

\`\`\`sh
npm install
npm run dev
\`\`\`

## 구조

- \`src/App.tsx\` — 화면 구성과 상태
- \`src/components/\` — 헤더, 목록, 항목
- \`src/utils/\` — 날짜 형식, 저장소

## 할 일

- [x] 목록 필터
- [ ] 마감일 알림
- [ ] TODO: 키보드로 순서 바꾸기
`;

const indexHtml = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>neowave-tasks</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

const gitignore = `node_modules
dist
.env
`;

const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
`;

const main = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

const app = `import { useMemo, useState } from 'react';
import { Header } from './components/Header';
import { TaskList } from './components/TaskList';
import { loadTasks, saveTasks } from './utils/storage';
import type { Task } from './types';

export type Filter = 'all' | 'open' | 'done';

export function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [filter, setFilter] = useState<Filter>('all');

  const visible = useMemo(
    () => tasks.filter((task) => (filter === 'all' ? true : filter === 'done' ? task.done : !task.done)),
    [tasks, filter],
  );

  function update(next: Task[]) {
    setTasks(next);
    saveTasks(next);
    console.log('tasks saved', next.length);
  }

  function toggle(id: string) {
    update(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  }

  function add(title: string) {
    const task: Task = { id: crypto.randomUUID(), title, done: false, createdAt: Date.now() };
    update([task, ...tasks]);
  }

  return (
    <main className="app">
      <Header count={tasks.filter((task) => !task.done).length} filter={filter} onFilter={setFilter} />
      <TaskList tasks={visible} onToggle={toggle} onAdd={add} />
    </main>
  );
}
`;

const types = `export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
  /** 마감 시각 (ms) */
  due?: number;
}
`;

const header = `import type { Filter } from '../App';

interface HeaderProps {
  count: number;
  filter: Filter;
  onFilter: (filter: Filter) => void;
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'open', label: '진행 중' },
  { id: 'done', label: '완료' },
];

export function Header({ count, filter, onFilter }: HeaderProps) {
  return (
    <header className="header">
      <h1>
        할 일 <span className="header__count">{count}</span>
      </h1>
      <nav className="header__filters" aria-label="필터">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => onFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
`;

const taskList = `import { useState, type FormEvent } from 'react';
import { TaskItem } from './TaskItem';
import type { Task } from '../types';

interface TaskListProps {
  tasks: Task[];
  onToggle: (id: string) => void;
  onAdd: (title: string) => void;
}

export function TaskList({ tasks, onToggle, onAdd }: TaskListProps) {
  const [draft, setDraft] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    onAdd(title);
    setDraft('');
  }

  // TODO: 끌어서 순서 바꾸기
  return (
    <section className="tasks">
      <form className="tasks__new" onSubmit={submit}>
        <input value={draft} placeholder="새 할 일" onChange={(event) => setDraft(event.target.value)} />
        <button type="submit">추가</button>
      </form>
      {tasks.length === 0 ? (
        <p className="tasks__empty">할 일이 없습니다.</p>
      ) : (
        <ul className="tasks__list">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </section>
  );
}
`;

const taskItem = `import { formatDue } from '../utils/format';
import type { Task } from '../types';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
}

export function TaskItem({ task, onToggle }: TaskItemProps) {
  return (
    <li className="task" data-done={task.done || undefined}>
      <label>
        <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
        <span className="task__title">{task.title}</span>
      </label>
      {task.due && <time className="task__due">{formatDue(task.due)}</time>}
    </li>
  );
}
`;

/** TaskItem as it was in the last commit — the working copy adds the due date. */
const taskItemHead = `import type { Task } from '../types';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
}

export function TaskItem({ task, onToggle }: TaskItemProps) {
  return (
    <li className="task" data-done={task.done || undefined}>
      <label>
        <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
        <span className="task__title">{task.title}</span>
      </label>
    </li>
  );
}
`;

const format = `const DAY = 24 * 60 * 60 * 1000;

/** 마감일을 '오늘', '내일', '3일 남음'처럼 읽기 쉽게 */
export function formatDue(due: number, now = Date.now()): string {
  const days = Math.round((startOfDay(due) - startOfDay(now)) / DAY);
  if (days == 0) return '오늘';
  if (days === 1) return '내일';
  if (days < 0) return \`\${-days}일 지남\`;
  return \`\${days}일 남음\`;
}

function startOfDay(time: number): number {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}
`;

const formatTest = `import { describe, expect, it } from 'vitest';
import { formatDue } from './format';

const NOW = new Date(2026, 11, 4, 9).getTime();
const DAY = 24 * 60 * 60 * 1000;

describe('formatDue', () => {
  it('오늘과 내일', () => {
    expect(formatDue(NOW, NOW)).toBe('오늘');
    expect(formatDue(NOW + DAY, NOW)).toBe('내일');
  });

  it('남은 날과 지난 날', () => {
    expect(formatDue(NOW + 3 * DAY, NOW)).toBe('3일 남음');
    expect(formatDue(NOW - 2 * DAY, NOW)).toBe('2일 지남');
  });
});
`;

const storage = `import type { Task } from '../types';

const KEY = 'neowave-tasks';

export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Task[]) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  localStorage.setItem(KEY, JSON.stringify(tasks));
}
`;

const styles = `:root {
  font-family: Pretendard, system-ui, sans-serif;
  color: #171717;
  background: #fafafa;
}

.app {
  max-width: 40rem;
  margin: 0 auto;
  padding: 2rem 1rem;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.header__count {
  color: #737373;
  font-variant-numeric: tabular-nums;
}

.header__filters button[aria-pressed='true'] {
  font-weight: 700;
}

.tasks__list {
  display: grid;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}

.task[data-done] .task__title {
  color: #a3a3a3;
  text-decoration: line-through;
}
`;

/** Working copy: path → text. Folders are implied by the paths (plus `codeEditorFolders`). */
export const codeEditorFiles: Record<string, string> = {
  '.gitignore': gitignore,
  'README.md': readme,
  'index.html': indexHtml,
  'package.json': packageJson,
  'tsconfig.json': tsconfig,
  'vite.config.ts': viteConfig,
  'src/main.tsx': main,
  'src/App.tsx': app,
  'src/types.ts': types,
  'src/styles.css': styles,
  'src/components/Header.tsx': header,
  'src/components/TaskList.tsx': taskList,
  'src/components/TaskItem.tsx': taskItem,
  'src/utils/format.ts': format,
  'src/utils/format.test.ts': formatTest,
  'src/utils/storage.ts': storage,
};

/** The last commit: TaskItem is modified since, storage.ts is new. */
export const codeEditorHead: Record<string, string> = Object.fromEntries(
  Object.entries(codeEditorFiles)
    .filter(([path]) => path !== 'src/utils/storage.ts')
    .map(([path, text]) => [path, path === 'src/components/TaskItem.tsx' ? taskItemHead : text]),
);

/** Folders that exist even when empty. */
export const codeEditorFolders = ['public', 'src', 'src/components', 'src/utils'];

/** Open on first mount; the last one is active. */
export const codeEditorInitialTabs = ['src/components/TaskList.tsx', 'src/styles.css', 'src/App.tsx'];
