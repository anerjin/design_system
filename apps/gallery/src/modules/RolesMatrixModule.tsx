import './roles-matrix.css';
import { useEffect, useId, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  HighlightText,
  Icon,
  Input,
  Legend,
  SlidingNumber,
  Tooltip,
  type IconName,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';

type RoleId = 'owner' | 'admin' | 'editor' | 'viewer';
type Grants = Record<string, boolean>;
type SaveStatus = 'idle' | 'saving' | 'saved';

interface Group {
  id: string;
  label: string;
  icon: IconName;
  /** 첫 항목은 '보기' 권한이다. 나머지 권한은 보기 권한이 있어야 켤 수 있다 */
  permissions: { id: string; label: string }[];
}

const ROLES: { id: RoleId; label: string }[] = [
  { id: 'owner', label: '소유자' },
  { id: 'admin', label: '관리자' },
  { id: 'editor', label: '편집자' },
  { id: 'viewer', label: '뷰어' },
];

const GROUPS: Group[] = [
  {
    id: 'project',
    label: '프로젝트',
    icon: 'folder',
    permissions: [
      { id: 'project.view', label: '프로젝트 보기' },
      { id: 'project.edit', label: '프로젝트 만들기·수정' },
      { id: 'project.delete', label: '프로젝트 삭제' },
    ],
  },
  {
    id: 'member',
    label: '멤버',
    icon: 'users',
    permissions: [
      { id: 'member.view', label: '멤버 목록 보기' },
      { id: 'member.invite', label: '멤버 초대' },
      { id: 'member.role', label: '역할 변경' },
    ],
  },
  {
    id: 'billing',
    label: '결제',
    icon: 'credit-card',
    permissions: [
      { id: 'billing.view', label: '결제 보기' },
      { id: 'billing.method', label: '결제 수단 관리' },
      { id: 'billing.invoice', label: '청구서 내려받기' },
    ],
  },
  {
    id: 'settings',
    label: '설정',
    icon: 'settings',
    permissions: [
      { id: 'settings.view', label: '설정 보기' },
      { id: 'settings.edit', label: '워크스페이스 설정 변경' },
      { id: 'settings.integration', label: '외부 연동 관리' },
    ],
  },
  {
    id: 'api',
    label: 'API',
    icon: 'code-xml',
    permissions: [
      { id: 'api.view', label: 'API 키 보기' },
      { id: 'api.issue', label: 'API 키 발급·폐기' },
      { id: 'api.webhook', label: '웹훅 관리' },
    ],
  },
];

const PERMISSION_COUNT = GROUPS.reduce((sum, group) => sum + group.permissions.length, 0);

/** 소유자는 항상 전부 — 나머지 역할의 기본 권한 */
const DEFAULT_GRANTS: Record<Exclude<RoleId, 'owner'>, string[]> = {
  admin: GROUPS.flatMap((group) => group.permissions.map((permission) => permission.id)).filter(
    (id) => id !== 'billing.method',
  ),
  editor: ['project.view', 'project.edit', 'member.view', 'settings.view', 'api.view', 'api.webhook'],
  viewer: ['project.view', 'member.view', 'settings.view'],
};

const cellKey = (role: RoleId, permission: string) => `${role}:${permission}`;

const INITIAL: Grants = Object.fromEntries(
  ROLES.flatMap((role) =>
    GROUPS.flatMap((group) =>
      group.permissions.map((permission) => [
        cellKey(role.id, permission.id),
        role.id === 'owner' || DEFAULT_GRANTS[role.id].includes(permission.id),
      ]),
    ),
  ),
);

const INITIAL_OPEN: Record<string, boolean> = {
  project: true,
  member: true,
  billing: true,
  settings: false,
  api: false,
};

/** 소유자 칸: 잠긴 체크박스 + 이유를 알려 주는 툴팁 */
function OwnerCell({ label, describedBy }: { label: string; describedBy: string }) {
  return (
    <Tooltip content="소유자 권한은 잠겨 있습니다" placement="right">
      <Checkbox size="sm" checked disabled readOnly aria-label={label} aria-describedby={describedBy} />
    </Tooltip>
  );
}

export function RolesMatrixModule() {
  const id = useId();
  const ownerWhyId = `${id}-owner-why`;
  const changedId = `${id}-changed`;
  const [saved, setSaved] = useState<Grants>(INITIAL);
  const [draft, setDraft] = useState<Grants>(INITIAL);
  const [open, setOpen] = useState(INITIAL_OPEN);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [announcement, announce] = useAnnouncer();
  const [lockOpen, setLockOpen] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const later = (run: () => void, delay: number) => {
    timers.current.push(window.setTimeout(run, delay));
  };

  const changedKeys = Object.keys(draft).filter((key) => draft[key] !== saved[key]);
  const changes = changedKeys.length;
  const saving = status === 'saving';
  const term = query.trim().toLowerCase();

  const visible = GROUPS.map((group) => ({
    group,
    permissions:
      !term || group.label.toLowerCase().includes(term)
        ? group.permissions
        : group.permissions.filter((permission) => permission.label.toLowerCase().includes(term)),
  })).filter((entry) => entry.permissions.length > 0);
  const matchCount = visible.reduce((sum, entry) => sum + entry.permissions.length, 0);
  const allOpen = visible.every((entry) => open[entry.group.id]);

  /** 저장 바가 사라질 때 그 안에 있던 포커스를 표로 옮긴다 */
  const keepFocus = () => {
    const active = document.activeElement;
    if (active === document.body || barRef.current?.contains(active)) {
      requestAnimationFrame(() => regionRef.current?.focus({ preventScroll: true }));
    }
  };

  const edit = (next: Grants, message = '') => {
    setDraft(next);
    if (message) announce(message);
    setStatus((current) => (current === 'saved' ? 'idle' : current));
  };

  const setCell = (role: (typeof ROLES)[number], group: Group, permissionId: string, value: boolean) => {
    const next = { ...draft, [cellKey(role.id, permissionId)]: value };
    const [view, ...rest] = group.permissions;
    let message = '';
    if (permissionId === view.id && !value) {
      const dependents = rest.filter((permission) => next[cellKey(role.id, permission.id)]);
      dependents.forEach((permission) => (next[cellKey(role.id, permission.id)] = false));
      if (dependents.length) message = `${role.label}: ${view.label}를 끄면서 ${group.label} 권한 ${dependents.length}개도 껐습니다.`;
    }
    if (permissionId !== view.id && value && !next[cellKey(role.id, view.id)]) {
      next[cellKey(role.id, view.id)] = true;
      message = `${role.label}: ${view.label}도 함께 켰습니다.`;
    }
    edit(next, message);
  };

  const setGroup = (role: RoleId, group: Group, value: boolean) => {
    const next = { ...draft };
    group.permissions.forEach((permission) => (next[cellKey(role, permission.id)] = value));
    edit(next);
  };

  const save = () => {
    if (saving || !changes) return;
    const snapshot = draft;
    const count = changes;
    setStatus('saving');
    announce('권한 변경 사항을 저장하는 중입니다.');
    later(() => {
      setSaved(snapshot);
      setStatus('saved');
      announce(`권한 변경 ${count}개를 저장했습니다.`);
      keepFocus();
      later(() => setStatus((current) => (current === 'saved' ? 'idle' : current)), 2600);
    }, 1100);
  };

  const revert = () => {
    if (saving) return;
    keepFocus();
    setDraft(saved);
    announce(`변경 ${changes}개를 되돌렸습니다.`);
  };

  const search = (value: string) => {
    // 검색을 시작하면 결과가 접힌 그룹 안에 숨지 않도록 모두 펼친다
    if (value.trim() && !query.trim()) setOpen(Object.fromEntries(GROUPS.map((group) => [group.id, true])));
    setQuery(value);
  };

  const showBar = changes > 0 || status !== 'idle';
  const savedMessage = status === 'saved' && changes === 0;

  const header = (
    <div role="rowgroup" className="roles-matrix-head">
      <div role="row" className="roles-matrix-row">
        <span role="columnheader" className="roles-matrix-feature">
          권한
        </span>
        {ROLES.map((role) => {
          const granted = GROUPS.reduce(
            (sum, group) => sum + group.permissions.filter((permission) => draft[cellKey(role.id, permission.id)]).length,
            0,
          );
          return (
            <span role="columnheader" key={role.id} className="roles-matrix-role">
              <span className="roles-matrix-role-name">
                {role.label}
                {role.id === 'owner' && (
                  <Tooltip
                    placement="bottom"
                    open={lockOpen}
                    content={
                      <>
                        소유자는 항상 모든 권한을 가집니다.
                        <br />
                        바꾸려면 소유권을 이전하세요.
                      </>
                    }
                  >
                    <Button
                      variant="ghost"
                      size="xs"
                      shape="square"
                      active={lockOpen}
                      aria-label="소유자 권한이 잠긴 이유"
                      aria-describedby={ownerWhyId}
                      aria-expanded={lockOpen}
                      onClick={() => setLockOpen((value) => !value)}
                      onBlur={() => setLockOpen(false)}
                      onKeyDown={(event) => event.key === 'Escape' && setLockOpen(false)}
                    >
                      <Icon name="lock" size={12} />
                    </Button>
                  </Tooltip>
                )}
              </span>
              <span className="roles-matrix-role-count" aria-hidden="true">
                <SlidingNumber value={granted} />/{PERMISSION_COUNT}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="roles-matrix">
      <div className="roles-matrix-toolbar">
        <Input
          type="search"
          size="sm"
          className="roles-matrix-search"
          leftIcon={<Icon name="search" size={14} />}
          placeholder="권한 검색"
          aria-label="권한 검색"
          value={query}
          onChange={(event) => search(event.target.value)}
        />
        <div className="roles-matrix-toolbar-end">
          {changes ? (
            <Badge variant="soft" color="warning">{`저장 전 변경 ${changes}개`}</Badge>
          ) : (
            <Badge variant="outline">{status === 'saved' ? '모두 저장됨' : '변경 없음'}</Badge>
          )}
          <Button
            size="xs"
            variant="ghost"
            disabled={!visible.length}
            onClick={() =>
              setOpen((current) => ({
                ...current,
                ...Object.fromEntries(visible.map((entry) => [entry.group.id, !allOpen])),
              }))
            }
          >
            {allOpen ? '모두 접기' : '모두 펼치기'}
          </Button>
        </div>
      </div>

      {visible.length ? (
        <div
          ref={regionRef}
          className="roles-matrix-scroll"
          role="region"
          aria-label="역할별 권한 표"
          tabIndex={-1}
          aria-busy={saving || undefined}
        >
          <div role="table" aria-label="역할별 기능 권한" className="roles-matrix-table">
            {header}
            {visible.map(({ group, permissions }) => {
              const isOpen = open[group.id];
              const bodyId = `${id}-${group.id}`;
              const groupChanges = changedKeys.filter((key) =>
                group.permissions.some((permission) => key.endsWith(`:${permission.id}`)),
              ).length;
              return (
                <div role="rowgroup" key={group.id} className="roles-matrix-group">
                  <div role="row" className="roles-matrix-row roles-matrix-group-row">
                    <span role="rowheader" className="roles-matrix-feature">
                      <button
                        type="button"
                        className="roles-matrix-toggle"
                        aria-expanded={isOpen}
                        aria-controls={bodyId}
                        onClick={() => setOpen((current) => ({ ...current, [group.id]: !current[group.id] }))}
                      >
                        <Icon name="chevron-down" size={14} className="roles-matrix-chevron" />
                        <Icon name={group.icon} size={14} className="roles-matrix-group-icon" />
                        <span className="roles-matrix-group-name">
                          <HighlightText text={group.label} query={term} />
                        </span>
                        <span className="roles-matrix-group-size">{group.permissions.length}</span>
                        {groupChanges > 0 && (
                          <>
                            <span className="nw-sr-only">, 저장 전 변경</span>
                            <Badge
                              size="xs"
                              variant="soft"
                              color="warning"
                              count={groupChanges}
                              className="roles-matrix-group-changes"
                            />
                          </>
                        )}
                      </button>
                    </span>
                    {ROLES.map((role) => {
                      const label = `${role.label} — ${group.label} 전체`;
                      if (role.id === 'owner') {
                        return (
                          <span role="cell" key={role.id} className="roles-matrix-cell">
                            <OwnerCell label={label} describedBy={ownerWhyId} />
                          </span>
                        );
                      }
                      const on = group.permissions.filter((permission) => draft[cellKey(role.id, permission.id)]).length;
                      return (
                        <span role="cell" key={role.id} className="roles-matrix-cell">
                          <Checkbox
                            size="sm"
                            aria-label={label}
                            checked={on === group.permissions.length}
                            indeterminate={on > 0 && on < group.permissions.length}
                            onChange={() => setGroup(role.id, group, on < group.permissions.length)}
                          />
                        </span>
                      );
                    })}
                  </div>
                  <div className="roles-matrix-body" id={bodyId} data-open={isOpen || undefined}>
                    <div className="roles-matrix-body-inner">
                      {permissions.map((permission) => (
                        <div role="row" key={permission.id} className="roles-matrix-row">
                          <span role="rowheader" className="roles-matrix-feature roles-matrix-permission">
                            <span>
                              <HighlightText text={permission.label} query={term} />
                            </span>
                          </span>
                          {ROLES.map((role) => {
                            const key = cellKey(role.id, permission.id);
                            const label = `${role.label} — ${permission.label}`;
                            const changed = draft[key] !== saved[key];
                            return (
                              <span
                                role="cell"
                                key={role.id}
                                className="roles-matrix-cell"
                                data-changed={changed || undefined}
                              >
                                {role.id === 'owner' ? (
                                  <OwnerCell label={label} describedBy={ownerWhyId} />
                                ) : (
                                  <Checkbox
                                    size="sm"
                                    aria-label={label}
                                    aria-describedby={changed ? changedId : undefined}
                                    checked={draft[key]}
                                    onChange={(event) => setCell(role, group, permission.id, event.target.checked)}
                                  />
                                )}
                              </span>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <EmptyState
          variant="dashed"
          size="sm"
          icon={<Icon name="search" />}
          title={`‘${query.trim()}’ 검색 결과가 없습니다.`}
          actions={
            <Button size="sm" variant="surface" onClick={() => setQuery('')}>
              검색 지우기
            </Button>
          }
        />
      )}

      <p className="roles-matrix-scroll-hint module-small" aria-hidden="true">
        <Icon name="arrow-left" size={12} />
        표를 옆으로 밀면 다른 역할이 보입니다
        <Icon name="arrow-right" size={12} />
      </p>

      <Legend
        aria-label="표 기호"
        items={[
          { key: 'changed', label: '저장 전 변경', tone: 'warning' },
          { key: 'locked', label: '소유자 권한은 잠김', icon: <Icon name="lock" size={12} />, color: 'var(--nw-ink-muted)' },
          {
            key: 'view',
            label: '보기 권한을 끄면 같은 그룹 권한도 꺼집니다',
            icon: <Icon name="info" size={12} />,
            color: 'var(--nw-ink-muted)',
          },
        ]}
      />

      {showBar && (
        <div ref={barRef} className="roles-matrix-savebar" data-status={status}>
          {savedMessage ? (
            <p className="roles-matrix-savebar-text roles-matrix-savebar-done">
              <Icon name="circle-check" size={16} />
              변경 사항을 저장했습니다
            </p>
          ) : (
            <>
              <p className="roles-matrix-savebar-text">
                변경 사항
                <strong>
                  <SlidingNumber value={changes} />개
                </strong>
                {saving && <span className="roles-matrix-savebar-pending">저장 중…</span>}
              </p>
              <div className="roles-matrix-savebar-actions">
                <Button size="sm" variant="ghost" disabled={saving} onClick={revert}>
                  되돌리기
                </Button>
                <Button size="sm" color="primary" loading={saving} onClick={save}>
                  저장
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      <p id={ownerWhyId} hidden>
        소유자는 항상 모든 권한을 가집니다. 바꾸려면 소유권을 이전하세요.
      </p>
      <p id={changedId} hidden>
        저장하지 않은 변경
      </p>
      <LiveRegion message={announcement} />
      <LiveRegion message={term ? (matchCount ? `권한 ${matchCount}개를 찾았습니다.` : '일치하는 권한이 없습니다.') : ''} />
    </div>
  );
}

