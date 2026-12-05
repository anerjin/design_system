/* 스프레드시트(NW-L-SPREADSHEET) — 셀 · 수식 · 참조 옮기기 · 행/열 넣고 빼기 · 정렬 · TSV. React 없이(spreadsheet-model.test.mjs). owner: 54
 *
 * 셀은 입력한 글자(raw) 그대로 'r,c'(0부터) 키에 둔다. '='로 시작하면 수식.
 * 수식: 숫자 · "글자" · 참조(A1, $A$1) · 범위(A1:B5, 함수 인자로만) · + - * / ^ & · 비교(= <> < > <= >=) · 괄호
 *       함수 SUM AVERAGE MIN MAX COUNT COUNTA ROUND ABS IF.
 * 오류는 #DIV/0! · #REF! · #NAME? · #VALUE! · #CIRC!(순환) · #ERROR!(문법) — 참조한 쪽으로 번진다.
 */

export interface Sheet {
  rows: number;
  cols: number;
  /** 'r,c' → 입력 글자 */
  cells: Readonly<Record<string, string>>;
  /** 열 폭(px) */
  widths: readonly number[];
}

export interface Pos {
  r: number;
  c: number;
}
export interface Range {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export type CellError = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#CIRC!' | '#ERROR!';
export type Value = number | string | boolean | { error: CellError } | null;

export const ERROR_TEXT: Record<CellError, string> = {
  '#DIV/0!': '0으로 나눴어요.',
  '#REF!': '지워졌거나 시트 밖을 가리키는 참조예요.',
  '#NAME?': '모르는 함수나 이름이에요.',
  '#VALUE!': '숫자가 필요한 곳에 글자가 들어갔어요.',
  '#CIRC!': '수식이 자기 자신을 (돌고 돌아) 참조해요.',
  '#ERROR!': '수식을 읽을 수 없어요. 괄호와 연산자를 확인해 주세요.',
};

export const DEFAULT_WIDTH = 104;
export const key = (r: number, c: number) => `${r},${c}`;
export const isError = (value: unknown): value is { error: CellError } =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && 'error' in value;

/* ---- 이름 ------------------------------------------------------------------------ */

/** 0 → A, 25 → Z, 26 → AA */
export function colName(c: number): string {
  let n = c + 1;
  let name = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}
export function colIndex(name: string): number {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
export const refName = ({ r, c }: Pos) => `${colName(c)}${r + 1}`;
export const rangeName = (range: Range) =>
  range.r1 === range.r2 && range.c1 === range.c2 ? refName({ r: range.r1, c: range.c1 }) : `${refName({ r: range.r1, c: range.c1 })}:${refName({ r: range.r2, c: range.c2 })}`;

/** "B3" · "$B$3" → 위치 */
export function parseRef(text: string): Pos | null {
  const match = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(text.trim());
  if (!match || Number(match[2]) < 1) return null;
  return { r: Number(match[2]) - 1, c: colIndex(match[1]) };
}
/** "B3" · "A1:C5" → 범위 */
export function parseRange(text: string): Range | null {
  const [a, b = a] = text.split(':');
  const p = parseRef(a);
  const q = parseRef(b);
  return p && q ? normalize({ r1: p.r, c1: p.c, r2: q.r, c2: q.c }) : null;
}
export const normalize = (range: Range): Range => ({
  r1: Math.min(range.r1, range.r2),
  c1: Math.min(range.c1, range.c2),
  r2: Math.max(range.r1, range.r2),
  c2: Math.max(range.c1, range.c2),
});
export const inRange = (range: Range, r: number, c: number) => r >= range.r1 && r <= range.r2 && c >= range.c1 && c <= range.c2;

/* ---- 값 ------------------------------------------------------------------------- */

/** 수식이 아닌 입력 → 값. "1,200" · "-3.5" · "15%"는 숫자 */
export function literal(raw: string): Value {
  const text = raw.trim();
  if (!text) return null;
  const percent = /^-?[\d,]*\.?\d+%$/.test(text);
  const plain = text.replace(/,/g, '').replace(/%$/, '');
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(plain) && (!text.includes(',') || /^-?\d{1,3}(,\d{3})*(\.\d+)?%?$/.test(text))) {
    const n = Number(plain);
    return percent ? n / 100 : n;
  }
  if (/^(TRUE|FALSE)$/i.test(text)) return text.toUpperCase() === 'TRUE';
  return raw;
}

/** 보이는 글자 — 숫자는 천 단위 쉼표, 소수 둘째 자리까지 */
export function display(value: Value): string {
  if (value === null) return '';
  if (isError(value)) return value.error;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '#DIV/0!';
    return value.toLocaleString('en-US', { maximumFractionDigits: Math.abs(value) < 1 && value !== 0 ? 4 : 2 });
  }
  return value;
}

