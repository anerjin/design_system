import { useId, useRef, useState } from 'react';
import { Avatar, Badge, Button, Dropdown, EmptyState, Icon, Input, Join, Status, Tooltip, TooltipShortcut, type IconName } from '@neowave/core';
import { CODE_USER } from './code-start-data';
import {
  STATUS_LABEL,
  filterSessions,
  sessionStatus,
  type CodeSession,
  type SessionFilter,
} from './code-start-model';

export type CodeStartView = 'home' | 'start' | 'session' | 'work' | 'automations';

const FILTERS: { value: SessionFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'running', label: '진행 중' },
  { value: 'done', label: '완료' },
  { value: 'error', label: '오류·중지' },
];

const NAV: { view: CodeStartView; label: string; icon: IconName }[] = [
  { view: 'start', label: '새 세션', icon: 'plus' },
  { view: 'work', label: '내 작업', icon: 'list' },
  { view: 'automations', label: '자동화', icon: 'repeat' },
];

export interface CodeStartSidebarProps {
  view: CodeStartView;
  activeSessionId: string | null;
  sessions: CodeSession[];
  onView: (view: CodeStartView) => void;
  onOpenSession: (id: string) => void;
  onSettings: () => void;
  /** 넓은 화면: 사이드바 접기. 서랍 안: 서랍 닫기 */
  onHide: () => void;
  inDrawer?: boolean;
  announce: (message: string) => void;
}

/** 세션 상태 표시 — 완료는 아무것도 그리지 않는다 */
export function SessionStatusMark({ session }: { session: CodeSession }) {
  const status = sessionStatus(session);
  if (status === 'done') return null;
  const color = status === 'running' ? 'info' : status === 'waiting' ? 'warning' : 'error';
  return (
    <span className="code-start-status-mark" data-status={status}>
      <Status size="sm" color={color} pulse={status === 'running'} aria-hidden="true" />
      <span className="nw-sr-only">, {STATUS_LABEL[status]}</span>
    </span>
  );
}

/**
 * 왼쪽 사이드바 — 홈/코드 전환 · 새 세션·내 작업·자동화 · 세션 목록(찾기·거르기) · 사용자.
 * 넓은 화면에서는 붙어 있고, 좁으면 같은 내용이 서랍 안에 들어간다.
 */
