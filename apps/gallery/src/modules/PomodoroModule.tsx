import './pomodoro.css';
import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Join,
  Modal,
  NumberInput,
  Progress,
  RadialProgress,
  SettingRow,
  SlidingNumber,
  Toggle,
  type BadgeCategory,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { notify } from '../shared/toast';
import { clock, durationText } from '../shared/time';

export type PomodoroPhase = 'focus' | 'short' | 'long';

export interface PomodoroSettings {
  /** 집중(분) */
  focus: number;
  /** 짧은 휴식(분) */
  short: number;
  /** 긴 휴식(분) */
  long: number;
  /** 집중 몇 번마다 긴 휴식 */
  longEvery: number;
  /** 한 단계가 끝나면 다음 단계를 바로 시작 */
  autoStart: boolean;
}

export interface PomodoroSession {
  id: string;
  /** 시작·끝 시각(ms) */
  start: number;
  end: number;
  task: string;
}

export interface PomodoroModuleProps {
  /** 처음 설정 (기본: 25 · 5 · 15분, 4번마다 긴 휴식) */
  initialSettings?: Partial<PomodoroSettings>;
  /** 오늘 마친 집중 (기본: 오전 데모 2회). []이면 빈 상태부터 */
  initialSessions?: PomodoroSession[];
  /** 집중 하나를 마쳤을 때 */
  onSessionComplete?: (session: PomodoroSession) => void;
}

const DEFAULTS: PomodoroSettings = { focus: 25, short: 5, long: 15, longEvery: 4, autoStart: false };

/**
 * 단계는 상태가 아니라 종류라 분류색. 번호는 여기 고정 — 집중 1(남색) · 짧은 휴식 3(청록) · 긴 휴식 2(황토):
 * 이웃한 단계끼리 색이 멀다. 링(fill) · 바깥 숨쉬는 고리(--pomodoro-tone) · 단계 뱃지(category)가 같은 번호를 쓴다.
 */
const PHASES: { key: PomodoroPhase; label: string; category: BadgeCategory; tone: string; icon: 'target' | 'coffee' | 'armchair' }[] = [
  { key: 'focus', label: '집중', category: 1, tone: 'var(--nw-cat-1)', icon: 'target' },
  { key: 'short', label: '짧은 휴식', category: 3, tone: 'var(--nw-cat-3)', icon: 'coffee' },
  { key: 'long', label: '긴 휴식', category: 2, tone: 'var(--nw-cat-2)', icon: 'armchair' },
];
const phaseOf = (key: PomodoroPhase) => PHASES.find((item) => item.key === key)!;

const MINUTE = 60_000;
const two = (n: number) => ({ value: n, format: { minimumIntegerDigits: 2 } as Intl.NumberFormatOptions });

/** 조금 전에 마친 집중 두 번 — 오늘 안에 든 것만(자정 직후면 빈 상태) */
function demoSessions(now: number): PomodoroSession[] {
  const day = new Date(now);
  const midnight = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const ago = (minutes: number) => Math.floor((now - minutes * MINUTE) / MINUTE) * MINUTE;
  return [
    { id: 'pomo-1', start: ago(95), end: ago(70), task: '디자인 리뷰 준비' },
    { id: 'pomo-2', start: ago(65), end: ago(40), task: '디자인 리뷰 준비' },
  ].filter((session) => session.start >= midnight);
}

type Status = 'idle' | 'running' | 'paused';

/**
 * NW-M-POMODORO — 집중 타이머.
 * 집중 → 짧은 휴식 → … → n번째마다 긴 휴식으로 돈다. 링이 지난 비율만큼 차고, 숫자가 굴러간다.
 * 시작 · 일시정지 · 처음부터 · 건너뛰기, 설정(분 · 간격 · 자동 시작), 오늘 마친 집중 기록.
 * 남은 시간은 끝나는 시각에서 계산한다 — 탭이 잠깐 멈춰도 어긋나지 않는다.
 */