/* ---- 수식 읽기 -------------------------------------------------------------------- */

type Token =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'ref'; v: string }
  | { t: 'range'; v: string }
  | { t: 'name'; v: string }
  | { t: 'err'; v: CellError }
  | { t: 'op'; v: string };

const REF = String.raw`\$?[A-Za-z]{1,3}\$?\d+`;
const TOKEN = new RegExp(
  String.raw`\s*(?:(\d+\.?\d*|\.\d+)|"((?:[^"]|"")*)"|(${REF}:${REF})|(${REF})(?![A-Za-z0-9_(])|([A-Za-z_][A-Za-z0-9_.]*)|(#(?:REF!|DIV\/0!|NAME\?|VALUE!|CIRC!|ERROR!))|(<=|>=|<>|[-+*/^&=<>(),:]))`,
  'y',
);

function tokenize(src: string): Token[] | null {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  let at = 0;
  while (at < src.length) {
    if (/^\s+$/.test(src.slice(at))) break;
    TOKEN.lastIndex = at;
    const m = TOKEN.exec(src);
    if (!m) return null;
    at = TOKEN.lastIndex;
    if (m[1] !== undefined) tokens.push({ t: 'num', v: Number(m[1]) });
    else if (m[2] !== undefined) tokens.push({ t: 'str', v: m[2].replace(/""/g, '"') });
    else if (m[3]) tokens.push({ t: 'range', v: m[3] });
    else if (m[4]) tokens.push({ t: 'ref', v: m[4] });
    else if (m[5]) tokens.push({ t: 'name', v: m[5].toUpperCase() });
    else if (m[6]) tokens.push({ t: 'err', v: m[6] as CellError });
    else tokens.push({ t: 'op', v: m[7] });
  }
  return tokens;
}

type Node =
  | { k: 'val'; v: Value }
  | { k: 'ref'; pos: Pos | null }
  | { k: 'range'; range: Range | null }
  | { k: 'un'; op: string; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'fn'; name: string; args: Node[] };

class ParseError extends Error {}

