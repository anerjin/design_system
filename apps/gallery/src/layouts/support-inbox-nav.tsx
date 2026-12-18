import { useState } from 'react';
import { Avatar, AvatarLabel, Badge, Button, Dropdown, Icon, Indicator, Menu, Popover, PopoverContent, PopoverTrigger, Status, type AvatarStatus, type MenuItem } from '@neowave/core';
import { NotificationCenterModule, type Notice } from '../modules/NotificationCenterModule';
import { layoutPage } from '../shared/hash';
import { AGENTS } from './helpdesk-data';
import { VIEWS, countOpen, type Conversation, type InboxView } from './support-inbox-data';

/* 상담 받은편지함의 왼쪽 — 앱 줄(다른 업무 화면 · 알림 · 내 상태)과 보기 목록(내 담당 · 팀 · 내 보기 · 공유 보기).
 * 내 계정(InboxAccount)은 앱 줄 아래나, 헤더가 있는 화면이면 헤더 오른쪽에 둔다. */

const MY_STATUS: { id: AvatarStatus; label: string; color?: 'success' | 'warning' }[] = [
  { id: 'online', label: '상담 가능', color: 'success' },
  { id: 'away', label: '자리 비움', color: 'warning' },
  { id: 'offline', label: '상담 종료' },
];

/** 다른 업무 화면 — 모두 이미 있는 레이아웃으로 간다 */
const APPS: MenuItem[] = [
  { id: 'crm', label: '고객 관리', icon: <Icon name="contact" size={18} />, href: layoutPage('NW-L-CRM') },
  { id: 'report', label: '보고서', icon: <Icon name="chart-column" size={18} />, href: layoutPage('NW-L-DASHBOARD-02') },
  { id: 'help', label: '도움말 글', icon: <Icon name="book-open" size={18} />, href: layoutPage('NW-L-HELP-CENTER') },
  { id: 'admin', label: '사용자 관리', icon: <Icon name="shield-check" size={18} />, href: layoutPage('NW-L-ADMIN-USERS') },
];

const MY_EMAIL = 'seoyeon.kim@neowave.example';

export interface InboxAccountProps {
  /** rail 아바타와 상태만. header 이름 · 이메일까지, 메뉴에 계정 설정 · 로그아웃 */
  place: 'rail' | 'header';
  /** header에서 아바타만(좁은 화면) */
  compact?: boolean;
}

/** 로그인한 사람 — 상담 상태 바꾸기, 헤더에서는 계정 메뉴도 */
export function InboxAccount({ place, compact = false }: InboxAccountProps) {
  const [status, setStatus] = useState<AvatarStatus>('online');
  const me = AGENTS[0];
  const label = MY_STATUS.find((item) => item.id === status)?.label;
  const header = place === 'header';
  const avatar = <Avatar size="xs" initials={me.initials} alt="" status={status} />;

  return (
    <Dropdown
      placement={header ? 'bottom' : 'right'}
      align="end"
      size="sm"
      trigger={
        header && !compact ? (
          <Button variant="ghost" aria-label={`내 계정: ${me.name}, ${label}`} rightIcon={<Icon name="chevron-down" size={14} />}>
            <AvatarLabel avatar={avatar} title={me.name} description={MY_EMAIL} />
          </Button>
        ) : (
          <Button size="sm" variant="ghost" shape="circle" aria-label={header ? `내 계정: ${me.name}, ${label}` : `내 상태: ${label}`} title={`${me.name} · ${label}`}>
            {avatar}
          </Button>
        )
      }
      items={[
        { key: 'me', type: 'title', label: header && !compact ? '상담 상태' : me.name },
        ...MY_STATUS.map((item) => ({
          key: item.id,
          label: item.label,
          icon: <Status color={item.color} />,
          active: item.id === status,
          onClick: () => setStatus(item.id),
        })),
        ...(header
          ? [
              { key: 'line', type: 'divider' as const },
              { key: 'settings', label: '계정 설정', icon: <Icon name="settings" size={16} />, href: layoutPage('NW-L-SETTINGS') },
              { key: 'logout', label: '로그아웃', icon: <Icon name="log-out" size={16} />, href: layoutPage('NW-L-LOGIN-1') },
            ]
          : []),
      ]}
    />
  );
}

