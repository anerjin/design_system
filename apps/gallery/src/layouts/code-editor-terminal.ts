/**
 * A simulated terminal for the code editor. Nothing runs: each command prints text made
 * from the in-memory project (file list, file text, problems, changes, commits), and the
 * npm scripts stream canned output on timers.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { basename, dirname, isInside, type Change, type Problem } from './code-editor-model';

export type TermKind = 'input' | 'out' | 'muted' | 'error' | 'success' | 'accent';

export interface TermLine {
  id: number;
  kind: TermKind;
  text: string;
  /** cwd shown before an input line */
  cwd?: string;
}

export interface TerminalCommit {
  id: string;
  message: string;
}

export interface TerminalContext {
  project: string;
  branch: string;
  files: Record<string, string>;
  folders: string[];
  problems: Problem[];
  changes: Change[];
  commits: TerminalCommit[];
}

export type TermTask = 'dev' | 'build' | 'test' | 'install';

type Step = { delay: number; kind: TermKind; text: string };

let sequence = 0;
const line = (kind: TermKind, text: string, cwd?: string): TermLine => ({ id: (sequence += 1), kind, text, cwd });

const HELP = [
  '사용할 수 있는 명령 (실제로 실행되지는 않습니다):',
  '  ls [폴더]          폴더 내용',
  '  cd <폴더>          폴더 이동 (.. 위로)',
  '  cat <파일>         파일 내용',
  '  pwd · clear · echo · date · whoami',
  '  git status · git log · git branch',
  '  npm install · npm run dev · npm run build · npm test',
  '  Ctrl+C             실행 중인 작업 멈춤 · ↑/↓ 이전 명령 · Tab 자동 완성',
].join('\n');

const time = () => new Date().toLocaleTimeString('ko-KR', { hour12: false });

