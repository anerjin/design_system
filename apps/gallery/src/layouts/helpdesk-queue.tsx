import type { KeyboardEvent, MutableRefObject } from 'react';
import { Avatar, Badge, Button, EmptyState, Highlight, Icon, Input, Join, Select } from '@neowave/core';
import { relativeTime } from '../shared/time';
import {
  CHANNEL,
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  preview,
  slaOf,
  type Agent,
  type Customer,
  type Filter,
  type PriorityFilter,
  type StatusFilter,
  type Ticket,
  type TicketView,
} from './helpdesk-data';

/* 고객 지원의 왼쪽 칸 — 보기(내 티켓 · 미배정 · 전체), 검색, 상태 · 우선순위 거르기, SLA 순 목록. */

const VIEWS: { value: TicketView; label: string }[] = [
  { value: 'mine', label: '내 티켓' },
  { value: 'unassigned', label: '미배정' },
  { value: 'all', label: '전체' },
];
const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'active', label: '열린 티켓' },
  { value: 'new', label: STATUS_LABEL.new },
  { value: 'open', label: STATUS_LABEL.open },
  { value: 'pending', label: STATUS_LABEL.pending },
  { value: 'solved', label: STATUS_LABEL.solved },
  { value: 'any', label: '모든 상태' },
];
const PRIORITY_OPTIONS: { value: PriorityFilter; label: string }[] = [
  { value: 'any', label: '모든 우선순위' },
  { value: 'urgent', label: PRIORITY_LABEL.urgent },
  { value: 'high', label: PRIORITY_LABEL.high },
  { value: 'normal', label: PRIORITY_LABEL.normal },
  { value: 'low', label: PRIORITY_LABEL.low },
];

export interface HelpdeskQueueProps {
  /** 거르고 정렬한 목록 */
  tickets: Ticket[];
  counts: Record<TicketView, number>;
  customers: Map<string, Customer>;
  agents: Map<string, Agent>;
  filter: Filter;
  onFilter: (next: Filter) => void;
  filtered: boolean;
  onResetFilter: () => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  now: number;
  titleId: string;
  refreshing: boolean;
  onRefresh: () => void;
  /** / 단축키가 포커스를 옮길 검색 칸 */
  searchRef: MutableRefObject<HTMLInputElement | null>;
}

