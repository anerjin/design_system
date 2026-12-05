/* 캘린더(NW-L-CALENDAR) — 날짜 · 일정 · 반복 · 옮기기. React 없이(calendar-app-model.test.mjs). owner: 54 */

export type CalendarSourceId = 'mine' | 'work' | 'family' | 'holiday';
export type CalendarTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

export interface CalendarSource {
  id: CalendarSourceId;
  name: string;
  tone: CalendarTone;
}

export const SOURCES: CalendarSource[] = [
  { id: 'mine', name: '내 일정', tone: 'neutral' },
  { id: 'work', name: '업무', tone: 'info' },
  { id: 'family', name: '가족', tone: 'success' },
  { id: 'holiday', name: '공휴일', tone: 'error' },
];

export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface CalEvent {
  id: string;
  title: string;
  source: CalendarSourceId;
  /** 첫 날(반복이면 첫 번째) — yyyy-mm-dd */
  date: string;
  allDay: boolean;
  /** 하루 종일 일정이 걸치는 날 수(1 이상). 시간 일정은 1 */
  days: number;
  /** 자정부터 분 — 하루 종일이면 무시 */
  start: number;
  end: number;
  repeat: Repeat;
  /** 반복 마지막 날(포함) — 없으면 끝없이 */
  until: string | null;
  /** 반복 중 뺀 날(이 일정만 지움 · 이 일정만 옮김) */
  skip: string[];
  place: string;
  note: string;
}

/** 화면에 그리는 한 번 — 반복 일정은 날마다 하나씩 */
export interface Occurrence {
  /** `${id}@${date}` */
  key: string;
  event: CalEvent;
  /** 이 조각이 놓이는 날 */
  date: string;
  /** 이 반복이 시작한 날(여러 날 일정이면 첫날) */
  origin: string;
  /** 여러 날 일정에서 첫날 · 마지막 날인가 */
  first: boolean;
  last: boolean;
}

export const MINUTES = 24 * 60;
export const SNAP = 15;

/* ---- 날짜 ------------------------------------------------------------------------- */

const pad = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const addDays = (key: string, n: number) => {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
/** b − a (날 수) */
export const dayDiff = (a: string, b: string) => Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000);
export const weekday = (key: string) => parseKey(key).getDay();

/** 그 주의 일요일 */
export const weekStartOf = (key: string) => addDays(key, -weekday(key));

