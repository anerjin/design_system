/**
 * Pure helpers of the code editor: paths, languages, the file tree, fuzzy matching,
 * search across files and the checks behind the Problems panel. No React, no DOM.
 */
import { Text } from '@codemirror/state';
import { SearchQuery } from '@codemirror/search';
import { javascriptLanguage, jsxLanguage, tsxLanguage, typescriptLanguage } from '@codemirror/lang-javascript';
import { cssLanguage } from '@codemirror/lang-css';
import type { IconName } from '@neowave/core';

/* ---- paths ----------------------------------------------------------------------- */

export const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1);
export const dirname = (path: string) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');
export const joinPath = (folder: string, name: string) => (folder ? `${folder}/${name}` : name);
/** `src/components/A.tsx` is inside `src` and `src/components` */
export const isInside = (path: string, folder: string) => path.startsWith(`${folder}/`);

/** Every folder above a path, outermost first: `a/b/c.ts` → `a`, `a/b` */
export function ancestorsOf(path: string): string[] {
  const parts = path.split('/').slice(0, -1);
  return parts.map((_, index) => parts.slice(0, index + 1).join('/'));
}

/** A name typed into the explorer. Returns an error message or '' when it is fine. */
export function nameError(name: string, siblings: string[]): string {
  const trimmed = name.trim();
  if (!trimmed) return '이름을 입력하세요.';
  if (/[\\:*?"<>|]/.test(trimmed)) return '\\ : * ? " < > | 는 이름에 쓸 수 없습니다.';
  if (trimmed.split('/').some((part) => part === '' || part === '.' || part === '..'))
    return '경로 조각이 비었거나 . 또는 .. 입니다.';
  if (siblings.includes(trimmed)) return `‘${trimmed}’이(가) 이미 있습니다.`;
  return '';
}

/* ---- languages ------------------------------------------------------------------- */

export type CodeLanguage = 'tsx' | 'ts' | 'jsx' | 'js' | 'css' | 'json' | 'markdown' | 'html' | 'text';

const EXTENSIONS: Record<string, CodeLanguage> = {
  tsx: 'tsx',
  ts: 'ts',
  mts: 'ts',
  cts: 'ts',
  jsx: 'jsx',
  js: 'js',
  mjs: 'js',
  cjs: 'js',
  css: 'css',
  json: 'json',
  md: 'markdown',
  markdown: 'markdown',
  html: 'html',
  htm: 'html',
};

export function languageOf(path: string): CodeLanguage {
  const name = basename(path);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? (EXTENSIONS[name.slice(dot + 1).toLowerCase()] ?? 'text') : 'text';
}

export const languageLabels: Record<CodeLanguage, string> = {
  tsx: 'TypeScript JSX',
  ts: 'TypeScript',
  jsx: 'JavaScript JSX',
  js: 'JavaScript',
  css: 'CSS',
  json: 'JSON',
  markdown: 'Markdown',
  html: 'HTML',
  text: '일반 텍스트',
};

/** File icon and the tint group (CSS colors it with a categorical token). */
export type FileKind = 'react' | 'script' | 'style' | 'data' | 'package' | 'config' | 'doc' | 'markup' | 'test' | 'plain';

export const fileKindIcons: Record<FileKind, IconName> = {
  react: 'atom',
  script: 'square-code',
  style: 'palette',
  data: 'list',
  package: 'package',
  config: 'sliders-horizontal',
  doc: 'book-open',
  markup: 'code-xml',
  test: 'circle-check',
  plain: 'file',
};

export function fileKind(path: string): FileKind {
  const name = basename(path);
  if (name === 'package.json') return 'package';
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(name)) return 'test';
  if (/^(tsconfig.*\.json|vite\.config\.[cm]?[jt]s|\.gitignore|\.env.*)$/.test(name)) return 'config';
  switch (languageOf(path)) {
    case 'tsx':
    case 'jsx':
      return 'react';
    case 'ts':
    case 'js':
      return 'script';
    case 'css':
      return 'style';
    case 'json':
      return 'data';
    case 'markdown':
      return 'doc';
    case 'html':
      return 'markup';
    default:
      return 'plain';
  }
}

/** Indentation the file already uses (2 when it cannot tell). */
export function detectIndent(text: string): 2 | 4 {
  let two = 0;
  let four = 0;
  for (const line of text.split('\n')) {
    const lead = /^( +)\S/.exec(line)?.[1].length ?? 0;
    if (lead === 2) two += 1;
    else if (lead === 4) four += 1;
  }
  return four > two * 2 ? 4 : 2;
}

/* ---- tree ------------------------------------------------------------------------ */

export interface TreeNode {
  path: string;
  name: string;
  folder: boolean;
  children: TreeNode[];
}

/** Folders first, then files, each by name (case-insensitive, natural numbers). */
const byName = (a: TreeNode, b: TreeNode) =>
  a.folder !== b.folder ? (a.folder ? -1 : 1) : a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' });

export function buildTree(files: string[], folders: string[]): TreeNode[] {
  const root: TreeNode = { path: '', name: '', folder: true, children: [] };
  const index = new Map<string, TreeNode>([['', root]]);
  const ensureFolder = (path: string): TreeNode => {
    const found = index.get(path);
    if (found) return found;
    const node: TreeNode = { path, name: basename(path), folder: true, children: [] };
    index.set(path, node);
    ensureFolder(dirname(path)).children.push(node);
    return node;
  };
  folders.forEach(ensureFolder);
  files.forEach((path) => {
    ensureFolder(dirname(path)).children.push({ path, name: basename(path), folder: false, children: [] });
  });
  const sort = (node: TreeNode) => {
    node.children.sort(byName);
    node.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

export interface TreeRow {
  node: TreeNode;
  level: number;
  posinset: number;
  setsize: number;
  parent: string;
}

/** The visible rows of the tree, depth first. */
export function flattenTree(nodes: TreeNode[], expanded: Set<string>, level = 1, parent = ''): TreeRow[] {
  return nodes.flatMap((node, index) => [
    { node, level, posinset: index + 1, setsize: nodes.length, parent },
    ...(node.folder && expanded.has(node.path) ? flattenTree(node.children, expanded, level + 1, node.path) : []),
  ]);
}

/* ---- fuzzy matching (quick open) ------------------------------------------------- */

export interface FuzzyMatch {
  score: number;
  /** Indices into the path that matched, for highlighting */
  indices: number[];
}

/**
 * Subsequence match of `query` in `path`. Rewards hits at the start of a segment
 * (after `/ . - _` or a case change), runs of consecutive hits and hits in the file name.
 */
export function fuzzyMatch(query: string, path: string): FuzzyMatch | null {
  const needle = query.replace(/\s+/g, '').toLowerCase();
  if (!needle) return { score: 0, indices: [] };
  const hay = path.toLowerCase();
  const nameStart = path.lastIndexOf('/') + 1;
  // leftmost subsequence, tried in the file name first and then in the whole path
  const attempt = (start: number) => {
    const found: number[] = [];
    let from = start;
    for (const char of needle) {
      const at = hay.indexOf(char, from);
      if (at < 0) return null;
      found.push(at);
      from = at + 1;
    }
    return found;
  };
  const indices = attempt(nameStart) ?? attempt(0);
  if (!indices) return null;
  let score = 0;
  indices.forEach((at, index) => {
    const before = at > 0 ? path[at - 1] : '/';
    score += 1;
    if (index > 0 && at === indices[index - 1] + 1) score += 5;
    if (at === nameStart || /[/.\-_]/.test(before)) score += 4;
    else if (path[at] !== hay[at] && before === hay[at - 1]) score += 3; // camelCase boundary
    if (at >= nameStart) score += 2;
  });
  score -= path.length * 0.02;
  return { score, indices };
}

/* ---- search across files --------------------------------------------------------- */

export interface SearchOptions {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  regexp: boolean;
}

export interface SearchHit {
  from: number;
  to: number;
  line: number;
  col: number;
  /** The line, clipped around the match */
  before: string;
  match: string;
  after: string;
}

export interface FileHits {
  path: string;
  hits: SearchHit[];
}

export function searchQuery(options: SearchOptions, replace = ''): SearchQuery {
  return new SearchQuery({
    search: options.query,
    caseSensitive: options.caseSensitive,
    wholeWord: options.wholeWord,
    regexp: options.regexp,
    literal: !options.regexp,
    replace,
  });
}

/** '' or why the regular expression cannot be used */
export function regexpError(options: SearchOptions): string {
  if (!options.regexp || !options.query) return '';
  try {
    new RegExp(options.query, 'u');
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : '정규식이 올바르지 않습니다.';
  }
}

const MAX_HITS = 2000;

function hitsIn(text: string, query: SearchQuery, limit: number): SearchHit[] {
  const doc = Text.of(text.split('\n'));
  const cursor = query.getCursor(doc);
  const hits: SearchHit[] = [];
  for (let next = cursor.next(); !next.done && hits.length < limit; next = cursor.next()) {
    const { from, to } = next.value;
    if (to === from) continue;
    const line = doc.lineAt(from);
    const col = from - line.from;
    const end = Math.min(line.to, to);
    const start = Math.max(0, col - 24);
    hits.push({
      from,
      to,
      line: line.number,
      col: col + 1,
      before: (start > 0 ? '…' : '') + line.text.slice(start, col).replace(/^\s+/, ''),
      match: line.text.slice(col, end - line.from),
      after: line.text.slice(end - line.from, end - line.from + 80),
    });
  }
  return hits;
}

export function searchFiles(files: Record<string, string>, options: SearchOptions): FileHits[] {
  if (!options.query || regexpError(options)) return [];
  const query = searchQuery(options);
  if (!query.valid) return [];
  const results: FileHits[] = [];
  let total = 0;
  for (const path of Object.keys(files).sort()) {
    if (total >= MAX_HITS) break;
    const hits = hitsIn(files[path], query, MAX_HITS - total);
    if (hits.length) {
      results.push({ path, hits });
      total += hits.length;
    }
  }
  return results;
}

/** Replace every match in one text (same matching as the search). */
export function replaceAllIn(text: string, options: SearchOptions, replacement: string): { text: string; count: number } {
  const query = searchQuery(options, replacement);
  if (!query.valid) return { text, count: 0 };
  const doc = Text.of(text.split('\n'));
  // The regexp cursor reports the match it found in context (lookbehind, ^, \b …). Expand $&, $1 … from
  // that match, as CodeMirror's own replace does; re-running the pattern on the bare match misses those.
  const cursor = query.getCursor(doc) as Iterator<{ from: number; to: number; match?: RegExpExecArray }>;
  const template = options.regexp ? unquote(replacement) : replacement;
  let out = '';
  let last = 0;
  let count = 0;
  for (let next = cursor.next(); !next.done; next = cursor.next()) {
    const { from, to, match } = next.value;
    if (to === from) continue;
    const value = options.regexp && match ? expandReplacement(template, match) : template;
    out += text.slice(last, from) + value;
    last = to;
    if (value !== text.slice(from, to)) count += 1;
  }
  return { text: out + text.slice(last), count };
}

/** \n, \r, \t and \\ in a regexp-mode replacement, read the way CodeMirror reads them */
function unquote(value: string) {
  return value.replace(/\\([nrt\\])/g, (_, ch: string) => (ch === 'n' ? '\n' : ch === 'r' ? '\r' : ch === 't' ? '\t' : '\\'));
}

/** $&, $$ and $1 … in a replacement, filled from the match itself */
function expandReplacement(template: string, match: RegExpExecArray) {
  return template.replace(/\$([$&]|\d+)/g, (whole, ref: string) => {
    if (ref === '&') return match[0];
    if (ref === '$') return '$';
    for (let length = ref.length; length > 0; length -= 1) {
      const group = Number(ref.slice(0, length));
      if (group > 0 && group < match.length) return (match[group] ?? '') + ref.slice(length);
    }
    return whole;
  });
}

/* ---- problems -------------------------------------------------------------------- */

export type ProblemSeverity = 'error' | 'warning' | 'info';

export interface Problem {
  path: string;
  from: number;
  to: number;
  line: number;
  col: number;
  severity: ProblemSeverity;
  message: string;
  /** Short rule name shown after the message */
  code: string;
}

type Raw = Omit<Problem, 'path' | 'line' | 'col'>;

function scriptParser(language: CodeLanguage) {
  switch (language) {
    case 'tsx':
      return tsxLanguage.parser;
    case 'ts':
      return typescriptLanguage.parser;
    case 'jsx':
      return jsxLanguage.parser;
    default:
      return javascriptLanguage.parser;
  }
}

const TODO = /\b(TODO|FIXME)\b:?\s*(.*)/;

function todo(text: string, from: number, to: number): Raw | null {
  const found = TODO.exec(text.slice(from, to));
  if (!found) return null;
  const at = from + (found.index ?? 0);
  const note = found[2].replace(/\*\/\s*$/, '').trim();
  return {
    from: at,
    to: at + found[1].length,
    severity: 'info',
    message: note ? `${found[1]}: ${note}` : `${found[1]} 메모가 남아 있습니다.`,
    code: 'todo',
  };
}

function checkScript(text: string, language: CodeLanguage): Raw[] {
  const out: Raw[] = [];
  let syntax = 0;
  scriptParser(language)
    .parse(text)
    .iterate({
      enter(node) {
        if (node.type.isError) {
          if (syntax < 3) {
            out.push({
              from: node.from,
              to: Math.max(node.to, Math.min(text.length, node.from + 1)),
              severity: 'error',
              message: '구문 오류: 여기서 코드를 읽을 수 없습니다.',
              code: 'syntax',
            });
          }
          syntax += 1;
          return;
        }
        switch (node.name) {
          case 'MemberExpression':
            if (text.slice(node.from, node.to) === 'console.log') {
              out.push({ from: node.from, to: node.to, severity: 'warning', message: 'console.log 호출이 남아 있습니다.', code: 'no-console' });
            }
            break;
          case 'DebuggerStatement':
            out.push({ from: node.from, to: node.to, severity: 'warning', message: 'debugger 문이 남아 있습니다.', code: 'no-debugger' });
            break;
          case 'CompareOp': {
            const op = text.slice(node.from, node.to);
            if (op === '==' || op === '!=') {
              out.push({ from: node.from, to: node.to, severity: 'warning', message: `${op} 대신 ${op}= 를 쓰세요.`, code: 'eqeqeq' });
            }
            break;
          }
          case 'LineComment':
          case 'BlockComment': {
            const note = todo(text, node.from, node.to);
            if (note) out.push(note);
            break;
          }
        }
      },
    });
  return out;
}

function checkCss(text: string): Raw[] {
  const out: Raw[] = [];
  let syntax = 0;
  cssLanguage.parser.parse(text).iterate({
    enter(node) {
      if (node.type.isError) {
        if (syntax < 3) {
          out.push({
            from: node.from,
            to: Math.max(node.to, Math.min(text.length, node.from + 1)),
            severity: 'error',
            message: '구문 오류: 규칙이 끝나지 않았거나 값이 잘못되었습니다.',
            code: 'syntax',
          });
        }
        syntax += 1;
      } else if (node.name === 'Important') {
        out.push({ from: node.from, to: node.to, severity: 'info', message: '!important는 우선순위를 꼬이게 합니다.', code: 'no-important' });
      } else if (node.name === 'Comment') {
        const note = todo(text, node.from, node.to);
        if (note) out.push(note);
      }
    },
  });
  return out;
}

function checkJson(text: string): Raw[] {
  if (!text.trim()) return [{ from: 0, to: 0, severity: 'error', message: 'JSON 파일이 비어 있습니다.', code: 'json' }];
  try {
    JSON.parse(text);
    return [];
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const position = /position (\d+)/.exec(message);
    const lineCol = /line (\d+) column (\d+)/.exec(message);
    let from = text.length;
    if (position) from = Number(position[1]);
    else if (lineCol) {
      const lines = text.split('\n');
      from = lines.slice(0, Number(lineCol[1]) - 1).reduce((sum, line) => sum + line.length + 1, 0) + Number(lineCol[2]) - 1;
    }
    from = Math.min(Math.max(0, from), text.length);
    const clean = message.replace(/^JSON\.parse: /, '').replace(/ in JSON at position \d+.*$/, '');
    return [{ from, to: Math.min(text.length, from + 1), severity: 'error', message: `JSON 구문 오류: ${clean}`, code: 'json' }];
  }
}

function checkLines(text: string): Raw[] {
  const out: Raw[] = [];
  let offset = 0;
  for (const line of text.split('\n')) {
    const note = todo(line, 0, line.length);
    if (note) out.push({ ...note, from: note.from + offset, to: note.to + offset });
    offset += line.length + 1;
  }
  return out;
}

const cache = new Map<string, Problem[]>();

/** Problems in one file, cached by path + text (the panel recomputes on every keystroke). */
export function checkFile(path: string, text: string): Problem[] {
  const key = `${path}\u0000${text}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const language = languageOf(path);
  let raw: Raw[];
  switch (language) {
    case 'tsx':
    case 'ts':
    case 'jsx':
    case 'js':
      raw = checkScript(text, language);
      break;
    case 'css':
      raw = checkCss(text);
      break;
    case 'json':
      raw = checkJson(text);
      break;
    case 'markdown':
    case 'html':
    case 'text':
      raw = checkLines(text);
      break;
  }
  const doc = Text.of(text.split('\n'));
  const problems = raw
    .map((item) => {
      const line = doc.lineAt(Math.min(item.from, doc.length));
      return { ...item, path, line: line.number, col: item.from - line.from + 1 };
    })
    .sort((a, b) => a.from - b.from);
  if (cache.size > 400) cache.clear();
  cache.set(key, problems);
  return problems;
}

export const severityOrder: Record<ProblemSeverity, number> = { error: 0, warning: 1, info: 2 };

/* ---- changes against the last commit ---------------------------------------------- */

export type ChangeStatus = 'modified' | 'added' | 'deleted';

export interface Change {
  path: string;
  status: ChangeStatus;
}

export function changesOf(saved: Record<string, string>, head: Record<string, string>): Change[] {
  const paths = new Set([...Object.keys(saved), ...Object.keys(head)]);
  const changes: Change[] = [];
  paths.forEach((path) => {
    if (!(path in head)) changes.push({ path, status: 'added' });
    else if (!(path in saved)) changes.push({ path, status: 'deleted' });
    else if (saved[path] !== head[path]) changes.push({ path, status: 'modified' });
  });
  return changes.sort((a, b) => a.path.localeCompare(b.path));
}

/** Added / removed line counts between two texts (multiset of lines — good enough for a summary). */
export function lineDelta(before: string, after: string): { added: number; removed: number } {
  const count = new Map<string, number>();
  before.split('\n').forEach((line) => count.set(line, (count.get(line) ?? 0) + 1));
  let added = 0;
  after.split('\n').forEach((line) => {
    const left = count.get(line) ?? 0;
    if (left > 0) count.set(line, left - 1);
    else added += 1;
  });
  let removed = 0;
  count.forEach((left) => (removed += left));
  return { added, removed };
}
