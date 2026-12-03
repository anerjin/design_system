import './audit-log.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  AutoHeight,
  Avatar,
  Badge,
  Button,
  Icon,
  Input,
  Join,
  Select,
  SlidingNumber,
  Table,
  Timeline,
  toast,
  type IconName,
  type TableColumn,
} from '@neowave/core';
import { ACTIONS, createAuditEvents, type AuditAction, type AuditChange, type AuditEvent } from './audit-logData';

type Period = 'today' | '7d' | '30d';

const PAGE = 6;
const DAY = 86_400_000;

const PERIODS: { value: Period; label: string; long: string }[] = [
  { value: 'today', label: '오늘', long: '오늘' },
  { value: '7d', label: '7일', long: '최근 7일' },
  { value: '30d', label: '30일', long: '최근 30일' },
];

const ACTION_LABEL = Object.fromEntries(ACTIONS.map((item) => [item.value, item.label])) as Record<AuditAction, string>;

const ACTION_ICON: Record<AuditAction, IconName> = {
  create: 'plus',
  update: 'pencil',
  delete: 'trash-2',
  login: 'circle-user-round',
  permission: 'lock',
  export: 'download',
};

const timeFormat = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
const fullFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'medium' });
const dayFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
const pad = (value: number) => String(value).padStart(2, '0');

function dayLabel(time: number, now: number) {
  const diff = Math.round((startOfDay(now) - startOfDay(time)) / DAY);
  const date = dayFormat.format(time);
  if (diff === 0) return `오늘 · ${date}`;
  if (diff === 1) return `어제 · ${date}`;
  return date;
}

