import './maintenance.css';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  Badge,
  Button,
  CountdownTimer,
  FieldsetHint,
  Icon,
  Input,
  Label,
  List,
  Loading,
  Progress,
  SectionHeading,
  Status,
} from '@neowave/core';
import { clock, useNow } from '../shared/time';
import { isEmail } from '../shared/validate';

export interface MaintenanceTask {
  label: string;
  /** 이 작업이 끝나는 진행률(0–100) */
  until: number;
}

export type MaintenanceServiceState = 'down' | 'limited' | 'ok';

export interface MaintenanceService {
  name: string;
  state: MaintenanceServiceState;
}

const SERVICE_STATE: Record<MaintenanceServiceState, { label: string; color: 'warning' | 'info' | 'success' }> = {
  down: { label: '점검 중', color: 'warning' },
  limited: { label: '읽기 전용', color: 'info' },
  ok: { label: '정상', color: 'success' },
};

const DEFAULT_TASKS: MaintenanceTask[] = [
  { label: '데이터베이스 업그레이드', until: 45 },
  { label: '검색 색인 다시 만들기', until: 80 },
  { label: '캐시 비우기와 최종 확인', until: 100 },
];

const DEFAULT_SERVICES: MaintenanceService[] = [
  { name: '웹 앱', state: 'down' },
  { name: '모바일 앱', state: 'down' },
  { name: '공개 API', state: 'limited' },
  { name: '결제', state: 'ok' },
];

export interface MaintenanceCountdownProps {
  /** 시작 시각(ms) */
  start: number;
  /** 끝 시각(ms) */
  end: number;
  /** 지금(ms) — 부모가 1초마다 준다 */
  now: number;
  /** 화면이 정하는 폭·자리 */
  className?: string;
}

/** 남은 시간 + 진행률 + 종료 예정 한 줄(점검 안내 모듈·오류 페이지의 점검 탭). 남은 시간은 매초 읽지 않는다(CountdownTimer live off) */
export function MaintenanceCountdown({ start, end, now, className }: MaintenanceCountdownProps) {
  const [target] = useState(() => new Date(end));
  const progress = Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100));
  return (
    <div className={['maintenance-clock', className].filter(Boolean).join(' ')}>
      <span className="module-small">남은 시간</span>
      <CountdownTimer target={target} showDays={false} />
      <Progress value={progress} aria-label="점검 진행률" />
      <span className="module-small">
        {clock(end)} 종료 예정 · 진행률 {Math.round(progress)}%
      </span>
    </div>
  );
}

export interface MaintenanceModuleProps {
  title?: ReactNode;
  description?: ReactNode;
  /** 시작 시각(ms). 기본은 37분 전 */
  start?: number;
  /** 끝 시각(ms). 기본은 1시간 23분 뒤 */
  end?: number;
  tasks?: MaintenanceTask[];
  services?: MaintenanceService[];
  /** 알림 신청 — 이메일과 함께 */
  onNotify?: (email: string) => void;
}

/** 점검 안내 — 남은 시간, 작업 진행, 서비스 상태, 끝나면 메일로 알림 받기 */
export function MaintenanceModule({
  title = '더 나은 서비스를 위해 점검 중입니다',
  description = '데이터베이스를 업그레이드하고 있어요. 점검이 끝나면 바로 다시 쓸 수 있습니다.',
  start: startProp,
  end: endProp,
  tasks = DEFAULT_TASKS,
  services = DEFAULT_SERVICES,
  onNotify,
}: MaintenanceModuleProps = {}) {
  const id = useId();
  // 마운트할 때 정한 시각 — 다시 그려도 바뀌지 않는다
  const [start] = useState(() => startProp ?? Date.now() - 37 * 60_000);
  const [end] = useState(() => endProp ?? Date.now() + (83 * 60 + 12) * 1000);
  const now = useNow(1000);
  const progress = Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100));
  const finished = progress >= 100;
  const activeIndex = tasks.findIndex((task) => progress < task.until);

  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [subscribed, setSubscribed] = useState('');
  const emailOk = isEmail(email.trim());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (!emailOk) return;
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setSubscribed(email.trim());
      onNotify?.(email.trim());
    }, 600);
  };

  return (
    <div className="maintenance">
      <div className="maintenance-head">
        <Badge color={finished ? 'success' : 'warning'} variant="soft" className="maintenance-badge">
          <Status color={finished ? 'success' : 'warning'} size="sm" pulse={!finished} aria-hidden="true" />
          {finished ? '점검 완료' : '점검 중'}
        </Badge>
        <SectionHeading size="md" align="center" title={title} description={description} />
      </div>

      <MaintenanceCountdown start={start} end={end} now={now} />

      <section className="maintenance-section" aria-labelledby={`${id}-tasks`}>
        <SectionHeading size="sm" title="작업 진행" titleProps={{ id: `${id}-tasks` }} />
        <List
          className="maintenance-list"
          items={tasks.map((task, index) => {
            const state = progress >= task.until ? 'done' : index === activeIndex ? 'active' : 'waiting';
            return {
              id: task.label,
              leading: (
                <span className="maintenance-task-mark" data-state={state} aria-hidden="true">
                  {state === 'done' && <Icon name="check" size={14} />}
                  {state === 'active' && <Loading size="xs" />}
                  {state === 'waiting' && <Icon name="clock" size={14} />}
                </span>
              ),
              content: <span data-state={state} className="maintenance-task-label">{task.label}</span>,
              trailing: (
                <span className="module-small">{state === 'done' ? '완료' : state === 'active' ? '진행 중' : '대기'}</span>
              ),
            };
          })}
        />
      </section>

      <section className="maintenance-section" aria-labelledby={`${id}-services`}>
        <SectionHeading size="sm" title="서비스 상태" titleProps={{ id: `${id}-services` }} />
        <List
          className="maintenance-list"
          items={services.map((service) => {
            const state = SERVICE_STATE[finished ? 'ok' : service.state];
            return {
              id: service.name,
              content: service.name,
              trailing: (
                <span className="maintenance-state">
                  <Status color={state.color} size="sm" pulse={state.color === 'warning'} aria-hidden="true" />
                  {state.label}
                </span>
              ),
            };
          })}
        />
      </section>

      <form className="maintenance-notify" noValidate onSubmit={submit}>
        <Label htmlFor={`${id}-email`}>끝나면 메일로 알려 드릴까요?</Label>
        <div className="maintenance-notify-row">
          <Input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={!!subscribed}
            aria-invalid={tried && !emailOk ? true : undefined}
            aria-describedby={`${id}-notify-hint`}
            onChange={(event) => {
              setEmail(event.target.value);
              setTried(false);
            }}
          />
          {subscribed ? (
            <Button
              type="button"
              variant="surface"
              onClick={() => {
                setSubscribed('');
                setTried(false);
              }}
            >
              취소
            </Button>
          ) : (
            <Button type="submit" color="primary" loading={sending} leftIcon={<Icon name="bell" size={16} />}>
              알림 받기
            </Button>
          )}
        </div>
        <div id={`${id}-notify-hint`} role="status">
          {subscribed ? (
            <FieldsetHint key="ok" color="success" icon>
              점검이 끝나면 {subscribed}(으)로 알려 드릴게요.
            </FieldsetHint>
          ) : tried && !emailOk ? (
            <FieldsetHint key="bad" color="error" icon>
              이메일 형식을 확인해 주세요.
            </FieldsetHint>
          ) : (
            <FieldsetHint key="idle">한 번만 보내고, 주소는 바로 지웁니다.</FieldsetHint>
          )}
        </div>
      </form>
    </div>
  );
}