export function PomodoroModule({ initialSettings, initialSessions, onSessionComplete }: PomodoroModuleProps) {
  const id = useId();
  const [settings, setSettings] = useState<PomodoroSettings>({ ...DEFAULTS, ...initialSettings });
  const [sessions, setSessions] = useState<PomodoroSession[]>(() => initialSessions ?? demoSessions(Date.now()));
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [status, setStatus] = useState<Status>('idle');
  const [remaining, setRemaining] = useState(settings.focus * MINUTE);
  const [task, setTask] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const endsAt = useRef(0);
  const startedAt = useRef(0);
  const mainButton = useRef<HTMLButtonElement>(null);

  const total = settings[phase] * MINUTE;
  const meta = phaseOf(phase);
  /** 이번 주기에서 마친 집중 수(긴 휴식까지) */
  const inCycle = sessions.length % settings.longEvery;
  const focusMs = sessions.reduce((sum, session) => sum + (session.end - session.start), 0);

  const nextAfter = (from: PomodoroPhase, done: number): PomodoroPhase =>
    from !== 'focus' ? 'focus' : done > 0 && done % settings.longEvery === 0 ? 'long' : 'short';

  /** 다음 단계로 — 끝나서(finished) 또는 건너뛰어서 */
  const advance = (finished: boolean) => {
    let done = sessions.length;
    if (finished && phase === 'focus') {
      const session: PomodoroSession = { id: newId('pomo'), start: startedAt.current || Date.now() - total, end: Date.now(), task: task.trim() };
      done += 1;
      setSessions((list) => [...list, session]);
      onSessionComplete?.(session);
    }
    const next = nextAfter(phase, done);
    const nextMs = settings[next] * MINUTE;
    const run = finished && settings.autoStart;
    setPhase(next);
    setRemaining(nextMs);
    setStatus(run ? 'running' : 'idle');
    if (run) {
      endsAt.current = Date.now() + nextMs;
      startedAt.current = Date.now();
    }
    const nextLabel = `${phaseOf(next).label} ${settings[next]}분`;
    if (finished) {
      const message = phase === 'focus' ? `집중 ${settings.focus}분을 마쳤어요. ${nextLabel}이에요.` : `휴식이 끝났어요. ${nextLabel}이에요.`;
      notify.success(message);
      announce(run ? `${message} 바로 시작해요.` : message);
    } else announce(`${meta.label}을(를) 건너뛰었어요. ${nextLabel}.`);
  };

  // 도는 동안 0.25초마다 끝나는 시각에서 남은 시간을 다시 잰다
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const left = endsAt.current - Date.now();
      if (left <= 0) advanceRef.current(true);
      else setRemaining(left);
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [status, phase]);

  const start = () => {
    endsAt.current = Date.now() + remaining;
    if (remaining === total) startedAt.current = Date.now();
    setStatus('running');
    announce(`${meta.label} ${status === 'paused' ? '다시 시작' : '시작'} — ${durationText(Math.ceil(remaining / 1000))} 남았어요.`);
  };
  const pause = () => {
    setRemaining(Math.max(0, endsAt.current - Date.now()));
    setStatus('paused');
    announce(`일시정지 — ${durationText(Math.ceil((endsAt.current - Date.now()) / 1000))} 남았어요.`);
  };
  const reset = () => {
    setStatus('idle');
    setRemaining(total);
    announce(`${meta.label}을(를) 처음부터 — ${settings[phase]}분.`);
    mainButton.current?.focus();
  };
  const choose = (next: PomodoroPhase) => {
    if (next === phase) return;
    setPhase(next);
    setStatus('idle');
    setRemaining(settings[next] * MINUTE);
    announce(`${phaseOf(next).label} ${settings[next]}분으로 바꿨어요.`);
  };

  const saveSettings = (next: PomodoroSettings) => {
    setSettings(next);
    // 멈춰 있을 때만 새 길이로 — 도는 중이면 이번 단계는 그대로 끝낸다
    if (status === 'idle') setRemaining(next[phase] * MINUTE);
    setSettingsOpen(false);
    announce(`설정을 저장했어요. 집중 ${next.focus}분, 짧은 휴식 ${next.short}분, 긴 휴식 ${next.long}분.`);
  };

  const secondsLeft = Math.ceil(remaining / 1000);
  const elapsed = total ? Math.min(100, ((total - remaining) / total) * 100) : 0;
  const running = status === 'running';

  return (
    <div className="pomodoro" data-phase={phase} data-status={status} style={{ '--pomodoro-tone': meta.tone } as CSSProperties}>
      <div className="pomodoro-bar">
        <Join segmented aria-label="단계">
          {PHASES.map((item) => (
            <Button key={item.key} size="sm" aria-pressed={phase === item.key} onClick={() => choose(item.key)}>
              {item.label}
            </Button>
          ))}
        </Join>
        <Button size="sm" variant="ghost" shape="square" aria-label="타이머 설정" onClick={() => setSettingsOpen(true)}>
          <Icon name="settings" size={16} />
        </Button>
      </div>

      <div className="pomodoro-dial">
        <RadialProgress
          className="pomodoro-ring"
          value={elapsed}
          fill={meta.tone}
          size="11rem"
          thickness="0.5rem"
          aria-label={`${meta.label} 진행`}
          aria-valuetext={`${durationText(secondsLeft, { precise: true })} 남음`}
        >
          <span className="pomodoro-face">
            <Badge key={phase} variant="soft" category={meta.category} className="pomodoro-phase">
              <Icon name={meta.icon} size={12} />
              {meta.label}
            </Badge>
            <span className="pomodoro-time" aria-hidden="true">
              <SlidingNumber {...two(Math.floor(secondsLeft / 60))} />
              <span className="pomodoro-colon">:</span>
              <SlidingNumber {...two(secondsLeft % 60)} />
            </span>
            <span className="pomodoro-state">{running ? '진행 중' : status === 'paused' ? '일시정지' : '준비'}</span>
          </span>
        </RadialProgress>
      </div>

      <div className="pomodoro-controls">
        <Button size="sm" variant="ghost" shape="circle" aria-label="처음부터" disabled={status === 'idle'} onClick={reset}>
          <Icon name="rotate-ccw" size={16} />
        </Button>
        <Button
          ref={mainButton}
          color="primary"
          className="pomodoro-main"
          leftIcon={<Icon name={running ? 'pause' : 'play'} size={16} />}
          onClick={running ? pause : start}
        >
          {running ? '일시정지' : status === 'paused' ? '계속' : '시작'}
        </Button>
        <Button size="sm" variant="ghost" shape="circle" aria-label="다음 단계로 건너뛰기" onClick={() => advance(false)}>
          <Icon name="skip-forward" size={16} />
        </Button>
      </div>

      <Input
        className="pomodoro-task"
        size="sm"
        aria-label="지금 할 일"
        placeholder="지금 집중할 일 (선택)"
        maxLength={40}
        value={task}
        onChange={(event) => setTask(event.target.value)}
      />

      <section className="pomodoro-today" aria-labelledby={`${id}-today`}>
        <div className="pomodoro-today-head">
          <h3 id={`${id}-today`} className="pomodoro-today-title">
            오늘
          </h3>
          <span className="module-muted module-small">
            집중 {sessions.length}회 · {focusMs ? durationText(Math.round(focusMs / 1000)) : '0분'}
          </span>
        </div>
        <Progress
          size="sm"
          segments={settings.longEvery}
          value={inCycle}
          max={settings.longEvery}
          layout="inline"
          label="긴 휴식까지"
          showValue
          formatValue={(value, max) => `${value} / ${max}`}
        />
        {sessions.length ? (
          <ol className="pomodoro-log">
            {sessions
              .slice()
              .reverse()
              .map((session, index) => (
                <li key={session.id} className="pomodoro-log-row" style={{ '--i': index } as CSSProperties}>
                  <Icon name="check" size={14} className="pomodoro-log-mark" />
                  <span className="pomodoro-log-task">{session.task || '이름 없는 집중'}</span>
                  <span className="pomodoro-log-time">
                    {clock(session.start)} – {clock(session.end)}
                  </span>
                </li>
              ))}
          </ol>
        ) : (
          <EmptyState size="sm" variant="dashed" icon={<Icon name="target" />} title="아직 마친 집중이 없어요" description="시작을 눌러 첫 집중을 해 보세요." />
        )}
      </section>

      <PomodoroSettingsModal open={settingsOpen} settings={settings} onClose={() => setSettingsOpen(false)} onSave={saveSettings} />
      <LiveRegion message={announcement} />
    </div>
  );
}