/** 달력 한 장 — 그 달 1일이 든 주의 일요일부터 6주(42칸) */
export function monthGrid(key: string): string[] {
  const first = key.slice(0, 8) + '01';
  const start = weekStartOf(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** 보기마다 보이는 날들 */
export function rangeOf(view: CalendarView, anchor: string): string[] {
  if (view === 'month') return monthGrid(anchor);
  if (view === 'week') return Array.from({ length: 7 }, (_, i) => addDays(weekStartOf(anchor), i));
  return [anchor];
}

export type CalendarView = 'month' | 'week' | 'day';

/** 이전/다음 기간 */
export function shiftAnchor(view: CalendarView, anchor: string, dir: -1 | 1): string {
  if (view === 'day') return addDays(anchor, dir);
  if (view === 'week') return addDays(anchor, 7 * dir);
  const d = parseKey(anchor);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + dir);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return dateKey(d);
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
export const weekdayName = (key: string) => WEEKDAYS[weekday(key)];
export const WEEKDAY_NAMES = WEEKDAYS;

export function monthLabel(key: string) {
  const d = parseKey(key);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
}
/** 12월 5일 (토) */
export function dayLabel(key: string) {
  const d = parseKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${weekdayName(key)})`;
}
/** 12월 5일 토요일 — 읽어 주기용 */
export function dayLong(key: string) {
  const d = parseKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${weekdayName(key)}요일`;
}

/** 머리 제목 — 2026년 12월 / 2026년 11월 30일 – 12월 6일 / 2026년 12월 5일 (토) */
export function periodTitle(view: CalendarView, anchor: string): string {
  if (view === 'month') return monthLabel(anchor);
  const d = parseKey(anchor);
  if (view === 'day') return `${d.getFullYear()}년 ${dayLabel(anchor)}`;
  const days = rangeOf('week', anchor);
  const a = parseKey(days[0]);
  const b = parseKey(days[6]);
  const head = `${a.getFullYear()}년 ${a.getMonth() + 1}월 ${a.getDate()}일`;
  const tail = a.getMonth() === b.getMonth() ? `${b.getDate()}일` : `${b.getMonth() + 1}월 ${b.getDate()}일`;
  return `${head} – ${tail}`;
}

/* ---- 시각 ------------------------------------------------------------------------- */

export const snap = (minutes: number, step = SNAP) => Math.round(minutes / step) * step;
export const clampMinutes = (minutes: number) => Math.max(0, Math.min(MINUTES, minutes));

/** 오전 9:30 */
export function timeLabel(minutes: number): string {
  const m = ((minutes % MINUTES) + MINUTES) % MINUTES;
  const h = Math.floor(m / 60);
  const half = h < 12 ? '오전' : '오후';
  const hour = h % 12 === 0 ? 12 : h % 12;
  const min = m % 60;
  return minutes === MINUTES ? '자정' : `${half} ${hour}${min ? `:${pad(min)}` : ':00'}`;
}
/** 시간 눈금 — 오전 9시 */
export function hourLabel(hour: number): string {
  if (hour === 0) return '오전 12시';
  if (hour === 12) return '오후 12시';
  return hour < 12 ? `오전 ${hour}시` : `오후 ${hour - 12}시`;
}
/** <input type="time"> 값 */
export const toTimeValue = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
export function fromTimeValue(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** 오전 10:00 – 11:00 · 하루 종일 · 12월 24일 – 26일 */
export function spanLabel(event: Pick<CalEvent, 'allDay' | 'days' | 'start' | 'end'>, origin?: string): string {
  if (event.allDay) {
    if (event.days <= 1 || !origin) return '하루 종일';
    const last = addDays(origin, event.days - 1);
    return `${dayLabel(origin)} – ${dayLabel(last)}`;
  }
  const a = timeLabel(event.start);
  const b = timeLabel(event.end);
  // 같은 오전/오후면 뒤쪽은 시각만
  return a.slice(0, 2) === b.slice(0, 2) ? `${a} – ${b.slice(3)}` : `${a} – ${b}`;
}

/* ---- 반복 ------------------------------------------------------------------------- */

export function repeatOptions(date: string): { value: Repeat; label: string }[] {
  const d = parseKey(date);
  return [
    { value: 'none', label: '반복 안 함' },
    { value: 'daily', label: '매일' },
    { value: 'weekdays', label: '평일마다(월–금)' },
    { value: 'weekly', label: `매주 ${weekdayName(date)}요일` },
    { value: 'monthly', label: `매월 ${d.getDate()}일` },
  ];
}

export function repeatLabel(event: CalEvent): string {
  if (event.repeat === 'none') return '';
  const base = repeatOptions(event.date).find((o) => o.value === event.repeat)?.label ?? '';
  if (!event.until) return base;
  const u = parseKey(event.until);
  return `${base} · ${u.getMonth() + 1}월 ${u.getDate()}일까지`;
}

/** 이 날 반복 하나가 시작하는가(여러 날 일정이면 첫날) */
export function startsOn(event: CalEvent, date: string): boolean {
  if (date < event.date) return false;
  if (event.until && date > event.until) return false;
  if (event.skip.includes(date)) return false;
  switch (event.repeat) {
    case 'none':
      return date === event.date;
    case 'daily':
      return true;
    case 'weekdays': {
      const w = weekday(date);
      return w > 0 && w < 6;
    }
    case 'weekly':
      return weekday(date) === weekday(event.date);
    case 'monthly':
      return parseKey(date).getDate() === parseKey(event.date).getDate();
  }
}

/** 보이는 날마다 그날의 일정 조각 — 하루 종일 먼저, 그다음 시작 순 */
export function occurrencesIn(
  events: readonly CalEvent[],
  days: readonly string[],
  visible: ReadonlySet<CalendarSourceId>,
): Map<string, Occurrence[]> {
  const byDay = new Map<string, Occurrence[]>(days.map((day) => [day, []]));
  for (const event of events) {
    if (!visible.has(event.source)) continue;
    const span = event.allDay ? Math.max(1, event.days) : 1;
    for (const day of days) {
      for (let back = 0; back < span; back++) {
        const origin = addDays(day, -back);
        if (!startsOn(event, origin)) continue;
        byDay.get(day)!.push({ key: `${event.id}@${origin}`, event, date: day, origin, first: back === 0, last: back === span - 1 });
        break;
      }
    }
  }
  for (const list of byDay.values()) {
    list.sort(
      (a, b) =>
        Number(b.event.allDay) - Number(a.event.allDay) ||
        (a.event.allDay ? b.event.days - a.event.days : a.event.start - b.event.start) ||
        a.event.title.localeCompare(b.event.title, 'ko'),
    );
  }
  return byDay;
}

/* ---- 바꾸기 ----------------------------------------------------------------------- */

export interface Placement {
  /** 반복 하나가 놓일 날 */
  date: string;
  start: number;
  end: number;
}

/**
 * 반복 일정 한 번(origin)을 옮기거나 늘린다.
 * - `scope: 'one'` — 시리즈에서 그날을 빼고(skip) 그날만 따로 떼어 낸 새 일정을 돌려준다.
 * - `scope: 'all'` — 시리즈 전체를 같은 날 수 · 시각만큼 민다(시각은 그대로 덮어쓴다).
 * 반복이 없으면 scope와 상관없이 그 일정만 바뀐다.
 */
export function applyPlacement(
  event: CalEvent,
  origin: string,
  to: Placement,
  scope: 'one' | 'all',
  newId: () => string,
): { update: CalEvent; add?: CalEvent } {
  const times = event.allDay ? {} : { start: to.start, end: to.end };
  if (event.repeat === 'none') return { update: { ...event, ...times, date: to.date } };
  if (scope === 'all') {
    const shift = dayDiff(origin, to.date);
    return {
      update: {
        ...event,
        ...times,
        date: addDays(event.date, shift),
        until: event.until ? addDays(event.until, shift) : null,
        skip: event.skip.map((day) => addDays(day, shift)),
      },
    };
  }
  return {
    update: { ...event, skip: [...event.skip, origin] },
    add: { ...event, ...times, id: newId(), date: to.date, repeat: 'none', until: null, skip: [] },
  };
}

/** 반복 한 번만 지우기 — 시리즈에 skip, 반복이 없으면 null(통째로 지운다) */
export function skipOne(event: CalEvent, origin: string): CalEvent | null {
  return event.repeat === 'none' ? null : { ...event, skip: [...event.skip, origin] };
}

/* ---- 예시 데이터 ------------------------------------------------------------------ */

export function seedEvents(today: string): CalEvent[] {
  const week = weekStartOf(today);
  const at = (offset: number) => addDays(week, offset);
  const hm = (h: number, m = 0) => h * 60 + m;
  const base = {
    allDay: false,
    days: 1,
    start: 9 * 60,
    end: 10 * 60,
    repeat: 'none' as Repeat,
    until: null,
    skip: [],
    place: '',
    note: '',
  };
  const year = parseKey(today).getFullYear();
  const rows: Omit<CalEvent, 'id'>[] = [
    {
      ...base,
      title: '아침 스탠드업',
      source: 'work',
      date: addDays(week, -14),
      start: hm(9, 30),
      end: hm(9, 45),
      repeat: 'weekdays',
      place: '온라인',
    },
    {
      ...base,
      title: '주간 기획 회의',
      source: 'work',
      date: addDays(week, -13),
      start: hm(10),
      end: hm(11),
      repeat: 'weekly',
      place: '3층 회의실',
    },
    {
      ...base,
      title: '디자인 리뷰',
      source: 'work',
      date: at(2),
      start: hm(14),
      end: hm(15, 30),
      place: '디자인 랩',
      note: '다크 모드 대비 점검 결과 공유',
    },
    { ...base, title: '고객 인터뷰', source: 'work', date: at(2), start: hm(15), end: hm(16) },
    { ...base, title: '1:1 면담', source: 'work', date: at(2), start: hm(15), end: hm(15, 30) },
    { ...base, title: '점심 — 지수', source: 'mine', date: at(3), start: hm(12), end: hm(13), place: '역 앞 국숫집' },
    { ...base, title: '치과 검진', source: 'mine', date: at(4), start: hm(17, 30), end: hm(18, 30) },
    { ...base, title: '릴리스 마감', source: 'work', date: at(5), allDay: true },
    { ...base, title: '요가', source: 'mine', date: addDays(week, -1), start: hm(19), end: hm(20), repeat: 'weekly' },
    { ...base, title: '가족 저녁', source: 'family', date: at(6), start: hm(18), end: hm(20), place: '본가' },
    { ...base, title: '관리비 내는 날', source: 'mine', date: `${today.slice(0, 8)}25`, allDay: true, repeat: 'monthly' },
    { ...base, title: '제주 워크숍', source: 'work', date: at(10), allDay: true, days: 3, place: '제주' },
    { ...base, title: '엄마 생신', source: 'family', date: at(12), allDay: true },
    { ...base, title: '분기 회고', source: 'work', date: at(-5), start: hm(16), end: hm(17, 30) },
    { ...base, title: '성탄절', source: 'holiday', date: `${year}-12-25`, allDay: true },
    { ...base, title: '신정', source: 'holiday', date: `${year + 1}-01-01`, allDay: true },
    { ...base, title: '광복절', source: 'holiday', date: `${year}-08-15`, allDay: true },
  ];
  return rows.map((row, index) => ({ ...row, id: `seed-${index}` }));
}
