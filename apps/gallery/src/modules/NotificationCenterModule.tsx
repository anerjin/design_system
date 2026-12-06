import './notification-center.css';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { Avatar, Badge, Button, EmptyState, FieldsetHint, Icon, MentionText, Status, SwipeActions, Tabs } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { dayLabel, relativeTime, useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { demoNotices, incomingNotice, NOTICE_ICON, NOTICE_ME, NOTICE_NAMES, type Notice } from './notificationCenterData';

export type { Notice, NoticeKind } from './notificationCenterData';

export interface NotificationCenterModuleProps {
  /** 처음 알림(기본: 데모). []면 빈 상태부터 */
  initialItems?: Notice[];
  /** 언급 강조에 쓰는 내 이름 */
  me?: string;
  /** 알림 설정으로 가는 주소 @default 알림 설정 모듈 */
  settingsHref?: string;
  /** 알림을 열었을 때(읽음으로 바뀐 뒤) — 페이지가 그 화면으로 옮긴다 */
  onOpen?: (item: Notice) => void;
  /** 알림 설정 버튼. 주면 링크(settingsHref) 대신 이걸 부른다 — 모바일 화면이 설정 페이지를 밀어 넣을 때 */
  onSettings?: () => void;
  /** 행을 옆으로 밀어 읽음(오른쪽으로) · 지우기(왼쪽으로) — 모바일. 행의 도구 버튼도 그대로 둔다 */
  swipe?: boolean;
  /** 날짜 묶음마다 알림을 상자 하나에 모아 구분선으로 나눈다(모바일 카드 묶음) */
  grouped?: boolean;
}

type Tab = 'all' | 'mentions' | 'unread';

const LEAVE_MS = 300;
const RESOLVED: Record<NonNullable<Notice['resolved']>, string> = {
  accepted: '수락했어요',
  declined: '거절했어요',
  approved: '승인했어요',
  rejected: '반려했어요',
};

/** 날짜별 묶음 — 오늘 · 어제 · "12월 1일 월요일" */
function groupByDay(items: Notice[], now: number) {
  const groups: { label: string; items: Notice[] }[] = [];
  for (const item of [...items].sort((a, b) => b.at - a.at)) {
    const label = dayLabel(item.at, now);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

/**
 * 알림 센터 — 전체 · 멘션 · 읽지 않음 탭(개수), 날짜별 묶음, 열면 읽음, 하나씩 읽음/안 읽음·지우기, 모두 읽음,
 * 알림에서 바로 하는 일(초대 수락 · 휴가 승인 — 진행 중, 만료된 초대는 오류), 새 알림 확인(불러오는 중), 탭마다 빈 상태.
 * ↑↓ · Home · End로 알림 사이를 옮긴다.
 */
export function NotificationCenterModule({
  initialItems,
  me = NOTICE_ME,
  settingsHref = '#/modules?module=NW-M-NOTIFICATIONS',
  onOpen,
  onSettings,
  swipe = false,
  grouped = false,
}: NotificationCenterModuleProps) {
  const now = useNow();
  const [items, setItems] = useState<Notice[]>(() => initialItems ?? demoNotices(Date.now()));
  const [tab, setTab] = useState<Tab>('all');
  const [leaving, setLeaving] = useState<string[]>([]);
  /** 읽지 않음 탭에서 방금 읽은 것 — 탭을 떠날 때까지 자리를 지킨다(누른 줄이 사라져 포커스를 잃지 않게) */
  const [kept, setKept] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(false);
  const [message, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const delivered = useRef(false);
  const focusNext = useRef<string | null>(null);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  // 지운 알림 자리의 다음 알림(없으면 탭)으로 포커스
  useEffect(() => {
    const target = focusNext.current;
    if (target === null) return;
    focusNext.current = null;
    const root = rootRef.current;
    const next = target ? root?.querySelector<HTMLElement>(`[data-open="${target}"]`) : null;
    (next ?? root?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'))?.focus();
  });

  const unread = items.filter((item) => !item.read).length;
  const mentions = items.filter((item) => item.kind === 'mention');
  const visible = tab === 'mentions' ? mentions : tab === 'unread' ? items.filter((item) => !item.read || kept.includes(item.id) || leaving.includes(item.id)) : items;
  const groups = useMemo(() => groupByDay(visible, now), [visible, now]);

  const patch = (id: string, change: Partial<Notice>) => setItems((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const keep = (id: string) => {
    if (tab === 'unread') setKept((list) => (list.includes(id) ? list : [...list, id]));
  };

  const open = (item: Notice) => {
    if (!item.read) {
      patch(item.id, { read: true });
      keep(item.id);
    }
    announce(`${item.actor ? item.actor.name + item.text : item.text}${item.target ? ` — ${item.target}` : ''}. 읽음으로 바꿨어요.`);
    onOpen?.({ ...item, read: true });
  };

  const toggleRead = (item: Notice) => {
    patch(item.id, { read: !item.read });
    if (!item.read) keep(item.id);
    announce(item.read ? '안 읽음으로 바꿨어요.' : '읽음으로 바꿨어요.');
  };

  const remove = (item: Notice) => {
    const order = groups.flatMap((group) => group.items);
    const index = order.findIndex((entry) => entry.id === item.id);
    const next = order[index + 1] ?? order[index - 1];
    setLeaving((list) => [...list, item.id]);
    later(() => {
      setItems((list) => list.filter((entry) => entry.id !== item.id));
      setLeaving((list) => list.filter((value) => value !== item.id));
      focusNext.current = next ? next.id : '';
    }, LEAVE_MS);
    announce('알림을 지웠어요.');
  };

  const readAll = () => {
    setKept([]);
    setItems((list) => list.map((item) => ({ ...item, read: true })));
    announce(`알림 ${unread}개를 모두 읽음으로 바꿨어요.`);
  };

  const act = (item: Notice, answer: NonNullable<Notice['resolved']>) => {
    setBusy(`${item.id}:${answer}`);
    setErrors((map) => ({ ...map, [item.id]: '' }));
    later(() => {
      setBusy(null);
      const accepting = answer === 'accepted' || answer === 'approved';
      if (item.expired && accepting) {
        setErrors((map) => ({ ...map, [item.id]: '초대가 만료됐어요. 보낸 사람에게 다시 요청해 주세요.' }));
        announce('초대가 만료돼 수락하지 못했어요.');
        return;
      }
      patch(item.id, { resolved: answer, read: true });
      keep(item.id);
      announce(RESOLVED[answer]);
    }, 650);
  };

  const check = () => {
    setChecking(true);
    later(() => {
      setChecking(false);
      if (delivered.current) {
        notify.info('새 알림이 없어요.');
        announce('새 알림이 없어요.');
        return;
      }
      delivered.current = true;
      const fresh = incomingNotice(Date.now());
      setItems((list) => [fresh, ...list]);
      announce(`새 알림: ${fresh.actor?.name}${fresh.text}`);
    }, 700);
  };

  // ↑↓ · Home · End — 알림의 여는 버튼 사이로
  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-open]'));
    const at = buttons.findIndex((button) => button.contains(document.activeElement));
    if (at < 0) return;
    event.preventDefault();
    const next =
      event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : Math.min(buttons.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)));
    buttons[next]?.focus();
  };

  // 모바일: 오른쪽으로 밀면 읽음 표시, 왼쪽으로 밀면 지우기(끝까지 밀면 바로)
  const wrapRow = (item: Notice, row: ReactElement) =>
    swipe ? (
      <SwipeActions
        className="notification-center-swipe"
        startActions={[
          {
            id: 'read',
            label: item.read ? '안 읽음' : '읽음',
            icon: <Icon name={item.read ? 'eye-off' : 'eye'} size={18} />,
            color: 'primary',
            onAction: () => toggleRead(item),
          },
        ]}
        actions={[{ id: 'remove', label: '지우기', icon: <Icon name="trash-2" size={18} />, color: 'error', onAction: () => remove(item) }]}
      >
        {row}
      </SwipeActions>
    ) : (
      row
    );

  const renderItem = (item: Notice) => {
    const errorId = `${item.id}-error`;
    return (
      <li
        key={item.id}
        className="notification-center-item"
        data-unread={!item.read || undefined}
        data-leaving={leaving.includes(item.id) || undefined}
        data-fresh={item.fresh || undefined}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && item.fresh) patch(item.id, { fresh: false });
        }}
      >
        {wrapRow(item,
        <div className="notification-center-row">
          <span className="notification-center-lead" aria-hidden="true">
            {item.actor ? (
              <Avatar size="sm" initials={item.actor.initials} alt="" />
            ) : (
              <span className="notification-center-system">
                <Icon name={NOTICE_ICON[item.kind]} size={16} />
              </span>
            )}
            {item.actor && (
              <span className="notification-center-kind">
                <Icon name={NOTICE_ICON[item.kind]} size={10} />
              </span>
            )}
          </span>
          <div className="notification-center-body">
            <button type="button" className="notification-center-open" data-open={item.id} onClick={() => open(item)}>
              {!item.read && <span className="nw-sr-only">읽지 않음, </span>}
              {item.actor && <strong>{item.actor.name}</strong>}
              {item.text}
              {item.target && <span className="notification-center-target"> · {item.target}</span>}
            </button>
            {item.quote && (
              <p className="notification-center-quote">
                <MentionText text={item.quote} names={NOTICE_NAMES} self={me} />
              </p>
            )}
            {item.action && (
              <div className="notification-center-actions">
                {item.resolved ? (
                  <Badge size="sm" variant="soft" color={item.resolved === 'accepted' || item.resolved === 'approved' ? 'success' : undefined}>
                    {RESOLVED[item.resolved]}
                  </Badge>
                ) : (
                  <>
                    <Button
                      size="xs"
                      color="primary"
                      loading={busy === `${item.id}:${item.action === 'invite' ? 'accepted' : 'approved'}`}
                      disabled={busy !== null && !busy.startsWith(item.id)}
                      aria-describedby={errors[item.id] ? errorId : undefined}
                      onClick={() => act(item, item.action === 'invite' ? 'accepted' : 'approved')}
                    >
                      {item.action === 'invite' ? '수락' : '승인'}
                    </Button>
                    <Button
                      size="xs"
                      variant="surface"
                      loading={busy === `${item.id}:${item.action === 'invite' ? 'declined' : 'rejected'}`}
                      disabled={busy !== null && !busy.startsWith(item.id)}
                      onClick={() => act(item, item.action === 'invite' ? 'declined' : 'rejected')}
                    >
                      {item.action === 'invite' ? '거절' : '반려'}
                    </Button>
                  </>
                )}
                {errors[item.id] && (
                  <FieldsetHint key={errors[item.id]} id={errorId} color="error" role="alert" className="notification-center-error">
                    {errors[item.id]}
                  </FieldsetHint>
                )}
              </div>
            )}
            <time className="notification-center-time" dateTime={new Date(item.at).toISOString()}>
              {relativeTime(item.at, now)}
            </time>
          </div>
          <div className="notification-center-tools">
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label={item.read ? '안 읽음으로 표시' : '읽음으로 표시'}
              title={item.read ? '안 읽음으로 표시' : '읽음으로 표시'}
              onClick={() => toggleRead(item)}
            >
              <Icon name={item.read ? 'eye-off' : 'eye'} size={14} />
            </Button>
            <Button size="xs" variant="ghost" shape="square" aria-label="알림 지우기" title="알림 지우기" onClick={() => remove(item)}>
              <Icon name="x" size={14} />
            </Button>
          </div>
          {!item.read && <Status color="primary" size="sm" aria-hidden="true" className="notification-center-dot" />}
        </div>)}
      </li>
    );
  };

  const empty =
    tab === 'unread' && items.length > 0 ? (
      <EmptyState size="sm" color="success" icon={<Icon name="circle-check" size={20} />} title="모두 읽었어요" description="새 알림이 오면 여기에 보여요." />
    ) : tab === 'mentions' ? (
      <EmptyState size="sm" variant="dashed" icon={<Icon name="at-sign" size={20} />} title="나를 언급한 알림이 없어요" description="누군가 @로 부르면 여기에 모여요." />
    ) : (
      <EmptyState size="sm" variant="dashed" icon={<Icon name="bell" size={20} />} title="알림이 없어요" description="새 소식이 생기면 알려 드릴게요." />
    );

  const panel = (
    <div className="notification-center-panel" onKeyDown={onListKey}>
      {groups.length === 0
        ? empty
        : groups.map((group) => (
            <section key={group.label} className="notification-center-group" aria-label={group.label}>
              <h4 className="notification-center-day">{group.label}</h4>
              <ul className="notification-center-list" data-grouped={grouped || undefined}>{group.items.map(renderItem)}</ul>
            </section>
          ))}
    </div>
  );

  return (
    <div ref={rootRef} className="notification-center">
      <div className="notification-center-head">
        <Badge variant="outline" aria-live="polite">
          읽지 않음 {unread}개
        </Badge>
        <div className="notification-center-head-actions">
          <Button size="sm" variant="ghost" shape="square" aria-label="새 알림 확인" title="새 알림 확인" loading={checking} onClick={check}>
            {!checking && <Icon name="refresh-cw" size={16} />}
          </Button>
          {onSettings ? (
            <Button size="sm" variant="ghost" shape="square" aria-label="알림 설정" title="알림 설정" onClick={onSettings}>
              <Icon name="settings" size={16} />
            </Button>
          ) : (
            <Button size="sm" variant="ghost" shape="square" as="a" href={settingsHref} aria-label="알림 설정" title="알림 설정">
              <Icon name="settings" size={16} />
            </Button>
          )}
          <Button size="sm" variant="surface" disabled={!unread} onClick={readAll}>
            모두 읽음
          </Button>
        </div>
      </div>
      <Tabs
        activeKey={tab}
        onChange={(key) => {
          setTab(key as Tab);
          setKept([]);
        }}
        size="sm"
        variant="border"
        listLabel="알림 거르기"
        items={[
          { key: 'all', label: '전체', content: tab === 'all' ? panel : null },
          { key: 'mentions', label: '멘션', count: mentions.filter((item) => !item.read).length || undefined, content: tab === 'mentions' ? panel : null },
          { key: 'unread', label: '읽지 않음', count: unread || undefined, content: tab === 'unread' ? panel : null },
        ]}
      />
      <LiveRegion message={message} />
    </div>
  );
}