/* ---- 설정 ------------------------------------------------------------------------ */

function PomodoroSettingsModal({
  open,
  settings,
  onClose,
  onSave,
}: {
  open: boolean;
  settings: PomodoroSettings;
  onClose: () => void;
  onSave: (settings: PomodoroSettings) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(settings);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const longRef = useRef<HTMLInputElement>(null);

  // 열 때마다 지금 설정에서 시작
  useEffect(() => {
    if (open) {
      setDraft(settings);
      setTried(false);
    }
  }, [open, settings]);

  const error = draft.long <= draft.short ? '긴 휴식은 짧은 휴식보다 길어야 해요.' : null;
  const set = <K extends keyof PomodoroSettings>(key: K, value: PomodoroSettings[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (error) {
      setTried(true);
      longRef.current?.focus();
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      onSave(draft);
    }, 400);
  };

  const field = (key: 'focus' | 'short' | 'long', label: string, max: number) => (
    <SettingRow label={label} description={`1–${max}분`}>
      <NumberInput
        id={`${id}-${key}`}
        ref={key === 'long' ? longRef : undefined}
        size="sm"
        min={1}
        max={max}
        value={draft[key]}
        onChange={(value) => set(key, value)}
        aria-invalid={key === 'long' && tried && !!error ? true : undefined}
        aria-describedby={key === 'long' && tried && error ? `${id}-error` : undefined}
      />
    </SettingRow>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="타이머 설정"
      size="sm"
      footer={
        <>
          <Button variant="surface" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={`${id}-form`} color="primary" loading={saving}>
            저장
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} className="pomodoro-settings" onSubmit={submit} noValidate>
        {field('focus', '집중', 90)}
        {field('short', '짧은 휴식', 30)}
        {field('long', '긴 휴식', 60)}
        {tried && error && (
          <FieldsetHint id={`${id}-error`} color="error" icon>
            {error}
          </FieldsetHint>
        )}
        <SettingRow label="긴 휴식 간격" description="집중을 몇 번 마치면 길게 쉴지">
          <NumberInput id={`${id}-every`} size="sm" min={2} max={8} value={draft.longEvery} onChange={(value) => set('longEvery', value)} />
        </SettingRow>
        <SettingRow label="다음 단계 자동 시작" description="끝나면 쉬는 시간 · 집중을 바로 이어서">
          <Toggle id={`${id}-auto`} size="sm" checked={draft.autoStart} onChange={(event) => set('autoStart', event.target.checked)} />
        </SettingRow>
      </form>
    </Modal>
  );
}
