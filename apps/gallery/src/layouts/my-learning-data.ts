/**
 * 내 학습(NW-L-MY-LEARNING) 데이터 — owner: 54
 *
 *   강의마다: 들은 수업 · 수강 신청일 · 마지막 학습 · 수료일 · 내 평점 · 숨김 · 환불 요청
 *   나: 주간 목표(분) · 날마다 공부한 시간(오늘부터 거꾸로) · 최근 노트 · 질문
 *
 * 수강 목록은 강의 사이트 공용 useCourseStore(enrolled)가 갖는다 — 상세 페이지에서 수강 신청한 강의는
 * 기록이 없으니 진도 0, 신청일은 처음 본 때로 나타난다. 예제가 열려 있는 동안만 유지된다.
 */
import { useSyncExternalStore } from 'react';
import { courseCurriculum, findCourse, isFree, type CatalogCourse, type CourseLecture, type CourseUnit } from './course-catalog-data';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const now = Date.now();

export const LEARNER = { name: '김서준', short: '서준' };

export interface LearningRecord {
  /** 들은 수업 id */
  done: string[];
  enrolledAt: number;
  /** 마지막으로 공부한 때 — 없으면 아직 시작 전 */
  lastAt?: number;
  /** 모든 수업을 들은 때 */
  completedAt?: number;
  rating?: number;
  review?: string;
  hidden?: boolean;
  refund?: { at: number; reason: string };
}

export interface LearningNote {
  id: string;
  courseId: string;
  lectureId: string;
  text: string;
  at: number;
}

export interface LearningQuestion {
  id: string;
  courseId: string;
  lectureId: string;
  title: string;
  answers: number;
  at: number;
}

export interface LearningState {
  records: Record<string, LearningRecord>;
  /** 주간 목표(분) */
  goal: number;
  /** 날마다 공부한 시간(분) — [0]이 오늘, [1]이 어제 … */
  days: number[];
  notes: LearningNote[];
  questions: LearningQuestion[];
}

/* ---- 처음 값 --------------------------------------------------------------- */

const lecturesOf = (course: CatalogCourse) => courseCurriculum(course).flatMap((unit) => unit.lectures);

/** 앞에서부터 `count`개 수업을 들은 기록 */
function seed(id: string, count: number | 'all', rest: Omit<LearningRecord, 'done'>): [string, LearningRecord] {
  const lectures = lecturesOf(findCourse(id)!);
  const done = lectures.slice(0, count === 'all' ? lectures.length : count).map((lecture) => lecture.id);
  return [id, { done, ...rest }];
}

let state: LearningState = {
  records: Object.fromEntries([
    seed('react-19', 9, { enrolledAt: now - 26 * DAY, lastAt: now - 2 * HOUR }),
    seed('brand-film', 11, { enrolledAt: now - 20 * DAY, lastAt: now - 27 * HOUR }),
    seed('ts-patterns', 1, { enrolledAt: now - 3 * DAY, lastAt: now - 3 * DAY + 2 * HOUR }),
    seed('figma-auto', 0, { enrolledAt: now - 12 * DAY }),
    seed('sql-first', 'all', { enrolledAt: now - 41 * DAY, lastAt: now - 9 * DAY, completedAt: now - 9 * DAY, rating: 5, review: '윈도 함수가 처음으로 이해됐어요.' }),
    seed('ux-writing', 'all', { enrolledAt: now - 30 * DAY, lastAt: now - 23 * DAY, completedAt: now - 23 * DAY }),
  ]),
  goal: 240,
  // 오늘부터 7일 연속 — 8일 전에 하루 쉬었다
  days: [25, 40, 15, 30, 20, 35, 10, 0, 45, 30, 0, 20, 25, 50, 0, 15, 30, 0, 20, 10, 35],
  notes: [
    { id: 'note-1', courseId: 'react-19', lectureId: 'react-19-2-2', text: 'setState는 바로 바뀌지 않는다 — 다음 렌더에서 새 값을 읽는다.', at: now - 2 * HOUR - 12 * MINUTE },
    { id: 'note-2', courseId: 'brand-film', lectureId: 'brand-film-2-1', text: '역광이면 얼굴에 반사판, 노출은 얼굴에 맞추기.', at: now - 27 * HOUR },
    { id: 'note-3', courseId: 'ts-patterns', lectureId: 'ts-patterns-1-1', text: 'unknown으로 받고 좁혀서 쓰기. any는 마지막 수단.', at: now - 3 * DAY + HOUR },
  ],
  questions: [
    { id: 'question-1', courseId: 'brand-film', lectureId: 'brand-film-2-2', title: '실내에서 찍으면 형광등 깜빡임이 같이 찍혀요', answers: 0, at: now - 5 * HOUR },
    { id: 'question-2', courseId: 'react-19', lectureId: 'react-19-3-1', title: '이펙트 안에서 불러올 때 응답 순서가 꼬이면 어떻게 막나요?', answers: 2, at: now - 30 * HOUR },
  ],
};