function csvTime(time: number) {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 따옴표·쉼표·줄바꿈을 감싸고, 스프레드시트가 수식으로 읽을 수 있는 첫 글자는 막는다 */
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const changeText = (change: AuditChange) => `${change.field}: ${change.before ?? '없음'} → ${change.after ?? '없음'}`;

function searchText(event: AuditEvent) {
  return [
    event.actor.name,
    event.actor.role,
    ACTION_LABEL[event.action],
    event.failed ? '실패' : '',
    event.target.type,
    event.target.name,
    event.summary,
    event.ip,
    event.location,
    event.device,
    ...event.changes.map(changeText),
  ]
    .join(' ')
    .toLowerCase();
}

const changeColumns: TableColumn<AuditChange>[] = [
  { key: 'field', label: '항목' },
  {
    key: 'before',
    label: '변경 전',
    render: (value) =>
      value == null ? (
        <span className="audit-log-empty-value">없음</span>
      ) : (
        <del className="audit-log-before">{String(value)}</del>
      ),
  },
  {
    key: 'after',
    label: '변경 후',
    render: (value) =>
      value == null ? (
        <span className="audit-log-empty-value">없음</span>
      ) : (
        <ins className="audit-log-after">{String(value)}</ins>
      ),
  },
];

export function AuditLogModule() {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  const [{ now, events }] = useState(() => {
    const time = Date.now();
    return { now: time, events: createAuditEvents(time) };
  });
  const [query, setQuery] = useState('');
  const [action, setAction] = useState<AuditAction | 'all'>('all');
  const [period, setPeriod] = useState<Period>('7d');
  const [count, setCount] = useState(PAGE);
  /** 방금 '더 보기'로 붙은 항목 → 순서(지연용) */
  const [fresh, setFresh] = useState<Map<string, number>>(new Map());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const index = useMemo(() => new Map(events.map((event) => [event.id, searchText(event)])), [events]);
  const since = period === 'today' ? startOfDay(now) : now - (period === '7d' ? 7 : 30) * DAY;
  const needle = query.trim().toLowerCase();
  const filtered = events.filter(
    (event) =>
      event.at >= since &&
      (action === 'all' || event.action === action) &&
      (!needle || index.get(event.id)!.includes(needle)),
  );
  const visible = filtered.slice(0, count);
  const remaining = filtered.length - visible.length;
  const filtersActive = needle !== '' || action !== 'all' || period !== '7d';

  const groups: { key: string; label: string; events: AuditEvent[] }[] = [];
  for (const event of visible) {
    const key = String(startOfDay(event.at));
    const last = groups[groups.length - 1];
    if (last?.key === key) last.events.push(event);
    else groups.push({ key, label: dayLabel(event.at, now), events: [event] });
  }

  // 필터가 바뀌면 첫 쪽부터 다시 보여 준다
  const resetPaging = () => {
    setCount(PAGE);
    setFresh(new Map());
  };

  const loadMore = () => {
    const added = filtered.slice(visible.length, visible.length + PAGE);
    setFresh(new Map(added.map((event, i) => [event.id, i])));
    setCount((current) => current + PAGE);
    focusNext.current = added[0]?.id ?? null;
  };

  // 새로 붙은 첫 항목으로 포커스를 옮겨 키보드 사용자가 이어서 읽게 한다
  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = null;
    root.current?.querySelector<HTMLElement>(`[data-entry="${id}"]`)?.focus();
  }, [count]);

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const clearFilters = () => {
    setQuery('');
    setAction('all');
    setPeriod('7d');
    resetPaging();
  };

  const exportCsv = () => {
    const header = ['시각', '사용자', '역할', '행동', '결과', '대상 유형', '대상', '내용', 'IP', '위치', '기기', '변경 내용'];
    const rows = filtered.map((event) => [
      csvTime(event.at),
      event.actor.name,
      event.actor.role,
      ACTION_LABEL[event.action],
      event.failed ? '실패' : '성공',
      event.target.type,
      event.target.name,
      event.summary,
      event.ip,
      event.location,
      event.device,
      event.changes.map(changeText).join('; '),
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    // BOM을 붙여 엑셀에서도 한글이 깨지지 않게 한다
    const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-log-${csvTime(Date.now()).slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success(`감사 로그 ${filtered.length}건을 CSV 파일로 내보냈습니다.`, {
      placement: 'bottom-end',
      autoClose: 3000,
    });
  };

  const periodLong = PERIODS.find((item) => item.value === period)!.long;

  return (
    <div className="audit-log" ref={root}>
      <div className="audit-log-toolbar">
        <Input
          type="search"
          size="sm"
          className="audit-log-search"
          leftIcon={<Icon name="search" size={14} />}
          placeholder="사용자, 대상, IP 검색"
          aria-label="감사 로그 검색"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            resetPaging();
          }}
        />
        <Select
          size="sm"
          className="audit-log-action"
          aria-label="행동 유형"
          value={action}
          onChange={(event) => {
            setAction(event.target.value as AuditAction | 'all');
            resetPaging();
          }}
          options={[{ value: 'all', label: '모든 행동' }, ...ACTIONS]}
        />
        <Join aria-label="기간" className="audit-log-period">
          {PERIODS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              variant="outline"
              aria-pressed={period === item.value}
              onClick={() => {
                setPeriod(item.value);
                resetPaging();
              }}
            >
              {item.label}
            </Button>
          ))}
        </Join>
        <Button
          size="sm"
          variant="surface"
          className="audit-log-export"
          leftIcon={<Icon name="download" size={14} />}
          disabled={!filtered.length}
          onClick={exportCsv}
        >
          CSV 내보내기
        </Button>
      </div>

      <div className="audit-log-summary">
        <p role="status" className="audit-log-count">
          <span className="module-small">{periodLong}</span>
          <Badge variant="outline" size="sm">
            <span className="audit-log-count-value">
              <SlidingNumber value={filtered.length} />건
            </span>
          </Badge>
          {filtered.length > 0 && (
            <span className="module-small">중 {visible.length}건 표시</span>
          )}
        </p>
        {filtersActive && filtered.length > 0 && (
          <Button size="xs" variant="ghost" onClick={clearFilters}>
            필터 초기화
          </Button>
        )}
      </div>

      {groups.length ? (
        <div className="audit-log-days" key={`${action}|${period}`}>
          {groups.map((group) => (
            <section key={group.key} className="audit-log-day" aria-labelledby={`${uid}-${group.key}`}>
              <h3 id={`${uid}-${group.key}`} className="audit-log-day-title">
                {group.label}
              </h3>
              <Timeline
                compact
                snapIcon
                className="audit-log-timeline"
                items={group.events.map((event) => ({
                  id: event.id,
                  icon: <Icon name={ACTION_ICON[event.action]} size="1em" />,
                  end: (
                    <AuditEntry
                      event={event}
                      uid={uid}
                      open={expanded.has(event.id)}
                      onToggle={() => toggle(event.id)}
                      freshIndex={fresh.get(event.id)}
                    />
                  ),
                }))}
              />
            </section>
          ))}
        </div>
      ) : (
        <div className="audit-log-empty">
          <Icon name="search" size={28} />
          <p>
            <strong>조건에 맞는 기록이 없습니다.</strong>
            <span className="module-small">검색어를 바꾸거나 기간을 늘려 보세요.</span>
          </p>
          <Button size="sm" variant="surface" onClick={clearFilters}>
            필터 초기화
          </Button>
        </div>
      )}

      {remaining > 0 ? (
        <Button
          size="sm"
          variant="surface"
          className="audit-log-more"
          rightIcon={<Icon name="chevron-down" size={14} />}
          onClick={loadMore}
        >
          더 보기 · 남은 {remaining}건
        </Button>
      ) : (
        filtered.length > PAGE && <p className="audit-log-end module-small">기록을 모두 불러왔습니다.</p>
      )}
    </div>
  );
}

