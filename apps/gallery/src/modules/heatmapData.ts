/* 활동 히트맵(HeatmapModule) 데모 데이터 — 해마다 같은 값이 나오는 가짜 활동 */

export type ActivityKind = 'commit' | 'review' | 'docs';

export const ACTIVITY_KINDS: { key: ActivityKind | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'commit', label: '커밋' },
  { key: 'review', label: '리뷰' },
  { key: 'docs', label: '문서' },
];

export const KIND_LABEL: Record<ActivityKind, string> = { commit: '커밋', review: '리뷰', docs: '문서' };

export interface ActivityDay {
  date: string;
  commit: number;
  review: number;
  docs: number;
}

/** 가입한 날 — 이전 날은 기록이 없다 */
export const JOINED = '2024-08-19';

const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 한 해의 활동 — `until`(오늘)까지만. 평일에 많고, 여름휴가 주에는 비고, 분기 말에 몰린다 */
export function activityYear(year: number, until: Date): ActivityDay[] {
  let state = year * 7919;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const days: ActivityDay[] = [];
  const last = keyOf(until);
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = new Date(year, d.getMonth(), d.getDate() + 1)) {
    const key = keyOf(d);
    if (key > last) break;
    const r1 = random();
    const r2 = random();
    const r3 = random();
    if (key < JOINED) continue;
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const vacation = d.getMonth() === 7 && d.getDate() >= 4 && d.getDate() <= 10;
    const crunch = [2, 5, 8, 11].includes(d.getMonth()) && d.getDate() >= 20 ? 1.6 : 1;
    if (vacation || r1 < (weekend ? 0.72 : 0.16)) continue;
    const scale = (weekend ? 0.35 : 1) * crunch;
    days.push({
      date: key,
      commit: Math.round(r2 * 7 * scale),
      review: Math.round(r3 * 4 * scale),
      docs: r1 > 0.85 ? Math.round(r2 * 3) : 0,
    });
  }
  return days;
}

export const total = (day: ActivityDay, kind: ActivityKind | 'all') =>
  kind === 'all' ? day.commit + day.review + day.docs : day[kind];

/** 연속으로 활동한 날 — 가장 긴 것과, 오늘(또는 어제)에서 끝나는 지금 것 */
export function streaks(dates: readonly string[], today: Date) {
  const set = new Set(dates);
  const sorted = [...set].sort();
  let longest = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const key of sorted) {
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    run = prev && date.getTime() - prev.getTime() < 36 * 3600_000 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = date;
  }
  let current = 0;
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(keyOf(cursor))) cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  while (set.has(keyOf(cursor))) {
    current += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return { longest, current };
}
