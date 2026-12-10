/*
 * API 테스트의 가짜 서버 — 네트워크를 쓰지 않는다. 받은 요청과 지금 자료로 답과 새 자료를 돌려주는 순수 함수다.
 * 회원 · 주문 · 로그인이 있고, 만들고 고치고 지운 것은 화면이 열려 있는 동안 남는다.
 */
import type { Method } from './api-client-model.ts';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'member' | 'guest';
  createdAt: string;
}

export interface Order {
  id: string;
  userId: number;
  total: number;
  status: 'paid' | 'shipped' | 'refunded';
}

export interface Database {
  users: readonly User[];
  orders: readonly Order[];
  nextId: number;
}

/** 답하는 주소와 그 서버가 받는 토큰 */
export const SERVERS: Record<string, string> = {
  'staging.example.com': 'demo-staging-token',
  'api.example.com': 'demo-live-token',
};

/** 로그인 예제의 계정 */
export const LOGIN = { email: 'jiwoo@example.com', password: 'demo-password' };

const user = (id: number, name: string, email: string, role: User['role'], day: string): User => ({
  id,
  name,
  email: `${email}@example.com`,
  role,
  createdAt: `2026-${day}T09:00:00Z`,
});

export const DATABASE: Database = {
  nextId: 9,
  users: [
    user(1, '한지우', 'jiwoo', 'admin', '01-12'),
    user(2, '이서준', 'seojun', 'member', '02-03'),
    user(3, '박민서', 'minseo', 'member', '02-19'),
    user(4, '최도윤', 'doyun', 'member', '04-07'),
    user(5, '정하은', 'haeun', 'guest', '05-21'),
    user(6, '오유진', 'yujin', 'admin', '07-02'),
    user(7, '강시우', 'siwoo', 'member', '09-15'),
    user(8, '윤채원', 'chaewon', 'guest', '11-08'),
  ],
  orders: [
    { id: 'ord_1042', userId: 2, total: 48000, status: 'paid' },
    { id: 'ord_1041', userId: 3, total: 129000, status: 'shipped' },
    { id: 'ord_1038', userId: 2, total: 15900, status: 'refunded' },
  ],
};

export interface ServerRequest {
  method: Method;
  url: string;
  headers: readonly (readonly [string, string])[];
  body: string | null;
}

export interface ServerReply {
  status: number;
  headers: [string, string][];
  body: string;
  /** 답하기까지 걸리는 시간(ms) */
  delay: number;
  database: Database;
}

