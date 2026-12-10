/*
 * API 테스트(NW-L-API-CLIENT) 모델 — 요청의 모양, 주소와 파라미터 표 맞추기, 변수 {{이름}} 바꾸기,
 * 보낼 모양 만들기, curl · fetch 코드, JSON 검사와 줄 맞춤. 모두 순수 함수다. 답하는 쪽은 api-client-server.ts.
 */

/* ---- 모양 ------------------------------------------------------------------- */

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type Method = (typeof METHODS)[number];

/** 파라미터 · 헤더 · 폼의 한 줄. 이름이 빈 줄은 보내지 않는다 */
export interface Field {
  id: string;
  key: string;
  value: string;
  on: boolean;
}

export type AuthType = 'none' | 'bearer' | 'basic' | 'key';
export const AUTH_LABEL: Record<AuthType, string> = { none: '인증 없음', bearer: 'Bearer 토큰', basic: '아이디 · 비밀번호(Basic)', key: 'API 키' };

/** 종류를 바꿔도 적어 둔 값은 남는다 */
export interface Auth {
  type: AuthType;
  token: string;
  user: string;
  password: string;
  name: string;
  value: string;
  place: 'header' | 'query';
}

export type BodyType = 'none' | 'json' | 'form' | 'text';
export const BODY_LABEL: Record<BodyType, string> = { none: '없음', json: 'JSON', form: '폼', text: '글' };

export interface Body {
  type: BodyType;
  json: string;
  text: string;
  fields: readonly Field[];
}

export interface ApiRequest {
  method: Method;
  url: string;
  params: readonly Field[];
  headers: readonly Field[];
  auth: Auth;
  body: Body;
}

/** 요청 모음의 칸. parent가 ''이면 맨 위 */
export interface ApiNode {
  id: string;
  name: string;
  parent: string;
  /** 없으면 폴더 */
  request?: ApiRequest;
}

export interface Variable {
  id: string;
  name: string;
  value: string;
  /** 화면에서 가리고, 코드로 복사할 때 넣지 않는다 */
  secret: boolean;
}
export interface Environment {
  id: string;
  name: string;
  variables: readonly Variable[];
}
export type Variables = ReadonlyMap<string, Variable>;

export const NO_AUTH: Auth = { type: 'none', token: '', user: '', password: '', name: 'X-API-Key', value: '', place: 'header' };
export const NO_BODY: Body = { type: 'none', json: '', text: '', fields: [] };
export const BLANK: ApiRequest = { method: 'GET', url: '', params: [], headers: [], auth: NO_AUTH, body: NO_BODY };

/* ---- 변수 ------------------------------------------------------------------- */