/** Short stable hash for fake bundle names */
function hash(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(16).padStart(8, '0').slice(0, 8);
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} kB`;

function resolve(cwd: string, target: string): string {
  const parts = target.startsWith('/') || target === '~' || target.startsWith('~/') ? [] : cwd ? cwd.split('/') : [];
  target
    .replace(/^~\/?/, '')
    .replace(/^\//, '')
    .split('/')
    .forEach((part) => {
      if (!part || part === '.') return;
      if (part === '..') parts.pop();
      else parts.push(part);
    });
  return parts.join('/');
}

function folderExists(path: string, context: TerminalContext) {
  return (
    path === '' ||
    context.folders.includes(path) ||
    Object.keys(context.files).some((file) => isInside(file, path))
  );
}

function entries(folder: string, context: TerminalContext) {
  const names = new Set<string>();
  const dirs = new Set<string>();
  const consider = (path: string, isFolder: boolean) => {
    if (folder && !isInside(path, folder)) return;
    const rest = folder ? path.slice(folder.length + 1) : path;
    if (!rest) return;
    const [head, ...tail] = rest.split('/');
    if (tail.length || isFolder) dirs.add(head);
    else names.add(head);
  };
  Object.keys(context.files).forEach((path) => consider(path, false));
  context.folders.forEach((path) => consider(path, true));
  return [...[...dirs].sort().map((name) => `${name}/`), ...[...names].sort()];
}

function scripts(context: TerminalContext): Record<string, string> | null {
  try {
    const parsed = JSON.parse(context.files['package.json'] ?? '') as { scripts?: Record<string, string> };
    return parsed.scripts ?? {};
  } catch {
    return null;
  }
}

function header(context: TerminalContext, script: string, command: string): Step[] {
  let version = '0.0.0';
  try {
    version = (JSON.parse(context.files['package.json'] ?? '') as { version?: string }).version ?? version;
  } catch {
    /* keep the fallback */
  }
  return [
    { delay: 60, kind: 'muted', text: `> ${context.project}@${version} ${script}` },
    { delay: 20, kind: 'muted', text: `> ${command}` },
    { delay: 20, kind: 'out', text: '' },
  ];
}

function buildSteps(context: TerminalContext): { steps: Step[]; ok: boolean } {
  const steps = header(context, 'build', scripts(context)?.build ?? 'tsc -b && vite build');
  const errors = context.problems.filter((problem) => problem.severity === 'error');
  if (errors.length) {
    errors.forEach((problem, index) =>
      steps.push({
        delay: index ? 30 : 700,
        kind: 'error',
        text: `${problem.path}(${problem.line},${problem.col}): error TS1005: ${problem.message}`,
      }),
    );
    const files = new Set(errors.map((problem) => problem.path)).size;
    steps.push({ delay: 60, kind: 'out', text: '' });
    steps.push({ delay: 10, kind: 'error', text: `Found ${errors.length} error${errors.length > 1 ? 's' : ''} in ${files} file${files > 1 ? 's' : ''}.` });
    return { steps, ok: false };
  }
  const sources = Object.entries(context.files).filter(([path]) => /^src\/.*\.[jt]sx?$/.test(path) && !/\.test\./.test(path));
  const css = Object.entries(context.files).filter(([path]) => path.endsWith('.css'));
  const jsBytes = 142_000 + sources.reduce((sum, [, text]) => sum + text.length * 0.62, 0);
  const cssBytes = css.reduce((sum, [, text]) => sum + text.length * 0.8, 0);
  const all = Object.values(context.files).join('');
  steps.push(
    { delay: 900, kind: 'out', text: 'vite v5.4.11 building for production...' },
    { delay: 500, kind: 'success', text: `✓ ${sources.length + 28} modules transformed.` },
    { delay: 300, kind: 'out', text: `dist/index.html                  ${kb(460).padStart(9)} │ gzip:  0.30 kB` },
    { delay: 40, kind: 'out', text: `dist/assets/index-${hash(all + 'css')}.css   ${kb(cssBytes).padStart(9)} │ gzip: ${kb(cssBytes * 0.42).padStart(8)}` },
    { delay: 40, kind: 'out', text: `dist/assets/index-${hash(all)}.js    ${kb(jsBytes).padStart(9)} │ gzip: ${kb(jsBytes * 0.32).padStart(8)}` },
    { delay: 60, kind: 'success', text: `✓ built in ${800 + (sources.length % 7) * 37}ms` },
  );
  return { steps, ok: true };
}

function testSteps(context: TerminalContext): { steps: Step[]; ok: boolean } {
  const steps = header(context, 'test', scripts(context)?.test ?? 'vitest run');
  steps.push({ delay: 400, kind: 'accent', text: ` RUN  v2.1.8 /home/neowave/${context.project}` }, { delay: 10, kind: 'out', text: '' });
  const testFiles = Object.keys(context.files).filter((path) => /\.(test|spec)\.[jt]sx?$/.test(path)).sort();
  if (!testFiles.length) {
    steps.push({ delay: 300, kind: 'error', text: 'No test files found, exiting with code 1' });
    return { steps, ok: false };
  }
  let passed = 0;
  let failed = 0;
  let failedFiles = 0;
  testFiles.forEach((path) => {
    const text = context.files[path];
    const suite = /describe\(\s*['"`](.+?)['"`]/.exec(text)?.[1];
    const names = [...text.matchAll(/\b(?:it|test)\(\s*['"`](.+?)['"`]/g)].map((match) => match[1]);
    // the test and the files it imports must parse
    const imports = [...text.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)].map((match) => resolve(dirname(path), match[1]));
    const related = [path, ...imports.flatMap((base) => [base, `${base}.ts`, `${base}.tsx`, `${base}.js`])];
    const broken = context.problems.find((problem) => problem.severity === 'error' && related.includes(problem.path));
    if (broken) {
      failedFiles += 1;
      failed += names.length;
      steps.push(
        { delay: 500, kind: 'error', text: ` ✗ ${path} (${names.length} tests | ${names.length} failed)` },
        { delay: 20, kind: 'error', text: `   SyntaxError: ${broken.path}:${broken.line}:${broken.col} ${broken.message}` },
      );
    } else {
      passed += names.length;
      steps.push({ delay: 500, kind: 'success', text: ` ✓ ${path} (${names.length} tests) ${3 + names.length}ms` });
      names.forEach((name) => steps.push({ delay: 30, kind: 'muted', text: `   ✓ ${suite ? `${suite} > ` : ''}${name}` }));
    }
  });
  const files = testFiles.length;
  steps.push(
    { delay: 120, kind: 'out', text: '' },
    {
      delay: 10,
      kind: failedFiles ? 'error' : 'success',
      text: ` Test Files  ${failedFiles ? `${failedFiles} failed | ` : ''}${files - failedFiles} passed (${files})`,
    },
    { delay: 10, kind: failed ? 'error' : 'success', text: `      Tests  ${failed ? `${failed} failed | ` : ''}${passed} passed (${passed + failed})` },
    { delay: 10, kind: 'muted', text: `   Duration  ${540 + files * 70}ms` },
  );
  return { steps, ok: failedFiles === 0 };
}

function devSteps(context: TerminalContext): Step[] {
  return [
    ...header(context, 'dev', scripts(context)?.dev ?? 'vite'),
    { delay: 600, kind: 'accent', text: '  VITE v5.4.11  ready in 312 ms' },
    { delay: 20, kind: 'out', text: '' },
    { delay: 20, kind: 'out', text: '  ➜  Local:   http://localhost:5173/' },
    { delay: 20, kind: 'muted', text: '  ➜  Network: use --host to expose' },
    { delay: 20, kind: 'muted', text: '  ➜  press h + enter to show help' },
  ];
}

export interface Terminal {
  lines: TermLine[];
  cwd: string;
  task: TermTask | null;
  history: string[];
  run: (command: string) => void;
  interrupt: () => void;
  clear: () => void;
  /** Saved a file: the dev server prints an HMR update */
  notifySave: (path: string) => void;
  /** Tab completion for the last word */
  complete: (input: string) => string;
}

export function useTerminal(
  context: RefObject<TerminalContext>,
  onTaskEnd?: (task: TermTask, ok: boolean) => void,
): Terminal {
  const [lines, setLines] = useState<TermLine[]>(() => [
    line('muted', `${'NEOWAVE'} 터미널 (시뮬레이션) — 명령은 실제로 실행되지 않습니다. help를 입력해 보세요.`),
  ]);
  const [cwd, setCwd] = useState('');
  const [task, setTask] = useState<TermTask | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const taskRef = useRef<TermTask | null>(null);
  const endRef = useRef(onTaskEnd);
  endRef.current = onTaskEnd;

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const print = useCallback((...next: TermLine[]) => {
    setLines((current) => [...current, ...next].slice(-600));
  }, []);

  const startTask = useCallback(
    (name: TermTask, steps: Step[], ok = true, persistent = false) => {
      taskRef.current = name;
      setTask(name);
      let at = 0;
      steps.forEach((step, index) => {
        at += step.delay;
        timers.current.push(
          window.setTimeout(() => {
            print(line(step.kind, step.text));
            if (index === steps.length - 1 && !persistent) {
              taskRef.current = null;
              setTask(null);
              endRef.current?.(name, ok);
            }
          }, at),
        );
      });
    },
    [print],
  );

  const interrupt = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    const running = taskRef.current;
    print(line('muted', '^C'));
    if (running) {
      taskRef.current = null;
      setTask(null);
      if (running !== 'dev') endRef.current?.(running, false);
    }
  }, [print]);

  const run = useCallback(
    (raw: string) => {
      const ctx = context.current;
      const command = raw.trim();
      print(line('input', raw, cwd));
      if (!command || !ctx) return;
      setHistory((current) => [...current.filter((item) => item !== command), command].slice(-50));
      if (taskRef.current) {
        print(line('muted', `${taskRef.current} 작업이 실행 중입니다. Ctrl+C로 멈춘 뒤 입력하세요.`));
        return;
      }
      const [name, ...args] = command.split(/\s+/);
      const arg = args.join(' ');
      switch (name) {
        case 'help':
          print(line('out', HELP));
          return;
        case 'clear':
        case 'cls':
          setLines([]);
          return;
        case 'pwd':
          print(line('out', `/home/neowave/${ctx.project}${cwd ? `/${cwd}` : ''}`));
          return;
        case 'echo':
          print(line('out', arg.replace(/^(['"])(.*)\1$/, '$2')));
          return;
        case 'date':
          print(line('out', new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full', timeStyle: 'medium' }).format(new Date())));
          return;
        case 'whoami':
          print(line('out', 'neowave'));
          return;
        case 'node':
          print(line('out', args[0] === '-v' || args[0] === '--version' ? 'v22.18.0' : 'node: 대화형 실행은 지원하지 않습니다.'));
          return;
        case 'ls':
        case 'dir': {
          const target = resolve(cwd, args[0] ?? '.');
          if (!folderExists(target, ctx)) {
            print(line('error', `ls: '${args[0]}'에 접근할 수 없습니다: 그런 파일이나 폴더가 없습니다`));
            return;
          }
          const list = entries(target, ctx);
          print(line('out', list.length ? list.join('  ') : ''));
          return;
        }
        case 'cd': {
          const target = resolve(cwd, args[0] ?? '~');
          if (!folderExists(target, ctx) || target in ctx.files) {
            print(line('error', `cd: ${args[0]}: 그런 폴더가 없습니다`));
            return;
          }
          setCwd(target);
          return;
        }
        case 'cat': {
          if (!args[0]) {
            print(line('error', 'cat: 파일 이름을 적어 주세요'));
            return;
          }
          const target = resolve(cwd, args[0]);
          const text = ctx.files[target];
          if (text === undefined) {
            print(line('error', `cat: ${args[0]}: ${folderExists(target, ctx) ? '폴더입니다' : '그런 파일이 없습니다'}`));
            return;
          }
          print(line('out', text.replace(/\n$/, '')));
          return;
        }
        case 'git': {
          const sub = args[0];
          if (sub === 'status') {
            const out = [`On branch ${ctx.branch}`];
            if (!ctx.changes.length) out.push('nothing to commit, working tree clean');
            else {
              out.push('Changes not staged for commit:', '  (use "git add <file>..." to update what will be committed)', '');
              ctx.changes.forEach((change) => out.push(`\t${change.status === 'added' ? 'new file' : change.status}:   ${change.path}`));
            }
            print(line('out', out.join('\n')));
          } else if (sub === 'log') {
            print(...ctx.commits.slice(0, 10).map((commit, index) =>
              line(index ? 'out' : 'accent', `${commit.id} ${index ? '' : `(HEAD -> ${ctx.branch}) `}${commit.message}`),
            ));
          } else if (sub === 'branch') {
            print(line('success', `* ${ctx.branch}`));
          } else {
            print(line('error', `git: '${sub ?? ''}'은(는) 이 터미널에서 지원하지 않습니다. git status · log · branch`));
          }
          return;
        }
        case 'npm': {
          const sub = args[0];
          const script = sub === 'run' ? args[1] : sub === 'test' || sub === 't' ? 'test' : sub === 'start' ? 'dev' : undefined;
          if (sub === 'install' || sub === 'i' || sub === 'ci') {
            startTask('install', [
              { delay: 700, kind: 'out', text: '' },
              { delay: 400, kind: 'out', text: 'up to date, audited 214 packages in 1s' },
              { delay: 40, kind: 'out', text: '' },
              { delay: 20, kind: 'out', text: '48 packages are looking for funding' },
              { delay: 20, kind: 'success', text: 'found 0 vulnerabilities' },
            ]);
            return;
          }
          if (sub === '-v' || sub === '--version') {
            print(line('out', '10.9.2'));
            return;
          }
          const known = scripts(ctx);
          if (known === null) {
            print(line('error', 'npm error JSON.parse: package.json을 읽을 수 없습니다. 문제 패널을 확인하세요.'));
            return;
          }
          if (sub === 'run' && !script) {
            print(line('out', [`Lifecycle scripts included in ${ctx.project}:`, ...Object.entries(known).map(([key, value]) => `  ${key}\n    ${value}`)].join('\n')));
            return;
          }
          if (!script || !(script in known)) {
            print(line('error', `npm error Missing script: "${script ?? sub ?? ''}"`));
            return;
          }
          if (script === 'dev') startTask('dev', devSteps(ctx), true, true);
          else if (script === 'build') {
            const { steps, ok } = buildSteps(ctx);
            startTask('build', steps, ok);
          } else if (script === 'test') {
            const { steps, ok } = testSteps(ctx);
            startTask('test', steps, ok);
          } else {
            startTask('install', [...header(ctx, script, known[script]), { delay: 500, kind: 'success', text: '완료' }]);
          }
          return;
        }
        default:
          print(line('error', `${name}: 명령을 찾을 수 없습니다. help를 입력해 보세요.`));
      }
    },
    [context, cwd, print, startTask],
  );

  const clear = useCallback(() => setLines([]), []);

  const notifySave = useCallback(
    (path: string) => {
      if (taskRef.current === 'dev') print(line('muted', `${time()} [vite] hmr update /${path}`));
    },
    [print],
  );

  const complete = useCallback(
    (input: string) => {
      const ctx = context.current;
      if (!ctx) return input;
      const match = /(\S*)$/.exec(input);
      const word = match?.[1] ?? '';
      if (!word || input.trim() === word) {
        const commands = ['help', 'ls', 'cd', 'cat', 'clear', 'pwd', 'echo', 'date', 'whoami', 'git', 'npm'];
        const found = commands.filter((item) => item.startsWith(word));
        return found.length === 1 ? `${found[0]} ` : input;
      }
      const folder = resolve(cwd, word.includes('/') ? dirname(word) : '.');
      const prefix = word.includes('/') ? basename(word) : word;
      const options = entries(folder, ctx).filter((name) => name.startsWith(prefix));
      if (options.length !== 1) return input;
      return input.slice(0, input.length - prefix.length) + options[0];
    },
    [context, cwd],
  );

  return useMemo(
    () => ({ lines, cwd, task, history, run, interrupt, clear, notifySave, complete }),
    [lines, cwd, task, history, run, interrupt, clear, notifySave, complete],
  );
}