function parse(tokens: Token[]): Node {
  let i = 0;
  const peek = () => tokens[i];
  const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v;
  const take = (v: string) => {
    if (!isOp(v)) throw new ParseError(v);
    i++;
  };
  const LEVELS = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['*', '/'], ['^']];
  const binary = (level: number): Node => {
    if (level === LEVELS.length) return unary();
    let a = binary(level + 1);
    while (peek()?.t === 'op' && LEVELS[level].includes(String(peek()!.v))) {
      const op = tokens[i++].v as string;
      a = { k: 'bin', op, a, b: binary(level + 1) };
    }
    return a;
  };
  const unary = (): Node => {
    if (isOp('-') || isOp('+')) {
      const op = tokens[i++].v as string;
      return { k: 'un', op, a: unary() };
    }
    return primary();
  };
  const primary = (): Node => {
    const token = tokens[i++];
    if (!token) throw new ParseError('end');
    switch (token.t) {
      case 'num':
        return { k: 'val', v: token.v };
      case 'str':
        return { k: 'val', v: token.v };
      case 'err':
        return { k: 'val', v: { error: token.v } };
      case 'ref':
        return { k: 'ref', pos: parseRef(token.v) };
      case 'range':
        return { k: 'range', range: parseRange(token.v) };
      case 'name': {
        if (token.v === 'TRUE' || token.v === 'FALSE') return { k: 'val', v: token.v === 'TRUE' };
        if (!isOp('(')) return { k: 'val', v: { error: '#NAME?' } };
        i++;
        const args: Node[] = [];
        if (!isOp(')')) {
          args.push(binary(0));
          while (isOp(',')) {
            i++;
            args.push(binary(0));
          }
        }
        take(')');
        return { k: 'fn', name: token.v, args };
      }
      case 'op':
        if (token.v === '(') {
          const inner = binary(0);
          take(')');
          return inner;
        }
        throw new ParseError(token.v);
    }
  };
  const node = binary(0);
  if (i !== tokens.length) throw new ParseError('trailing');
  return node;
}

/* ---- 계산 ------------------------------------------------------------------------ */

const num = (value: Value): number | { error: CellError } => {
  if (isError(value)) return value;
  if (value === null) return 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return value;
  const parsed = literal(value);
  return typeof parsed === 'number' ? parsed : { error: '#VALUE!' };
};