const ROLES: readonly string[] = ['admin', 'member', 'guest'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 이 서버가 모르는 주소면 null */
export function serve(database: Database, request: ServerRequest, now: number): ServerReply | null {
  const url = new URL(request.url);
  const token = Object.entries(SERVERS).find(([host]) => host === url.host)?.[1];
  if (token === undefined) return null;

  const header = (name: string) => request.headers.find(([key]) => key.toLowerCase() === name)?.[1] ?? '';
  const reply = (status: number, body: unknown, { delay = 120, headers = [] as [string, string][], database: next = database } = {}): ServerReply => ({
    status,
    headers: [
      ...(body === null ? [] : ([['Content-Type', 'application/json; charset=utf-8']] as [string, string][])),
      ['Date', new Date(now).toUTCString()],
      ['X-Request-Id', `req_${now.toString(36)}`],
      ...headers,
    ],
    body: body === null ? '' : JSON.stringify(body),
    delay,
    database: next,
  });
  const fail = (status: number, code: string, message: string, extra: object = {}, options = {}) =>
    reply(status, { error: { code, message, ...extra } }, options);
  const notAllowed = (allow: string) => fail(405, 'method_not_allowed', `${allow}만 받아요.`, {}, { headers: [['Allow', allow]] });
  const signedIn = header('authorization') === `Bearer ${token}`;
  const needToken = () => fail(401, 'unauthorized', '로그인이 필요해요.', {}, { headers: [['WWW-Authenticate', 'Bearer']] });

  const { method } = request;
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/v1/status')
    return method === 'GET'
      ? { ...reply(200, null, { delay: 40 }), headers: [['Content-Type', 'text/plain; charset=utf-8'], ['Date', new Date(now).toUTCString()]], body: 'ok' }
      : notAllowed('GET');

  if (path === '/v1/reports/yearly') return method === 'GET' ? reply(200, { ready: true }, { delay: 60_000 }) : notAllowed('GET');
  if (path === '/v1/reports/broken') return method === 'GET' ? fail(500, 'internal', '보고서를 만들다가 오류가 났어요.', {}, { delay: 340 }) : notAllowed('GET');

  if (path === '/v1/sessions') {
    if (method !== 'POST') return notAllowed('POST');
    if (!header('content-type').includes('application/x-www-form-urlencoded')) return fail(415, 'unsupported_media_type', '폼(application/x-www-form-urlencoded)으로 보내 주세요.');
    const form = new URLSearchParams(request.body ?? '');
    if (form.get('email') !== LOGIN.email || form.get('password') !== LOGIN.password) return fail(401, 'bad_credentials', '이메일이나 비밀번호가 맞지 않아요.', {}, { delay: 260 });
    return reply(201, { token, expiresIn: 3600 }, { delay: 260 });
  }

  if (path === '/v1/me') {
    if (method !== 'GET') return notAllowed('GET');
    return signedIn ? reply(200, database.users.find((item) => item.id === 1) ?? null) : needToken();
  }

  if (path === '/v1/orders') {
    if (method !== 'GET') return notAllowed('GET');
    if (!signedIn) return needToken();
    const status = url.searchParams.get('status');
    const data = database.orders.filter((order) => !status || order.status === status);
    return reply(200, { data, total: data.length }, { delay: 210 });
  }

  /* 본문을 읽고 규칙을 본다. 문제가 있으면 그 답 */
  const readUser = (current: Partial<User>): { value: Pick<User, 'name' | 'email' | 'role'> } | { problem: ServerReply } => {
    if (!header('content-type').includes('application/json')) return { problem: fail(415, 'unsupported_media_type', 'JSON으로 보내 주세요.') };
    let input: unknown;
    try {
      input = JSON.parse(request.body ?? '');
    } catch {
      return { problem: fail(400, 'invalid_json', '본문이 올바른 JSON이 아니에요.') };
    }
    if (typeof input !== 'object' || input === null || Array.isArray(input)) return { problem: fail(422, 'invalid', '본문은 객체여야 해요.') };
    const { name, email, role } = { role: 'member', ...current, ...input } as Record<string, unknown>;
    const fields: Record<string, string> = {};
    if (typeof name !== 'string' || !name.trim()) fields.name = '이름을 적어 주세요.';
    if (typeof email !== 'string' || !EMAIL.test(email)) fields.email = '이메일 주소가 아니에요.';
    if (typeof role !== 'string' || !ROLES.includes(role)) fields.role = `${ROLES.join(' · ')} 가운데 하나여야 해요.`;
    if (Object.keys(fields).length) return { problem: fail(422, 'invalid', '값을 확인해 주세요.', { fields }) };
    if (database.users.some((item) => item.email === email && item.id !== current.id)) return { problem: fail(409, 'duplicate', '이미 쓰고 있는 이메일이에요.') };
    return { value: { name: name as string, email: email as string, role: role as User['role'] } };
  };

  if (path === '/v1/users') {
    if (method === 'GET') {
      const number = (name: string, fallback: number, max: number) => {
        const text = url.searchParams.get(name);
        const value = text === null ? fallback : Number(text);
        return Number.isInteger(value) && value >= 1 && value <= max ? value : null;
      };
      const page = number('page', 1, 1000);
      const limit = number('limit', 5, 50);
      if (page === null || limit === null)
        return fail(422, 'invalid', '값을 확인해 주세요.', { fields: { ...(page === null && { page: '1부터 1000까지' }), ...(limit === null && { limit: '1부터 50까지' }) } });
      const role = url.searchParams.get('role');
      const word = url.searchParams.get('q') ?? '';
      const found = database.users.filter((item) => (!role || item.role === role) && `${item.name} ${item.email}`.includes(word));
      return reply(200, { data: found.slice((page - 1) * limit, page * limit), page, limit, total: found.length }, { delay: 180 });
    }
    if (method === 'POST') {
      if (!signedIn) return needToken();
      const read = readUser({});
      if ('problem' in read) return read.problem;
      const created: User = { id: database.nextId, ...read.value, createdAt: new Date(now).toISOString() };
      return reply(201, created, {
        delay: 240,
        headers: [['Location', `/v1/users/${created.id}`]],
        database: { ...database, users: [...database.users, created], nextId: database.nextId + 1 },
      });
    }
    return notAllowed('GET, POST');
  }

  const id = /^\/v1\/users\/([^/]+)$/.exec(path)?.[1];
  if (id !== undefined) {
    if (method === 'POST') return notAllowed('GET, PUT, PATCH, DELETE');
    if (method !== 'GET' && !signedIn) return needToken();
    const found = database.users.find((item) => String(item.id) === id);
    if (!found) return fail(404, 'not_found', `번호가 ${decodeURIComponent(id)}인 회원이 없어요.`);
    if (method === 'GET') return reply(200, found);
    if (method === 'DELETE') return reply(204, null, { database: { ...database, users: database.users.filter((item) => item !== found) } });
    // PUT은 통째로, PATCH는 보낸 것만
    const read = readUser(method === 'PATCH' ? found : { id: found.id });
    if ('problem' in read) return read.problem;
    const changed = { ...found, ...read.value };
    return reply(200, changed, { delay: 200, database: { ...database, users: database.users.map((item) => (item === found ? changed : item)) } });
  }

  return fail(404, 'not_found', '없는 주소예요.');
}
