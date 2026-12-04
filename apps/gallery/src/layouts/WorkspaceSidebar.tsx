import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar, Button, Drawer, Icon, Tooltip, TooltipShortcut, type AvatarProps, type IconName } from '@neowave/core';
import './workspace-sidebar.css';

export interface WorkspaceSidebarItem {
  key: string;
  label: string;
  icon: IconName;
  /** 있으면 실제 링크(`<a href>`). 없으면 누를 때 "이 예제에 없는 화면"이라고 알린다 */
  href?: string;
  /** 오른쪽 회색 숫자 — 접히면 숨는다 */
  count?: number;
  /** 강조 배지(읽지 않음 등) — 접히면 아이콘 위 점이 된다 */
  badge?: number;
}

export interface WorkspaceSidebarUser {
  name: string;
  initials: string;
  color?: AvatarProps['color'];
  /** 이름 아래 한 줄 (역할 등) */
  caption?: string;
}

export interface WorkspaceSidebarProps {
  /** 브랜드 마크 옆 워크스페이스 이름 */
  workspace: string;
  items: WorkspaceSidebarItem[];
  /** 지금 화면 — `aria-current="page"` */
  activeKey: string;
  /** '프로젝트' 섹션 */
  projects?: WorkspaceSidebarItem[];
  activeProjectKey?: string;
  user: WorkspaceSidebarUser;
  /** 접힘 상태(제어). 없으면 비제어 — localStorage `nw-workspace-sidebar`, 저장값이 없으면 폭 1200 이상에서 펼친다 */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** 본문 — 사이드바 오른쪽(좁은 화면에서는 하단 탭 바 위)을 채운다. 스크롤은 본문이 맡는다 */
  children: ReactNode;
  className?: string;
}

const STORAGE_KEY = 'nw-workspace-sidebar';
/** 프레임 폭이 이 값 이하면 사이드바 대신 하단 탭 바 + 메뉴 Drawer (칸반의 기존 기준) */
const NARROW = 560;
/** 저장값이 없을 때 프레임 폭이 이 값 이상이면 펼친다 */
const WIDE = 1200;
/** 하단 탭 바에 바로 보이는 항목 수. 나머지는 '메뉴'(Drawer) 안에 있다 */
const TABS = 4;

function readStored(): boolean | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'collapsed' ? true : value === 'expanded' ? false : null;
  } catch {
    return null;
  }
}

function writeStored(collapsed: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? 'collapsed' : 'expanded');
  } catch {
    // 저장하지 못해도(사생활 보호 모드 등) 이번 화면에서는 그대로 동작한다
  }
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || !!target.closest('[role="textbox"]'))
  );
}

/** 접힌 상태에서도 개수·배지가 이름에 들어가게 한다 (보이는 라벨이 이름의 앞부분) */
function accessibleName(item: WorkspaceSidebarItem) {
  const parts = [item.label];
  if (item.count !== undefined) parts.push(`${item.count}개`);
  if (item.badge) parts.push(`새 항목 ${item.badge}개`);
  return parts.length > 1 ? parts.join(', ') : undefined;
}

/**
 * 워크스페이스 사이드바 — 프로젝트 보드·대시보드 03 공용.
 * 펼침(240px: 아이콘 + 라벨 + 개수) ↔ 접힘(72px: 아이콘 + Tooltip, 배지는 점). 토글 버튼과 `[` 단축키.
 * 프레임 폭 560 이하에서는 하단 탭 바(앞 4개 + 메뉴)가 되고, 메뉴는 코어 Drawer로 전체 사이드바를 연다.
 */