/** 시트 하나의 계산기 — 셀 값은 처음 읽을 때 계산해 기억한다(순환은 #CIRC!) */
export function evaluator(sheet: Sheet) {
  const memo = new Map<string, Value>();
  const visiting = new Set<string>();

  const at = (r: number, c: number): Value => {
    if (r < 0 || c < 0 || r >= sheet.rows || c >= sheet.cols) return { error: '#REF!' };
    const k = key(r, c);
    if (memo.has(k)) return memo.get(k)!;
    if (visiting.has(k)) return { error: '#CIRC!' };
    const raw = sheet.cells[k] ?? '';
    if (!raw.startsWith('=')) {
      const v = literal(raw);
      memo.set(k, v);
      return v;
    }
    visiting.add(k);
    const v = formula(raw.slice(1));
    visiting.delete(k);
    memo.set(k, v);
    return v;
  };

  const values = (node: Node): Value[] => {
    if (node.k === 'range') {
      const range = node.range;
      if (!range || range.r2 >= sheet.rows || range.c2 >= sheet.cols) return [{ error: '#REF!' }];
      const list: Value[] = [];
      for (let r = range.r1; r <= range.r2; r++) for (let c = range.c1; c <= range.c2; c++) list.push(at(r, c));
      return list;
    }
    return [run(node)];
  };

  const run = (node: Node): Value => {
    switch (node.k) {
      case 'val':
        return node.v;
      case 'ref':
        return node.pos ? at(node.pos.r, node.pos.c) ?? null : { error: '#REF!' };
      case 'range':
        return { error: '#VALUE!' };
      case 'un': {
        const a = num(run(node.a));
        if (isError(a)) return a;
        return node.op === '-' ? -a : a;
      }
      case 'bin': {
        const left = run(node.a);
        const right = run(node.b);
        if (isError(left)) return left;
        if (isError(right)) return right;
        if (node.op === '&') return `${display(left)}${display(right)}`;
        if (['=', '<>', '<', '>', '<=', '>='].includes(node.op)) {
          const l = typeof left === 'string' ? left.toLowerCase() : left ?? 0;
          const r = typeof right === 'string' ? right.toLowerCase() : right ?? 0;
          switch (node.op) {
            case '=':
              return l === r;
            case '<>':
              return l !== r;
            case '<':
              return l < r;
            case '>':
              return l > r;
            case '<=':
              return l <= r;
            default:
              return l >= r;
          }
        }
        const a = num(left);
        const b = num(right);
        if (isError(a)) return a;
        if (isError(b)) return b;
        switch (node.op) {
          case '+':
            return a + b;
          case '-':
            return a - b;
          case '*':
            return a * b;
          case '/':
            return b === 0 ? { error: '#DIV/0!' } : a / b;
          default:
            return a ** b;
        }
      }
      case 'fn':
        return call(node.name, node.args);
    }
  };

  /** 범위 안의 숫자만(글자 · 빈칸은 건너뛴다), 오류는 그대로 */
  const numbers = (args: Node[]): number[] | { error: CellError } => {
    const list: number[] = [];
    for (const arg of args) {
      for (const value of values(arg)) {
        if (isError(value)) return value;
        if (typeof value === 'number') list.push(value);
        else if (arg.k !== 'range' && value !== null) {
          const n = num(value);
          if (isError(n)) return n;
          list.push(n);
        }
      }
    }
    return list;
  };

  const call = (name: string, args: Node[]): Value => {
    switch (name) {
      case 'SUM':
      case 'AVERAGE':
      case 'MIN':
      case 'MAX': {
        const list = numbers(args);
        if (isError(list)) return list;
        if (name === 'SUM') return list.reduce((sum, n) => sum + n, 0);
        if (!list.length) return name === 'AVERAGE' ? { error: '#DIV/0!' } : 0;
        if (name === 'AVERAGE') return list.reduce((sum, n) => sum + n, 0) / list.length;
        return name === 'MIN' ? Math.min(...list) : Math.max(...list);
      }
      case 'COUNT':
        // 숫자만 센다 — 오류 · 글자 · 빈 칸은 건너뛴다(오류를 번지지 않는다)
        return args.flatMap(values).filter((value) => typeof value === 'number').length;
      case 'COUNTA':
        return args.flatMap(values).filter((value) => value !== null && value !== '').length;
      case 'ROUND': {
        if (args.length < 1 || args.length > 2) return { error: '#VALUE!' };
        const x = num(run(args[0]));
        const d = args[1] ? num(run(args[1])) : 0;
        if (isError(x)) return x;
        if (isError(d)) return d;
        const f = 10 ** Math.trunc(d);
        return Math.round(x * f) / f;
      }
      case 'ABS': {
        if (args.length !== 1) return { error: '#VALUE!' };
        const x = num(run(args[0]));
        return isError(x) ? x : Math.abs(x);
      }
      case 'IF': {
        if (args.length < 2 || args.length > 3) return { error: '#VALUE!' };
        const test = run(args[0]);
        if (isError(test)) return test;
        const yes = typeof test === 'string' ? test.length > 0 : Boolean(test);
        return yes ? run(args[1]) : args[2] ? run(args[2]) : false;
      }
      default:
        return { error: '#NAME?' };
    }
  };

  const formula = (src: string): Value => {
    const tokens = tokenize(src);
    if (!tokens || !tokens.length) return { error: '#ERROR!' };
    try {
      return run(parse(tokens));
    } catch (error) {
      if (error instanceof ParseError) return { error: '#ERROR!' };
      throw error;
    }
  };

  return { at };
}

/* ---- 참조 옮기기 -------------------------------------------------------------------- */

const REF_IN_TEXT = new RegExp(String.raw`("(?:[^"]|"")*")|(?<![A-Za-z0-9_$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?::(\$?)([A-Za-z]{1,3})(\$?)(\d+))?(?![A-Za-z0-9_(])`, 'g');

interface RefPart {
  r: number;
  c: number;
  absR: boolean;
  absC: boolean;
}
const write = (p: RefPart) => `${p.absC ? '$' : ''}${colName(p.c)}${p.absR ? '$' : ''}${p.r + 1}`;

/**
 * 수식 안의 참조를 바꾼다(글자 "…" 안은 그대로). one은 단일 참조, span은 범위 — null이면 #REF!.
 */