export interface InboxRailProps {
  /** 이 화면의 PAGE ID — 받은편지함 항목이 가리킨다 */
  pageId: string;
  notices: Notice[];
  onNotice: (notice: Notice) => void;
  /** 아래에 내 상태를 둔다. 헤더에 계정이 있으면 false @default true */
  account?: boolean;
}

export function InboxRail({ pageId, notices, onNotice, account = true }: InboxRailProps) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const fresh = !seen && notices.some((item) => !item.read);
  const apps: MenuItem[] = [
    { id: 'inbox', label: '받은편지함', icon: <Icon name="inbox" size={18} />, href: layoutPage(pageId), active: true },
    ...APPS,
  ];

  return (
    <div className="support-inbox-rail">
      <nav aria-label="업무 화면">
        <Menu variant="plain" rail items={apps} />
      </nav>
      <div className="support-inbox-rail-foot">
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setSeen(true);
          }}
        >
          <PopoverTrigger
            render={
              <Button size="sm" variant="ghost" shape="square" aria-label={fresh ? '알림, 새 소식 있음' : '알림'} title="알림">
                <Indicator as="span" offset="inset" item={fresh ? <Badge dot size="xs" color="error" /> : undefined}>
                  <Icon name="bell" size={18} />
                </Indicator>
              </Button>
            }
          />
          <PopoverContent side="right" align="end" size="lg" title="알림" className="support-inbox-notices">
            <NotificationCenterModule
              initialItems={notices}
              onOpen={(notice) => {
                setOpen(false);
                onNotice(notice);
              }}
            />
          </PopoverContent>
        </Popover>
        {account && <InboxAccount place="rail" />}
      </div>
    </div>
  );
}

const GROUPS: { id: InboxView['group']; label: string }[] = [
  { id: 'team', label: '팀 받은편지함' },
  { id: 'mine', label: '내 보기' },
  { id: 'shared', label: '공유 보기' },
];

export interface InboxNavProps {
  conversations: Conversation[];
  viewId: string;
  onView: (id: string) => void;
  onNew: () => void;
  onSearch: () => void;
  titleId: string;
  /** 위에 "받은편지함" 제목과 검색 버튼. 탭 안에 놓여 탭 이름이 제목이면 false @default true */
  heading?: boolean;
}

export function InboxNav({ conversations, viewId, onView, onNew, onSearch, titleId, heading = true }: InboxNavProps) {
  const toItem = (view: InboxView): MenuItem => {
    const count = countOpen(conversations, view);
    return {
      id: view.id,
      label: view.label,
      icon: view.icon && <Icon name={view.icon} size={16} />,
      trailing: count ? <Badge size="sm" count={count} aria-label={`열린 대화 ${count}건`} /> : undefined,
      active: view.id === viewId,
      current: 'true',
      onClick: () => onView(view.id),
    };
  };

  return (
    <nav className="support-inbox-nav" aria-labelledby={heading ? titleId : undefined} aria-label={heading ? undefined : '보기 목록'}>
      {heading && (
        <header className="support-inbox-head">
          <h1 id={titleId}>받은편지함</h1>
          <Button size="sm" variant="ghost" shape="square" aria-label="대화 검색" title="대화 검색 (/)" aria-keyshortcuts="/" onClick={onSearch}>
            <Icon name="search" size={16} />
          </Button>
        </header>
      )}
      <div className="support-inbox-nav-scroll">
        <Menu
          variant="plain"
          size="sm"
          truncate
          items={[
            { id: 'new', label: '새 대화', icon: <Icon name="plus" size={16} />, onClick: onNew },
            ...VIEWS.filter((view) => view.group === 'main').map(toItem),
            ...GROUPS.map<MenuItem>((group) => ({
              id: group.id,
              label: group.label,
              defaultOpen: true,
              children: VIEWS.filter((view) => view.group === group.id).map(toItem),
            })),
          ]}
        />
      </div>
    </nav>
  );
}
