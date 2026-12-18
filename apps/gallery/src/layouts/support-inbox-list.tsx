import type { RefObject } from 'react';
import { Avatar, Badge, Button, Dropdown, EmptyState, Highlight, HighlightText, Icon, Input } from '@neowave/core';
import { moveListFocus } from '../shared/keyboard';
import { relativeTime } from '../shared/time';
import {
  CHANNEL,
  CONTACT_MAP,
  PRIORITY_LABEL,
  PRIORITY_LEVEL,
  SORT_LABEL,
  STATUSES,
  STATUS_LABEL,
  lastActivity,
  lastMessage,
  type Conversation,
  type InboxPriority,
  type SortId,
  type StatusFilter,
} from './support-inbox-data';

/* 상담 받은편지함의 목록 칸 — 보기 이름, 검색, 상태 · 정렬, 대화 줄(우선순위 막대 · 통로 · 시각 · 제목 · 마지막 글 · 안 읽은 수). */

/** 우선순위 막대 셋 — 높이로도 읽힌다. 글은 화면 낭독기에 */
export function PriorityBars({ priority }: { priority: InboxPriority }) {
  return (
    <span className="support-inbox-priority" data-level={PRIORITY_LEVEL[priority]} title={`우선순위 ${PRIORITY_LABEL[priority]}`}>
      <span className="nw-sr-only">우선순위 {PRIORITY_LABEL[priority]}</span>
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
    </span>
  );
}

export interface InboxListProps {
  title: string;
  titleId: string;
  /** 거르고 정렬한 목록 */
  items: Conversation[];
  /** 지금 보기에 있는 상태별 개수 */
  counts: Record<StatusFilter, number>;
  status: StatusFilter;
  onStatus: (status: StatusFilter) => void;
  sort: SortId;
  onSort: (sort: SortId) => void;
  query: string;
  onQuery: (query: string) => void;
  searching: boolean;
  /** 검색을 닫는다(지우기 · Escape) */
  onSearchClose: () => void;
  searchRef: RefObject<HTMLInputElement>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReset: () => void;
  now: number;
  /** 보기 목록이 보이는지 — 머리의 접기 · 펴기 버튼 */
  navOpen?: boolean;
  /** 보기 목록 접기 · 펴기. 없으면(보기 목록이 탭에 있으면) 버튼도 없다 */
  onNav?: () => void;
  /** 머리 오른쪽 끝의 검색 버튼. 없으면 버튼도 없다(보기 목록 머리에 있다) */
  onSearch?: () => void;
}