function transform(
  formula: string,
  one: (p: RefPart) => RefPart | null,
  span: (a: RefPart, b: RefPart) => [RefPart, RefPart] | null = (a, b) => {
    const x = one(a);
    const y = one(b);
    return x && y ? [x, y] : null;
  },
): string {
  if (!formula.startsWith('=')) return formula;
  return (
    '=' +
    formula.slice(1).replace(REF_IN_TEXT, (match, str, ac, c1, ar, r1, bc, c2, br, r2) => {
      if (str) return match;
      const a: RefPart = { r: Number(r1) - 1, c: colIndex(c1), absR: !!ar, absC: !!ac };
      if (!c2) {
        const next = one(a);
        return next ? write(next) : '#REF!';
      }
      const b: RefPart = { r: Number(r2) - 1, c: colIndex(c2), absR: !!br, absC: !!bc };
      const pair = span(a, b);
      return pair ? `${write(pair[0])}:${write(pair[1])}` : '#REF!';
    })
  );
}

/** 복사 · 이동처럼 상대 참조만 dr · dc만큼 민다($는 그대로). 시트 밖으로 나가면 #REF! */
export function shiftFormula(formula: string, dr: number, dc: number): string {
  return transform(formula, (p) => {
    const next = { ...p, r: p.absR ? p.r : p.r + dr, c: p.absC ? p.c : p.c + dc };
    return next.r < 0 || next.c < 0 ? null : next;
  });
}

/* ---- 시트 바꾸기 ------------------------------------------------------------------- */

export function setCells(sheet: Sheet, changes: Record<string, string>): Sheet {
  const cells = { ...sheet.cells };
  for (const [k, raw] of Object.entries(changes)) {
    if (raw === '') delete cells[k];
    else cells[k] = raw;
  }
  return { ...sheet, cells };
}

type Axis = 'row' | 'col';

/** at번째 앞에 행/열 하나 넣기 — 그 뒤 참조는 (절대 참조도) 한 칸 밀린다 */
export function insert(sheet: Sheet, axis: Axis, at: number): Sheet {
  const moveIndex = (i: number) => (i >= at ? i + 1 : i);
  const cells: Record<string, string> = {};
  for (const [k, raw] of Object.entries(sheet.cells)) {
    const [r, c] = k.split(',').map(Number);
    const formula = transform(raw, (p) => (axis === 'row' ? { ...p, r: moveIndex(p.r) } : { ...p, c: moveIndex(p.c) }));
    cells[axis === 'row' ? key(moveIndex(r), c) : key(r, moveIndex(c))] = formula;
  }
  return {
    rows: sheet.rows + (axis === 'row' ? 1 : 0),
    cols: sheet.cols + (axis === 'col' ? 1 : 0),
    cells,
    widths: axis === 'col' ? [...sheet.widths.slice(0, at), DEFAULT_WIDTH, ...sheet.widths.slice(at)] : sheet.widths,
  };
}

/** at번째 행/열 지우기 — 그 칸을 가리키던 참조는 #REF!, 범위는 줄어든다 */
export function remove(sheet: Sheet, axis: Axis, at: number): Sheet {
  const get = (p: RefPart) => (axis === 'row' ? p.r : p.c);
  const put = (p: RefPart, i: number): RefPart => (axis === 'row' ? { ...p, r: i } : { ...p, c: i });
  const one = (p: RefPart) => (get(p) === at ? null : get(p) > at ? put(p, get(p) - 1) : p);
  const span = (a: RefPart, b: RefPart): [RefPart, RefPart] | null => {
    const lo = Math.min(get(a), get(b));
    const hi = Math.max(get(a), get(b));
    if (lo === at && hi === at) return null;
    const nlo = lo > at ? lo - 1 : lo;
    const nhi = hi >= at ? hi - 1 : hi;
    return [put(a, get(a) === lo ? nlo : nhi), put(b, get(b) === hi && lo !== hi ? nhi : get(b) === lo ? nlo : nhi)];
  };
  const cells: Record<string, string> = {};
  for (const [k, raw] of Object.entries(sheet.cells)) {
    const [r, c] = k.split(',').map(Number);
    const i = axis === 'row' ? r : c;
    if (i === at) continue;
    const formula = transform(raw, one, span);
    const ni = i > at ? i - 1 : i;
    cells[axis === 'row' ? key(ni, c) : key(r, ni)] = formula;
  }
  return {
    rows: sheet.rows - (axis === 'row' ? 1 : 0),
    cols: sheet.cols - (axis === 'col' ? 1 : 0),
    cells,
    widths: axis === 'col' ? sheet.widths.filter((_, i) => i !== at) : sheet.widths,
  };
}