/* ---- 구독 ------------------------------------------------------------------ */

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
function commit(next: LearningState) {
  state = next;
  listeners.forEach((listener) => listener());
}
const getState = () => state;

export function useLearning(): LearningState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** 상세 페이지에서 방금 신청한 강의 — 처음 본 때를 신청일로 */
const firstSeen = new Map<string, number>();

export function recordOf(current: LearningState, courseId: string): LearningRecord {
  const record = current.records[courseId];
  if (record) return record;
  if (!firstSeen.has(courseId)) firstSeen.set(courseId, Date.now());
  return { done: [], enrolledAt: firstSeen.get(courseId)! };
}

function patch(courseId: string, change: Partial<LearningRecord>) {
  commit({ ...state, records: { ...state.records, [courseId]: { ...recordOf(state, courseId), ...change } } });
}

/* ---- 바꾸기 ---------------------------------------------------------------- */

export const setGoal = (minutes: number) => commit({ ...state, goal: minutes });
export const setHidden = (courseId: string, hidden: boolean) => patch(courseId, { hidden });
export const rateCourse = (courseId: string, rating: number, review: string) => patch(courseId, { rating, review: review.trim() || undefined });
export const requestRefund = (courseId: string, reason: string) => patch(courseId, { refund: { at: Date.now(), reason } });
export const cancelRefund = (courseId: string) => patch(courseId, { refund: undefined });
/** 이어서 학습하기를 누른 때 — 마지막 학습을 지금으로 */
export const touchCourse = (courseId: string) => patch(courseId, { lastAt: Date.now() });
/** 수강 취소 — 진도·노트·질문을 지운다 */
export function forgetCourse(courseId: string) {
  const records = { ...state.records };
  delete records[courseId];
  firstSeen.delete(courseId);
  commit({
    ...state,
    records,
    notes: state.notes.filter((note) => note.courseId !== courseId),
    questions: state.questions.filter((question) => question.courseId !== courseId),
  });
}

/* ---- 읽기 ------------------------------------------------------------------ */

export interface CourseProgress {
  units: CourseUnit[];
  total: number;
  done: number;
  /** 0~100 정수 */
  percent: number;
  completed: boolean;
  /** 다음에 들을 수업(다 들었으면 null) */
  next: { unit: CourseUnit; lecture: CourseLecture; index: number } | null;
  /** 남은 수업 시간(초) */
  secondsLeft: number;
}

const curriculumCache = new Map<string, CourseUnit[]>();

