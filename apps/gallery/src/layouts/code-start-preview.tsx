import { useEffect, useId, useState } from 'react';
import { Badge, Button, EmptyState, Icon, Input, Join, RadialProgress, Range } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import type { PreviewKind } from './code-start-model';

/**
 * 코드 편집 시작(NW-L-CODE-START) — 오른쪽 패널 '미리 보기' 탭의 결과물.
 * 세션이 "만든" 앱을 흉내 내는 작은 화면들이고 실제로 동작한다(메모리 상태).
 */

const FOCUS = 25 * 60;
const REST = 5 * 60;

function TimerPreview() {
  const [phase, setPhase] = useState<'focus' | 'rest'>('focus');
  const [left, setLeft] = useState(FOCUS);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setLeft((now) => Math.max(0, now - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (left > 0) return;
    setRunning(false);
    setPhase((now) => (now === 'focus' ? 'rest' : 'focus'));
    setLeft(phase === 'focus' ? REST : FOCUS);
  }, [left, phase]);

  const pick = (next: 'focus' | 'rest') => {
    setPhase(next);
    setRunning(false);
    setLeft(next === 'focus' ? FOCUS : REST);
  };
  const total = phase === 'focus' ? FOCUS : REST;
  const minutes = String(Math.floor(left / 60)).padStart(2, '0');
  const seconds = String(left % 60).padStart(2, '0');

  return (
    <div className="code-start-app-timer">
      <Join segmented role="group" aria-label="단계">
        <Button size="sm" aria-pressed={phase === 'focus'} onClick={() => pick('focus')}>
          집중 25분
        </Button>
        <Button size="sm" aria-pressed={phase === 'rest'} onClick={() => pick('rest')}>
          휴식 5분
        </Button>
      </Join>
      <RadialProgress
        value={((total - left) / total) * 100}
        size="min(14rem, 70cqi)"
        thickness="10px"
        aria-label={phase === 'focus' ? '집중 시간' : '휴식 시간'}
      >
        <span role="timer" className="code-start-app-time" aria-label={`남은 시간 ${Number(minutes)}분 ${Number(seconds)}초`}>
          {minutes}:{seconds}
        </span>
      </RadialProgress>
      <div className="code-start-app-row">
        <Button color="primary" onClick={() => setRunning((now) => !now)} aria-pressed={running}>
          {running ? '일시정지' : '시작'}
        </Button>
        <Button
          variant="surface"
          onClick={() => {
            setRunning(false);
            setLeft(total);
          }}
        >
          초기화
        </Button>
      </div>
    </div>
  );
}

interface ListItem {
  id: string;
  title: string;
}

function ListPreview({ title }: { title: string }) {
  const id = useId();
  const books = /독서|책|book/i.test(title);
  const noun = books ? '책' : '할 일';
  const [items, setItems] = useState<ListItem[]>(() =>
    (books ? ['아몬드', '불편한 편의점'] : ['장보기', '운동 30분']).map((name) => ({ id: newId('item'), title: name })),
  );
  const [draft, setDraft] = useState('');

  return (
    <div className="code-start-app-list">
      <h2>{title}</h2>
      <form
        className="code-start-app-row"
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) return;
          setItems((now) => [{ id: newId('item'), title: text }, ...now]);
          setDraft('');
        }}
      >
        <label className="nw-sr-only" htmlFor={`${id}-new`}>
          새 {noun}
        </label>
        <Input
          id={`${id}-new`}
          size="sm"
          placeholder={books ? '책 제목' : '할 일'}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" size="sm" color="primary" leftIcon={<Icon name="plus" size={14} />}>
          {noun} 추가
        </Button>
      </form>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <Icon name={books ? 'book' : 'circle-check'} size={15} />
              <span>{item.title}</span>
              <Button
                size="xs"
                shape="square"
                variant="ghost"
                aria-label={`${item.title} 지우기`}
                onClick={() => setItems((now) => now.filter((entry) => entry.id !== item.id))}
              >
                <Icon name="x" size={13} />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState size="sm" description={`아직 ${noun}이 없습니다. 위에서 추가해 보세요.`} />
      )}
    </div>
  );
}

const FEATURES = [
  { icon: 'zap', title: '빠른 시작', text: '가입 없이 바로 써 볼 수 있습니다.' },
  { icon: 'users', title: '함께 쓰기', text: '링크 하나로 팀과 나눕니다.' },
  { icon: 'smartphone', title: '어디서나', text: '휴대폰에서도 같은 화면입니다.' },
] as const;

