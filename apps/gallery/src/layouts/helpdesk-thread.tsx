import { useId, useRef, useState, type RefObject } from 'react';
import {
  Attachment,
  Avatar,
  Badge,
  Button,
  ChatBubble,
  Composer,
  Dropdown,
  Icon,
  Join,
  Loading,
  MentionText,
  Select,
  Suggestions,
  cx,
} from '@neowave/core';
import { useMentions } from '../shared/mention';
import { relativeTime } from '../shared/time';
import {
  CANNED,
  CHANNEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  fillCanned,
  slaOf,
  type Agent,
  type Customer,
  type Ticket,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
} from './helpdesk-data';

/* 고객 지원의 가운데 칸 — 티켓 머리(상태 · 우선순위 · 담당자), 대화(고객 글 · 답변 · 내부 메모 · 기록), 답장 작성기. */

export type ComposeMode = 'reply' | 'note';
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

function Message({
  message,
  customer,
  agents,
  me,
  now,
  onRetry,
}: {
  message: TicketMessage;
  customer: Customer;
  agents: Map<string, Agent>;
  me: string;
  now: number;
  onRetry: (id: string) => void;
}) {
  const agent = message.authorId ? agents.get(message.authorId) : undefined;
  const time = (
    <time dateTime={new Date(message.at).toISOString()} className="helpdesk-msg-time">
      {relativeTime(message.at, now)}
    </time>
  );
  const files = message.files?.length ? (
    <span className="helpdesk-msg-files">
      {message.files.map((name) => (
        <Attachment key={name} size="sm" name={name} icon={<Icon name={name.endsWith('.png') ? 'image' : 'file-text'} size={14} />} />
      ))}
    </span>
  ) : null;

  if (message.kind === 'event') {
    return (
      <li className="helpdesk-msg helpdesk-event" data-fresh={message.fresh || undefined}>
        <Icon name="circle-dot" size={12} />
        <span>
          <strong>{message.authorId === me ? '나' : agent?.name}</strong>
          {message.authorId === me ? '' : '님'} · {message.text}
        </span>
        {time}
      </li>
    );
  }

  if (message.kind === 'note') {
    const names = Array.from(agents.values()).map((item) => item.name);
    return (
      <li className="helpdesk-msg helpdesk-note" data-fresh={message.fresh || undefined}>
        <Avatar size="xs" initials={agent?.initials ?? '?'} alt="" />
        <div className="helpdesk-note-body">
          <span className="helpdesk-note-head">
            <strong>{agent?.name}</strong>
            <span className="helpdesk-note-tag">
              <Icon name="lock" size={11} />
              내부 메모
            </span>
            {time}
          </span>
          <p>
            <MentionText text={message.text} names={names} self={agents.get(me)?.name} />
          </p>
        </div>
      </li>
    );
  }

  const fromCustomer = message.kind === 'customer';
  return (
    <li className="helpdesk-msg" data-fresh={message.fresh || undefined}>
      <ChatBubble
        side={fromCustomer ? 'start' : 'end'}
        color={fromCustomer ? undefined : 'primary'}
        status={message.status === 'failed' ? 'failed' : message.status === 'sending' ? 'sending' : 'sent'}
        avatar={<Avatar size="sm" initials={fromCustomer ? customer.initials : (agent?.initials ?? '?')} alt="" />}
        header={
          <>
            <span className="helpdesk-msg-author">{fromCustomer ? customer.name : message.authorId === me ? `${agent?.name}(나)` : agent?.name}</span>
            {time}
          </>
        }
        footer={
          message.status === 'failed' ? (
            <span className="helpdesk-msg-failed" role="alert">
              보내지 못했어요
              <Button size="xs" variant="ghost" leftIcon={<Icon name="refresh-cw" size={12} />} onClick={() => onRetry(message.id)}>
                다시 보내기
              </Button>
            </span>
          ) : message.status === 'sending' ? (
            '보내는 중…'
          ) : undefined
        }
      >
        {message.text}
        {files}
      </ChatBubble>
    </li>
  );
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
  const id = useId();
  const [after, setAfter] = useState<AfterSend>('pending');
  const sla = slaOf(ticket, now);
  const listId = `${id}-mentions`;
  const mentions = useMentions({
    candidates: agentList.filter((agent) => agent.id !== me).map((agent) => ({ key: agent.id, name: agent.name, description: '상담원' })),
    value: draft,
    onChange: onDraft,
    fieldRef: composeRef,
    listId,
  });
  const scroller = useRef<HTMLDivElement>(null);

  const insertCanned = (text: string) => {
    const filled = fillCanned(text, customer);
    onDraft(draft.trim() ? `${draft.trimEnd()}\n\n${filled}` : filled);
    requestAnimationFrame(() => {
      const field = composeRef.current;
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    });
  };

  const field = (label: string, key: SavingField, control: React.ReactNode) => (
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

      <div ref={scroller} className="helpdesk-thread-scroll">
        <ol className="helpdesk-msgs" aria-label="대화">
          {ticket.messages.map((message) => (
            <Message key={message.id} message={message} customer={customer} agents={agents} me={me} now={now} onRetry={onRetry} />
          ))}
        </ol>
      </div>

      <div className={cx('helpdesk-compose', mode === 'note' && 'helpdesk-compose--note')}>
        <div className="helpdesk-compose-bar">
          <Join segmented role="group" aria-label="쓸 글">
            <Button size="xs" aria-pressed={mode === 'reply'} aria-keyshortcuts="R" leftIcon={<Icon name="send" size={13} />} onClick={() => onMode('reply')}>
              공개 답변
            </Button>
            <Button size="xs" aria-pressed={mode === 'note'} aria-keyshortcuts="N" leftIcon={<Icon name="lock" size={13} />} onClick={() => onMode('note')}>
              내부 메모
            </Button>
          </Join>
          <span className="helpdesk-compose-who">
            {mode === 'reply' ? (
              <>
                <strong>{customer.name}</strong>님에게 {CHANNEL[ticket.channel].label}로 가요
              </>
            ) : (
              '상담원에게만 보여요'
            )}
          </span>
        </div>
        <div className="helpdesk-compose-box">
          {mentions.suggestions && mode === 'note' && (
            <Suggestions {...mentions.suggestions} className="helpdesk-mentions" label="부를 동료" empty="일치하는 동료가 없어요" />
          )}
          <Composer
            ref={composeRef}
            {...(mode === 'note' ? mentions.fieldProps : {})}
            layout="stacked"
            rows={2}
            maxRows={8}
            maxLength={4000}
            submitKey="mod-enter"
            showSubmitLabel
            submitLabel={mode === 'reply' ? '보내기' : '메모 남기기'}
            aria-label={mode === 'reply' ? `${customer.name}님에게 답변` : '내부 메모'}
            placeholder={mode === 'reply' ? '답변을 쓰거나 템플릿을 골라 주세요' : '팀에게 남길 메모 — @로 동료를 부를 수 있어요'}
            value={draft}
            onChange={(event) => {
              onDraft(event.target.value);
              if (mode === 'note') mentions.detect(event.target.value, event.target.selectionStart);
            }}
            onKeyDown={(event) => {
              if (mode === 'note') mentions.onKeyDown(event);
            }}
            canSubmit={Boolean(draft.trim())}
            onSubmit={(text) => {
              mentions.close();
              onSend(mode, text, after);
            }}
            tools={
              <>
                <Dropdown
                  size="sm"
                  placement="top"
                  trigger={
                    <Button
                      size="xs"
                      variant="ghost"
                      leftIcon={<Icon name="file-text" size={13} />}
                      rightIcon={<Icon name="chevron-down" size={12} />}
                    >
                      템플릿
                    </Button>
                  }
                  items={[
                    { key: 'title', type: 'title', label: '답변 템플릿' },
                    ...CANNED.map((item) => ({ key: item.id, label: item.title, onClick: () => insertCanned(item.text) })),
                  ]}
                />
                {mode === 'reply' && (
                  <Select
                    size="xs"
                    aria-label="보낸 뒤 상태"
                    className="helpdesk-after"
                    options={AFTER_OPTIONS}
                    value={after}
                    onChange={(event) => setAfter(event.target.value as AfterSend)}
                  />
                )}
              </>
            }
          />
        </div>
      </div>
    </section>
  );
}
