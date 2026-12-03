import './users-admin.css';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  AutoHeight,
  Avatar,
  Badge,
  Button,
  Dropdown,
  Fieldset,
  Icon,
  Input,
  Label,
  Modal,
  Select,
  SlidingNumber,
  Table,
  Tabs,
  cx,
  type SortConfig,
  type TableColumn,
} from '@neowave/core';

type Role = 'admin' | 'member' | 'viewer';
type Status = 'active' | 'invited' | 'inactive';

interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: Status;
  /** null이면 아직 한 번도 로그인하지 않았다 (초대 대기) */
  lastSeen: number | null;
}

interface Filters {
  query: string;
  role: 'all' | Role;
  status: 'all' | Status;
}

const ROLES: { value: Role; label: string; hint: string }[] = [
  { value: 'admin', label: '관리자', hint: '사용자·결제·보안 설정까지 관리합니다.' },
  { value: 'member', label: '멤버', hint: '프로젝트를 만들고 편집합니다.' },
  { value: 'viewer', label: '뷰어', hint: '읽기 전용으로 둘러보고 댓글을 남깁니다.' },
];
const ROLE_OPTIONS = ROLES.map(({ value, label }) => ({ value, label }));
const roleLabel = (role: Role) => ROLES.find((item) => item.value === role)?.label ?? role;

const STATUS: Record<Status, { label: string; color?: 'success' | 'info' }> = {
  active: { label: '활성', color: 'success' },
  invited: { label: '초대됨', color: 'info' },
  inactive: { label: '비활성' },
};
const STATUS_TABS: { key: Filters['status']; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'active', label: '활성' },
  { key: 'invited', label: '초대됨' },
  { key: 'inactive', label: '비활성' },
];

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const now = Date.now();
const DOMAIN = 'neowave.example';

const seed: User[] = [
  { id: 'u01', name: '김서준', email: `seojun.kim@${DOMAIN}`, role: 'admin', status: 'active', lastSeen: now - 4 * MIN },
  { id: 'u02', name: '이하윤', email: `hayun.lee@${DOMAIN}`, role: 'admin', status: 'active', lastSeen: now - 2 * HOUR },
  { id: 'u03', name: '박지호', email: `jiho.park@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 26 * HOUR },
  { id: 'u04', name: '정민재', email: `minjae.jung@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 35 * MIN },
  { id: 'u05', name: '강소율', email: `soyul.kang@${DOMAIN}`, role: 'viewer', status: 'invited', lastSeen: null },
  { id: 'u06', name: '조현우', email: `hyunwoo.cho@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 6 * HOUR },
  { id: 'u07', name: '최유나', email: `yuna.choi@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 3 * DAY },
  { id: 'u08', name: '윤채원', email: `chaewon.yoon@${DOMAIN}`, role: 'viewer', status: 'active', lastSeen: now - 12 * DAY },
  { id: 'u09', name: '장도윤', email: `doyun.jang@${DOMAIN}`, role: 'member', status: 'inactive', lastSeen: now - 94 * DAY },
  { id: 'u10', name: '임서아', email: `seoa.lim@${DOMAIN}`, role: 'member', status: 'invited', lastSeen: null },
  { id: 'u11', name: '한지민', email: `jimin.han@${DOMAIN}`, role: 'viewer', status: 'active', lastSeen: now - 8 * DAY },
  { id: 'u12', name: '오태양', email: `taeyang.oh@${DOMAIN}`, role: 'viewer', status: 'inactive', lastSeen: now - 41 * DAY },
];

const ALL: Filters = { query: '', role: 'all', status: 'all' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const matchesSearch = (user: User, filters: Filters) => {
  const query = filters.query.trim().toLowerCase();
  return (
    (filters.role === 'all' || user.role === filters.role) &&
    (!query || user.name.toLowerCase().includes(query) || user.email.includes(query))
  );
};
const matchesAll = (user: User, filters: Filters) =>
  matchesSearch(user, filters) && (filters.status === 'all' || user.status === filters.status);

const rtf = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });
const fullDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

