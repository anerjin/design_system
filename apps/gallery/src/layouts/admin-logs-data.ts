import type { IconName } from '@neowave/core';

/** NW-L-ADMIN-LOGS — 로그 데이터와 순수 함수(거르기·구간 나누기·새 로그 만들기). React 없이 쓴다. */

export type Level = 'error' | 'warn' | 'info' | 'debug';
export type Service = 'api' | 'web' | 'worker' | 'billing' | 'auth';
export type Range = '15m' | '1h' | '24h';

export interface LogEntry {
  id: string;
  at: number;
  level: Level;
  service: Service;
  message: string;
  traceId: string;
  attrs: Record<string, string | number>;
}

export const LEVELS: Level[] = ['error', 'warn', 'info', 'debug'];

export const LEVEL: Record<Level, { label: string; color?: 'error' | 'warning' | 'info'; icon: IconName }> = {
  error: { label: '오류', color: 'error', icon: 'circle-x' },
  warn: { label: '경고', color: 'warning', icon: 'triangle-alert' },
  info: { label: '정보', color: 'info', icon: 'info' },
  debug: { label: '디버그', icon: 'bug' },
};

export const SERVICES: { value: Service; label: string }[] = [
  { value: 'api', label: 'api-gateway' },
  { value: 'web', label: 'web-app' },
  { value: 'worker', label: 'job-worker' },
  { value: 'billing', label: 'billing' },
  { value: 'auth', label: 'auth' },
];
export const serviceLabel = (service: Service) => SERVICES.find((item) => item.value === service)?.label ?? service;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const RANGES: { value: Range; label: string; span: number; bucket: number }[] = [
  { value: '15m', label: '15분', span: 15 * MINUTE, bucket: MINUTE },
  { value: '1h', label: '1시간', span: HOUR, bucket: 5 * MINUTE },
  { value: '24h', label: '24시간', span: 24 * HOUR, bucket: HOUR },
];
export const rangeOf = (range: Range) => RANGES.find((item) => item.value === range) ?? RANGES[1];

export interface Filters {
  query: string;
  levels: Level[];
  service: 'all' | Service;
  /** 히스토그램에서 고른 구간 [시작, 끝) */
  window: [number, number] | null;
}

export const matches = (entry: LogEntry, filters: Filters, since: number) => {
  if (entry.at < since) return false;
  if (!filters.levels.includes(entry.level)) return false;
  if (filters.service !== 'all' && entry.service !== filters.service) return false;
  if (filters.window && (entry.at < filters.window[0] || entry.at >= filters.window[1])) return false;
  const term = filters.query.trim().toLowerCase();
  if (!term) return true;
  return (
    entry.message.toLowerCase().includes(term) ||
    entry.traceId.includes(term) ||
    Object.entries(entry.attrs).some(([key, value]) => `${key}:${value}`.toLowerCase().includes(term))
  );
};

export interface Bucket {
  start: number;
  end: number;
  counts: Record<Level, number>;
  total: number;
}

/** 범위를 같은 폭의 구간으로 나눠 레벨별로 센다(오래된 것 → 최근) */
export function bucketize(entries: readonly LogEntry[], range: Range, now: number): Bucket[] {
  const { span, bucket } = rangeOf(range);
  const end = Math.ceil(now / bucket) * bucket;
  const count = Math.round(span / bucket);
  const buckets: Bucket[] = Array.from({ length: count }, (_, index) => ({
    start: end - (count - index) * bucket,
    end: end - (count - index - 1) * bucket,
    counts: { error: 0, warn: 0, info: 0, debug: 0 },
    total: 0,
  }));
  for (const entry of entries) {
    const index = Math.floor((entry.at - buckets[0].start) / bucket);
    if (index < 0 || index >= count) continue;
    buckets[index].counts[entry.level] += 1;
    buckets[index].total += 1;
  }
  return buckets;
}

/** 내보내기·복사용 한 줄 JSON */
export const toJson = (entry: LogEntry) =>
  JSON.stringify(
    {
      timestamp: new Date(entry.at).toISOString(),
      level: entry.level,
      service: serviceLabel(entry.service),
      message: entry.message,
      trace_id: entry.traceId,
      ...entry.attrs,
    },
    null,
    2,
  );

/* ---- 샘플 데이터(시드 고정) ------------------------------------------- */

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type Template = { service: Service; level: Level; message: string; attrs: (rand: () => number) => LogEntry['attrs'] };

const PATHS = ['/v1/projects', '/v1/orders', '/v1/users/me', '/v1/files', '/v1/search'];
const pick = <T,>(rand: () => number, list: readonly T[]) => list[Math.floor(rand() * list.length)];
const ms = (rand: () => number, base: number, spread: number) => Math.round(base + rand() * spread);

