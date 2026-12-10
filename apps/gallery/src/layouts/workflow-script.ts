/* 자동화 워크플로 — '값 계산하기' 단계의 작은 수식. React 없이(workflow-model.test.mjs).
 *
 * 한 줄에 하나씩 `이름 = 식`. 빈 줄과 #로 시작하는 줄은 건너뛴다. 앞 단계 값과 윗줄에서 만든 값을 이름으로 쓴다.
 * 식: 숫자 · '글자' · 이름 · + - * / · == != > >= < <= · and or · 조건 ? 값 : 값 · 괄호 · 함수(아래 FUNCTIONS).
 * 브라우저의 eval을 쓰지 않는다 — 여기 있는 것만 계산한다.
 */

import { josa } from '../shared/josa.ts';

export type Value = string | number | boolean;
export type Payload = Readonly<Record<string, Value>>;

export interface ScriptError {
  /** 1부터 */
  line: number;
  message: string;
}

type Node =
  | { k: 'val'; v: Value }
  | { k: 'name'; name: string }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'pick'; test: Node; a: Node; b: Node }
  | { k: 'call'; name: string; args: Node[] };

interface Line {
  line: number;
  name: string;
  node: Node;
}

class Trouble extends Error {}

const has = (record: object, name: string) => Object.prototype.hasOwnProperty.call(record, name);

/** 화면에 보이는 값. 소수는 둘째 자리까지 */
export const show = (value: Value | undefined): string =>
  value === undefined ? '' : typeof value === 'boolean' ? (value ? '예' : '아니요') : typeof value === 'number' ? String(Math.round(value * 100) / 100) : value;

const toNumber = (value: Value): number => {
  const n = typeof value === 'number' ? value : typeof value === 'boolean' ? Number(value) : value.trim() === '' ? NaN : Number(value.replace(/,/g, ''));
  if (Number.isNaN(n)) throw new Trouble(`숫자가 필요한 곳에 ${josa(`‘${show(value)}’`, '이/가')} 들어왔어요.`);
  return n;
};
const truthy = (value: Value) => value !== '' && value !== 0 && value !== false && value !== '아니요';

/** 함수 이름 → [인자 수, 하는 일, 계산] */
export const FUNCTIONS: Record<string, { args: number; hint: string; run: (args: Value[]) => Value }> = {
  반올림: { args: 1, hint: '반올림(수)', run: ([a]) => Math.round(toNumber(a)) },
  길이: { args: 1, hint: '길이(글)', run: ([a]) => show(a).length },
  포함: { args: 2, hint: "포함(글, '찾을 말')", run: ([a, b]) => show(a).includes(show(b)) },
  기본값: { args: 2, hint: "기본값(값, '비었을 때')", run: ([a, b]) => (a === '' ? b : a) },
};

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|'([^']*)'|"([^"]*)"|([\p{L}_][\p{L}\p{N}_]*)|(==|!=|>=|<=|[-+*/()<>?:,]))/uy;

type Token = { t: 'num' | 'str' | 'name' | 'op'; v: string };

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.trimEnd().length) {
    const at = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match) throw new Trouble(`읽을 수 없는 글자가 있어요: ${text.slice(at).trim().slice(0, 1)}`);
    if (match[1] !== undefined) tokens.push({ t: 'num', v: match[1] });
    else if (match[4] !== undefined) tokens.push({ t: 'name', v: match[4] });
    else if (match[5] !== undefined) tokens.push({ t: 'op', v: match[5] });
    else tokens.push({ t: 'str', v: match[2] ?? match[3] ?? '' });
  }
  return tokens;
}

const LEVELS = [['or'], ['and'], ['==', '!=', '>', '>=', '<', '<='], ['+', '-'], ['*', '/']];

function parse(tokens: Token[]): Node {
  let i = 0;
  const is = (v: string) => tokens[i] !== undefined && tokens[i].t !== 'str' && tokens[i].v === v;
  const expect = (v: string) => {
    if (!is(v)) throw new Trouble(`${v} 기호가 빠졌어요.`);
    i += 1;
  };
  const pick = (): Node => {
    const test = level(0);
    if (!is('?')) return test;
    i += 1;
    const a = pick();
    expect(':');
    return { k: 'pick', test, a, b: pick() };
  };
  const level = (n: number): Node => {
    if (n === LEVELS.length) return unary();
    let a = level(n + 1);
    while (LEVELS[n].some(is)) {
      const op = tokens[i].v;
      i += 1;
      a = { k: 'bin', op, a, b: level(n + 1) };
    }
    return a;
  };
  const unary = (): Node => {
    if (is('-')) {
      i += 1;
      return { k: 'neg', a: unary() };
    }
    const token = tokens[i];
    if (!token) throw new Trouble('식이 끝나지 않았어요.');
    i += 1;
    if (token.t === 'num') return { k: 'val', v: Number(token.v) };
    if (token.t === 'str') return { k: 'val', v: token.v };
    if (token.v === '(') {
      const inner = pick();
      expect(')');
      return inner;
    }
    if (token.t !== 'name') throw new Trouble(`‘${token.v}’ 자리에 값이 와야 해요.`);
    if (!is('(')) return { k: 'name', name: token.v };
    i += 1;
    const args: Node[] = [];
    while (!is(')')) {
      if (args.length) expect(',');
      args.push(pick());
    }
    i += 1;
    const fn = has(FUNCTIONS, token.v) ? FUNCTIONS[token.v] : undefined;
    if (!fn) throw new Trouble(`‘${token.v}’ 함수는 없어요. 쓸 수 있는 함수: ${Object.keys(FUNCTIONS).join(' · ')}`);
    if (fn.args !== args.length) throw new Trouble(`${fn.hint}처럼 값 ${fn.args}개를 넣어 주세요.`);
    return { k: 'call', name: token.v, args };
  };
  const node = pick();
  if (i < tokens.length) throw new Trouble(`‘${tokens[i].v}’ 앞에서 식이 끝났어요.`);
  return node;
}

