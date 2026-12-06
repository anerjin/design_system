import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  AppBar,
  Badge,
  BottomSheet,
  Button,
  Chart,
  EmptyState,
  Icon,
  List,
  Progress,
  RadialProgress,
  Stat,
  type ListItem,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { duration } from '../shared/time';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';
import {
  WORKOUT_DAYS,
  WORKOUT_ROUTINES,
  WORKOUT_TODAY,
  WORKOUT_WEEK,
  exerciseDetail,
  workoutSteps,
  type WorkoutRoutine,
} from './mb-workout-data';
import './mb-workout.css';

/**
 * NW-MB-WORKOUT — 운동. 오늘(활동 링 셋 · 이번 주 운동 시간 막대 · 루틴 목록) → 루틴 상세(동작 목록, 아래 "운동 시작")
 * → 운동 중(전체 진행 막대, 큰 링: 시간 동작은 남은 시간, 횟수 동작은 세트, 세트 사이 쉬는 시간은 저절로 넘어감,
 * 일시정지 · 이전 · 다음, 뒤로 가면 끝낼지 묻는다) → 마침(시간 · kcal · 동작 수). 마친 운동은 오늘 링과 막대에 더해진다.
 */
type Page = { kind: 'root' } | { kind: 'detail'; routine: WorkoutRoutine } | { kind: 'session'; routine: WorkoutRoutine } | { kind: 'done'; routine: WorkoutRoutine; result: Result };
interface Result {
  seconds: number;
  kcal: number;
  moves: number;
}

const DAY = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
/** 월요일 0 … 일요일 6 */
const todayIndex = () => (new Date().getDay() + 6) % 7;