function SitePreview({ title }: { title: string }) {
  const [joined, setJoined] = useState(false);
  return (
    <div className="code-start-app-site">
      <section className="code-start-app-hero">
        <Badge size="sm" variant="outline">
          곧 공개합니다
        </Badge>
        <h2>{title}</h2>
        <p>아이디어를 한 장에 담았습니다. 먼저 써 보고 의견을 들려주세요.</p>
        <Button color="primary" onClick={() => setJoined(true)} disabled={joined}>
          {joined ? '신청했습니다' : '먼저 써 보기'}
        </Button>
      </section>
      <ul className="code-start-app-features">
        {FEATURES.map((item) => (
          <li key={item.title}>
            <Icon name={item.icon} size={18} />
            <strong>{item.title}</strong>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ZONES = [
  { city: '서울', zone: 'Asia/Seoul' },
  { city: '런던', zone: 'Europe/London' },
  { city: '뉴욕', zone: 'America/New_York' },
];

function hourIn(zone: string, at: Date) {
  return Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: zone }).format(at));
}

function ZonesPreview() {
  const id = useId();
  const [offset, setOffset] = useState(0);
  const [base] = useState(() => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    return now.getTime();
  });
  const [message, announce] = useAnnouncer();
  const at = new Date(base + offset * 3_600_000);
  const hours = ZONES.map((zone) => hourIn(zone.zone, at));
  const ok = hours.every((hour) => hour >= 9 && hour < 18);
  const verdict = ok ? '세 도시 모두 회의할 수 있습니다.' : '근무 시간이 아닌 도시가 있습니다.';

  return (
    <div className="code-start-app-zones">
      <label htmlFor={`${id}-offset`}>
        지금부터 {offset > 0 ? `${offset}시간 뒤` : offset < 0 ? `${-offset}시간 전` : '지금'}
      </label>
      <Range
        id={`${id}-offset`}
        size="sm"
        min={-12}
        max={12}
        value={offset}
        onChange={(event) => {
          const next = Number(event.target.value);
          setOffset(next);
          const nextAt = new Date(base + next * 3_600_000);
          const nextOk = ZONES.every((zone) => {
            const hour = hourIn(zone.zone, nextAt);
            return hour >= 9 && hour < 18;
          });
          if (nextOk !== ok) announce(nextOk ? '세 도시 모두 회의할 수 있습니다.' : '근무 시간이 아닌 도시가 있습니다.');
        }}
      />
      <ul>
        {ZONES.map((zone, index) => {
          const work = hours[index] >= 9 && hours[index] < 18;
          return (
            <li key={zone.zone} data-work={work || undefined}>
              <strong>{zone.city}</strong>
              <span className="code-start-app-hour">{String(hours[index]).padStart(2, '0')}:00</span>
              <Badge size="sm" variant="soft" color={work ? 'success' : 'neutral'}>
                {work ? '근무 시간' : '근무 외'}
              </Badge>
            </li>
          );
        })}
      </ul>
      <p className="code-start-app-verdict" data-ok={ok || undefined}>
        {verdict}
      </p>
      <LiveRegion message={message} />
    </div>
  );
}

function CounterPreview({ title }: { title: string }) {
  const [count, setCount] = useState(0);
  const [message, announce] = useAnnouncer();
  const change = (next: number) => {
    setCount(next);
    announce(`${next}`);
  };
  return (
    <div className="code-start-app-counter">
      <h2>{title}</h2>
      <output>{count}</output>
      <div className="code-start-app-row">
        <Button color="primary" onClick={() => change(count + 1)}>
          하나 더하기
        </Button>
        <Button variant="surface" onClick={() => change(0)} disabled={count === 0}>
          처음으로
        </Button>
      </div>
      <LiveRegion message={message} />
    </div>
  );
}

/** 결과물 종류에 맞는 미리 보기 하나 */
export function CodeStartPreview({ kind, title }: { kind: PreviewKind; title: string }) {
  if (kind === 'timer') return <TimerPreview />;
  if (kind === 'list') return <ListPreview title={title} />;
  if (kind === 'site') return <SitePreview title={title} />;
  if (kind === 'zones') return <ZonesPreview />;
  return <CounterPreview title={title} />;
}