export function HelpdeskQueue({
  tickets,
  counts,
  customers,
  agents,
  filter,
  onFilter,
  filtered,
  onResetFilter,
  selectedId,
  onSelect,
  now,
  titleId,
  refreshing,
  onRefresh,
  searchRef,
}: HelpdeskQueueProps) {
  const set = <K extends keyof Filter>(key: K, value: Filter[K]) => onFilter({ ...filter, [key]: value });

  // ↑↓ · Home · End로 티켓 사이를 옮긴다(열지는 않는다 — Enter·Space가 연다)
  const onListKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-ticket]'));
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    event.preventDefault();
    const next =
      event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : Math.min(buttons.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)));
    buttons[next]?.focus();
  };

  return (
    <section className="helpdesk-queue" aria-labelledby={titleId}>
      <div className="helpdesk-queue-head">
        <div className="helpdesk-queue-title">
          <h2 id={titleId} tabIndex={-1}>
            티켓
          </h2>
          <Badge size="sm" variant="soft" aria-label={`${tickets.length}건`}>
            {tickets.length}
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            shape="square"
            className="helpdesk-queue-refresh"
            loading={refreshing}
            aria-label={refreshing ? '새 티켓 확인 중' : '새 티켓 확인'}
            title="새 티켓 확인"
            onClick={onRefresh}
          >
            {!refreshing && <Icon name="refresh-cw" size={16} />}
          </Button>
        </div>
        <Join segmented role="group" aria-label="담당으로 거르기" className="helpdesk-views">
          {VIEWS.map((view) => (
            <Button key={view.value} size="sm" aria-pressed={filter.view === view.value} onClick={() => set('view', view.value)}>
              {view.label}
              <span className="helpdesk-views-count">{counts[view.value]}</span>
            </Button>
          ))}
        </Join>
        <Input
          ref={searchRef}
          size="sm"
          type="search"
          aria-label="티켓 검색"
          placeholder="번호 · 제목 · 고객 이름"
          leftIcon={<Icon name="search" size={16} />}
          value={filter.query}
          clearable
          clearLabel="검색어 지우기"
          onClear={() => set('query', '')}
          onChange={(event) => set('query', event.target.value)}
        />
        <div className="helpdesk-queue-filters">
          <Select
            size="sm"
            aria-label="상태로 거르기"
            options={STATUS_OPTIONS}
            value={filter.status}
            onChange={(event) => set('status', event.target.value as StatusFilter)}
          />
          <Select
            size="sm"
            aria-label="우선순위로 거르기"
            options={PRIORITY_OPTIONS}
            value={filter.priority}
            onChange={(event) => set('priority', event.target.value as PriorityFilter)}
          />
        </div>
      </div>

      <div className="helpdesk-queue-scroll">
        {tickets.length === 0 ? (
          <EmptyState
            size="sm"
            icon={<Icon name="search" size={20} />}
            title={filtered ? '조건에 맞는 티켓이 없어요' : '처리할 티켓이 없어요'}
            description={filtered ? '거르기를 바꾸거나 처음 상태로 되돌려 보세요.' : '새 문의가 들어오면 여기에 보여요.'}
            actions={
              filtered ? (
                <Button size="sm" variant="surface" onClick={onResetFilter}>
                  거르기 초기화
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Highlight mode="active" activeSelector="[data-active]" className="helpdesk-rows">
            <ul className="helpdesk-rows-list" aria-label="티켓 목록" onKeyDown={onListKey}>
              {tickets.map((ticket) => {
                const customer = customers.get(ticket.customerId);
                const assignee = ticket.assigneeId ? agents.get(ticket.assigneeId) : undefined;
                const sla = slaOf(ticket, now);
                const active = ticket.id === selectedId;
                return (
                  <li key={ticket.id} className="helpdesk-row" data-active={active || undefined} data-fresh={ticket.messages.some((m) => m.fresh) && ticket.unread ? true : undefined}>
                    <button
                      type="button"
                      className="helpdesk-row-open"
                      data-ticket={ticket.id}
                      aria-current={active ? 'true' : undefined}
                      onClick={() => onSelect(ticket.id)}
                    >
                      <span className="helpdesk-row-top">
                        {ticket.unread && <span className="helpdesk-row-unread" aria-label="새 글" role="img" />}
                        <span className="helpdesk-row-id">#{ticket.id}</span>
                        <span className="helpdesk-row-customer">{customer?.name}</span>
                        <span className="helpdesk-row-time">{relativeTime(ticket.messages[ticket.messages.length - 1]?.at ?? ticket.createdAt, now)}</span>
                      </span>
                      <span className="helpdesk-row-subject">{ticket.subject}</span>
                      <span className="helpdesk-row-preview">{preview(ticket)}</span>
                      <span className="helpdesk-row-meta">
                        <Badge size="xs" variant="soft" color={STATUS_COLOR[ticket.status]}>
                          {STATUS_LABEL[ticket.status]}
                        </Badge>
                        {PRIORITY_COLOR[ticket.priority] && (
                          <Badge size="xs" variant="outline" color={PRIORITY_COLOR[ticket.priority]}>
                            <Icon name="flag" size={11} />
                            {PRIORITY_LABEL[ticket.priority]}
                          </Badge>
                        )}
                        <span className="helpdesk-row-channel">
                          <Icon name={CHANNEL[ticket.channel].icon} size={12} />
                          <span className="nw-sr-only">{CHANNEL[ticket.channel].label}</span>
                        </span>
                        <span className="helpdesk-sla" data-tone={sla.tone} data-paused={sla.paused || undefined}>
                          <Icon name="clock" size={12} />
                          <span className="nw-sr-only">답변 기한 </span>
                          {sla.label}
                        </span>
                        {assignee ? (
                          <Avatar size="2xs" initials={assignee.initials} alt={`담당 ${assignee.name}`} />
                        ) : (
                          <span className="helpdesk-row-unassigned">미배정</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Highlight>
        )}
      </div>
    </section>
  );
}