export function WorkoutScreen() {
  const stack = useMobileStack<Page>({ kind: 'root' });
  const [done, setDone] = useState<Record<string, Result>>({});
  const page = stack.top;

  const extra = Object.values(done).reduce((sum, result) => ({ kcal: sum.kcal + result.kcal, minutes: sum.minutes + Math.round(result.seconds / 60) }), { kcal: 0, minutes: 0 });

  if (page.kind === 'session') {
    return (
      <WorkoutSession
        key={page.routine.id}
        routine={page.routine}
        onQuit={stack.pop}
        onFinish={(result) => {
          setDone((map) => ({ ...map, [page.routine.id]: result }));
          stack.replace({ kind: 'done', routine: page.routine, result });
        }}
      />
    );
  }

  if (page.kind === 'done') {
    const { routine, result } = page;
    return (
      <MobileApp className="mb-workout" appBar={<AppBar title="운동 완료" align="center" />}>
        <MobilePage stack={stack}>
          <MobileBody>
            <MobileSection emphasis>
              <EmptyState
                color="success"
                icon={<Icon name="trophy" size={28} />}
                title="오늘 운동을 마쳤어요"
                description={`${routine.title} · 수고하셨어요!`}
              />
            </MobileSection>
            <MobileSection title="기록" box="flush">
              <Stat
                className="mb-workout-result"
                direction="horizontal"
                shadow={false}
                bare
                countUp
                items={[
                  { id: 'time', title: '운동 시간', value: duration(result.seconds) },
                  { id: 'kcal', title: '소모', value: `${result.kcal}kcal` },
                  { id: 'moves', title: '동작', value: `${result.moves}개` },
                ]}
              />
            </MobileSection>
            <Button color="primary" size="lg" block onClick={() => stack.reset({ kind: 'root' })}>
              확인
            </Button>
          </MobileBody>
        </MobilePage>
      </MobileApp>
    );
  }

  if (page.kind === 'detail') {
    const { routine } = page;
    return (
      <MobileApp
        className="mb-workout"
        appBar={<AppBar title={routine.title} onBack={stack.pop} />}
        bottomBar={
          <Button color="primary" size="lg" block leftIcon={<Icon name="play" size={18} />} onClick={() => stack.push({ kind: 'session', routine })}>
            {done[routine.id] ? '한 번 더 하기' : '운동 시작'}
          </Button>
        }
      >
        <MobilePage stack={stack}>
          <MobileBody>
          <MobileSection>
          <div className="mb-workout-hero" style={{ '--mb-workout-tone': `var(--nw-cat-${routine.cat})` } as CSSProperties}>
            <span className="mb-workout-hero-icon" aria-hidden="true">
              <Icon name={routine.icon} size={32} />
            </span>
            <div className="mb-workout-hero-meta">
              <Badge variant="soft">{routine.level}</Badge>
              <span>
                <Icon name="timer" size={14} /> {routine.minutes}분
              </span>
              <span>
                <Icon name="flame" size={14} /> {routine.kcal}kcal
              </span>
            </div>
            <p className="mb-workout-description">{routine.description}</p>
          </div>
          </MobileSection>
          <MobileSection title={`동작 ${routine.exercises.length}개`} description="세트 사이에는 20초씩 쉬어요" box="flush">
          <List
            variant="plain"
            items={routine.exercises.map((exercise, index) => ({
              id: exercise.id,
              leading: <span className="mb-workout-index">{index + 1}</span>,
              content: (
                <span className="mb-workout-exercise">
                  <strong>{exercise.name}</strong>
                  <span>{exercise.cue}</span>
                </span>
              ),
              trailing: <span className="mb-workout-detail-value">{exerciseDetail(exercise)}</span>,
            }))}
          />
          </MobileSection>
          </MobileBody>
        </MobilePage>
      </MobileApp>
    );
  }

  const today = todayIndex();
  const week = WORKOUT_WEEK.map((minutes, index) => (index === today ? WORKOUT_TODAY.minutes + extra.minutes : index > today ? 0 : minutes));
  const kcal = WORKOUT_TODAY.kcal + extra.kcal;
  const minutes = WORKOUT_TODAY.minutes + extra.minutes;
  const rings = [
    { id: 'kcal', label: '활동', value: kcal, goal: WORKOUT_TODAY.kcalGoal, unit: 'kcal', cat: 1, icon: 'flame' as const },
    { id: 'minutes', label: '운동', value: minutes, goal: WORKOUT_TODAY.minutesGoal, unit: '분', cat: 2, icon: 'timer' as const },
    { id: 'steps', label: '걸음', value: WORKOUT_TODAY.steps, goal: WORKOUT_TODAY.stepsGoal, unit: '보', cat: 3, icon: 'footprints' as const },
  ];

  const routineItems: ListItem[] = WORKOUT_ROUTINES.map((routine) => ({
    id: routine.id,
    leading: (
      <span className="mb-workout-routine-icon" style={{ '--mb-workout-tone': `var(--nw-cat-${routine.cat})` } as CSSProperties} aria-hidden="true">
        <Icon name={routine.icon} size={20} />
      </span>
    ),
    content: (
      <span className="mb-workout-exercise">
        <strong>{routine.title}</strong>
        <span>
          {routine.minutes}분 · {routine.kcal}kcal · {routine.level}
        </span>
      </span>
    ),
    trailing: done[routine.id] ? (
      <Badge size="sm" variant="soft" color="success">
        오늘 완료
      </Badge>
    ) : undefined,
    chevron: true,
    onClick: () => stack.push({ kind: 'detail', routine }),
  }));

  return (
    <MobileApp className="mb-workout" appBar={<AppBar title="운동" subtitle={DAY.format(new Date())} large />}>
      <MobilePage stack={stack}>
        <MobileBody>
          <MobileSection emphasis title="오늘 활동" description={`목표까지 ${Math.max(0, WORKOUT_TODAY.kcalGoal - kcal)}kcal`}>
            <ul className="mb-workout-rings">
              {rings.map((ring) => (
                <li key={ring.id} className="mb-workout-ring">
                  <RadialProgress
                    className="mb-workout-ring-chart"
                    value={Math.min(100, Math.round((ring.value / ring.goal) * 100))}
                    fill={`var(--nw-cat-${ring.cat})`}
                    size="5.25rem"
                    thickness="0.5rem"
                    aria-label={`${ring.label} ${ring.value.toLocaleString('ko-KR')}${ring.unit}, 목표 ${ring.goal.toLocaleString('ko-KR')}${ring.unit}`}
                  >
                    <Icon name={ring.icon} size={22} />
                  </RadialProgress>
                  <span className="mb-workout-ring-value">
                    {ring.value.toLocaleString('ko-KR')}
                    <small>/{ring.goal.toLocaleString('ko-KR')}</small>
                  </span>
                  <span className="mb-workout-ring-label">
                    {ring.label} {ring.unit}
                  </span>
                </li>
              ))}
            </ul>
          </MobileSection>

          <MobileSection title="이번 주 운동" description={`모두 ${week.reduce((sum, value) => sum + value, 0)}분 · 하루 목표 ${WORKOUT_TODAY.minutesGoal}분`}>
            <Chart
              type="bar"
              labels={WORKOUT_DAYS}
              datasets={[{ label: '운동 시간(분)', data: week }]}
              height={150}
              showLegend={false}
              title="이번 주 요일별 운동 시간(분)"
              hideTitle
            />
          </MobileSection>

          <MobileSection title="루틴" description="눌러서 동작을 보고 시작해요" box="flush">
            <List variant="plain" items={routineItems} />
          </MobileSection>
        </MobileBody>
      </MobilePage>
    </MobileApp>
  );
}

/* ---- 운동 중 ----------------------------------------------------------- */