/** 범위 지우기 */
export function clearRange(sheet: Sheet, range: Range): Sheet {
  const changes: Record<string, string> = {};
  for (let r = range.r1; r <= range.r2; r++) for (let c = range.c1; c <= range.c2; c++) changes[key(r, c)] = '';
  return setCells(sheet, changes);
}

/** 셀이 있는 덩어리 — (r, c)에서 빈 줄 · 빈 칸을 만날 때까지 넓힌다(Ctrl+A, 정렬 범위) */
export function currentRegion(sheet: Sheet, r: number, c: number): Range {
  const filled = (rr: number, cc: number) => rr >= 0 && cc >= 0 && rr < sheet.rows && cc < sheet.cols && !!sheet.cells[key(rr, cc)];
  const box = { r1: r, c1: c, r2: r, c2: c };
  let grew = true;
  while (grew) {
    grew = false;
    const any = (r1: number, c1: number, r2: number, c2: number) => {
      for (let rr = r1; rr <= r2; rr++) for (let cc = c1; cc <= c2; cc++) if (filled(rr, cc)) return true;
      return false;
    };
    if (box.r1 > 0 && any(box.r1 - 1, box.c1 - 1, box.r1 - 1, box.c2 + 1)) (box.r1--, (grew = true));
    if (box.r2 < sheet.rows - 1 && any(box.r2 + 1, box.c1 - 1, box.r2 + 1, box.c2 + 1)) (box.r2++, (grew = true));
    if (box.c1 > 0 && any(box.r1, box.c1 - 1, box.r2, box.c1 - 1)) (box.c1--, (grew = true));
    if (box.c2 < sheet.cols - 1 && any(box.r1, box.c2 + 1, box.r2, box.c2 + 1)) (box.c2++, (grew = true));
  }
  return box;
}

/**
 * 범위의 행을 col 열 값으로 정렬(header면 첫 행은 그대로). 숫자 → 글자 → 빈칸 순, 같은 값은 원래 순서.
 * 행을 옮기며 그 행 수식의 상대 참조도 같이 민다(C2*D2가 5행으로 가면 C5*D5).
 */
export function sortRange(sheet: Sheet, range: Range, col: number, dir: 'asc' | 'desc', header: boolean): Sheet {
  const top = range.r1 + (header ? 1 : 0);
  if (top >= range.r2) return sheet;
  const calc = evaluator(sheet);
  const rows = Array.from({ length: range.r2 - top + 1 }, (_, i) => top + i);
  const rank = (value: Value) => (typeof value === 'number' ? 0 : value === null || value === '' ? 2 : 1);
  const sorted = [...rows].sort((a, b) => {
    const x = calc.at(a, col);
    const y = calc.at(b, col);
    const rx = rank(x);
    const ry = rank(y);
    if (rx !== ry) return rx - ry; // 빈칸은 방향과 상관없이 끝
    if (rx === 2) return 0;
    const order = rx === 0 ? (x as number) - (y as number) : display(x).localeCompare(display(y), 'ko');
    return dir === 'asc' ? order : -order;
  });
  const changes: Record<string, string> = {};
  sorted.forEach((from, i) => {
    const to = top + i;
    for (let c = range.c1; c <= range.c2; c++) {
      const raw = sheet.cells[key(from, c)] ?? '';
      changes[key(to, c)] = raw.startsWith('=') ? shiftFormula(raw, to - from, 0) : raw;
    }
  });
  return setCells(sheet, changes);
}

