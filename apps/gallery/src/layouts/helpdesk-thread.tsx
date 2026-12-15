import { useState, type ReactNode, type RefObject } from 'react';
import { Badge, Button, Icon, Loading, Select } from '@neowave/core';
import { relativeTime } from '../shared/time';
import { SupportComposer, SupportMessage, type ComposeMode } from './support-parts';
import {
  CHANNEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  slaOf,
  type Agent,
  type Customer,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from './helpdesk-data';

/* 고객 지원의 가운데 칸 — 티켓 머리(상태 · 우선순위 · 담당자), 대화와 답장 작성기(support-parts 공용). */

/** 답변을 보낸 뒤 바꿀 상태 */
export type AfterSend = 'keep' | 'pending' | 'solved';
export type SavingField = 'status' | 'priority' | 'assignee';

const STATUS_OPTIONS = (['new', 'open', 'pending', 'solved'] as TicketStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] }));
const PRIORITY_OPTIONS = (['urgent', 'high', 'normal', 'low'] as TicketPriority[]).map((value) => ({ value, label: PRIORITY_LABEL[value] }));
const AFTER_OPTIONS: { value: AfterSend; label: string }[] = [
  { value: 'pending', label: '보낸 뒤 고객 답변 대기' },
  { value: 'solved', label: '보낸 뒤 해결됨' },
  { value: 'keep', label: '보낸 뒤 상태 그대로' },
];

export interface HelpdeskThreadProps {
  ticket: Ticket;
  customer: Customer;
  agents: Map<string, Agent>;
  agentList: Agent[];
  me: string;
  now: number;
  titleId: string;
  saving: SavingField | null;
  onStatus: (status: TicketStatus) => void;
  onPriority: (priority: TicketPriority) => void;
  onAssign: (agentId: string | null) => void;
  mode: ComposeMode;
  onMode: (mode: ComposeMode) => void;
  draft: string;
  onDraft: (text: string) => void;
  onSend: (mode: ComposeMode, text: string, after: AfterSend) => void;
  onRetry: (messageId: string) => void;
  composeRef: RefObject<HTMLTextAreaElement>;
  /** 한 칸 화면 — 목록으로 돌아가기 */
  onBack?: () => void;
  /** 고객 칸이 숨었을 때 — 고객 정보 열기 */
  onCustomer?: () => void;
  customerOpen?: boolean;
}

export function HelpdeskThread({
  ticket,
  customer,
  agents,
  agentList,
  me,
  now,
  titleId,
  saving,
  onStatus,
  onPriority,
  onAssign,
  mode,
  onMode,
  draft,
  onDraft,
  onSend,
  onRetry,
  composeRef,
  onBack,
  onCustomer,
  customerOpen,
}: HelpdeskThreadProps) {
  const [after, setAfter] = useState<AfterSend>('pending');
  const sla = slaOf(ticket, now);

  const field = (label: string, key: SavingField, control: ReactNode) => (
    <label className="helpdesk-prop">
      <span className="helpdesk-prop-label">
        {label}
        {saving === key && <Loading size="xs" label="저장 중" />}
      </span>
      {control}
    </label>
  );

  return (
    <section className="helpdesk-thread" aria-labelledby={titleId}>
      <header className="helpdesk-thread-head">
        <div className="helpdesk-thread-title">
          {onBack && (
            <Button size="sm" variant="ghost" shape="square" aria-label="티켓 목록으로" onClick={onBack}>
              <Icon name="arrow-left" size={18} />
            </Button>
          )}
          <h2 id={titleId} tabIndex={-1}>
            {ticket.subject}
          </h2>
          {onCustomer && (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<Icon name="user-round" size={16} />}
              aria-expanded={customerOpen}
              onClick={onCustomer}
              className="helpdesk-customer-toggle"
            >
              고객 정보
            </Button>
          )}
        </div>
        <p className="helpdesk-thread-meta">
          <span>#{ticket.id}</span>
          <span className="helpdesk-thread-channel">
            <Icon name={CHANNEL[ticket.channel].icon} size={13} />
            {CHANNEL[ticket.channel].label}
          </span>
          <span>{customer.name}</span>
          <span>{relativeTime(ticket.createdAt, now)} 접수</span>
          <Badge size="sm" variant="soft" color={sla.tone} className="helpdesk-thread-sla">
            <Icon name="clock" size={12} />
            {sla.paused ? (ticket.status === 'solved' ? '답변 기한 없음' : '답변 기한 멈춤') : `답변 기한 ${sla.label}`}
          </Badge>
        </p>
        <div className="helpdesk-props">
          {field(
            '상태',
            'status',
            <Select size="sm" options={STATUS_OPTIONS} value={ticket.status} onChange={(event) => onStatus(event.target.value as TicketStatus)} />,
          )}
          {field(
            '우선순위',
            'priority',
            <Select size="sm" options={PRIORITY_OPTIONS} value={ticket.priority} onChange={(event) => onPriority(event.target.value as TicketPriority)} />,
          )}
          {field(
            '담당자',
            'assignee',
            <Select
              size="sm"
              options={[{ value: '', label: '미배정' }, ...agentList.map((agent) => ({ value: agent.id, label: agent.id === me ? `${agent.name}(나)` : agent.name }))]}
              value={ticket.assigneeId ?? ''}
              onChange={(event) => onAssign(event.target.value || null)}
            />,
          )}
          {ticket.assigneeId !== me && (
            <Button size="sm" variant="surface" className="helpdesk-take" aria-keyshortcuts="A" onClick={() => onAssign(me)}>
              나에게 배정
            </Button>
          )}
        </div>
      </header>

      <div className="helpdesk-thread-scroll">
        <ol className="support-msgs" aria-label="대화">
          {ticket.messages.map((message) => (
            <SupportMessage key={message.id} message={message} customer={customer} agents={agents} me={me} now={now} onRetry={onRetry} />
          ))}
        </ol>
      </div>

      <SupportComposer
        mode={mode}
        onMode={onMode}
        draft={draft}
        onDraft={onDraft}
        onSend={(text) => onSend(mode, text, after)}
        fieldRef={composeRef}
        customerName={customer.name}
        channelLabel={CHANNEL[ticket.channel].label}
        colleagues={agentList.filter((agent) => agent.id !== me)}
        trailing={
          <Select
            size="xs"
            aria-label="보낸 뒤 상태"
            className="helpdesk-after"
            options={AFTER_OPTIONS}
            value={after}
            onChange={(event) => setAfter(event.target.value as AfterSend)}
          />
        }
      />
    </section>
  );
}