function WorkoutSession({ routine, onQuit, onFinish }: { routine: WorkoutRoutine; onQuit: () => void; onFinish: (result: Result) => void }) {
  const steps = useMemo(() => workoutSteps(routine), [routine]);
  const [at, setAt] = useState(0);
  const [remaining, setRemaining] = useState(steps[0]?.seconds ?? 0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [quitting, setQuitting] = useState(false);
  const [message, announce] = useAnnouncer();
  const step = steps[at];
  const timed = step.kind === 'rest' || step.seconds !== undefined;
  const total = step.kind === 'rest' ? step.seconds : (step.seconds ?? 0);
  const running = !paused && !quitting;

  const go = (index: number) => {
    if (index >= steps.length) {
      onFinish({ seconds: elapsed, kcal: routine.kcal, moves: routine.exercises.length });
      return;
    }
    const next = steps[Math.max(0, index)];
    setAt(Math.max(0, index));
    setRemaining(next.seconds ?? 0);
    announce(
      next.kind === 'rest'
        ? `휴식 ${next.seconds}초. 다음은 ${next.next.name}`
        : `${next.exercise.name}${next.sets > 1 ? ` ${next.set}세트` : ''} — ${next.seconds ? `${next.seconds}초` : `${next.exercise.reps}회`}`,
    );
  };

  // 1초 시계 — 전체 시간은 늘 흐르고, 시간 걸음은 남은 시간이 준다
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setElapsed((value) => value + 1);
      if (timed) setRemaining((value) => value - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, timed]);

  useEffect(() => {
    if (timed && remaining <= 0) go(at + 1);
  }, [remaining]);

  const moveIndex = steps.slice(0, at + 1).filter((entry) => entry.kind === 'move').length;
  const moveCount = steps.filter((entry) => entry.kind === 'move').length;

  return (
    <MobileApp
      className="mb-workout mb-workout-session"
      appBar={
        <AppBar
          title={routine.title}
          subtitle={`경과 ${duration(elapsed)}`}
          onBack={() => setQuitting(true)}
          backLabel="운동 끝내기"
          align="center"
        />
      }
    >
      <div className="mb-workout-live" data-rest={step.kind === 'rest' || undefined}>
        <Progress value={moveIndex} max={moveCount} size="sm" aria-label={`진행 ${moveIndex} / ${moveCount}`} />

        <div key={at} className="mb-workout-stage">
          <RadialProgress
            className="mb-workout-dial"
            value={timed ? (remaining / Math.max(1, total)) * 100 : step.kind === 'move' ? (step.set / step.sets) * 100 : 0}
            fill={step.kind === 'rest' ? 'var(--nw-ink-subtle)' : `var(--nw-cat-${routine.cat})`}
            size="15rem"
            thickness="0.75rem"
            aria-hidden="true"
          >
            <span className="mb-workout-dial-text">
              {timed ? (
                <strong>{duration(Math.max(0, remaining))}</strong>
              ) : (
                <strong>{step.kind === 'move' ? `${step.exercise.reps}회` : ''}</strong>
              )}
              <span>{step.kind === 'rest' ? '휴식' : step.sets > 1 ? `${step.set} / ${step.sets}세트` : timed ? '남음' : ''}</span>
            </span>
          </RadialProgress>

          {step.kind === 'rest' ? (
            <div className="mb-workout-now">
              <h2>잠깐 쉬어요</h2>
              <p>
                다음 · <strong>{step.next.name}</strong> {exerciseDetail(step.next)}
              </p>
            </div>
          ) : (
            <div className="mb-workout-now">
              <h2>{step.exercise.name}</h2>
              <p>{step.exercise.cue}</p>
            </div>
          )}
        </div>

        <div className="mb-workout-controls">
          <Button variant="ghost" shape="circle" size="lg" aria-label="이전" disabled={at === 0} onClick={() => go(at - 1)}>
            <Icon name="skip-back" size={22} />
          </Button>
          {timed ? (
            <Button color="primary" shape="circle" size="xl" className="mb-workout-main" aria-label={paused ? '계속' : '일시정지'} onClick={() => setPaused((value) => !value)}>
              <Icon name={paused ? 'play' : 'pause'} size={28} />
            </Button>
          ) : (
            <Button color="primary" shape="circle" size="xl" className="mb-workout-main" aria-label="세트 완료" onClick={() => go(at + 1)}>
              <Icon name="check" size={30} />
            </Button>
          )}
          <Button variant="ghost" shape="circle" size="lg" aria-label={step.kind === 'rest' ? '휴식 건너뛰기' : '다음'} onClick={() => go(at + 1)}>
            <Icon name="skip-forward" size={22} />
          </Button>
        </div>
        {paused && <p className="mb-workout-paused">일시정지됨</p>}
      </div>

      <BottomSheet
        open={quitting}
        onClose={() => setQuitting(false)}
        title="운동을 끝낼까요?"
        footer={
          <div className="mb-workout-sheet-actions">
            <Button color="error" size="lg" block onClick={onQuit}>
              끝내기
            </Button>
            <Button variant="surface" size="lg" block onClick={() => setQuitting(false)}>
              계속하기
            </Button>
          </div>
        }
      >
        <p className="mb-workout-sheet-text">지금까지 한 운동은 기록되지 않아요.</p>
      </BottomSheet>
      <LiveRegion message={message} />
    </MobileApp>
  );
}
