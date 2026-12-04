/**
 * 대시보드 타입 03(분석 · 모바일 앱 리뉴얼) 샘플 데이터.
 *
 * 프로젝트 보드(칸반)와 같은 워크스페이스·같은 날(2026-12-04)을 쓴다. 쇼핑 앱 리뉴얼 프로젝트라
 * 퍼널·기능 이름이 장바구니·결제·검색이다. 값은 날짜·플랫폼·채널을 씨앗으로 한 난수라서
 * 같은 필터면 언제나 같은 숫자가 나온다(새로 고침해도 차트가 바뀌지 않는다).
 */
import type { IconName } from '@neowave/core';

export type Period = '7d' | '30d' | '90d' | '12m';
export type Platform = 'ios' | 'android' | 'web';
export type PlatformFilter = Platform | 'all';
export type Channel = 'search' | 'invite' | 'social' | 'ads';

/** 기준일(금). 칸반의 BOARD_TODAY와 같다 */
export const TODAY = new Date(2026, 11, 4);
export const UPDATED_AT = new Date(2026, 11, 4, 9, 41);

export const PERIODS: { value: Period; label: string; unit: string }[] = [
  { value: '7d', label: '7일', unit: '일별' },
  { value: '30d', label: '30일', unit: '일별' },
  { value: '90d', label: '90일', unit: '주별' },
  { value: '12m', label: '12개월', unit: '월별' },
];

export const PLATFORMS: { value: Platform; label: string; icon: IconName }[] = [
  { value: 'ios', label: 'iOS', icon: 'smartphone' },
  { value: 'android', label: 'Android', icon: 'tablet' },
  { value: 'web', label: '웹', icon: 'globe' },
];

/** 범주 순서 = 색 순서(코어 Chart 팔레트: accent, tone-2, tone-4, tone-3). 필터로 바뀌지 않는다 */
export const CHANNELS: { value: Channel; label: string }[] = [
  { value: 'search', label: '자연 검색' },
  { value: 'invite', label: '친구 초대' },
  { value: 'social', label: '소셜' },
  { value: 'ads', label: '광고' },
];

export const RELEASES = [
  { version: 'v2.3', date: new Date(2026, 10, 17) },
  { version: 'v2.4', date: new Date(2026, 11, 1) },
];

export const platformLabel = (value: Platform) => PLATFORMS.find((item) => item.value === value)!.label;
export const channelLabel = (value: Channel) => CHANNELS.find((item) => item.value === value)!.label;

/* ---- 씨앗 난수 --------------------------------------------------------------------------- */

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** key마다 정해진 값, -amount ~ amount */
function jitter(key: string, amount: number) {
  let t = hash(key) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const unit = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return (unit * 2 - 1) * amount;
}

/* ---- 날짜 -------------------------------------------------------------------------------- */

const DAY = 86_400_000;
const EPOCH = new Date(2025, 0, 1).getTime();
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const dayIndex = (date: Date) => Math.round((date.getTime() - EPOCH) / DAY);
const ymd = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
const md = (date: Date) => `${date.getMonth() + 1}/${date.getDate()}`;
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

export interface Bucket {
  /** 축 라벨(짧게) */
  label: string;
  /** 툴팁·표 라벨 */
  long: string;
  days: Date[];
}

/** 기간을 차트 구간으로 나눈다. back=1이면 바로 앞 기간(이전 기간 비교) */
export function bucketsOf(period: Period, back = 0): Bucket[] {
  if (period === '12m') {
    const year = TODAY.getFullYear() - back;
    return Array.from({ length: 12 }, (_, month) => {
      const days: Date[] = [];
      for (let day = new Date(year, month, 1); day.getMonth() === month; day = addDays(day, 1)) {
        if (back === 0 && day > TODAY) break;
        days.push(day);
      }
      return { label: `${month + 1}월`, long: `${year}년 ${month + 1}월`, days };
    });
  }
  if (period === '90d') {
    const end = addDays(TODAY, -91 * back);
    return Array.from({ length: 13 }, (_, week) => {
      const start = addDays(end, -7 * (12 - week) - 6);
      const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      return { label: md(start), long: `${md(start)} – ${md(days[6])}`, days };
    });
  }
  const length = period === '7d' ? 7 : 30;
  const end = addDays(TODAY, -length * back);
  return Array.from({ length }, (_, i) => {
    const day = addDays(end, i - length + 1);
    return { label: md(day), long: `${md(day)} (${WEEKDAY[day.getDay()]})`, days: [day] };
  });
}