export function InboxList({
  title,
  titleId,
  items,
  counts,
  status,
  onStatus,
  sort,
  onSort,
  query,
  onQuery,
  searching,
  onSearchClose,
  searchRef,
  selectedId,
  onSelect,
  onReset,
  now,
  navOpen = false,
  onNav,
  onSearch,
}: InboxListProps) {
  const statusLabel = (value: StatusFilter) => (value === 'any' ? '모든 상태' : STATUS_LABEL[value]);
  const filtered = Boolean(query.trim()) || status !== 'open';

  return (
    <section className="support-inbox-list" aria-labelledby={titleId}>
      <header className="support-inbox-head">
        {onNav && (
          <Button size="sm" variant="ghost" shape="square" aria-label={navOpen ? '보기 목록 접기' : '보기 목록 펴기'} aria-expanded={navOpen} onClick={onNav}>
            <Icon name={navOpen ? 'panel-left-close' : 'panel-left-open'} size={18} />
          </Button>
        )}
        <h2 id={titleId} tabIndex={-1}>
          {title}
        </h2>
        {onSearch && (
          <Button size="sm" variant="ghost" shape="square" aria-label="대화 검색" title="대화 검색 (/)" aria-keyshortcuts="/" onClick={onSearch}>
            <Icon name="search" size={16} />
          </Button>
        )}
      </header>
      {searching && (
        <div className="support-inbox-search">
          <Input
            ref={searchRef}
            block
            size="sm"
            type="search"
            aria-label="대화 검색"
            placeholder="이름 · 제목 · 글 · 번호"
            leftIcon={<Icon name="search" size={16} />}
            value={query}
            clearable
            clearLabel="검색 닫기"
            onClear={onSearchClose}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              onSearchClose();
            }}
          />
        </div>
      )}
      <div className="support-inbox-filters">
        <Dropdown
          size="sm"
          trigger={
            <Button size="sm" variant="ghost" aria-label={`상태로 거르기: ${statusLabel(status)} ${counts[status]}건`} rightIcon={<Icon name="chevron-down" size={14} />}>
              {statusLabel(status)} {counts[status]}
            </Button>
          }
          items={([...STATUSES, 'any'] as StatusFilter[]).map((value) => ({
            key: value,
            label: `${statusLabel(value)} ${counts[value]}`,
            active: value === status,
            onClick: () => onStatus(value),
          }))}
        />
        <Dropdown
          size="sm"
          align="end"
          trigger={
            <Button size="sm" variant="ghost" aria-label={`정렬: ${SORT_LABEL[sort]}`} rightIcon={<Icon name="chevron-down" size={14} />}>
              {SORT_LABEL[sort]}
            </Button>
          }
          items={(Object.keys(SORT_LABEL) as SortId[]).map((value) => ({ key: value, label: SORT_LABEL[value], active: value === sort, onClick: () => onSort(value) }))}
        />
      </div>

      <div className="support-inbox-scroll">
        {items.length === 0 ? (
          <EmptyState
            size="sm"
            icon={<Icon name={filtered ? 'search-x' : 'inbox'} size={20} />}
            title={filtered ? '조건에 맞는 대화가 없어요' : '열린 대화가 없어요'}
            description={filtered ? '다른 상태를 고르거나 검색어를 바꿔 보세요.' : '새 문의가 들어오면 여기에 보여요.'}
            actions={
              filtered ? (
                <Button size="sm" variant="surface" onClick={onReset}>
                  거르기 초기화
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Highlight mode="active" activeSelector="[data-active]" className="support-inbox-rows">
            <ul aria-label={`${title} 대화 목록`} onKeyDown={(event) => moveListFocus(event, '[data-conversation]')}>
              {items.map((item) => {
                const contact = CONTACT_MAP.get(item.contactId);
                const last = lastMessage(item);
                const active = item.id === selectedId;
                return (
                  <li key={item.id} className="support-inbox-row" data-active={active || undefined} data-unread={item.unread > 0 || undefined}>
                    <button type="button" data-conversation={item.id} aria-current={active ? 'true' : undefined} onClick={() => onSelect(item.id)}>
                      <Avatar size="sm" initials={contact?.initials} alt="" />
                      <span className="support-inbox-row-top">
                        <span className="support-inbox-row-name">
                          <HighlightText text={contact?.name ?? ''} query={query.trim()} />
                        </span>
                        <PriorityBars priority={item.priority} />
                        <Icon name={CHANNEL[item.channel].icon} size={14} aria-hidden="true" />
                        <span className="nw-sr-only">{CHANNEL[item.channel].label}</span>
                        <time dateTime={new Date(lastActivity(item)).toISOString()}>{relativeTime(lastActivity(item), now)}</time>
                      </span>
                      <span className="support-inbox-row-subject">
                        <HighlightText text={item.subject} query={query.trim()} />
                      </span>
                      <span className="support-inbox-row-last">
                        {last?.kind === 'reply' && (
                          <>
                            <Icon name="reply" size={13} aria-hidden="true" />
                            <span className="nw-sr-only">보낸 답장: </span>
                          </>
                        )}
                        <span className="support-inbox-row-text">{last?.text}</span>
                        {item.unread > 0 && <Badge size="sm" color="primary" count={item.unread} aria-label={`안 읽은 글 ${item.unread}개`} />}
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