/* ---- TSV ------------------------------------------------------------------------- */

const tsvCell = (text: string) => (/[\t\n"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
export const toTSV = (grid: string[][]) => grid.map((row) => row.map(tsvCell).join('\t')).join('\n');

/** 붙여넣은 글 → 칸들. 따옴표로 감싼 칸 안의 탭 · 줄바꿈은 그대로 */
export function parseTSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === '\t') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/* ---- 데모 ------------------------------------------------------------------------- */

export function blankSheet(rows = 50, cols = 12): Sheet {
  return { rows, cols, cells: {}, widths: Array.from({ length: cols }, (_, c) => (c === 0 ? 132 : DEFAULT_WIDTH)) };
}

const PRODUCTS: [string, string, number, number, number, number | null][] = [
  ['무선 키보드', '입력 장치', 3200, 3650, 4100, 10000],
  ['기계식 키보드', '입력 장치', 2100, 1980, 2450, 7000],
  ['무선 마우스', '입력 장치', 4800, 5120, 4960, 15000],
  ['27인치 모니터', '디스플레이', 1500, 1720, 1890, 5000],
  ['휴대용 모니터', '디스플레이', 640, 710, 820, 2400],
  ['모니터 받침대', '액세서리', 920, 860, 1040, 3000],
  ['USB-C 허브', '액세서리', 2750, 2900, 3310, 9000],
  ['노트북 거치대', '액세서리', 1180, 1320, 1270, 4000],
  ['웹캠', '영상 · 음향', 860, 790, 940, 2500],
  ['헤드셋', '영상 · 음향', 1420, 1610, 1580, null],
  ['스피커', '영상 · 음향', 530, 480, 610, 1800],
  ['데스크 매트', '액세서리', 2010, 2240, 2380, 6500],
];

/** 1분기 매출 — 합계 · 평균 · 달성률 수식, 목표가 빈 줄은 #DIV/0!, 아래에 합계 줄 */
export function demoSheet(): Sheet {
  const sheet = blankSheet();
  const cells: Record<string, string> = {};
  ['품목', '분류', '1월', '2월', '3월', '합계', '평균', '목표', '달성률(%)'].forEach((title, c) => (cells[key(0, c)] = title));
  PRODUCTS.forEach(([name, group, a, b, c3, goal], i) => {
    const r = i + 1;
    const row = r + 1;
    cells[key(r, 0)] = name;
    cells[key(r, 1)] = group;
    cells[key(r, 2)] = String(a);
    cells[key(r, 3)] = String(b);
    cells[key(r, 4)] = String(c3);
    cells[key(r, 5)] = `=SUM(C${row}:E${row})`;
    cells[key(r, 6)] = `=ROUND(AVERAGE(C${row}:E${row}), 0)`;
    if (goal !== null) cells[key(r, 7)] = String(goal);
    cells[key(r, 8)] = `=ROUND(F${row}/H${row}*100, 1)`;
  });
  const last = PRODUCTS.length + 1;
  const total = last + 2;
  cells[key(total - 1, 0)] = '합계';
  ['C', 'D', 'E', 'F'].forEach((col, i) => (cells[key(total - 1, 2 + i)] = `=SUM(${col}2:${col}${last})`));
  cells[key(total - 1, 7)] = `=SUM(H2:H${last})`;
  cells[key(0, 10)] = '가장 많이 판 품목 매출';
  cells[key(1, 10)] = `=MAX(F2:F${last})`;
  cells[key(2, 10)] = '달성률을 낸 품목 수';
  cells[key(3, 10)] = `=COUNT(I2:I${last})`;
  return { ...sheet, cells, widths: sheet.widths.map((w, c) => (c === 10 ? 168 : c === 1 ? 112 : w)) };
}