const TEMPLATES: Template[] = [
  { service: 'api', level: 'info', message: 'GET 요청 처리 완료', attrs: (r) => ({ method: 'GET', path: pick(r, PATHS), status: 200, latency_ms: ms(r, 18, 90) }) },
  { service: 'api', level: 'info', message: 'POST 요청 처리 완료', attrs: (r) => ({ method: 'POST', path: pick(r, PATHS), status: 201, latency_ms: ms(r, 40, 160) }) },
  { service: 'api', level: 'warn', message: '응답이 느립니다 (p95 초과)', attrs: (r) => ({ method: 'GET', path: '/v1/search', status: 200, latency_ms: ms(r, 1200, 1800) }) },
  { service: 'api', level: 'warn', message: '요청 한도에 가까워졌습니다', attrs: (r) => ({ client: `key_${ms(r, 1000, 8999)}`, used: ms(r, 900, 90), limit: 1000 }) },
  { service: 'web', level: 'info', message: '페이지 렌더링 완료', attrs: (r) => ({ route: pick(r, ['/', '/dashboard', '/settings', '/billing']), ttfb_ms: ms(r, 60, 140) }) },
  { service: 'web', level: 'debug', message: '캐시 적중', attrs: (r) => ({ key: `page:${pick(r, ['home', 'pricing', 'docs'])}`, age_s: ms(r, 4, 300) }) },
  { service: 'worker', level: 'info', message: '이메일 발송 작업 완료', attrs: (r) => ({ job: 'send-digest', recipients: ms(r, 20, 400), duration_ms: ms(r, 300, 2200) }) },
  { service: 'worker', level: 'debug', message: '대기열 상태', attrs: (r) => ({ queue: 'default', pending: ms(r, 0, 40), workers: 8 }) },
  { service: 'worker', level: 'error', message: '썸네일 생성 실패: 지원하지 않는 형식', attrs: (r) => ({ job: 'thumbnail', file: `upload_${ms(r, 100, 900)}.heic`, attempt: ms(r, 1, 2) }) },
  { service: 'billing', level: 'info', message: '결제 승인', attrs: (r) => ({ pg: pick(r, ['toss', 'kcp']), amount: ms(r, 9, 90) * 1000, currency: 'KRW' }) },
  { service: 'billing', level: 'error', message: '결제 승인 실패: PG 응답 시간 초과', attrs: (r) => ({ pg: 'kcp', timeout_ms: 30000, order: `NW-${ms(r, 26_120_000, 900)}` }) },
  { service: 'auth', level: 'info', message: '로그인 성공', attrs: (r) => ({ method: pick(r, ['password', 'google', 'sso']), mfa: pick(r, ['totp', 'none']) }) },
  { service: 'auth', level: 'warn', message: '로그인 실패가 반복됩니다', attrs: (r) => ({ ip: `203.0.113.${ms(r, 2, 250)}`, attempts: ms(r, 5, 6) }) },
];

/** 레벨마다 나올 가능성(보통 때) — 오류는 드물다 */
const WEIGHT: Record<Level, number> = { info: 1, debug: 0.55, warn: 0.22, error: 0.06 };

function makeEntry(rand: () => number, at: number, incident: boolean, index: number): LogEntry {
  let template = pick(rand, TEMPLATES);
  // 장애 구간에는 결제 오류가 몰린다
  if (incident && rand() < 0.45) template = TEMPLATES.find((item) => item.message.startsWith('결제 승인 실패'))!;
  else while (rand() > WEIGHT[template.level]) template = pick(rand, TEMPLATES);
  return {
    id: `log-${index}-${at}`,
    at,
    level: template.level,
    service: template.service,
    message: template.message,
    traceId: Math.floor(rand() * 0xffffffff).toString(16).padStart(8, '0') + Math.floor(rand() * 0xffff).toString(16).padStart(4, '0'),
    attrs: { ...template.attrs(rand), region: pick(rand, ['ap-northeast-2', 'ap-northeast-2', 'ap-northeast-1']) },
  };
}

/** 지난 24시간 로그(최근 → 오래된 순). 38분 전쯤 결제 PG 장애 구간이 있다 */
export function createLogs(now: number): LogEntry[] {
  const rand = random(1205);
  const list: LogEntry[] = [];
  let at = now - 4_000;
  let index = 0;
  while (at > now - 24 * HOUR) {
    const ago = now - at;
    const incident = ago > 34 * MINUTE && ago < 42 * MINUTE;
    // 최근일수록 촘촘하다(최근 1시간은 몇 초 간격, 그 전은 몇 분 간격)
    const gap = incident ? 3_000 + rand() * 6_000 : ago < HOUR ? 8_000 + rand() * 22_000 : 60_000 + rand() * 240_000;
    list.push(makeEntry(rand, Math.round(at), incident, index));
    at -= gap;
    index += 1;
  }
  return list;
}

/** 실시간: 지금 막 들어온 로그 몇 개 */
export function freshLogs(now: number, seed: number): LogEntry[] {
  const rand = random(seed);
  const count = 1 + Math.floor(rand() * 3);
  return Array.from({ length: count }, (_, n) => makeEntry(rand, now - n * 400, false, seed * 10 + n));
}

/** 로그 시각: 24시간제 시:분:초.밀리초 */
export const logTime = (at: number) => {
  const date = new Date(at);
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
};