/* ---- 비중 -------------------------------------------------------------------------------- */

const PLATFORM_SHARE: Record<Platform, number> = { ios: 0.47, android: 0.37, web: 0.16 };
const CHANNEL_SHARE: Record<Platform, Record<Channel, number>> = {
  ios: { search: 0.33, invite: 0.27, social: 0.25, ads: 0.15 },
  android: { search: 0.36, invite: 0.19, social: 0.24, ads: 0.21 },
  web: { search: 0.56, invite: 0.11, social: 0.2, ads: 0.13 },
};
const platformsOf = (filter: PlatformFilter): Platform[] => (filter === 'all' ? ['ios', 'android', 'web'] : [filter]);

/** 필터에 걸린 사용자 몫(전체 = 1) */
function shareOf(platform: PlatformFilter, channel: Channel | null) {
  return platformsOf(platform).reduce(
    (sum, p) => sum + PLATFORM_SHARE[p] * (channel ? CHANNEL_SHARE[p][channel] : 1),
    0,
  );
}

/** 필터에 걸린 사용자 기준 가중 평균 */
function weighted(platform: PlatformFilter, channel: Channel | null, value: (p: Platform) => number) {
  const list = platformsOf(platform);
  const weights = list.map((p) => PLATFORM_SHARE[p] * (channel ? CHANNEL_SHARE[p][channel] : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  return list.reduce((sum, p, i) => sum + value(p) * weights[i], 0) / total;
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const round = (value: number, digits = 0) => Math.round(value * 10 ** digits) / 10 ** digits;

/* ---- 일 단위 지표 ------------------------------------------------------------------------- */

const DOW_ACTIVE = [1.14, 0.93, 0.94, 0.95, 0.97, 1.03, 1.16]; // 일~토
/** 릴리스 직후 잠깐 오르고, 조금 높은 수준이 남는다 */
function releaseLift(date: Date) {
  return RELEASES.reduce((factor, release) => {
    const since = daysBetween(release.date, date);
    return since >= 0 ? factor * (1.02 + 0.06 * Math.exp(-since / 6)) : factor;
  }, 1);
}

function activeOn(date: Date, platform: PlatformFilter, channel: Channel | null) {
  const t = dayIndex(date);
  const growth = 30_000 + t * 26;
  const season = 1 + 0.04 * Math.sin((t / 365) * 2 * Math.PI - 1.3);
  const base = growth * season * DOW_ACTIVE[date.getDay()] * releaseLift(date);
  return base * shareOf(platform, channel) * (1 + jitter(`dau|${ymd(date)}|${platform}|${channel}`, 0.025));
}

function newOn(date: Date, platform: PlatformFilter, channel: Channel) {
  const t = dayIndex(date);
  const base = (820 + t * 0.95) * (date.getDay() === 0 || date.getDay() === 6 ? 1.18 : 0.94) * releaseLift(date);
  return base * shareOf(platform, channel) * (1 + jitter(`new|${ymd(date)}|${platform}|${channel}`, 0.08));
}

const CRASH_FREE: Record<Platform, number> = { ios: 99.72, android: 99.47, web: 99.81 };
function crashFreeOn(date: Date, platform: PlatformFilter, channel: Channel | null) {
  const since = daysBetween(RELEASES[1].date, date);
  const dip = since >= 0 && since < 2 ? 0.22 : 0;
  return weighted(platform, channel, (p) => CRASH_FREE[p]) - dip + jitter(`crash|${ymd(date)}|${platform}`, 0.04);
}

const SESSION_MIN: Record<Platform, number> = { ios: 6.7, android: 5.9, web: 4.2 };
function sessionOn(date: Date, platform: PlatformFilter, channel: Channel | null) {
  const t = dayIndex(date);
  const weekend = date.getDay() === 0 || date.getDay() === 6 ? 0.5 : 0;
  return weighted(platform, channel, (p) => SESSION_MIN[p]) + t * 0.0008 + weekend + jitter(`sess|${ymd(date)}|${platform}`, 0.25);
}

/** 단계별 전환율(앞 단계 대비) */
const STEP_RATE: Record<Platform, number[]> = {
  ios: [0.6, 0.2, 0.56, 0.8],
  android: [0.56, 0.18, 0.52, 0.75],
  web: [0.47, 0.16, 0.49, 0.71],
};
const CHANNEL_INTENT: Record<Channel, number> = { search: 1.06, invite: 1.12, social: 0.9, ads: 0.86 };
const SESSIONS_PER_USER = 1.7;

const P50: Record<Platform, number> = { ios: 300, android: 370, web: 250 };
const P95: Record<Platform, number> = { ios: 680, android: 750, web: 610 };
export const SLO_MS = 800;
function latencyOn(date: Date, platform: PlatformFilter) {
  const key = ymd(date);
  const since = daysBetween(RELEASES[1].date, date);
  // v2.4 배포 이틀(이미지 캐시 무효화)과 3월 검색 인프라 이전 기간에 느려졌다
  const releaseSpike = since >= 0 && since < 2 ? 210 : 0;
  const march = date.getFullYear() === 2026 && date.getMonth() === 2 && date.getDate() >= 9 && date.getDate() <= 26 ? 120 : 0;
  const p50 = weighted(platform, null, (p) => P50[p]) + releaseSpike * 0.35 + march * 0.4 + jitter(`p50|${key}|${platform}`, 18);
  const p95 = weighted(platform, null, (p) => P95[p]) + releaseSpike + march + jitter(`p95|${key}|${platform}`, 38);
  return { p50, p95 };
}

/* ---- 화면 단위 데이터 --------------------------------------------------------------------- */

export interface Kpi {
  key: 'active' | 'new' | 'conversion' | 'crash' | 'session';
  label: string;
  value: number;
  previous: number;
  /** 'pct' = 변화율(%), 'pp' = 퍼센트포인트 차, 'abs' = 단위 차 */
  deltaKind: 'pct' | 'pp' | 'abs';
  format: Intl.NumberFormatOptions;
  suffix?: string;
  spark: number[];
}

export interface FunnelStep {
  key: string;
  label: string;
  count: number;
}

export interface CohortRow {
  label: string;
  long: string;
  size: number;
  /** n주(월)차 리텐션 %, 아직 지나지 않은 칸은 null */
  values: (number | null)[];
}

export interface FeatureUse {
  key: string;
  label: string;
  value: number;
  previous: number;
}

export interface NpsRow {
  key: string;
  label: string;
  detractors: number;
  passives: number;
  promoters: number;
  responses: number;
}

export interface VersionSeries {
  key: string;
  label: string;
  values: number[];
}

export interface DashboardData {
  buckets: Bucket[];
  kpis: Kpi[];
  active: { current: number[]; previous: number[]; previousLabels: string[] };
  /** 채널 순서(CHANNELS)대로, 구간마다 신규 사용자 */
  channels: { channel: Channel; values: number[] }[];
  platforms: { platform: Platform; users: number }[];
  funnel: FunnelStep[];
  cohorts: { unit: '주' | '개월'; rows: CohortRow[] };
  activity: number[][];
  features: FeatureUse[];
  latency: { p50: number[]; p95: number[] };
  versions: VersionSeries[] | null;
  nps: NpsRow[];
}

const FEATURES: { key: string; label: string; base: number; web?: number }[] = [
  { key: 'home', label: '홈 피드', base: 91 },
  { key: 'search', label: '상품 검색', base: 68, web: 12 },
  { key: 'wish', label: '찜하기', base: 47, web: -14 },
  { key: 'cart', label: '장바구니', base: 43 },
  { key: 'orders', label: '주문 내역', base: 30 },
  { key: 'coupon', label: '쿠폰함', base: 26, web: -9 },
  { key: 'review', label: '리뷰 작성', base: 12 },
  { key: 'push', label: '알림 설정', base: 9, web: -8 },
  { key: 'gift', label: '선물하기', base: 7 },
  { key: 'chat', label: '1:1 문의', base: 5 },
];

const TENURES = [
  { key: 'new', label: '가입 30일 미만', shift: -9 },
  { key: 'mid', label: '1~6개월', shift: 2 },
  { key: 'loyal', label: '6개월 이상', shift: 7 },
];

/** v2.2 = 10/20, v2.3 = 11/17, v2.4 = 12/1. 대부분은 며칠 안에, 일부는 몇 주 뒤에 업데이트한다 */
const VERSIONS = [
  { key: 'v2.4', date: RELEASES[1].date },
  { key: 'v2.3', date: RELEASES[0].date },
  { key: 'v2.2', date: new Date(2026, 9, 20) },
];
function adoptedBy(date: Date, release: Date, platform: Platform) {
  const t = daysBetween(release, date) + 1;
  if (t <= 0) return 0;
  const tau = platform === 'ios' ? 4 : 6.5;
  return 0.86 * (1 - Math.exp(-t / tau)) + 0.14 * (1 - Math.exp(-t / (tau * 9)));
}

function kpiSeries(buckets: Bucket[], platform: PlatformFilter, channel: Channel | null) {
  const active = buckets.map((b) => mean(b.days.map((d) => activeOn(d, platform, channel))));
  const fresh = buckets.map((b) =>
    sum(b.days.map((d) => (channel ? newOn(d, platform, channel) : sum(CHANNELS.map((c) => newOn(d, platform, c.value)))))),
  );
  const crash = buckets.map((b) => mean(b.days.map((d) => crashFreeOn(d, platform, channel))));
  const session = buckets.map((b) => mean(b.days.map((d) => sessionOn(d, platform, channel))));
  return { active, fresh, crash, session };
}

function funnelOf(period: Period, back: number, platform: PlatformFilter, channel: Channel | null, sessions: number) {
  const rates = [0, 1, 2, 3].map((i) =>
    weighted(platform, channel, (p) => STEP_RATE[p][i]) *
    (i === 1 && channel ? CHANNEL_INTENT[channel] : 1) *
    (1 + jitter(`funnel|${period}|${back}|${platform}|${channel}|${i}`, 0.03)),
  );
  const labels = ['앱 실행', '상품 조회', '장바구니 담기', '결제 시작', '결제 완료'];
  const keys = ['open', 'view', 'cart', 'checkout', 'paid'];
  let count = sessions;
  return labels.map((label, i) => {
    if (i > 0) count *= rates[i - 1];
    return { key: keys[i], label, count: Math.round(count) };
  });
}

function cohortsOf(period: Period, platform: PlatformFilter, channel: Channel | null) {
  const monthly = period === '12m';
  const adjust =
    weighted(platform, channel, (p) => (p === 'ios' ? 2 : p === 'android' ? -1 : -6)) +
    (channel === 'invite' ? 4 : channel === 'ads' ? -5 : 0);
  const rows: CohortRow[] = [];
  for (let i = 0; i < 8; i += 1) {
    const start = monthly
      ? new Date(TODAY.getFullYear(), TODAY.getMonth() - 7 + i, 1)
      : addDays(TODAY, -((TODAY.getDay() + 6) % 7) - 7 * (7 - i)); // 그 주 월요일
    const end = monthly ? new Date(start.getFullYear(), start.getMonth() + 1, 0) : addDays(start, 6);
    const days: Date[] = [];
    for (let day = start; day <= end && day <= TODAY; day = addDays(day, 1)) days.push(day);
    const size = Math.round(
      sum(days.map((d) => (channel ? newOn(d, platform, channel) : sum(CHANNELS.map((c) => newOn(d, platform, c.value)))))),
    );
    const bonus = start >= RELEASES[1].date ? 3 : start >= RELEASES[0].date ? 2 : 0;
    const values = Array.from({ length: 8 }, (_, n) => {
      const reached = monthly
        ? new Date(start.getFullYear(), start.getMonth() + n, 1) <= TODAY
        : addDays(start, 7 * n) <= TODAY;
      if (!reached) return null;
      if (n === 0) return 100;
      const curve = monthly ? 100 * (0.36 * Math.exp(-n / 1.6) + 0.14) : 100 * (0.4 * Math.exp(-n / 2.1) + 0.19);
      return round(Math.min(99, Math.max(2, curve + adjust + bonus + jitter(`cohort|${period}|${platform}|${channel}|${i}|${n}`, 1.4))), 1);
    });
    rows.push({
      label: monthly ? `${start.getMonth() + 1}월` : md(start),
      long: monthly ? `${start.getFullYear()}년 ${start.getMonth() + 1}월 가입` : `${md(start)} 주 가입`,
      size,
      values,
    });
  }
  return { unit: monthly ? ('개월' as const) : ('주' as const), rows };
}

/** 요일(월~일) × 시(0~23) 시간당 평균 세션 */
function activityOf(period: Period, platform: PlatformFilter, channel: Channel | null, sessionsPerDay: number) {
  const g = (x: number, mu: number, sigma: number) => Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2));
  return Array.from({ length: 7 }, (_, row) => {
    const weekend = row >= 5;
    const sunday = row === 6;
    const curve = Array.from({ length: 24 }, (_, h) => {
      const shape =
        0.05 +
        0.3 * g(h, 8.3, 1.1) * (weekend ? 0.4 : 1) +
        0.42 * g(h, 12.4, 1.2) +
        (weekend ? 0.55 * g(h, 15.5, 2.6) : 0.18 * g(h, 15, 2)) +
        (sunday ? 1.12 : 0.96) * g(h, 21.2, 1.9) +
        0.12 * g(h, 0.5, 1.2);
      return shape * (1 + jitter(`act|${period}|${platform}|${channel}|${row}|${h}`, 0.07));
    });
    const total = sum(curve);
    return curve.map((value) => Math.round((value / total) * sessionsPerDay * (weekend ? 1.12 : 0.97)));
  });
}

function featuresOf(period: Period, back: number, platform: PlatformFilter, channel: Channel | null, searchBoost: number) {
  return FEATURES.map((feature) => {
    const web = feature.web ?? 0;
    const base = weighted(platform, channel, (p) => feature.base + (p === 'web' ? web : p === 'ios' ? 1.5 : -1));
    const boost = feature.key === 'search' ? searchBoost : 0;
    return round(Math.min(99, Math.max(1, base + boost + jitter(`feat|${period}|${back}|${platform}|${channel}|${feature.key}`, 1.6))), 1);
  });
}

function npsOf(period: Period, platform: PlatformFilter, channel: Channel | null, responses: number): NpsRow[] {
  const lift =
    weighted(platform, channel, (p) => (p === 'ios' ? 3 : p === 'android' ? -1 : -6)) +
    (channel === 'invite' ? 5 : channel === 'ads' ? -4 : 0);
  const rows = TENURES.map((tenure, i) => {
    const promoters = round(45 + tenure.shift + lift + jitter(`nps|${period}|${platform}|${channel}|${tenure.key}|p`, 2), 0);
    const detractors = round(Math.max(4, 21 - tenure.shift * 0.9 - lift * 0.6 + jitter(`nps|${period}|${platform}|${channel}|${tenure.key}|d`, 2)), 0);
    return {
      key: tenure.key,
      label: tenure.label,
      promoters,
      detractors,
      passives: 100 - promoters - detractors,
      responses: Math.round(responses * [0.27, 0.38, 0.35][i]),
    };
  });
  const all = (key: 'promoters' | 'detractors') =>
    Math.round(sum(rows.map((row) => row[key] * row.responses)) / sum(rows.map((row) => row.responses)));
  const promoters = all('promoters');
  const detractors = all('detractors');
  return [
    { key: 'all', label: '전체', promoters, detractors, passives: 100 - promoters - detractors, responses: sum(rows.map((row) => row.responses)) },
    ...rows,
  ];
}

function versionsOf(buckets: Bucket[], platform: PlatformFilter, channel: Channel | null): VersionSeries[] | null {
  const apps = platformsOf(platform).filter((p) => p !== 'web');
  if (!apps.length) return null;
  const weights = apps.map((p) => PLATFORM_SHARE[p] * (channel ? CHANNEL_SHARE[p][channel] : 1));
  const total = sum(weights);
  const adoption = (date: Date, release: Date) => sum(apps.map((p, i) => adoptedBy(date, release, p) * weights[i])) / total;
  const shares = buckets.map((bucket) => {
    const at = (release: Date) => mean(bucket.days.map((d) => adoption(d, release)));
    const a24 = at(VERSIONS[0].date);
    const a23 = at(VERSIONS[1].date);
    const a22 = at(VERSIONS[2].date);
    return [a24, a23 - a24, a22 - a23, 1 - a22].map((value) => round(Math.max(0, value) * 100, 1));
  });
  // 반올림 오차는 'v2.1 이하'(그보다 오래된 버전 전부)에 몰아 100%를 맞춘다
  for (const row of shares) row[3] = round(100 - row[0] - row[1] - row[2], 1);
  const labels = ['v2.4', 'v2.3', 'v2.2', 'v2.1 이하'];
  return labels.map((label, i) => ({ key: label, label, values: shares.map((row) => row[i]) }));
}

export function buildDashboard(period: Period, platform: PlatformFilter, channel: Channel | null): DashboardData {
  const buckets = bucketsOf(period);
  const before = bucketsOf(period, 1);
  const now = kpiSeries(buckets, platform, channel);
  const then = kpiSeries(before, platform, channel);
  const allDays = buckets.flatMap((b) => b.days);
  const beforeDays = before.flatMap((b) => b.days);
  const avgActive = mean(allDays.map((d) => activeOn(d, platform, channel)));
  const avgActiveBefore = mean(beforeDays.map((d) => activeOn(d, platform, channel)));
  const sessions = avgActive * allDays.length * SESSIONS_PER_USER;
  const funnel = funnelOf(period, 0, platform, channel, sessions);
  const funnelBefore = funnelOf(period, 1, platform, channel, avgActiveBefore * beforeDays.length * SESSIONS_PER_USER);
  const conversion = (steps: FunnelStep[]) => (steps[steps.length - 1].count / steps[0].count) * 100;
  const searchBoost = (days: Date[]) => (days.some((d) => d >= RELEASES[1].date) ? 5 : days.some((d) => d >= RELEASES[0].date) ? 2 : 0);
  const featureNow = featuresOf(period, 0, platform, channel, searchBoost(allDays));
  const featureBefore = featuresOf(period, 1, platform, channel, searchBoost(beforeDays));
  const latency = buckets.map((b) => b.days.map((d) => latencyOn(d, platform)));

  const kpis: Kpi[] = [
    {
      key: 'active',
      label: '활성 사용자 (일 평균)',
      value: Math.round(avgActive),
      previous: Math.round(avgActiveBefore),
      deltaKind: 'pct',
      format: { maximumFractionDigits: 0 },
      spark: now.active,
    },
    {
      key: 'new',
      label: '신규 사용자',
      value: Math.round(sum(now.fresh)),
      previous: Math.round(sum(then.fresh)),
      deltaKind: 'pct',
      format: { maximumFractionDigits: 0 },
      spark: now.fresh,
    },
    {
      key: 'conversion',
      label: '결제 전환율',
      value: round(conversion(funnel), 2),
      previous: round(conversion(funnelBefore), 2),
      deltaKind: 'pp',
      format: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      suffix: '%',
      spark: buckets.map((_, i) => conversion(funnel) * (1 + jitter(`conv-spark|${period}|${platform}|${channel}|${i}`, 0.06))),
    },
    {
      key: 'crash',
      label: '크래시 없는 세션',
      value: round(mean(now.crash), 2),
      previous: round(mean(then.crash), 2),
      deltaKind: 'pp',
      format: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      suffix: '%',
      spark: now.crash,
    },
    {
      key: 'session',
      label: '평균 세션 시간',
      value: round(mean(now.session), 1),
      previous: round(mean(then.session), 1),
      deltaKind: 'abs',
      format: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
      suffix: '분',
      spark: now.session,
    },
  ];

  return {
    buckets,
    kpis,
    active: {
      current: now.active.map((v) => Math.round(v)),
      previous: then.active.map((v) => Math.round(v)),
      previousLabels: before.map((b) => b.long),
    },
    channels: CHANNELS.map(({ value }) => ({
      channel: value,
      values: buckets.map((b) => Math.round(sum(b.days.map((d) => newOn(d, platform, value))))),
    })),
    platforms: PLATFORMS.map(({ value }) => ({
      platform: value,
      users: Math.round(mean(allDays.map((d) => activeOn(d, value, channel)))),
    })),
    funnel,
    cohorts: cohortsOf(period, platform, channel),
    activity: activityOf(period, platform, channel, (avgActive * SESSIONS_PER_USER) / 1),
    features: FEATURES.map((feature, i) => ({ key: feature.key, label: feature.label, value: featureNow[i], previous: featureBefore[i] }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8),
    latency: {
      p50: latency.map((days) => Math.round(mean(days.map((d) => d.p50)))),
      p95: latency.map((days) => Math.round(mean(days.map((d) => d.p95)))),
    },
    versions: versionsOf(buckets, platform, channel),
    nps: npsOf(period, platform, channel, Math.round(allDays.length * 38 * shareOf(platform, channel))),
  };
}

/* ---- 팀 전달(스프린트 14 · 4분기) — 필터와 무관 -------------------------------------------- */

/** 스프린트 14(12/1~12/12) 근무일. 칸반의 카드 16장(완료 4장)과 맞춘다 */
export const SPRINT = {
  name: '스프린트 14',
  days: ['12/1', '12/2', '12/3', '12/4', '12/5', '12/8', '12/9', '12/10', '12/11', '12/12'],
  /** 하루가 끝났을 때 남은 카드. 아직 오지 않은 날은 null */
  remaining: [14, 13, 14, 12, null, null, null, null, null, null] as (number | null)[],
  start: 14,
  /** 범위 변경: 12/3에 결제 버그 2건이 들어왔다 */
  scope: [{ index: 2, delta: 2, label: '범위 +2' }],
  todayIndex: 3,
};

/** 최근 90일 완료 카드의 사이클 타임(일). 1일 단위 구간, 마지막은 10일 이상 */
export const CYCLE = (() => {
  const values: number[] = [];
  for (let i = 0; i < 68; i += 1) {
    // 로그 정규 분포 비슷하게: 중앙값 2.6일 근처, 오른쪽으로 긴 꼬리
    const u = (jitter(`cycle|${i}|a`, 1) + 1) / 2;
    const v = (jitter(`cycle|${i}|b`, 1) + 1) / 2;
    const z = Math.sqrt(-2 * Math.log(Math.max(1e-6, u))) * Math.cos(2 * Math.PI * v);
    values.push(round(Math.max(0.2, Math.exp(Math.log(2.6) + 0.62 * z)), 1));
  }
  values.sort((a, b) => a - b);
  const median = values.length % 2 ? values[(values.length - 1) / 2] : (values[values.length / 2 - 1] + values[values.length / 2]) / 2;
  const bins = Array.from({ length: 11 }, (_, i) => ({
    label: i < 10 ? `${i}–${i + 1}일` : '10일 이상',
    short: i < 10 ? String(i) : '10+',
    from: i,
    to: i < 10 ? i + 1 : Infinity,
    count: values.filter((value) => value >= i && (i === 10 || value < i + 1)).length,
  }));
  const within3 = values.filter((value) => value < 3).length;
  return { total: values.length, median: round(median, 1), bins, within3 };
})();

export interface Goal {
  key: string;
  label: string;
  current: number;
  target: number;
  unit: string;
  /** 낮을수록 좋은 목표(남은 이슈 수 등) */
  lowerIsBetter?: boolean;
  start?: number;
  digits?: number;
}

/** 4분기 목표(10/1~12/31). 진행률 = 시작값에서 목표까지 온 정도. 분기 경과보다 10%p 넘게 낮으면 뒤처짐 */
export const GOALS: Goal[] = [
  { key: 'conversion', label: '결제 전환율 4.6% 달성', current: 4.31, target: 4.6, start: 3.7, unit: '%', digits: 2 },
  { key: 'crash', label: '크래시 없는 세션 99.7%', current: 99.62, target: 99.7, start: 99.4, unit: '%', digits: 2 },
  { key: 'rating', label: '앱 평점 4.6', current: 4.5, target: 4.6, start: 4.3, unit: '점', digits: 1 },
  { key: 'retention', label: '1주차 리텐션 45%', current: 43.8, target: 45, start: 41, unit: '%', digits: 1 },
  { key: 'slo', label: 'p95 SLO 지킨 날 95%', current: 88, target: 95, start: 80, unit: '%' },
  { key: 'a11y', label: '접근성 이슈 0건', current: 11, target: 0, start: 24, unit: '건', lowerIsBetter: true },
];
/** 분기 경과율: 10/1~12/31 중 12/4까지 */
export const QUARTER_ELAPSED = round(((daysBetween(new Date(2026, 9, 1), TODAY) + 1) / 92) * 100, 0);

export const goalProgress = (goal: Goal) => {
  const start = goal.start ?? 0;
  const span = goal.target - start;
  return Math.max(0, Math.min(100, ((goal.current - start) / span) * 100));
};

/* ---- 내보내기 ---------------------------------------------------------------------------- */

export function toCsv(data: DashboardData, compare: boolean) {
  const head = ['구간', '활성 사용자(일 평균)', ...(compare ? ['이전 기간 활성 사용자'] : []), ...CHANNELS.map((c) => `신규 · ${c.label}`), 'p50(ms)', 'p95(ms)'];
  const rows = data.buckets.map((bucket, i) => [
    bucket.long,
    data.active.current[i],
    ...(compare ? [data.active.previous[i]] : []),
    ...data.channels.map((c) => c.values[i]),
    data.latency.p50[i],
    data.latency.p95[i],
  ]);
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [head, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
}