export function courseProgress(course: CatalogCourse, record: LearningRecord): CourseProgress {
  let units = curriculumCache.get(course.id);
  if (!units) {
    units = courseCurriculum(course);
    curriculumCache.set(course.id, units);
  }
  const done = new Set(record.done);
  const lectures = units.flatMap((unit) => unit.lectures.map((lecture) => ({ unit, lecture })));
  const index = lectures.findIndex(({ lecture }) => !done.has(lecture.id));
  const count = lectures.filter(({ lecture }) => done.has(lecture.id)).length;
  return {
    units,
    total: lectures.length,
    done: count,
    percent: lectures.length ? Math.floor((count / lectures.length) * 100) : 0,
    completed: lectures.length > 0 && count === lectures.length,
    next: index < 0 ? null : { ...lectures[index], index },
    secondsLeft: lectures.filter(({ lecture }) => !done.has(lecture.id)).reduce((sum, { lecture }) => sum + lecture.seconds, 0),
  };
}

export function lectureTitle(courseId: string, lectureId: string): string {
  const course = findCourse(courseId);
  if (!course) return '';
  return lecturesOf(course).find((lecture) => lecture.id === lectureId)?.title ?? '';
}

/* ---- 환불 ------------------------------------------------------------------ */

export const REFUND_DAYS = 7;
export const REFUND_PROGRESS = 10;

export type RefundCheck = { ok: true; amount: number } | { ok: false; reason: string };

/** 데모 규칙: 유료 강의, 신청 7일 이내, 진도 10% 미만이면 전액 환불 */
export function refundCheck(course: CatalogCourse, record: LearningRecord, progress: CourseProgress, at: number = Date.now()): RefundCheck {
  if (isFree(course)) return { ok: false, reason: '무료 강의는 환불할 금액이 없어요. 수강 취소를 이용해 주세요.' };
  const days = Math.floor((at - record.enrolledAt) / DAY);
  if (days >= REFUND_DAYS) return { ok: false, reason: `수강 신청 후 ${REFUND_DAYS}일이 지나 환불할 수 없어요. (신청 후 ${days}일)` };
  if (progress.percent >= REFUND_PROGRESS) return { ok: false, reason: `진도가 ${REFUND_PROGRESS}%를 넘어 환불할 수 없어요. (지금 ${progress.percent}%)` };
  return { ok: true, amount: course.price };
}

/* ---- 이번 주 --------------------------------------------------------------- */

const WEEKDAY = ['월', '화', '수', '목', '금', '토', '일'];

export interface WeekDay {
  label: string;
  minutes: number;
  today: boolean;
  /** 아직 오지 않은 날 */
  ahead: boolean;
}

export interface WeekSummary {
  /** 이번 주(월요일부터 오늘까지) 공부한 분 */
  minutes: number;
  /** 지난주 같은 요일까지 공부한 분 — 이번 주와 같은 날 수끼리 견준다 */
  lastWeek: number;
  days: WeekDay[];
  /** 연속으로 공부한 날 — 오늘 아직 안 했으면 어제까지 */
  streak: number;
  /** 지금까지 가장 길게 이어 간 날 수 */
  best: number;
  studiedToday: boolean;
}

export function weekSummary(days: number[], at: number = Date.now()): WeekSummary {
  const todayIndex = (new Date(at).getDay() + 6) % 7; // 월요일 0
  const week = WEEKDAY.map((label, index) => {
    const back = todayIndex - index;
    return { label, minutes: back >= 0 ? (days[back] ?? 0) : 0, today: back === 0, ahead: back < 0 };
  });
  const minutes = days.slice(0, todayIndex + 1).reduce((sum, value) => sum + value, 0);
  const lastWeek = days.slice(7, 7 + todayIndex + 1).reduce((sum, value) => sum + value, 0);
  const studiedToday = (days[0] ?? 0) > 0;
  let streak = 0;
  for (let index = studiedToday ? 0 : 1; index < days.length && days[index] > 0; index += 1) streak += 1;
  let best = 0;
  let run = 0;
  for (const value of days) {
    run = value > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { minutes, lastWeek, days: week, streak, best, studiedToday };
}

