import './sessions.css';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Icon, List, Modal, type IconName } from '@neowave/core';

interface Session {
  id: string;
  device: string;
  browser: string;
  kind: 'desktop' | 'phone' | 'tablet' | 'unknown';
  location: string;
  /** 분 단위 — 0이면 지금 */
  minutesAgo: number;
  current?: boolean;
  suspicious?: boolean;
}

const KIND_ICON: Record<Session['kind'], IconName> = {
  desktop: 'monitor',
  phone: 'smartphone',
  tablet: 'monitor-smartphone',
  unknown: 'globe',
};

const initial: Session[] = [
  { id: 's1', device: 'MacBook Pro', browser: 'Chrome 131', kind: 'desktop', location: '서울, 대한민국', minutesAgo: 0, current: true },
  { id: 's5', device: 'Linux', browser: 'Firefox 133', kind: 'unknown', location: '프랑크푸르트, 독일', minutesAgo: 12, suspicious: true },
  { id: 's2', device: 'iPhone 15', browser: 'Safari', kind: 'phone', location: '서울, 대한민국', minutesAgo: 125 },
  { id: 's3', device: 'Windows PC', browser: 'Edge 131', kind: 'desktop', location: '부산, 대한민국', minutesAgo: 3 * 1440 },
  { id: 's4', device: 'Galaxy Tab S9', browser: 'Samsung Internet', kind: 'tablet', location: '대구, 대한민국', minutesAgo: 16 * 1440 },
];

function relative(minutes: number) {
  if (minutes === 0) return '지금 활동 중';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}시간 전`;
  const days = Math.round(minutes / 1440);
  return days < 7 ? `${days}일 전` : `${Math.round(days / 7)}주 전`;
}

/** 행이 접히는 시간 — sessions.css의 퇴장(.12s 페이드 + 높이)과 맞춘다 */
const LEAVE_MS = 320;

export function SessionsModule() {
  const [sessions, setSessions] = useState(initial);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [confirmAll, setConfirmAll] = useState(false);
  const [status, setStatus] = useState('');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const others = sessions.filter((session) => !session.current && !leaving.includes(session.id));

  const signOut = (ids: string[], message: string) => {
    setLeaving((list) => [...list, ...ids]);
    timers.current.push(
      window.setTimeout(() => {
        setSessions((list) => list.filter((session) => !ids.includes(session.id)));
        setLeaving((list) => list.filter((id) => !ids.includes(id)));
        setStatus(message);
      }, LEAVE_MS),
    );
  };

  const trust = (session: Session) => {
    setSessions((list) => list.map((item) => (item.id === session.id ? { ...item, suspicious: false } : item)));
    setStatus(`${session.device} 로그인을 본인으로 확인했습니다.`);
  };

  return (
    <div className="sessions">
      <div className="module-row">
        <Badge variant="outline">기기 {sessions.length}대</Badge>
        <Button size="sm" variant="surface" disabled={others.length === 0} leftIcon={<Icon name="log-out" size={14} />} onClick={() => setConfirmAll(true)}>
          다른 모든 기기 로그아웃
        </Button>
      </div>

      <List
        aria-label="로그인한 기기"
        items={sessions.map((session) => {
          return {
            id: session.id,
            leading: (
              <span className="sessions-device-icon" data-suspicious={session.suspicious || undefined}>
                <Icon name={KIND_ICON[session.kind]} size={18} />
              </span>
            ),
            content: (
              <div
                className="sessions-row"
                data-leaving={leaving.includes(session.id) || undefined}
                data-suspicious={session.suspicious || undefined}
              >
                <span className="sessions-name">
                  <strong>{session.device}</strong>
                  <span className="module-small">· {session.browser}</span>
                  {session.current && (
                    <Badge size="sm" color="success" variant="soft">
                      현재 기기
                    </Badge>
                  )}
                  {session.suspicious && (
                    <Badge size="sm" color="warning" variant="soft">
                      확인 필요
                    </Badge>
                  )}
                </span>
                <span className="module-small">
                  {session.location} · {relative(session.minutesAgo)}
                </span>
                {session.suspicious && (
                  <span className="sessions-warning">
                    <Icon name="triangle-alert" size={14} />
                    평소와 다른 지역에서 로그인했습니다. 본인이 아니라면 로그아웃하고 비밀번호를 바꿔 주세요.
                  </span>
                )}
              </div>
            ),
            trailing: session.current ? null : (
              <div className="sessions-actions">
                {session.suspicious && (
                  <Button size="xs" variant="ghost" onClick={() => trust(session)}>
                    본인 맞음
                  </Button>
                )}
                <Button
                  size="xs"
                  variant={session.suspicious ? 'solid' : 'ghost'}
                  color={session.suspicious ? 'error' : undefined}
                  disabled={leaving.includes(session.id)}
                  aria-label={`${session.device} ${session.browser} 로그아웃`}
                  onClick={() => signOut([session.id], `${session.device}에서 로그아웃했습니다.`)}
                >
                  로그아웃
                </Button>
              </div>
            ),
          };
        })}
      />
      <p className="module-small sessions-status" role="status">
        {status}
      </p>

      <Modal
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        size="sm"
        title="다른 모든 기기에서 로그아웃할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirmAll(false)}>
              취소
            </Button>
            <Button
              color="error"
              onClick={() => {
                setConfirmAll(false);
                signOut(
                  others.map((session) => session.id),
                  `다른 기기 ${others.length}대에서 로그아웃했습니다.`,
                );
              }}
            >
              {others.length}대 로그아웃
            </Button>
          </>
        }
      >
        <p className="module-muted">이 기기를 뺀 {others.length}대에서 바로 로그아웃됩니다. 그 기기에서는 다시 로그인해야 합니다.</p>
        <ul className="sessions-confirm-list">
          {others.map((session) => (
            <li key={session.id}>
              <Icon name={KIND_ICON[session.kind]} size={14} />
              {session.device} · {session.location}
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