const VARIABLE = /\{\{\s*([^\s{}"]+)\s*\}\}/g;

export const variablesOf = (environment: Environment | undefined): Variables =>
  new Map((environment?.variables ?? []).filter((item) => item.name.trim()).map((item) => [item.name.trim(), item]));

/** 짝이 깨진 글자가 있어도 던지지 않는 encodeURIComponent */
const percent = (text: string): string => encodeURIComponent(text.replace(/\p{Surrogate}/gu, '�'));

/** {{변수}}는 그대로 두고 나머지만 주소에 쓸 수 있게 */
const percentAround = (text: string): string =>
  text
    .split(/(\{\{\s*[^\s{}"]+\s*\}\})/)
    .map((part, index) => (index % 2 ? part : percent(part)))
    .join('');

interface ResolveOptions {
  /** 값에 없는 이름 · 서로를 가리키는 이름을 모은다 */
  missing?: Set<string>;
  /** 비밀 변수는 {{이름}}으로 남긴다 */
  keepSecrets?: boolean;
  /** 바꿔 넣은 값을 그 자리에 맞게 — 주소의 %, JSON 문자열의 \ */
  escape?: (value: string) => string;
}

/** {{이름}}을 값으로. 값 안의 변수도 바꾼다 */
export function resolve(text: string, variables: Variables, options: ResolveOptions = {}, seen: readonly string[] = []): string {
  return text.replace(VARIABLE, (match, name: string) => {
    const variable = variables.get(name);
    if (!variable || seen.includes(name)) {
      options.missing?.add(name);
      return match;
    }
    if (options.keepSecrets && variable.secret) return `{{${name}}}`;
    const value = resolve(variable.value, variables, { ...options, escape: undefined }, [...seen, name]);
    return options.escape ? options.escape(value) : value;
  });
}

const jsonEscape = (value: string): string => JSON.stringify(value).slice(1, -1);

/** JSON 본문 — 문자열 안에 넣는 값은 따옴표 · 줄바꿈을 피하고, 밖에 넣는 값(숫자 · 객체)은 그대로 */
const resolveJson = (text: string, variables: Variables, options: ResolveOptions): string =>
  text.replace(/"(?:[^"\\]|\\.)*"|\{\{\s*[^\s{}"]+\s*\}\}/g, (token) =>
    resolve(token, variables, token.startsWith('"') ? { ...options, escape: jsonEscape } : options),
  );

/* ---- 주소 ↔ 파라미터 표 ------------------------------------------------------------ */

function splitUrl(url: string): { base: string; query: string | null; hash: string } {
  const at = url.indexOf('#');
  const hash = at < 0 ? '' : url.slice(at);
  const rest = at < 0 ? url : url.slice(0, at);
  const mark = rest.indexOf('?');
  return { base: mark < 0 ? rest : rest.slice(0, mark), query: mark < 0 ? null : rest.slice(mark + 1), hash };
}

function decode(text: string): string {
  const spaced = text.replace(/\+/g, ' ');
  try {
    return decodeURIComponent(spaced);
  } catch {
    return spaced;
  }
}

export function queryPairs(url: string): [key: string, value: string][] {
  const { query } = splitUrl(url);
  return (query ?? '')
    .split('&')
    .filter(Boolean)
    .map((part) => {
      const at = part.indexOf('=');
      return at < 0 ? [decode(part), ''] : [decode(part.slice(0, at)), decode(part.slice(at + 1))];
    });
}

const counts = (field: Field): boolean => field.on && field.key !== '';
export const activeFields = (fields: readonly Field[]): Field[] => fields.filter(counts);

/** 주소를 고쳤다 — 적은 글은 그대로 두고 표를 맞춘다. 꺼 둔 줄은 제자리에 남는다 */
export function setUrl(request: ApiRequest, url: string, newId: () => string): ApiRequest {
  const pairs = queryPairs(url);
  const params: Field[] = [];
  let next = 0;
  for (const field of request.params) {
    if (!counts(field)) params.push(field);
    else if (next < pairs.length) {
      const [key, value] = pairs[next];
      next += 1;
      params.push(field.key === key && field.value === value ? field : { ...field, key, value });
    }
  }
  for (const [key, value] of pairs.slice(next)) params.push({ id: newId(), key, value, on: true });
  return { ...request, url, params };
}

/** 표를 고쳤다 — 주소의 ? 뒤를 다시 쓴다 */
export function setParams(request: ApiRequest, params: readonly Field[]): ApiRequest {
  const { base, hash } = splitUrl(request.url);
  const query = activeFields(params)
    .map((field) => (field.value === '' ? percentAround(field.key) : `${percentAround(field.key)}=${percentAround(field.value)}`))
    .join('&');
  return { ...request, params, url: `${base}${query && `?${query}`}${hash}` };
}

/** 저장한 것과 같은가 — 줄의 id와 빈 줄은 보지 않는다 */
export function sameRequest(a: ApiRequest, b: ApiRequest): boolean {
  const rows = (fields: readonly Field[]) => fields.filter((field) => field.key || field.value).map(({ key, value, on }) => [key, value, on]);
  const bare = (request: ApiRequest) =>
    JSON.stringify([
      request.method,
      request.url,
      rows(request.params),
      rows(request.headers),
      Object.entries(request.auth).sort(([x], [y]) => (x < y ? -1 : 1)),
      [request.body.type, request.body.json, request.body.text, rows(request.body.fields)],
    ]);
  return a === b || bare(a) === bare(b);
}

/* ---- 보낼 모양 ------------------------------------------------------------------ */

export interface Prepared {
  method: Method;
  url: string;
  headers: readonly (readonly [name: string, value: string])[];
  /** Basic 인증의 "아이디:비밀번호" — 보낼 때 base64가 된다(wireHeaders) */
  basic: string | null;
  body: string | null;
  bodyType: BodyType;
  /** 값이 없는 변수 이름 */
  missing: readonly string[];
  /** 보낼 수 없는 까닭. 보낼 수 있으면 '' */
  error: string;
}

const HEADER_NAME = /^[!#$%&'*+.^_`|~\w-]+$/;
const CONTENT_TYPE: Record<BodyType, string> = {
  none: '',
  json: 'application/json',
  form: 'application/x-www-form-urlencoded',
  text: 'text/plain; charset=utf-8',
};

/** 변수를 바꾸고 인증 · 본문 종류의 헤더를 더해 보낼 모양으로 만든다. 손으로 적은 같은 이름의 헤더가 이긴다 */
export function prepare(request: ApiRequest, variables: Variables, { keepSecrets = false } = {}): Prepared {
  const missing = new Set<string>();
  const options: ResolveOptions = { missing, keepSecrets };
  const value = (text: string) => resolve(text, variables, options);

  const { base, query } = splitUrl(request.url.trim());
  let address = value(base);
  if (address && !/^[a-z][a-z\d+.-]*:\/\//i.test(address) && !address.startsWith('{{')) address = `https://${address}`;
  const search = query ? [resolve(query, variables, { ...options, escape: percentAround })] : [];

  const headers: [string, string][] = activeFields(request.headers).map((field) => [value(field.key).trim(), value(field.value).trim()]);
  const has = (name: string) => headers.some(([key]) => key.toLowerCase() === name.toLowerCase());
  const { auth } = request;
  let basic: string | null = null;
  if (auth.type === 'bearer' && !has('Authorization')) headers.push(['Authorization', `Bearer ${value(auth.token)}`.trim()]);
  if (auth.type === 'basic' && !has('Authorization')) basic = `${value(auth.user)}:${value(auth.password)}`;
  if (auth.type === 'key' && auth.name.trim()) {
    const name = value(auth.name).trim();
    if (auth.place === 'query') search.push(`${percentAround(name)}=${percentAround(value(auth.value))}`);
    else if (!has(name)) headers.push([name, value(auth.value)]);
  }

  let body: string | null = null;
  // GET은 본문을 보내지 않는다(fetch도 막는다)
  if (request.method !== 'GET') {
    const { type, json, text, fields } = request.body;
    if (type === 'json' && json.trim()) body = resolveJson(json, variables, options);
    if (type === 'text' && text) body = value(text);
    if (type === 'form')
      body = activeFields(fields)
        .map((field) => `${percentAround(value(field.key))}=${percentAround(value(field.value))}`)
        .join('&');
    if (body !== null && !has('Content-Type')) headers.unshift(['Content-Type', CONTENT_TYPE[type]]);
  }

  const query2 = search.filter(Boolean).join('&');
  // 이미 %로 적은 것과 {{변수}}는 두고, 주소에 못 쓰는 글자만 바꾼다
  const url = `${address}${query2 && `?${query2}`}`.replace(/[^\x21-\x7e]+|["<>\\^`|]+/g, percent);
  return {
    method: request.method,
    url,
    headers,
    basic,
    body,
    bodyType: body === null ? 'none' : request.body.type,
    missing: [...missing],
    error: problemOf(url, headers, [...missing]),
  };
}

function problemOf(url: string, headers: readonly (readonly [string, string])[], missing: readonly string[]): string {
  if (!url) return '주소를 입력해 주세요.';
  if (missing.length) return `지금 환경에 값이 없는 변수가 있어요: ${missing.join(', ')}`;
  try {
    const { protocol } = new URL(url);
    if (protocol !== 'https:' && protocol !== 'http:') return '주소는 http:// 나 https:// 로 시작해야 해요.';
  } catch {
    return '주소의 모양이 올바르지 않아요.';
  }
  for (const [name, value] of headers) {
    if (!HEADER_NAME.test(name)) return `헤더 이름 ‘${name}’에 쓸 수 없는 글자가 있어요.`;
    // eslint-disable-next-line no-control-regex
    if (/[\r\n\0]|[^\x00-\xff]/.test(value)) return `‘${name}’ 헤더의 값에 줄바꿈이나 한글은 쓸 수 없어요.`;
  }
  return '';
}

export function base64(text: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}

/** 실제로 나가는 헤더 */
export const wireHeaders = (prepared: Prepared): (readonly [string, string])[] =>
  prepared.basic === null ? [...prepared.headers] : [...prepared.headers, ['Authorization', `Basic ${base64(prepared.basic)}`]];

/* ---- 코드로 --------------------------------------------------------------------- */

/** POSIX 셸의 작은따옴표 — 안에서는 아무것도 풀리지 않고, 작은따옴표만 끊었다가 잇는다 */
export const shellQuote = (text: string): string => `'${text.replace(/'/g, `'\\''`)}'`;

export function toCurl(prepared: Prepared): string {
  const { method, url, headers, basic, body } = prepared;
  // curl은 주소의 [] {}를 여러 주소로 펼친다
  const first = ['curl', /[[\]{}]/.test(url) && '--globoff', method !== 'GET' && `--request ${method}`, shellQuote(url)].filter(Boolean).join(' ');
  return [
    first,
    // 값이 빈 헤더는 ;로 적어야 보낸다(:로 적으면 그 헤더를 뺀다)
    ...headers.map(([name, value]) => `--header ${shellQuote(value ? `${name}: ${value}` : `${name};`)}`),
    ...(basic === null ? [] : [`--user ${shellQuote(basic)}`]),
    // --data와 달리 @로 시작해도 파일로 읽지 않는다
    ...(body === null ? [] : [`--data-raw ${shellQuote(body)}`]),
  ].join(' \\\n  ');
}

const jsString = (text: string): string => `'${JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;

const indentBlock = (text: string): string => text.replace(/\n/g, '\n  ');

export function toFetch(prepared: Prepared): string {
  const { method, url, headers, basic, body, bodyType } = prepared;
  const pairs = headers.map(([name, value]) => [jsString(name), jsString(value)]);
  if (basic !== null) pairs.push([jsString('Authorization'), /[^\0-\xff]/.test(basic) ? jsString(`Basic ${base64(basic)}`) : `\`Basic \${btoa(${jsString(basic)})}\``]);
  // 이름이 같은 헤더가 둘이면 객체로는 하나가 사라진다
  const repeated = new Set(headers.map(([name]) => name.toLowerCase())).size < headers.length;
  const lines = [
    method !== 'GET' && `method: '${method}',`,
    pairs.length > 0 &&
      (repeated
        ? `headers: [\n  ${pairs.map(([name, value]) => `[${name}, ${value}],`).join('\n  ')}\n],`
        : `headers: {\n  ${pairs.map(([name, value]) => `${name}: ${value},`).join('\n  ')}\n},`),
    body !== null && `body: ${bodyType === 'json' && isPlainJson(body) ? `JSON.stringify(${prettyJson(body)})` : jsString(body)},`,
  ].filter((line) => line !== false);
  const init = lines.length ? `, {\n  ${lines.map(indentBlock).join('\n  ')}\n}` : '';
  return `const response = await fetch(${jsString(url)}${init});\nif (!response.ok) throw new Error(\`HTTP \${response.status}\`);\nconst data = await response.json();`;
}

/** 객체로 적었다가 JSON.stringify해도 같은 글인가 — 큰 수 · 1.0 · 겹친 이름은 달라진다 */
function isPlainJson(text: string): boolean {
  return !jsonProblem(text) && !text.includes('{{') && !text.includes('__proto__') && JSON.stringify(JSON.parse(text)) === minifyJson(text);
}

/* ---- JSON -------------------------------------------------------------------- */

const JSON_SCAN =
  /[ \t\n\r]+|"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"|\{\{\s*[^\s{}"]+\s*\}\}|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.])|(?:true|false|null)(?!\w)|[{}[\],:]/y;

export interface JsonProblem {
  at: number;
  line: number;
  column: number;
  message: string;
}

/**
 * JSON이 아닌 첫 자리. {{변수}}는 값 하나로 본다.
 * JSON.parse의 오류 글은 브라우저마다 다르고 자리를 안 알려 주기도 해서 직접 읽는다.
 */
export function jsonProblem(text: string): JsonProblem | null {
  const problem = (at: number, message: string): JsonProblem => {
    const before = text.slice(0, at).split('\n');
    return { at, line: before.length, column: before[before.length - 1].length + 1, message };
  };
  const stack: ('{' | '[')[] = [];
  let want: 'value' | 'item' | 'key' | 'member' | 'colon' | 'next' | 'done' = 'value';
  let at = 0;
  while (at < text.length) {
    JSON_SCAN.lastIndex = at;
    const token = JSON_SCAN.exec(text)?.[0];
    if (!token) return problem(at, text[at] === '"' ? '따옴표가 닫히지 않았어요' : `여기에 올 수 없는 글자예요: ${[...text.slice(at, at + 2)][0]}`);
    if (/^\s/.test(token)) {
      at += token.length;
      continue;
    }
    const top = stack[stack.length - 1];
    const closes = (token === '}' && top === '{' && (want === 'member' || want === 'next')) || (token === ']' && top === '[' && (want === 'item' || want === 'next'));
    if (closes) {
      stack.pop();
      want = stack.length ? 'next' : 'done';
    } else if (want === 'value' || want === 'item') {
      if (token === '{' || token === '[') {
        stack.push(token);
        want = token === '{' ? 'member' : 'item';
      } else if (/^[}\],:]$/.test(token)) return problem(at, '여기에 값이 와야 해요');
      else want = stack.length ? 'next' : 'done';
    } else if (want === 'key' || want === 'member') {
      if (!token.startsWith('"')) return problem(at, '큰따옴표로 감싼 이름이 와야 해요');
      want = 'colon';
    } else if (want === 'colon') {
      if (token !== ':') return problem(at, '이름 뒤에는 쌍점(:)이 와야 해요');
      want = 'value';
    } else if (want === 'next') {
      if (token !== ',') return problem(at, `쉼표(,)나 ${top === '{' ? '}' : ']'}가 와야 해요`);
      want = top === '{' ? 'key' : 'value';
    } else return problem(at, 'JSON이 끝난 뒤에 남은 글자가 있어요');
    at += token.length;
  }
  return want === 'done' ? null : problem(text.length, stack.length ? `${stack[stack.length - 1] === '{' ? '}' : ']'}가 빠졌어요` : '값이 없어요');
}

const jsonTokens = (text: string): string[] => text.match(/"(?:[^"\\]|\\.)*"|\{\{\s*[^\s{}"]+\s*\}\}|[{}[\],:]|[^\s{}[\],:"]+/g) ?? [];

/** 빈칸만 바꾼다 — 숫자 · 글자는 적힌 그대로(JSON.parse를 거치면 큰 수가 달라진다). 올바른 JSON이어야 한다 */
export function prettyJson(text: string): string {
  const tokens = jsonTokens(text);
  let depth = 0;
  let out = '';
  const line = () => `\n${'  '.repeat(depth)}`;
  tokens.forEach((token, index) => {
    const opens = token === '{' || token === '[';
    const closes = token === '}' || token === ']';
    const previous = tokens[index - 1];
    if (closes) {
      depth -= 1;
      out += previous === '{' || previous === '[' ? token : line() + token;
      return;
    }
    if (previous === '{' || previous === '[' || previous === ',') out += line();
    out += token === ':' ? ': ' : token;
    if (opens) depth += 1;
  });
  return out;
}

export const minifyJson = (text: string): string => jsonTokens(text).join('');

/* ---- 답 ---------------------------------------------------------------------- */

export interface ApiResponse {
  status: number;
  headers: readonly (readonly [string, string])[];
  body: string;
  /** 걸린 시간(ms) */
  ms: number;
}

export type Outcome =
  | { kind: 'response'; response: ApiResponse }
  | { kind: 'timeout'; ms: number }
  | { kind: 'cancelled'; ms: number }
  /** 보내지 못했다 — 주소 · 변수가 틀렸거나 서버를 찾지 못했다 */
  | { kind: 'failed'; message: string };

export const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Content',
  500: 'Internal Server Error',
};

/** 실패한 답이 무슨 뜻인지 한 줄 */
export const STATUS_HINT: Record<number, string> = {
  400: '서버가 본문을 읽지 못했어요. JSON이 올바른지 보세요.',
  401: '인증이 없거나 토큰이 맞지 않아요. 인증 탭과 환경의 token을 보세요.',
  404: '주소에 해당하는 것이 없어요. 경로와 번호를 보세요.',
  405: '이 주소에서는 쓸 수 없는 메서드예요. 응답 헤더의 Allow를 보세요.',
  409: '이미 있는 값과 겹쳐요.',
  415: 'Content-Type이 서버가 받는 종류와 달라요.',
  422: '본문은 읽었지만 값이 규칙에 맞지 않아요. 아래 fields를 보세요.',
  500: '서버 안에서 오류가 났어요. 요청을 고쳐서 풀리는 문제가 아닐 수 있어요.',
};

export const statusTone = (status: number): 'success' | 'info' | 'warning' | 'error' =>
  status < 300 ? 'success' : status < 400 ? 'info' : status < 500 ? 'warning' : 'error';

export const headerOf = (headers: ApiResponse['headers'], name: string): string =>
  headers.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] ?? '';

export const byteLength = (text: string): number => new TextEncoder().encode(text).length;

/* ---- 요청 모음 ------------------------------------------------------------------- */

/** 맨 위 폴더부터 자신까지 */
export function nodePath(nodes: readonly ApiNode[], id: string): ApiNode[] {
  const path: ApiNode[] = [];
  for (let node = nodes.find((item) => item.id === id); node && !path.includes(node); ) {
    path.unshift(node);
    const { parent } = node;
    node = nodes.find((item) => item.id === parent);
  }
  return path;
}

/** 자신과 안에 든 것 모두 */
export const nodeFamily = (nodes: readonly ApiNode[], id: string): ApiNode[] =>
  nodes.filter((node) => nodePath(nodes, node.id).some((item) => item.id === id));

/** 이름 · 메서드 · 주소로 찾은 요청과 그 위 폴더. 폴더 이름이 맞으면 안에 든 것까지 */
export function searchNodes(nodes: readonly ApiNode[], query: string): ApiNode[] {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...nodes];
  const keep = new Set<string>();
  for (const node of nodes) {
    const path = nodePath(nodes, node.id);
    const text = [node.request?.method, node.request?.url, ...path.map((item) => item.name)].join(' ').toLocaleLowerCase();
    if (words.every((word) => text.includes(word))) path.forEach((item) => keep.add(item.id));
  }
  return nodes.filter((node) => keep.has(node.id));
}

/** 이름이 없는 요청의 이름 — 주소의 경로. 메서드는 늘 배지로 옆에 있다 */
export function requestTitle(request: ApiRequest): string {
  const { base } = splitUrl(request.url);
  const path = base.replace(/^[a-z][a-z\d+.-]*:\/\/[^/]*/i, '').replace(/^\{\{[^{}]*\}\}/, '');
  return path && path !== '/' ? path : '새 요청';
}

/** 지운 칸과 그 안의 것을 제자리에 되살린다. 그사이 바꾼 다른 칸은 그대로, 위 폴더가 사라졌으면 맨 위로 */
export function restoreNodes(current: readonly ApiNode[], before: readonly ApiNode[], removed: readonly ApiNode[]): ApiNode[] {
  const now = new Map(current.map((node) => [node.id, node]));
  const gone = new Map(removed.map((node) => [node.id, node]));
  const old = before.flatMap((node) => now.get(node.id) ?? gone.get(node.id) ?? []);
  const known = new Set(before.map((node) => node.id));
  const all = [...old, ...current.filter((node) => !known.has(node.id))];
  const ids = new Set(all.map((node) => node.id));
  return all.map((node) => (node.parent && !ids.has(node.parent) ? { ...node, parent: '' } : node));
}

/* ---- 적는 동안 ------------------------------------------------------------------- */

/** 커서 앞에 적고 있는 {{이름. 없으면 null */
export function variableAt(text: string, caret: number): { from: number; word: string } | null {
  const match = /\{\{\s*([^\s{}"]*)$/.exec(text.slice(0, caret));
  return match && { from: match.index, word: match[1] };
}

/** 적고 있던 {{이름을 고른 변수로. 뒤에 남은 이름과 }}까지 바꾼다 */
export function insertVariable(text: string, caret: number, name: string): { text: string; caret: number } {
  const from = variableAt(text, caret)?.from ?? caret;
  const before = `${text.slice(0, from)}{{${name}}}`;
  return { text: before + text.slice(caret).replace(/^[^\s{}"]*\s*\}\}/, ''), caret: before.length };
}

/** 찾는 글이 나오는 자리 — 대소문자를 가리지 않고, 겹치지 않게 */
export function findAll(text: string, query: string): number[] {
  if (!query) return [];
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
  return Array.from(text.matchAll(pattern), (match) => match.index ?? 0);
}

/** 저장할 수 없는 환경의 첫 문제 */
export function environmentProblem(environments: readonly Environment[]): { environment: string; variable: string | null; message: string } | null {
  for (const environment of environments) {
    const at = (variable: string | null, message: string) => ({ environment: environment.id, variable, message });
    if (!environment.name.trim()) return at(null, '환경 이름을 적어 주세요.');
    const names = new Set<string>();
    for (const { id, name, value } of environment.variables) {
      const trimmed = name.trim();
      if (!trimmed && value) return at(id, '값만 있고 이름이 없는 변수가 있어요.');
      if (/[\s{}"]/.test(trimmed)) return at(id, `‘${trimmed}’에는 빈칸 · 중괄호 · 큰따옴표를 쓸 수 없어요.`);
      if (trimmed && names.has(trimmed)) return at(id, `‘${trimmed}’ 변수가 두 번 있어요.`);
      names.add(trimmed);
    }
  }
  return null;
}