/** 글 → 줄마다 이름과 식. 처음 만난 오류 하나 */
function compile(text: string): { lines: Line[]; error: ScriptError | null } {
  const lines: Line[] = [];
  for (const [index, raw] of text.split('\n').entries()) {
    const source = raw.trim();
    if (!source || source.startsWith('#')) continue;
    const line = index + 1;
    const match = /^([\p{L}_][\p{L}\p{N}_]*)\s*=(?!=)\s*(.*)$/u.exec(source);
    if (!match) return { lines, error: { line, message: '‘이름 = 식’ 꼴로 적어 주세요.' } };
    try {
      lines.push({ line, name: match[1], node: parse(tokenize(match[2])) });
    } catch (error) {
      if (!(error instanceof Trouble)) throw error;
      return { lines, error: { line, message: error.message } };
    }
  }
  return { lines, error: null };
}

function names(node: Node): string[] {
  switch (node.k) {
    case 'val':
      return [];
    case 'name':
      return [node.name];
    case 'neg':
      return names(node.a);
    case 'bin':
      return [...names(node.a), ...names(node.b)];
    case 'pick':
      return [...names(node.test), ...names(node.a), ...names(node.b)];
    case 'call':
      return node.args.flatMap(names);
  }
}

/** 만드는 값 이름(줄 순서, 겹치면 한 번) */
export const scriptOutputs = (text: string): string[] => [...new Set(compile(text).lines.map((line) => line.name))];

/** 실행하지 않고 볼 수 있는 오류 — 문법, 없는 이름(known을 주면) */
export function checkScript(text: string, known?: ReadonlySet<string>): ScriptError | null {
  const { lines, error } = compile(text);
  if (known) {
    const made = new Set(known);
    for (const line of lines) {
      const missing = names(line.node).find((name) => !made.has(name));
      if (missing) return { line: line.line, message: `‘${missing}’ 값이 앞에 없어요.` };
      made.add(line.name);
    }
  }
  return error;
}

function evaluate(node: Node, scope: Record<string, Value>): Value {
  switch (node.k) {
    case 'val':
      return node.v;
    case 'name':
      if (!has(scope, node.name)) throw new Trouble(`‘${node.name}’ 값이 들어오지 않았어요.`);
      return scope[node.name];
    case 'neg':
      return -toNumber(evaluate(node.a, scope));
    case 'pick':
      return evaluate(truthy(evaluate(node.test, scope)) ? node.a : node.b, scope);
    case 'call':
      return FUNCTIONS[node.name].run(node.args.map((arg) => evaluate(arg, scope)));
    case 'bin': {
      const a = evaluate(node.a, scope);
      if (node.op === 'and') return truthy(a) && truthy(evaluate(node.b, scope));
      if (node.op === 'or') return truthy(a) || truthy(evaluate(node.b, scope));
      const b = evaluate(node.b, scope);
      switch (node.op) {
        case '==':
          return show(a) === show(b);
        case '!=':
          return show(a) !== show(b);
        case '+':
          return typeof a === 'string' || typeof b === 'string' ? show(a) + show(b) : toNumber(a) + toNumber(b);
        case '-':
          return toNumber(a) - toNumber(b);
        case '*':
          return toNumber(a) * toNumber(b);
        case '/':
          if (toNumber(b) === 0) throw new Trouble('0으로 나눌 수 없어요.');
          return toNumber(a) / toNumber(b);
        case '>':
          return toNumber(a) > toNumber(b);
        case '>=':
          return toNumber(a) >= toNumber(b);
        case '<':
          return toNumber(a) < toNumber(b);
        default:
          return toNumber(a) <= toNumber(b);
      }
    }
  }
}

export function runScript(text: string, payload: Payload): { values: Record<string, Value>; error: ScriptError | null } {
  const { lines, error } = compile(text);
  const values: Record<string, Value> = {};
  if (error) return { values, error };
  const scope: Record<string, Value> = { ...payload };
  for (const line of lines) {
    try {
      scope[line.name] = evaluate(line.node, scope);
      values[line.name] = scope[line.name];
    } catch (caught) {
      if (!(caught instanceof Trouble)) throw caught;
      return { values, error: { line: line.line, message: caught.message } };
    }
  }
  return { values, error: null };
}