export function CodeStartSidebar({
  view,
  activeSessionId,
  sessions,
  onView,
  onOpenSession,
  onSettings,
  onHide,
  inDrawer = false,
  announce,
}: CodeStartSidebarProps) {
  const id = useId();
  const searchId = `${id}-search`;
  const headingId = `${id}-sessions`;
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SessionFilter>('all');
  const searchToggle = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const shown = filterSessions(sessions, query, filter);
  const filterLabel = FILTERS.find((option) => option.value === filter)?.label ?? '';

  const closeSearch = () => {
    setSearching(false);
    setQuery('');
    searchToggle.current?.focus();
  };

  return (
    <nav className="code-start-side" aria-label="코드 작업 공간" data-in-drawer={inDrawer || undefined}>
      <div className="code-start-side-head">
        <span className="code-start-brand">NEOWAVE</span>
        <Tooltip
          content={inDrawer ? '메뉴 닫기' : <TooltipShortcut label="사이드바 접기" keys={['[']} />}
          placement="bottom"
        >
          <Button
            type="button"
            size="sm"
            shape="square"
            variant="ghost"
            aria-label={inDrawer ? '메뉴 닫기' : '사이드바 접기'}
            aria-keyshortcuts={inDrawer ? undefined : '['}
            onClick={onHide}
          >
            <Icon name={inDrawer ? 'x' : 'panel-left-close'} size={18} />
          </Button>
        </Tooltip>
      </div>

      <Join segmented fill role="group" aria-label="작업 공간" className="code-start-switch">
        <Button size="sm" aria-pressed={view === 'home'} onClick={() => onView('home')}>
          홈
        </Button>
        <Button size="sm" aria-pressed={view !== 'home'} onClick={() => view === 'home' && onView('start')}>
          코드
        </Button>
      </Join>

      <ul className="code-start-nav">
        {NAV.map((item) => (
          <li key={item.view}>
            <button
              type="button"
              className="code-start-nav-link"
              aria-current={view === item.view ? 'page' : undefined}
              onClick={() => onView(item.view)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <section className="code-start-sessions" aria-labelledby={headingId}>
        <div className="code-start-sessions-head">
          <h2 id={headingId}>세션</h2>
          <Tooltip content="세션 찾기" placement="bottom">
            <Button
              ref={searchToggle}
              type="button"
              size="xs"
              shape="square"
              variant="ghost"
              aria-label="세션 찾기"
              aria-expanded={searching}
              aria-controls={searchId}
              onClick={() => {
                if (searching) closeSearch();
                else {
                  setSearching(true);
                  requestAnimationFrame(() => searchInput.current?.focus());
                }
              }}
            >
              <Icon name="search" size={15} />
            </Button>
          </Tooltip>
          <Dropdown
            size="sm"
            align="end"
            menuClassName="code-start-menu"
            items={[
              { key: 'title', type: 'title', label: '상태로 거르기' },
              ...FILTERS.map((option) => ({
                key: option.value,
                icon: <Icon name={option.value === filter ? 'check' : 'square'} size={14} className={option.value === filter ? undefined : 'code-start-menu-blank'} />,
                label: (
                  <>
                    {option.label}
                    {option.value === filter && <span className="nw-sr-only">, 선택됨</span>}
                  </>
                ),
                active: option.value === filter,
                onClick: () => {
                  setFilter(option.value);
                  announce(`세션을 ‘${option.label}’으로 거릅니다.`);
                },
              })),
            ]}
            trigger={
              <Button
                type="button"
                size="xs"
                shape="square"
                variant={filter === 'all' ? 'ghost' : 'soft'}
                aria-label={`상태로 거르기: ${filterLabel}`}
              >
                <Icon name="funnel" size={15} />
              </Button>
            }
          />
        </div>

        {searching && (
          <div id={searchId} className="code-start-search">
            <Input
              ref={searchInput}
              size="sm"
              block
              type="search"
              aria-label="세션 이름으로 찾기"
              placeholder="세션 이름으로 찾기"
              leftIcon={<Icon name="search" size={14} />}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.stopPropagation();
                  closeSearch();
                }
              }}
            />
          </div>
        )}

        {filter !== 'all' && (
          <p className="code-start-filter-note">
            <span>{filterLabel}만 보는 중</span>
            <Button type="button" size="xs" variant="link" onClick={() => setFilter('all')}>
              전체 보기
            </Button>
          </p>
        )}

        {shown.length > 0 ? (
          <ul className="code-start-session-list" aria-labelledby={headingId}>
            {shown.map((session, index) => {
              const active = view === 'session' && session.id === activeSessionId;
              return (
                <li key={session.id} style={{ '--i': index } as React.CSSProperties}>
                  <button
                    type="button"
                    className="code-start-session-link"
                    aria-current={active ? 'page' : undefined}
                    title={session.title}
                    onClick={() => onOpenSession(session.id)}
                  >
                    <Icon name={active ? 'folder-open' : 'folder'} size={17} />
                    <span className="code-start-session-name">{session.title}</span>
                    <SessionStatusMark session={session} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            role="status"
            size="sm"
            align="start"
            className="code-start-side-empty"
            description={query.trim() ? `‘${query.trim()}’에 맞는 세션이 없습니다.` : `${filterLabel} 세션이 없습니다.`}
            actions={
              <Button
                type="button"
                size="xs"
                variant="link"
                inline
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                조건 지우기
              </Button>
            }
          />
        )}
      </section>

      <div className="code-start-user">
        <Avatar size="xs" initials={CODE_USER.initials} color="neutral" />
        <div className="code-start-user-text">
          <span>
            <Badge size="xs" color="neutral">
              {CODE_USER.badge}
            </Badge>
            <strong>{CODE_USER.name}</strong>
          </span>
          <small>{CODE_USER.plan}</small>
        </div>
        <Tooltip content="설정" placement="top">
          <Button type="button" size="sm" shape="square" variant="ghost" aria-label="설정" onClick={onSettings}>
            <Icon name="settings" size={18} />
          </Button>
        </Tooltip>
      </div>
    </nav>
  );
}