function relative(time: number) {
  const diff = time - Date.now();
  const minutes = Math.round(diff / MIN);
  if (minutes > -1) return '방금 전';
  if (minutes > -60) return rtf.format(minutes, 'minute');
  const hours = Math.round(diff / HOUR);
  if (hours > -24) return rtf.format(hours, 'hour');
  const days = Math.round(diff / DAY);
  if (days > -7) return rtf.format(days, 'day');
  if (days > -30) return rtf.format(Math.round(days / 7), 'week');
  if (days > -365) return rtf.format(Math.round(days / 30), 'month');
  return rtf.format(Math.round(days / 365), 'year');
}

/** 한글 이름은 끝 두 글자, 영문(초대 직후 메일 아이디)은 앞 두 글자 */
const initialsOf = (name: string) => (/[가-힣]/.test(name) ? name.slice(-2) : name.slice(0, 2));

/** 검색어와 겹치는 부분을 <mark>로 감싼다 */
function mark(text: string, query: string): ReactNode {
  const needle = query.trim().toLowerCase();
  const at = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="users-admin-mark">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

/** 한 명이면 이름, 여럿이면 인원수. 뒤에 붙는 조사는 둘 다 받침이 있다(님을 · 명을) */
const subject = (list: User[]) => (list.length === 1 ? `${list[0].name} 님` : `${list.length}명`);

type Confirm = { kind: 'delete' | 'deactivate'; targets: User[] };

export function UsersAdminModule() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const removal = useRef(0);
  const lastCount = useRef(0);
  const lastConfirm = useRef<Confirm | null>(null);

  const [users, setUsers] = useState(seed);
  const [filters, setFilters] = useState<Filters>(ALL);
  const [sort, setSort] = useState<SortConfig>();
  const [selected, setSelected] = useState<string[]>([]);
  const [flash, setFlash] = useState<{ ids: string[]; n: number; fresh: boolean }>({ ids: [], n: 0, fresh: false });
  const [leaving, setLeaving] = useState<string[]>([]);
  const [message, setMessage] = useState<{ n: number; text: string; undo?: User[] } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('member');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [compact, setCompact] = useState(false);

  // 좁은 카드에서는 일괄 작업 버튼을 아이콘만 남긴다 (표의 쌓인 배치는 CSS 컨테이너 쿼리가 맡는다)
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setCompact(node.clientWidth < 520));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const searched = users.filter((user) => matchesSearch(user, filters));
  const visible = searched.filter((user) => filters.status === 'all' || user.status === filters.status);
  const filtersActive = filters.query.trim() !== '' || filters.role !== 'all' || filters.status !== 'all';
  const selectedUsers = users.filter((user) => selected.includes(user.id));
  const count = selectedUsers.length;
  // 바가 내려가는 동안에도 마지막 인원수를 보여 준다
  if (count) lastCount.current = count;
  const allInactive = count > 0 && selectedUsers.every((user) => user.status === 'inactive');
  const commonRole = count > 0 && selectedUsers.every((user) => user.role === selectedUsers[0].role) ? selectedUsers[0].role : null;
  if (confirm) lastConfirm.current = confirm;
  const shownConfirm = confirm ?? lastConfirm.current;

  /** 필터를 바꾸면 더는 보이지 않는 행은 선택에서 뺀다 — 일괄 작업이 숨은 사용자에게 닿지 않게 */
  const updateFilters = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const keep = new Set(users.filter((user) => matchesAll(user, next)).map((user) => user.id));
    setSelected((current) => current.filter((key) => keep.has(key)));
  };

  const announce = (text: string, undo?: User[]) => setMessage((current) => ({ n: (current?.n ?? 0) + 1, text, undo }));

  const flashRows = (ids: string[], fresh = false) => {
    const n = flash.n + 1;
    setFlash({ ids, n, fresh });
    later(() => setFlash((current) => (current.n === n ? { ...current, ids: [] } : current)), 1600);
  };

  /** 일괄 작업 뒤에는 바가 사라지므로 포커스를 표의 전체 선택으로 옮긴다 */
  const focusTable = () =>
    requestAnimationFrame(() =>
      (root.current?.querySelector<HTMLElement>('thead .nw-table__select input') ?? searchRef.current)?.focus(),
    );

  const clearSelection = () => {
    setSelected([]);
    focusTable();
  };

  const changeRole = (user: User, role: Role) => {
    setUsers((list) => list.map((item) => (item.id === user.id ? { ...item, role } : item)));
    flashRows([user.id]);
    announce(`${user.name} 님의 역할을 ${roleLabel(role)}로 바꿨습니다.`);
  };

  const bulkRole = (role: Role) => {
    const ids = selectedUsers.map((user) => user.id);
    setUsers((list) => list.map((item) => (ids.includes(item.id) ? { ...item, role } : item)));
    flashRows(ids);
    announce(`${subject(selectedUsers)}의 역할을 ${roleLabel(role)}로 바꿨습니다.`);
    clearSelection();
  };

  const setStatusFor = (targets: User[], status: Status) => {
    const ids = targets.map((user) => user.id);
    setConfirm(null);
    setUsers((list) => list.map((item) => (ids.includes(item.id) ? { ...item, status } : item)));
    flashRows(ids);
    announce(
      status === 'inactive'
        ? `${subject(targets)}을 비활성화했습니다. 다시 활성화할 때까지 로그인할 수 없습니다.`
        : `${subject(targets)}을 다시 활성화했습니다.`,
    );
    clearSelection();
  };

  const remove = (targets: User[]) => {
    const ids = targets.map((user) => user.id);
    const snapshot = users;
    const token = ++removal.current;
    setConfirm(null);
    setLeaving(ids);
    // 행이 흐려지며 밀려난 뒤 목록에서 뺀다 (퇴장은 instant)
    later(() => {
      if (removal.current !== token) return;
      setUsers((list) => list.filter((item) => !ids.includes(item.id)));
      setLeaving([]);
    }, 140);
    announce(`${subject(targets)}을 삭제했습니다.`, snapshot);
    clearSelection();
  };

  const undo = () => {
    if (!message?.undo) return;
    const restored = message.undo;
    removal.current += 1;
    setLeaving([]);
    setUsers(restored);
    flashRows(restored.filter((user) => !users.some((item) => item.id === user.id)).map((user) => user.id));
    announce('삭제를 되돌렸습니다.');
    focusTable();
  };

  const openInvite = () => {
    setEmail('');
    setInviteRole('member');
    setError('');
    setInviteOpen(true);
  };

  const invite = () => {
    const address = email.trim().toLowerCase();
    const problem = !address
      ? '이메일 주소를 입력해 주세요.'
      : !EMAIL.test(address)
        ? '이메일 형식이 올바르지 않습니다. 예: name@company.com'
        : users.some((user) => user.email === address)
          ? '이미 워크스페이스에 있는 사용자입니다.'
          : '';
    if (problem) {
      setError(problem);
      setAttempt((value) => value + 1);
      emailRef.current?.focus();
      return;
    }
    const user: User = {
      id: crypto.randomUUID(),
      name: address.split('@')[0],
      email: address,
      role: inviteRole,
      status: 'invited',
      lastSeen: null,
    };
    setUsers((list) => [user, ...list]);
    // 지금 필터에 걸리지 않으면 필터를 풀어 새 행이 보이게 한다
    if (!matchesAll(user, filters)) updateFilters(ALL);
    flashRows([user.id], true);
    announce(`${address} 주소로 초대 메일을 보냈습니다.`);
    setInviteOpen(false);
  };

  const columns: TableColumn<User>[] = [
    {
      key: 'name',
      label: '이름',
      sortable: true,
      sortFn: (a, b) => a.name.localeCompare(b.name, 'ko'),
      render: (_, user) => (
        <span className="users-admin-person">
          <Avatar size="xs" color={user.status === 'invited' ? 'secondary' : 'neutral'} initials={initialsOf(user.name)} />
          <strong className="users-admin-name">{mark(user.name, filters.query)}</strong>
        </span>
      ),
    },
    {
      key: 'email',
      label: '이메일',
      render: (_, user) => <span className="users-admin-email">{mark(user.email, filters.query)}</span>,
    },
    {
      key: 'role',
      label: '역할',
      render: (_, user) => (
        <Select
          size="sm"
          className="users-admin-role"
          aria-label={`${user.name} 역할`}
          value={user.role}
          options={ROLE_OPTIONS}
          onChange={(event) => changeRole(user, event.target.value as Role)}
        />
      ),
    },
    {
      key: 'status',
      label: '상태',
      render: (_, user) => (
        <Badge size="sm" variant="soft" color={STATUS[user.status].color} className="users-admin-status">
          {STATUS[user.status].label}
        </Badge>
      ),
    },
    {
      key: 'lastSeen',
      label: '마지막 접속',
      sortable: true,
      // 오래된 순(오름차순). 한 번도 접속하지 않은 사용자가 맨 앞
      sortFn: (a, b) => (a.lastSeen ?? 0) - (b.lastSeen ?? 0),
      render: (_, user) =>
        user.lastSeen === null ? (
          <span className="users-admin-seen">접속 기록 없음</span>
        ) : (
          <time
            className="users-admin-seen"
            dateTime={new Date(user.lastSeen).toISOString()}
            title={fullDate.format(user.lastSeen)}
          >
            {relative(user.lastSeen)}
          </time>
        ),
    },
  ];

  const results = visible.length ? (
    <Table
      className="users-admin-table"
      aria-label="사용자 목록"
      size="sm"
      hoverable
      selectable
      animateSort
      columns={columns}
      data={visible}
      rowKey={(user) => user.id}
      selectedRowKeys={selected}
      onSelectionChange={setSelected}
      sortConfig={sort}
      onSortChange={(key, direction) => setSort({ key, direction })}
      rowClassName={(user) =>
        cx(
          user.status === 'inactive' && 'users-admin-row-inactive',
          flash.ids.includes(user.id) && (flash.n % 2 ? 'users-admin-flash-a' : 'users-admin-flash-b'),
          flash.fresh && flash.ids.includes(user.id) && 'users-admin-row-new',
          leaving.includes(user.id) && 'users-admin-row-leaving',
        )
      }
    />
  ) : (
    <div className="users-admin-empty">
      <span className="users-admin-empty-icon" aria-hidden="true">
        <Icon name={users.length ? 'search' : 'users'} size={22} />
      </span>
      {users.length ? (
        <>
          <strong>조건에 맞는 사용자가 없습니다</strong>
          <p className="module-muted">
            {filters.query.trim() ? `‘${filters.query.trim()}’ 검색어나 ` : ''}필터를 바꾸거나 초기화해 보세요.
          </p>
          <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={() => updateFilters(ALL)}>
            필터 초기화
          </Button>
        </>
      ) : (
        <>
          <strong>사용자가 없습니다</strong>
          <p className="module-muted">팀원을 초대해 워크스페이스를 함께 쓰세요.</p>
          <Button size="sm" color="primary" leftIcon={<Icon name="user-round-plus" size={14} />} onClick={openInvite}>
            사용자 초대
          </Button>
        </>
      )}
    </div>
  );

  const actionLabel = (label: string) => (compact ? { 'aria-label': label, title: label, shape: 'square' as const } : {});

  return (
    <div className="users-admin" ref={root}>
      <div className="users-admin-toolbar">
        <Input
          ref={searchRef}
          type="search"
          size="sm"
          className="users-admin-search"
          aria-label="이름 또는 이메일로 검색"
          placeholder="이름 또는 이메일 검색"
          leftIcon={<Icon name="search" size={16} />}
          rightIcon={
            filters.query ? (
              <Button
                size="xs"
                variant="ghost"
                shape="circle"
                className="users-admin-clear"
                aria-label="검색어 지우기"
                onClick={() => {
                  updateFilters({ query: '' });
                  searchRef.current?.focus();
                }}
              >
                <Icon name="x" size={12} />
              </Button>
            ) : undefined
          }
          value={filters.query}
          onChange={(event) => updateFilters({ query: event.target.value })}
        />
        <Select
          size="sm"
          className="users-admin-role-filter"
          aria-label="역할로 거르기"
          value={filters.role}
          options={[{ value: 'all', label: '모든 역할' }, ...ROLE_OPTIONS]}
          onChange={(event) => updateFilters({ role: event.target.value as Filters['role'] })}
        />
        <Button size="sm" color="primary" leftIcon={<Icon name="user-round-plus" size={16} />} onClick={openInvite}>
          초대
        </Button>
      </div>

      <AutoHeight>
        <Tabs
          size="sm"
          className="users-admin-tabs"
          activeKey={filters.status}
          onChange={(key) => updateFilters({ status: key as Filters['status'] })}
          contentClassName="users-admin-panels"
          items={STATUS_TABS.map((tab) => ({
            key: tab.key,
            label: tab.label,
            badge: (
              <Badge size="xs" variant="soft">
                {tab.key === 'all' ? searched.length : searched.filter((user) => user.status === tab.key).length}
              </Badge>
            ),
            content: tab.key === filters.status ? results : null,
          }))}
        />
      </AutoHeight>

      <div className="users-admin-foot">
        <div className="users-admin-summary">
          <p className="users-admin-count" aria-live="polite" aria-atomic="true">
            {filtersActive ? `전체 ${users.length}명 중 ${visible.length}명 표시` : `사용자 ${users.length}명`}
          </p>
          {filtersActive && visible.length > 0 && (
            <Button size="xs" variant="ghost" onClick={() => updateFilters(ALL)}>
              필터 초기화
            </Button>
          )}
        </div>
        <div className="users-admin-result">
          <p className="users-admin-message" role="status">
            {message && (
              <span key={message.n} className="users-admin-message-text">
                <Icon name="circle-check" size={14} />
                {message.text}
              </span>
            )}
          </p>
          {message?.undo && (
            <Button size="xs" variant="ghost" onClick={undo}>
              되돌리기
            </Button>
          )}
        </div>
      </div>

      {/* 선택이 생기면 카드 아래에서 올라오고, 선택이 비면 내려간다 */}
      <div className="users-admin-dock">
        <div
          className="users-admin-bulk"
          data-open={count > 0 || undefined}
          role="region"
          aria-label="선택한 사용자 일괄 작업"
          onKeyDown={(event) => {
            if (event.key === 'Escape') clearSelection();
          }}
        >
          <span className="users-admin-bulk-count">
            <span className="users-admin-bulk-num">
              <SlidingNumber value={count || lastCount.current} />
            </span>
            명 선택됨
          </span>
          <Button
            size="sm"
            variant="ghost"
            shape="square"
            aria-label="선택 해제"
            title="선택 해제 (Esc)"
            onClick={clearSelection}
          >
            <Icon name="x" size={16} />
          </Button>
          <div className="users-admin-bulk-actions">
            <Dropdown
              placement="top"
              align="end"
              size="sm"
              menuClassName="users-admin-role-menu"
              trigger={
                <Button
                  as="div"
                  role="button"
                  tabIndex={0}
                  size="sm"
                  variant="ghost"
                  className="nw-dropdown__trigger"
                  aria-haspopup="true"
                  leftIcon={compact ? undefined : <Icon name="user-round" size={16} />}
                  rightIcon={<Icon name="chevron-down" size={14} />}
                >
                  {compact ? '역할' : '역할 변경'}
                </Button>
              }
              items={[
                { key: 'title', type: 'title', label: `${count || lastCount.current}명의 역할` },
                ...ROLES.map((role) => ({
                  key: role.value,
                  label: role.label,
                  active: commonRole === role.value,
                  icon: <Icon name={commonRole === role.value ? 'check' : 'user-round'} size={14} />,
                  onClick: () => bulkRole(role.value),
                })),
              ]}
            />
            {allInactive ? (
              <Button
                size="sm"
                variant="ghost"
                leftIcon={compact ? undefined : <Icon name="circle-check" size={16} />}
                {...actionLabel('활성화')}
                onClick={() => setStatusFor(selectedUsers, 'active')}
              >
                {compact ? <Icon name="circle-check" size={16} /> : '활성화'}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                leftIcon={compact ? undefined : <Icon name="lock" size={16} />}
                {...actionLabel('비활성화')}
                onClick={() =>
                  setConfirm({ kind: 'deactivate', targets: selectedUsers.filter((user) => user.status !== 'inactive') })
                }
              >
                {compact ? <Icon name="lock" size={16} /> : '비활성화'}
              </Button>
            )}
            <Button
              size="sm"
              variant="soft"
              color="error"
              leftIcon={compact ? undefined : <Icon name="trash-2" size={16} />}
              {...actionLabel('삭제')}
              onClick={() => setConfirm({ kind: 'delete', targets: selectedUsers })}
            >
              {compact ? <Icon name="trash-2" size={16} /> : '삭제'}
            </Button>
          </div>
        </div>
      </div>

      {/* 비활성화·삭제 확인 */}
      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        size="sm"
        title={
          shownConfirm?.kind === 'delete'
            ? `사용자 ${shownConfirm.targets.length}명을 삭제할까요?`
            : `사용자 ${shownConfirm?.targets.length ?? 0}명을 비활성화할까요?`
        }
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(null)}>
              취소
            </Button>
            {shownConfirm?.kind === 'delete' ? (
              <Button color="error" onClick={() => confirm && remove(confirm.targets)}>
                삭제
              </Button>
            ) : (
              <Button color="primary" onClick={() => confirm && setStatusFor(confirm.targets, 'inactive')}>
                비활성화
              </Button>
            )}
          </>
        }
      >
        <ul className="users-admin-confirm-list" aria-label="대상 사용자">
          {shownConfirm?.targets.slice(0, 4).map((user) => (
            <li key={user.id}>
              <Avatar size="xs" initials={initialsOf(user.name)} />
              <span className="users-admin-confirm-name">
                <strong>{user.name}</strong>
                <span className="module-small">{user.email}</span>
              </span>
            </li>
          ))}
          {(shownConfirm?.targets.length ?? 0) > 4 && (
            <li className="module-small">외 {(shownConfirm?.targets.length ?? 0) - 4}명</li>
          )}
        </ul>
        <p className="module-note">
          {shownConfirm?.kind === 'delete'
            ? '삭제한 사용자는 워크스페이스에 접근할 수 없고, 소유한 문서는 관리자에게 넘어갑니다.'
            : '비활성화한 사용자는 로그인할 수 없습니다. 데이터는 그대로 남고 언제든 다시 활성화할 수 있습니다.'}
        </p>
      </Modal>

      {/* 초대 */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onOpen={() => requestAnimationFrame(() => emailRef.current?.focus())}
        size="sm"
        title="사용자 초대"
        footer={
          <>
            <Button variant="surface" onClick={() => setInviteOpen(false)}>
              취소
            </Button>
            <Button color="primary" type="submit" form={`${id}-invite`} leftIcon={<Icon name="send" size={16} />}>
              초대 보내기
            </Button>
          </>
        }
      >
        <form
          id={`${id}-invite`}
          className="module-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            invite();
          }}
        >
          <Fieldset>
            <Label htmlFor={`${id}-email`} required>
              이메일
            </Label>
            <div className="users-admin-field" data-shake={error ? (attempt % 2 ? 'a' : 'b') : undefined}>
              <Input
                ref={emailRef}
                id={`${id}-email`}
                type="email"
                inputMode="email"
                autoComplete="off"
                placeholder="name@company.com"
                value={email}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-email-hint`}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
              />
            </div>
            <Fieldset.Hint
              id={`${id}-email-hint`}
              className={error ? 'users-admin-error' : undefined}
              aria-live="polite"
            >
              {error || '초대 링크는 7일 동안 유효합니다.'}
            </Fieldset.Hint>
          </Fieldset>
          <Fieldset>
            <Label htmlFor={`${id}-role`}>역할</Label>
            <Select
              id={`${id}-role`}
              value={inviteRole}
              options={ROLE_OPTIONS}
              aria-describedby={`${id}-role-hint`}
              onChange={(event) => setInviteRole(event.target.value as Role)}
            />
            <Fieldset.Hint id={`${id}-role-hint`}>{ROLES.find((role) => role.value === inviteRole)?.hint}</Fieldset.Hint>
          </Fieldset>
        </form>
      </Modal>
    </div>
  );
}
