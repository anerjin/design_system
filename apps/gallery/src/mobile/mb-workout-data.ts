import type { IconName } from '@neowave/core';

/** NW-MB-WORKOUT 데모 데이터 — 루틴 · 동작 · 오늘 활동 · 이번 주 기록 */

export type WorkoutLevel = '초급' | '중급';

export interface WorkoutExercise {
  id: string;
  name: string;
  /** 시간으로 하는 동작(초) — 없으면 횟수로 하는 동작 */
  seconds?: number;
  sets?: number;
  reps?: number;
  /** 한 줄 요령 */
  cue: string;
}

export interface WorkoutRoutine {
  id: string;
  title: string;
  icon: IconName;
  /** 분류색 번호(--nw-cat-N) — 루틴마다 고정 */
  cat: 1 | 2 | 3 | 4 | 5 | 6;
  minutes: number;
  kcal: number;
  level: WorkoutLevel;
  description: string;
  exercises: WorkoutExercise[];
}

export const WORKOUT_REST_SECONDS = 20;

export const WORKOUT_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'stretch',
    title: '아침 스트레칭',
    icon: 'sunrise',
    cat: 3,
    minutes: 8,
    kcal: 35,
    level: '초급',
    description: '굳은 목 · 어깨 · 허리를 천천히 풀어 줍니다. 아침에 일어나서 바로 해 보세요.',
    exercises: [
      { id: 's1', name: '목 돌리기', seconds: 30, cue: '어깨를 내리고 천천히 원을 그려요.' },
      { id: 's2', name: '고양이 자세', seconds: 45, cue: '숨을 내쉬며 등을 둥글게 말아요.' },
      { id: 's3', name: '햄스트링 스트레칭', seconds: 45, cue: '무릎을 펴고 상체를 앞으로 숙여요.' },
      { id: 's4', name: '어깨 스트레칭', seconds: 30, cue: '팔을 가슴 앞으로 당겨 10초씩 번갈아요.' },
    ],
  },
  {
    id: 'upper',
    title: '상체 근력',
    icon: 'dumbbell',
    cat: 1,
    minutes: 22,
    kcal: 160,
    level: '중급',
    description: '가슴 · 등 · 어깨를 고르게 씁니다. 세트 사이에는 짧게 쉬어요.',
    exercises: [
      { id: 'u1', name: '푸시업', sets: 3, reps: 12, cue: '몸통을 일자로 유지하고 가슴이 바닥에 닿을 듯 내려가요.' },
      { id: 'u2', name: '덤벨 로우', sets: 3, reps: 10, cue: '팔꿈치를 몸 쪽으로 붙여 뒤로 당겨요.' },
      { id: 'u3', name: '플랭크', seconds: 45, cue: '엉덩이가 처지지 않게 배에 힘을 줘요.' },
      { id: 'u4', name: '숄더 프레스', sets: 3, reps: 10, cue: '허리를 젖히지 말고 머리 위로 곧게 밀어요.' },
    ],
  },
  {
    id: 'interval',
    title: '인터벌 러닝',
    icon: 'footprints',
    cat: 2,
    minutes: 16,
    kcal: 190,
    level: '중급',
    description: '빠르게 달리기와 걷기를 번갈아 심박을 올립니다. 실내 제자리 달리기도 괜찮아요.',
    exercises: [
      { id: 'i1', name: '가볍게 걷기', seconds: 60, cue: '팔을 크게 흔들며 몸을 데워요.' },
      { id: 'i2', name: '빠르게 달리기', seconds: 40, cue: '숨이 찰 만큼, 말하기 힘들 정도로.' },
      { id: 'i3', name: '걸으며 회복', seconds: 40, cue: '코로 들이마시고 입으로 내쉬어요.' },
      { id: 'i4', name: '빠르게 달리기', seconds: 40, cue: '마지막 한 번 — 끝까지 속도를 유지해요.' },
      { id: 'i5', name: '정리 걷기', seconds: 60, cue: '천천히 걸으며 숨을 고릅니다.' },
    ],
  },
];

/** 세션의 한 걸음 — 동작(세트 하나)이나 쉬는 시간 */
export type WorkoutStep =
  | { kind: 'move'; exercise: WorkoutExercise; set: number; sets: number; seconds?: number }
  | { kind: 'rest'; seconds: number; next: WorkoutExercise };

/** 루틴을 걸음으로 펼친다 — 세트마다 한 걸음, 세트 사이와 동작 사이에 쉬는 시간 */
export function workoutSteps(routine: WorkoutRoutine): WorkoutStep[] {
  const steps: WorkoutStep[] = [];
  routine.exercises.forEach((exercise, index) => {
    const sets = exercise.sets ?? 1;
    for (let set = 1; set <= sets; set += 1) {
      steps.push({ kind: 'move', exercise, set, sets, seconds: exercise.seconds });
      const next = set < sets ? exercise : routine.exercises[index + 1];
      if (next) steps.push({ kind: 'rest', seconds: WORKOUT_REST_SECONDS, next });
    }
  });
  return steps;
}

export const exerciseDetail = (exercise: WorkoutExercise) =>
  exercise.seconds ? `${exercise.seconds}초` : `${exercise.sets}세트 × ${exercise.reps}회`;

/** 오늘 활동(운동 전) */
export const WORKOUT_TODAY = { kcal: 280, kcalGoal: 500, minutes: 12, minutesGoal: 30, steps: 6240, stepsGoal: 10000 };

/** 이번 주 운동한 시간(분) — 월요일부터. 오늘 칸은 화면이 채운다 */
export const WORKOUT_WEEK = [32, 0, 45, 20, 28, 0, 0];
export const WORKOUT_DAYS = ['월', '화', '수', '목', '금', '토', '일'];