export function WorkspaceSidebar({
  workspace,
  items,
  activeKey,
  projects = [],
  activeProjectKey,
  user,
  collapsed: collapsedProp,
  onCollapsedChange,
  children,
  className,
}: WorkspaceSidebarProps) {
  const id = useId();
  const navId = `${id}-nav`;
  const menuId = `${id}-menu`;
  const frameRef = useRef<HTMLDivElement>(null);
  const controlled = collapsedProp !== undefined;
  // null = 아직 모름(첫 측정 전)
  const [innerCollapsed, setInnerCollapsed] = useState<boolean | null>(null);
  const collapsed = controlled ? collapsedProp : (innerCollapsed ?? true);
  const [narrow, setNarrow] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // 첫 그림(저장값·폭으로 정한 상태)은 애니메이션 없이 — 두 프레임 뒤에 transition을 켠다
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');

  const setCollapsed = (next: boolean) => {
    if (!controlled) {
      setInnerCollapsed(next);
      writeStored(next);
    }
    onCollapsedChange?.(next);
  };
  const latest = useRef({ collapsed, narrow, setCollapsed });
  latest.current = { collapsed, narrow, setCollapsed };

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const measure = () => {
      const width = frame.getBoundingClientRect().width;
      setNarrow(width > 0 && width <= NARROW);
      return width;
    };
    const width = measure();
    setInnerCollapsed((current) => current ?? readStored() ?? width < WIDE);
    const observer = new ResizeObserver(() => measure());
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  // 넓어지면 메뉴 Drawer를 닫는다 (사이드바가 다시 보인다)
  useEffect(() => {
    if (!narrow) setMenuOpen(false);
  }, [narrow]);

  // `[` — 접기·펼치기. 입력 중·수정키·좁은 화면·다른 대화상자/서랍이 떠 있을 때(inert)는 무시한다
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '[' || event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const frame = frameRef.current;
      const { collapsed: now, narrow: isNarrow, setCollapsed: set } = latest.current;
      if (!frame || isNarrow || isTyping(event.target) || frame.closest('[inert]')) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      set(!now);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const unavailable = (label: string) => {
    setMessage('');
    requestAnimationFrame(() => setMessage(`‘${label}’ 화면은 이 예제에 포함되어 있지 않습니다.`));
  };

  /** 항목 하나. `folded`면 Tooltip으로 라벨을 보여 준다 */
  const entry = (item: WorkspaceSidebarItem, current: 'page' | 'true' | undefined, folded: boolean, inMenu = false) => {
    const content = (
      <>
        <span className="workspace-sidebar-icon">
          <Icon name={item.icon} size={18} />
          {item.badge ? <span className="workspace-sidebar-dot" /> : null}
        </span>
        <span className="workspace-sidebar-label">{item.label}</span>
        {item.count !== undefined && <span className="workspace-sidebar-count">{item.count}</span>}
        {item.badge ? <span className="workspace-sidebar-badge">{item.badge}</span> : null}
      </>
    );
    const shared = {
      className: 'workspace-sidebar-link',
      'aria-label': accessibleName(item),
      'aria-current': current,
    };
    return (
      <li key={item.key}>
        <Tooltip content={item.label} placement="right" disabled={!folded} className="workspace-sidebar-tip">
          {item.href ? (
            <a href={item.href} {...shared} onClick={inMenu ? () => setMenuOpen(false) : undefined}>
              {content}
            </a>
          ) : (
            <button type="button" {...shared} onClick={() => unavailable(item.label)}>
              {content}
            </button>
          )}
        </Tooltip>
      </li>
    );
  };

  /** 펼친(또는 접힌) 사이드바 내용. 메뉴 Drawer 안에서는 늘 펼친 모양이고 접기 대신 닫기 버튼이 있다 */
  const panel = (inMenu: boolean) => {
    const folded = !inMenu && collapsed;
    const label = collapsed ? '사이드바 펼치기' : '사이드바 접기';
    return (
      <>
        <div className="workspace-sidebar-brand">
          <span className="workspace-sidebar-mark" aria-hidden="true">
            <Icon name="blocks" size={18} />
          </span>
          <span className="workspace-sidebar-label workspace-sidebar-name">{workspace}</span>
          {inMenu && (
            <Button variant="ghost" size="sm" shape="square" aria-label="메뉴 닫기" onClick={() => setMenuOpen(false)}>
              <Icon name="x" size={18} />
            </Button>
          )}
        </div>

        <ul className="workspace-sidebar-list">
          {items.map((item) => entry(item, item.key === activeKey ? 'page' : undefined, folded, inMenu))}
        </ul>

        {projects.length > 0 && (
          <div className="workspace-sidebar-section">
            <p id={`${id}-projects${inMenu ? '-menu' : ''}`} className="workspace-sidebar-heading">
              <span className="workspace-sidebar-label">프로젝트</span>
            </p>
            <ul
              className="workspace-sidebar-list workspace-sidebar-projects"
              aria-labelledby={`${id}-projects${inMenu ? '-menu' : ''}`}
            >
              {projects.map((project) =>
                entry(project, project.key === activeProjectKey ? 'true' : undefined, folded, inMenu),
              )}
            </ul>
          </div>
        )}

        <div className="workspace-sidebar-foot">
          <ul className="workspace-sidebar-list">
            {entry({ key: 'settings', label: '설정', icon: 'settings' }, undefined, folded, inMenu)}
          </ul>
          <Tooltip content={user.name} placement="right" disabled={!folded} className="workspace-sidebar-tip">
            <div className="workspace-sidebar-user">
              <span className="workspace-sidebar-icon">
                <Avatar size="xs" initials={user.initials} color={user.color} status="online" />
              </span>
              <span className="workspace-sidebar-label workspace-sidebar-user-text">
                <strong>{user.name}</strong>
                {user.caption && <small>{user.caption}</small>}
              </span>
            </div>
          </Tooltip>
          {!inMenu && (
            <Tooltip
              content={<TooltipShortcut label={label} keys={['[']} />}
              placement="right"
              disabled={!collapsed}
              className="workspace-sidebar-tip"
            >
              <button
                type="button"
                className="workspace-sidebar-link workspace-sidebar-toggle"
                aria-label={label}
                aria-expanded={!collapsed}
                aria-controls={navId}
                aria-keyshortcuts="["
                onClick={() => setCollapsed(!collapsed)}
              >
                <span className="workspace-sidebar-icon">
                  <Icon name={collapsed ? 'panel-left-open' : 'panel-left-close'} size={18} />
                </span>
                <span className="workspace-sidebar-label">접기</span>
                <kbd className="workspace-sidebar-kbd" aria-hidden="true">
                  [
                </kbd>
              </button>
            </Tooltip>
          )}
        </div>
      </>
    );
  };

  const tabs = items.slice(0, TABS);
  const moreBadge = items.slice(TABS).some((item) => item.badge);

  return (
    <div ref={frameRef} className={['workspace-sidebar-frame', className].filter(Boolean).join(' ')}>
      <Drawer
        className="workspace-sidebar-drawer"
        open={narrow && menuOpen}
        onOpenChange={setMenuOpen}
        sidebar={
          narrow ? (
            <nav className="workspace-sidebar" aria-label="워크스페이스">
              {panel(true)}
            </nav>
          ) : null
        }
        sidebarClassName="workspace-sidebar-drawer-panel"
        sidebarProps={{ id: menuId, 'aria-label': `${workspace} 메뉴` }}
      >
        <div
          className="workspace-sidebar-app"
          data-collapsed={(!narrow && collapsed) || undefined}
          data-narrow={narrow || undefined}
          data-ready={ready || undefined}
        >
          {narrow ? (
            <nav key="tabbar" className="workspace-sidebar-tabbar" aria-label="워크스페이스">
              <ul className="workspace-sidebar-tabs">
                {tabs.map((item) => entry(item, item.key === activeKey ? 'page' : undefined, false))}
                <li>
                  <button
                    type="button"
                    className="workspace-sidebar-link"
                    aria-haspopup="dialog"
                    aria-expanded={menuOpen}
                    aria-controls={menuId}
                    aria-label={moreBadge ? '메뉴, 새 항목 있음' : undefined}
                    onClick={() => setMenuOpen(true)}
                  >
                    <span className="workspace-sidebar-icon">
                      <Icon name="menu" size={18} />
                      {moreBadge && <span className="workspace-sidebar-dot" />}
                    </span>
                    <span className="workspace-sidebar-label">메뉴</span>
                  </button>
                </li>
              </ul>
            </nav>
          ) : (
            <nav key="sidebar" id={navId} className="workspace-sidebar" aria-label="워크스페이스">
              {panel(false)}
            </nav>
          )}
          {children}
        </div>
      </Drawer>
      {/* 서랍이 본문을 inert로 만들어도 들리도록 Drawer 바깥에 둔다 */}
      <div className="nw-sr-only" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </div>
  );
}