function AuditEntry({
  event,
  uid,
  open,
  onToggle,
  freshIndex,
}: {
  event: AuditEvent;
  uid: string;
  open: boolean;
  onToggle: () => void;
  freshIndex?: number;
}) {
  const detailId = `${uid}-${event.id}-changes`;
  const label = ACTION_LABEL[event.action];
  return (
    <article
      className="audit-log-entry"
      data-entry={event.id}
      data-failed={event.failed ? '' : undefined}
      data-fresh={freshIndex !== undefined ? '' : undefined}
      style={freshIndex !== undefined ? ({ '--i': freshIndex } as CSSProperties) : undefined}
      tabIndex={-1}
      aria-label={`${event.actor.name} ${label}${event.failed ? ' 실패' : ''}: ${event.target.type} ${event.target.name}`}
    >
      <div className="audit-log-head">
        <Avatar
          size="xs"
          color={event.actor.system ? 'secondary' : 'neutral'}
          initials={event.actor.system ? undefined : event.actor.name.slice(1)}
        >
          {event.actor.system ? <Icon name="settings" size={12} /> : undefined}
        </Avatar>
        <span className="audit-log-who">
          <span className="audit-log-name">
            <strong>{event.actor.name}</strong>
            <span className="module-small">{event.actor.role}</span>
          </span>
          <Badge size="sm" variant="soft" color={event.failed ? 'error' : undefined}>
            {label}
            {event.failed && ' 실패'}
          </Badge>
        </span>
        <time className="audit-log-time" dateTime={new Date(event.at).toISOString()} title={fullFormat.format(event.at)}>
          {timeFormat.format(event.at)}
        </time>
      </div>
      <p className="audit-log-target">
        <span className="audit-log-target-type">{event.target.type}</span>
        <strong className="audit-log-target-name">{event.target.name}</strong>
        <span className="audit-log-note">{event.summary}</span>
      </p>
      <div className="audit-log-meta">
        <span className="audit-log-ip" title="IP 주소">
          <Icon name="globe" size={12} />
          {event.ip}
        </span>
        <span className="module-small">
          {event.location} · {event.device}
        </span>
        {event.changes.length > 0 && (
          <Button
            size="xs"
            variant="ghost"
            className="audit-log-toggle"
            aria-expanded={open}
            aria-controls={detailId}
            rightIcon={<Icon name="chevron-down" size={12} className="audit-log-chevron" />}
            onClick={onToggle}
          >
            변경 내용 {event.changes.length}건
          </Button>
        )}
      </div>
      {event.changes.length > 0 && (
        <AutoHeight id={detailId} className="audit-log-detail">
          {open && (
            <Table
              size="xs"
              className="audit-log-changes"
              aria-label={`${event.target.name} 변경 전후`}
              columns={changeColumns}
              data={event.changes}
              rowKey={(change) => change.field}
            />
          )}
        </AutoHeight>
      )}
    </article>
  );
}
