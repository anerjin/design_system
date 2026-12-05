import './users-admin.css';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  ActionBar,
  Alert,
  AutoHeight,
  Avatar,
  AvatarLabel,
  Badge,
  Button,
  DescriptionList,
  Dropdown,
  EmptyState,
  Fieldset,
  FilterBar,
  HighlightText,
  Icon,
  Input,
  Label,
  Modal,
  Select,
  Table,
  Tabs,
  Timeline,
  cx,
  type TimelineItem,
  type SortConfig,
  type TableColumn,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { useElementWidth } from '../shared/size';
import { dateTime, longDate, relativeTime } from '../shared/time';
import { emailError } from '../shared/validate';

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
  team: string;
  /** 가입(초대)한 때 */
  joinedAt: number;
  /** 2단계 인증을 켰는지 */
  twoFactor: boolean;
}

/** 상세 시트의 최근 활동 한 줄 */
interface UserEvent {
  id: string;
  at: number;
  text: string;
}

export type UsersAdminUser = User;

export interface UsersAdminModuleProps {
  /**
   * 이름을 누르면 오른쪽에서 상세 시트(역할·팀·보안·최근 활동, 비활성화·삭제)가 열린다 — 관리 화면(NW-L-ADMIN-USERS)용
   * @default false
   */
  details?: boolean;
  /** 사용자 목록이 바뀔 때마다 — 화면 위 지표·내보내기에 쓴다 */
  onUsersChange?: (users: readonly UsersAdminUser[]) => void;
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
export const roleLabel = (role: Role) => ROLES.find((item) => item.value === role)?.label ?? role;

const STATUS: Record<Status, { label: string; color?: 'success' | 'info' }> = {
  active: { label: '활성', color: 'success' },
  invited: { label: '초대됨', color: 'info' },
  inactive: { label: '비활성' },
};
export const statusLabel = (status: Status) => STATUS[status].label;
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
  { id: 'u01', name: '김서준', email: `seojun.kim@${DOMAIN}`, role: 'admin', status: 'active', lastSeen: now - 4 * MIN, team: '플랫폼', joinedAt: now - 820 * DAY, twoFactor: true },
  { id: 'u02', name: '이하윤', email: `hayun.lee@${DOMAIN}`, role: 'admin', status: 'active', lastSeen: now - 2 * HOUR, team: '디자인', joinedAt: now - 640 * DAY, twoFactor: true },
  { id: 'u03', name: '박지호', email: `jiho.park@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 26 * HOUR, team: '플랫폼', joinedAt: now - 410 * DAY, twoFactor: true },
  { id: 'u04', name: '정민재', email: `minjae.jung@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 35 * MIN, team: '모바일', joinedAt: now - 300 * DAY, twoFactor: false },
  { id: 'u05', name: '강소율', email: `soyul.kang@${DOMAIN}`, role: 'viewer', status: 'invited', lastSeen: null, team: '마케팅', joinedAt: now - 2 * DAY, twoFactor: false },
  { id: 'u06', name: '조현우', email: `hyunwoo.cho@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 6 * HOUR, team: '모바일', joinedAt: now - 260 * DAY, twoFactor: true },
  { id: 'u07', name: '최유나', email: `yuna.choi@${DOMAIN}`, role: 'member', status: 'active', lastSeen: now - 3 * DAY, team: '디자인', joinedAt: now - 190 * DAY, twoFactor: false },
  { id: 'u08', name: '윤채원', email: `chaewon.yoon@${DOMAIN}`, role: 'viewer', status: 'active', lastSeen: now - 12 * DAY, team: '마케팅', joinedAt: now - 150 * DAY, twoFactor: true },
  { id: 'u09', name: '장도윤', email: `doyun.jang@${DOMAIN}`, role: 'member', status: 'inactive', lastSeen: now - 94 * DAY, team: '플랫폼', joinedAt: now - 500 * DAY, twoFactor: false },
  { id: 'u10', name: '임서아', email: `seoa.lim@${DOMAIN}`, role: 'member', status: 'invited', lastSeen: null, team: '모바일', joinedAt: now - 5 * DAY, twoFactor: false },
  { id: 'u11', name: '한지민', email: `jimin.han@${DOMAIN}`, role: 'viewer', status: 'active', lastSeen: now - 8 * DAY, team: '고객 지원', joinedAt: now - 90 * DAY, twoFactor: true },
  { id: 'u12', name: '오태양', email: `taeyang.oh@${DOMAIN}`, role: 'viewer', status: 'inactive', lastSeen: now - 41 * DAY, team: '고객 지원', joinedAt: now - 230 * DAY, twoFactor: false },
];

const ALL: Filters = { query: '', role: 'all', status: 'all' };

const matchesSearch = (user: User, filters: Filters) => {
  const query = filters.query.trim().toLowerCase();
  return (
    (filters.role === 'all' || user.role === filters.role) &&
    (!query || user.name.toLowerCase().includes(query) || user.email.includes(query))
  );
};
const matchesAll = (user: User, filters: Filters) =>
  matchesSearch(user, filters) && (filters.status === 'all' || user.status === filters.status);


/** 한 명이면 이름, 여럿이면 인원수. 뒤에 붙는 조사는 둘 다 받침이 있다(님을 · 명을) */
const subject = (list: User[]) => (list.length === 1 ? `${list[0].name} 님` : `${list.length}명`);

type Confirm = { kind: 'delete' | 'deactivate'; targets: User[] };

/** 상세 시트의 최근 활동 — 데이터로 아는 일(가입·초대·로그인·2단계 인증) */
const pastEvents = (user: User): UserEvent[] => {
  const list: UserEvent[] = [
    user.status === 'invited'
      ? { id: 'invited', at: user.joinedAt, text: '초대 메일을 받음' }
      : { id: 'joined', at: user.joinedAt, text: '워크스페이스에 가입' },
  ];
  if (user.twoFactor) list.push({ id: '2fa', at: user.joinedAt + 3 * HOUR, text: '2단계 인증을 켬' });
  if (user.lastSeen !== null) list.push({ id: 'seen', at: user.lastSeen, text: '로그인' });
  return list;
};

export function UsersAdminModule({ details = false, onUsersChange }: UsersAdminModuleProps = {}) {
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
  const [spoken, speak] = useAnnouncer();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('member');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [events, setEvents] = useState<Record<string, UserEvent[]>>({});
  const lastDetail = useRef<User | null>(null);
  // 좁은 카드에서는 일괄 작업 버튼을 아이콘만 남긴다(이름이 aria-label로 바뀐다). 표의 쌓인 배치는 CSS 컨테이너 쿼리가 맡는다
  const compact = useElementWidth(root) < 520;
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  useEffect(() => {
    onUsersChange?.(users);
  }, [users, onUsersChange]);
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
  // 상세 시트: 사용자가 삭제되면 닫히고, 닫히는 동안에는 마지막 모습을 보인다
  const detailUser = users.find((user) => user.id === detailId) ?? null;
  if (detailUser) lastDetail.current = detailUser;
  const shownDetail = detailUser ?? lastDetail.current;

  /** 이번 화면에서 한 일을 사용자의 최근 활동 맨 위에 남긴다 */
  const logEvent = (ids: string[], text: string) =>
    setEvents((current) => {
      const next = { ...current };
      for (const key of ids) next[key] = [{ id: newId('event'), at: Date.now(), text }, ...(next[key] ?? [])];
      return next;
    });

  /** 필터를 바꾸면 더는 보이지 않는 행은 선택에서 뺀다 — 일괄 작업이 숨은 사용자에게 닿지 않게 */
  const updateFilters = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const keep = new Set(users.filter((user) => matchesAll(user, next)).map((user) => user.id));
    setSelected((current) => current.filter((key) => keep.has(key)));
  };

  const announce = (text: string, undo?: User[]) => {
    setMessage((current) => ({ n: (current?.n ?? 0) + 1, text, undo }));
    speak(text);
  };

  // 이미 물들어 있는 줄이 또 바뀌면 같은 애니메이션이 이어질 뿐이라, 시계를 0으로 되돌려 처음부터 다시 물들인다
  useLayoutEffect(() => {
    if (!flash.ids.length) return;
    root.current?.querySelectorAll<HTMLElement>('tr.users-admin-flash').forEach((row) =>
      row.getAnimations?.().forEach((animation) => {
        if ((animation as CSSAnimation).animationName === 'nw-flash') animation.currentTime = 0;
      }),
    );
  }, [flash]);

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
    logEvent([user.id], `역할이 ${roleLabel(role)}로 바뀜`);
    announce(`${user.name} 님의 역할을 ${roleLabel(role)}로 바꿨습니다.`);
  };

  const bulkRole = (role: Role) => {
    const ids = selectedUsers.map((user) => user.id);
    setUsers((list) => list.map((item) => (ids.includes(item.id) ? { ...item, role } : item)));
    flashRows(ids);
    logEvent(ids, `역할이 ${roleLabel(role)}로 바뀜`);
    announce(`${subject(selectedUsers)}의 역할을 ${roleLabel(role)}로 바꿨습니다.`);
    clearSelection();
  };

  const setStatusFor = (targets: User[], status: Status) => {
    const ids = targets.map((user) => user.id);
    setConfirm(null);
    setUsers((list) => list.map((item) => (ids.includes(item.id) ? { ...item, status } : item)));
    flashRows(ids);
    logEvent(ids, status === 'inactive' ? '계정이 비활성화됨' : '계정이 다시 활성화됨');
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

  /** 상세 시트의 안내 메일(초대 다시 보내기 · 2단계 인증 설정 안내) */
  const sendNotice = (user: User, kind: 'invite' | '2fa') => {
    logEvent([user.id], kind === 'invite' ? '초대 메일을 다시 받음' : '2단계 인증 설정 안내를 받음');
    announce(
      kind === 'invite'
        ? `${user.email} 주소로 초대 메일을 다시 보냈습니다.`
        : `${user.name} 님에게 2단계 인증 설정 안내를 보냈습니다.`,
    );
  };

  const detailSheet = (user: User) => {
    const history = [...(events[user.id] ?? []), ...pastEvents(user)].sort((a, b) => b.at - a.at).slice(0, 6);
    const items: TimelineItem[] = history.map((event) => ({
      id: event.id,
      start: (
        <time dateTime={new Date(event.at).toISOString()} title={dateTime(event.at)}>
          {relativeTime(event.at)}
        </time>
      ),
      end: event.text,
      box: false,
    }));
    return (
      <div className="users-admin-detail">
        <div className="users-admin-detail-id">
          <Avatar size="lg" color={user.status === 'invited' ? 'secondary' : 'neutral'} name={user.name} />
          <div className="users-admin-detail-name">
            <span className="users-admin-email">{user.email}</span>
            <Badge size="sm" variant="soft" color={STATUS[user.status].color}>
              {STATUS[user.status].label}
            </Badge>
          </div>
        </div>
        <DescriptionList
          items={[
            {
              key: 'role',
              label: <span id={`${id}-detail-role`}>역할</span>,
              value: (
                <Select
                  size="sm"
                  className="users-admin-role"
                  aria-labelledby={`${id}-detail-role`}
                  value={user.role}
                  options={ROLE_OPTIONS}
                  onChange={(event) => changeRole(user, event.target.value as Role)}
                />
              ),
            },
            { key: 'team', label: '팀', value: user.team },
            { key: 'joined', label: user.status === 'invited' ? '초대일' : '가입일', value: longDate(user.joinedAt) },
            {
              key: 'seen',
              label: '마지막 접속',
              value: user.lastSeen === null ? '접속 기록 없음' : relativeTime(user.lastSeen),
            },
            {
              key: '2fa',
              label: '2단계 인증',
              value: user.twoFactor ? (
                <Badge size="sm" variant="soft" color="success">
                  사용 중
                </Badge>
              ) : (
                <>
                  <Badge size="sm" variant="soft" color="warning">
                    꺼짐
                  </Badge>
                  {user.status === 'active' && (
                    <Button size="xs" variant="ghost" onClick={() => sendNotice(user, '2fa')}>
                      설정 안내 보내기
                    </Button>
                  )}
                </>
              ),
            },
          ]}
        />
        {user.status === 'invited' && (
          <Alert
            color="info"
            variant="soft"
            description="초대를 아직 수락하지 않았습니다. 초대 링크는 7일 동안 유효합니다."
            actions={
              <Button size="sm" variant="outline" leftIcon={<Icon name="send" size={14} />} onClick={() => sendNotice(user, 'invite')}>
                초대 다시 보내기
              </Button>
            }
          />
        )}
        <section className="users-admin-detail-history" aria-labelledby={`${id}-history`}>
          <h3 id={`${id}-history`} className="users-admin-detail-heading">
            최근 활동
          </h3>
          <Timeline compact snapIcon items={items} />
        </section>
      </div>
    );
  };

  const openInvite = () => {
    setEmail('');
    setInviteRole('member');
    setError('');
    setInviteOpen(true);
  };

  const invite = () => {
    const address = email.trim().toLowerCase();
    const problem =
      emailError(address) || (users.some((user) => user.email === address) ? '이미 워크스페이스에 있는 사용자입니다.' : '');
    if (problem) {
      setError(problem);
      setAttempt((value) => value + 1);
      emailRef.current?.focus();
      return;
    }
    const user: User = {
      id: newId('user'),
      name: address.split('@')[0],
      email: address,
      role: inviteRole,
      status: 'invited',
      lastSeen: null,
      team: '미지정',
      joinedAt: Date.now(),
      twoFactor: false,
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
      render: (_, user) => {
        const person = (
          <AvatarLabel
            className="users-admin-person"
            avatar={<Avatar size="xs" color={user.status === 'invited' ? 'secondary' : 'neutral'} name={user.name} />}
            title={<HighlightText text={user.name} query={filters.query} />}
          />
        );
        return details ? (
          <button
            type="button"
            className="users-admin-open"
            aria-haspopup="dialog"
            aria-label={`${user.name} 상세 정보`}
            onClick={() => setDetailId(user.id)}
          >
            {person}
          </button>
        ) : (
          person
        );
      },
    },
    {
      key: 'email',
      label: '이메일',
      render: (_, user) => <HighlightText className="users-admin-email" text={user.email} query={filters.query} />,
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
            title={dateTime(user.lastSeen)}
          >
            {relativeTime(user.lastSeen)}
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
          flash.ids.includes(user.id) && 'users-admin-flash',
          flash.fresh && flash.ids.includes(user.id) && 'users-admin-row-new',
          leaving.includes(user.id) && 'users-admin-row-leaving',
        )
      }
    />
  ) : users.length ? (
    <EmptyState
      variant="dashed"
      icon={<Icon name="search" />}
      title="조건에 맞는 사용자가 없습니다"
      description={`${filters.query.trim() ? `‘${filters.query.trim()}’ 검색어나 ` : ''}필터를 바꾸거나 초기화해 보세요.`}
      actions={
        <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={() => updateFilters(ALL)}>
          필터 초기화
        </Button>
      }
    />
  ) : (
    <EmptyState
      variant="dashed"
      icon={<Icon name="users" />}
      title="사용자가 없습니다"
      description="팀원을 초대해 워크스페이스를 함께 쓰세요."
      actions={
        <Button size="sm" color="primary" leftIcon={<Icon name="user-round-plus" size={14} />} onClick={openInvite}>
          사용자 초대
        </Button>
      }
    />
  );

  const actionLabel = (label: string) => (compact ? { 'aria-label': label, title: label, shape: 'square' as const } : {});

  return (
    <div className="users-admin" ref={root}>
      <FilterBar
        search={
          <Input
            ref={searchRef}
            type="search"
            size="sm"
            aria-label="이름 또는 이메일로 검색"
            placeholder="이름 또는 이메일 검색"
            leftIcon={<Icon name="search" size={16} />}
            clearable
            value={filters.query}
            onChange={(event) => updateFilters({ query: event.target.value })}
          />
        }
        actions={
          <Button size="sm" color="primary" leftIcon={<Icon name="user-round-plus" size={16} />} onClick={openInvite}>
            초대
          </Button>
        }
      >
        <Select
          size="sm"
          aria-label="역할로 거르기"
          value={filters.role}
          options={[{ value: 'all', label: '모든 역할' }, ...ROLE_OPTIONS]}
          onChange={(event) => updateFilters({ role: event.target.value as Filters['role'] })}
        />
      </FilterBar>

      <AutoHeight>
        <Tabs
          size="sm"
          className="users-admin-tabs"
          activeKey={filters.status}
          onChange={(key) => updateFilters({ status: key as Filters['status'] })}
          panelSpacing="sm"
          items={STATUS_TABS.map((tab) => ({
            key: tab.key,
            label: tab.label,
            count: tab.key === 'all' ? searched.length : searched.filter((user) => user.status === tab.key).length,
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
          <p className="users-admin-message">
            {message && (
              <span key={message.n} className="users-admin-message-text">
                <Icon name="circle-check" size={14} />
                {message.text}
              </span>
            )}
          </p>
          <LiveRegion message={spoken} />
          {message?.undo && (
            <Button size="xs" variant="ghost" onClick={undo}>
              되돌리기
            </Button>
          )}
        </div>
      </div>

      {/* 선택이 생기면 카드 아래에서 올라오고, 선택이 비면 내려간다 */}
      <div className="users-admin-dock">
        <ActionBar
          open={count > 0}
          count={count}
          label="명 선택됨"
          aria-label="선택한 사용자 일괄 작업"
          onClear={clearSelection}
          actions={
            <>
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
            </>
          }
        />
      </div>

      {/* 상세 시트 — 비활성화·삭제는 아래 확인 대화상자를 시트 위에 띄운다 */}
      {details && (
        <Modal
          open={detailUser !== null}
          onClose={() => setDetailId(null)}
          placement="end"
          size="md"
          title={shownDetail?.name}
          footer={
            shownDetail && (
              <>
                {shownDetail.status === 'inactive' ? (
                  <Button
                    variant="surface"
                    leftIcon={<Icon name="circle-check" size={16} />}
                    onClick={() => setStatusFor([shownDetail], 'active')}
                  >
                    다시 활성화
                  </Button>
                ) : (
                  <Button
                    variant="surface"
                    leftIcon={<Icon name="lock" size={16} />}
                    onClick={() => setConfirm({ kind: 'deactivate', targets: [shownDetail] })}
                  >
                    비활성화
                  </Button>
                )}
                <Button
                  variant="soft"
                  color="error"
                  leftIcon={<Icon name="trash-2" size={16} />}
                  onClick={() => setConfirm({ kind: 'delete', targets: [shownDetail] })}
                >
                  삭제
                </Button>
              </>
            )
          }
        >
          {shownDetail && detailSheet(shownDetail)}
        </Modal>
      )}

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
              <AvatarLabel avatar={<Avatar size="xs" name={user.name} />} title={user.name} description={user.email} />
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
              color={error ? 'error' : undefined}
              icon={Boolean(error)}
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
