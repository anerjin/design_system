import { DEMO_HALL, allSeats, soldSeats } from '../modules/seat-hall';

/*
 * 공연 예매(NW-L-EVENT-SEATS) 데모 데이터 — 지어낸 뮤지컬 ‘등대지기의 밤’, 지어낸 배우.
 * 공연 기간은 오늘부터 8주(데모가 낡지 않게). 월요일은 쉬고, 화~금 19:30, 토 · 일 14:00 · 18:30.
 * 회차마다 팔린 좌석은 seat-hall의 soldSeats(회차 id) — 주말은 더 팔렸고(토요일 저녁은 매진 임박), 둘째 토요일 저녁은 매진.
 */

export const EVENT_SEATS_ID = 'NW-L-EVENT-SEATS';
/** 좌석을 고르고 결제하기까지 잡아 두는 시간(분) */
export const HOLD_MINUTES = 7;
/** 공연 시작 몇 분 전까지 파는가 */
const SALE_CLOSE_MINUTES = 60;

export const SHOW = {
  title: '등대지기의 밤',
  kind: '뮤지컬',
  tagline: '불이 꺼지지 않는 섬, 마지막 등대지기와 길 잃은 소녀의 하룻밤',
  age: '8세 이상',
  runtime: '150분 (쉬는 시간 20분)',
  venue: DEMO_HALL.name,
  address: '서울시 중구 네오웨이브로 27',
  notice: '공연 30분 전부터 입장할 수 있고, 시작한 뒤에는 쉬는 시간에만 들어갈 수 있어요.',
} as const;

export interface CastPair {
  keeper: string;
  girl: string;
}
const CASTS: CastPair[] = [
  { keeper: '서하람', girl: '민이솔' },
  { keeper: '윤재오', girl: '강다빈' },
];

export interface Performance {
  id: string;
  at: number;
  cast: CastPair;
  /** 처음부터 더 팔린 정도(soldSeats의 fill) */
  fill: number;
  soldOut: boolean;
}

/* ---- 날짜 ------------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, '0');
export const startOfDay = (at: Date | number) => {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  return day;
};
export const addDays = (day: Date, n: number) => {
  const next = new Date(day);
  next.setDate(next.getDate() + n);
  return next;
};
export const isoDay = (day: Date) => `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
/** "12월 12일 (토)" */
export const dayText = (day: Date | number) => {
  const d = new Date(day);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
};
/** "2026.12.06" */
const dotDay = (day: Date) => `${day.getFullYear()}.${pad(day.getMonth() + 1)}.${pad(day.getDate())}`;

export const SEASON_START = startOfDay(Date.now());
export const SEASON_END = addDays(SEASON_START, 55);
export const SEASON_TEXT = `${dotDay(SEASON_START)} – ${dotDay(SEASON_END)}`;

/* ---- 회차 ------------------------------------------------------------------------ */

const TIMES: Record<number, [number, number][]> = {
  0: [
    [14, 0],
    [18, 30],
  ],
  1: [],
  2: [[19, 30]],
  3: [[19, 30]],
  4: [[19, 30]],
  5: [[19, 30]],
  6: [
    [14, 0],
    [18, 30],
  ],
};

const castOf = (id: string) => CASTS[[...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % CASTS.length];
/** 둘째 토요일 저녁 — 매진 회차 하나 */
const SOLD_OUT_DAY = (() => {
  let day = SEASON_START;
  let saturdays = 0;
  while (saturdays < 2) {
    day = addDays(day, 1);
    if (day.getDay() === 6) saturdays += 1;
  }
  return isoDay(day);
})();

export function performancesOn(day: Date): Performance[] {
  const start = startOfDay(day);
  if (start < SEASON_START || start > SEASON_END) return [];
  const weekday = start.getDay();
  return TIMES[weekday].map(([hour, minute]) => {
    const at = new Date(start);
    at.setHours(hour, minute);
    const id = `${isoDay(start)}-${pad(hour)}${pad(minute)}`;
    const weekend = weekday === 0 || weekday === 6;
    return {
      id,
      at: at.getTime(),
      cast: castOf(id),
      fill: weekday === 6 && hour > 15 ? 0.55 : weekend ? (hour > 15 ? 0.3 : 0.2) : weekday === 5 ? 0.1 : 0,
      soldOut: isoDay(start) === SOLD_OUT_DAY && hour > 15,
    };
  });
}

export const performanceById = (id: string) => performancesOn(new Date(`${id.slice(0, 10)}T00:00:00`)).find((perf) => perf.id === id);

export const TOTAL_SEATS = allSeats(DEMO_HALL).length;

const soldCache = new Map<string, ReadonlySet<string>>();
/** 회차에 처음부터 팔려 있는 좌석 */
export function soldFor(perf: Performance): ReadonlySet<string> {
  let sold = soldCache.get(perf.id);
  if (!sold) {
    sold = perf.soldOut ? new Set(allSeats(DEMO_HALL).map((seat) => seat.id)) : soldSeats(DEMO_HALL, perf.id, perf.fill);
    soldCache.set(perf.id, sold);
  }
  return sold;
}

export type PerformanceState = 'open' | 'few' | 'soldout' | 'closed';

/** 남은 좌석과 상태 — 판매 마감(시작 1시간 전) · 매진 · 매진 임박(20% 미만) */
export function performanceState(perf: Performance, left: number, now = Date.now()): PerformanceState {
  if (perf.at - now < SALE_CLOSE_MINUTES * 60000) return 'closed';
  if (left <= 0) return 'soldout';
  if (left < TOTAL_SEATS * 0.2) return 'few';
  return 'open';
}

export const STATE_LABEL: Record<PerformanceState, string> = {
  open: '예매 가능',
  few: '매진 임박',
  soldout: '매진',
  closed: '판매 마감',
};

export interface Booking {
  id: string;
  perf: Performance;
  seats: string[];
  total: number;
  at: number;
}
