import './support-parts.css';
import { useId, type ReactNode, type RefObject } from 'react';
import {
  Attachment,
  Avatar,
  Button,
  ChatBubble,
  Composer,
  Dropdown,
  Icon,
  Join,
  MentionText,
  Suggestions,
  cx,
  type DropdownItem,
} from '@neowave/core';
import { josa } from '../shared/josa';
import { useMentions } from '../shared/mention';
import { clock, relativeTime } from '../shared/time';
import { CANNED, fillCanned, type Agent, type TicketMessage } from './helpdesk-data';

/* 고객 응대 화면(고객 지원 · 상담 받은편지함)이 함께 쓰는 부품 — 대화 한 줄(고객 글 · 답변 · 내부 메모 · 기록)과 답장 작성기.
 * 팀 전체가 보는 티켓이든 받은편지함이든 메모는 같은 모양이어야 "고객에게 안 보이는 글"임을 바로 안다. */

export type ComposeMode = 'reply' | 'note';

export interface SupportMessageProps {
  message: TicketMessage;
  customer: { name: string; initials: string };
  agents: Map<string, Agent>;
  /** 나의 상담원 id */
  me: string;
  now: number;
  onRetry: (id: string) => void;
  /**
   * 시각 자리 — head: 이름 옆 "3시간 전" · foot: 말풍선 아래 "오후 11:31"(날짜 줄로 나눈 대화)
   * @default 'head'
   */
  time?: 'head' | 'foot';
  /**
   * 얼굴 크기 — 칸이 좁으면 xs
   * @default 'sm'
   */
  avatarSize?: 'xs' | 'sm';
}

/** 대화 한 줄(`<li>`) — 목록은 `<ol className="support-msgs">` */
export function SupportMessage({ message, customer, agents, me, now, onRetry, time: place = 'head', avatarSize = 'sm' }: SupportMessageProps) {
  const agent = message.authorId ? agents.get(message.authorId) : undefined;
  const foot = place === 'foot';
  const time = (
    <time dateTime={new Date(message.at).toISOString()} className="support-msg-time">
      {foot ? clock(message.at) : relativeTime(message.at, now)}
    </time>
  );

  if (message.kind === 'event') {
    return (
      <li className="support-msg support-event" data-fresh={message.fresh || undefined}>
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
      <li className="support-msg support-note" data-fresh={message.fresh || undefined}>
        <Avatar size="xs" initials={agent?.initials ?? '?'} alt="" />
        <div>
          <span className="support-note-head">
            <strong>{agent?.name}</strong>
            <span className="support-note-tag">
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
    <li className="support-msg" data-fresh={message.fresh || undefined}>
      <ChatBubble
        side={fromCustomer ? 'start' : 'end'}
        color={fromCustomer ? undefined : 'primary'}
        status={message.status === 'failed' ? 'failed' : message.status === 'sending' ? 'sending' : 'sent'}
        avatar={<Avatar size={avatarSize} initials={fromCustomer ? customer.initials : (agent?.initials ?? '?')} alt="" />}
        header={
          <>
            <span className="support-msg-author">{fromCustomer ? customer.name : message.authorId === me ? `${agent?.name}(나)` : agent?.name}</span>
            {!foot && time}
          </>
        }
        footer={
          message.status === 'failed' ? (
            <span className="support-msg-failed" role="alert">
              보내지 못했어요
              <Button size="xs" variant="ghost" leftIcon={<Icon name="refresh-cw" size={12} />} onClick={() => onRetry(message.id)}>
                다시 보내기
              </Button>
            </span>
          ) : message.status === 'sending' ? (
            '보내는 중…'
          ) : foot ? (
            <span className="support-msg-foot">
              {time}
              {!fromCustomer && (
                <span className="support-msg-receipt" data-read={message.read || undefined}>
                  <Icon name={message.read ? 'check-check' : 'check'} size={14} />
                  {message.read ? '읽음' : '보냄'}
                </span>
              )}
            </span>
          ) : undefined
        }
      >
        {message.text}
        {message.files?.length ? (
          <span className="support-msg-files">
            {message.files.map((name) => (
              <Attachment key={name} size="sm" name={name} icon={<Icon name={/\.(png|jpe?g|gif|webp)$/i.test(name) ? 'image' : 'file-text'} size={14} />} />
            ))}
          </span>
        ) : null}
      </ChatBubble>
    </li>
  );
}

export interface SupportComposerProps {
  mode: ComposeMode;
  onMode: (mode: ComposeMode) => void;
  draft: string;
  onDraft: (text: string) => void;
  /** 보낼 때 — 앞뒤 공백을 뺀 글 */
  onSend: (text: string) => void;
  fieldRef: RefObject<HTMLTextAreaElement>;
  customerName: string;
  /** 답변이 나가는 통로 이름 — "채팅" */
  channelLabel: string;
  /** @로 부를 동료 */
  colleagues: Agent[];
  rows?: number;
  maxRows?: number;
  /** 답변 도구 앞 — 첨부 · 이모지 */
  leading?: ReactNode;
  /** 답변 도구 뒤 — 보낸 뒤 상태 · AI 초안 */
  trailing?: ReactNode;
  /** 보낼 첨부 목록 */
  attachments?: ReactNode;
  /** 글이 비어도 보낼 수 있는가(첨부가 있을 때) */
  canSubmit?: boolean;
  /** 보내기 옆 ▾(답변일 때만) */
  submitMenu?: DropdownItem[];
  /** 머리줄 오른쪽 끝 — 접기 · 크게 */
  barEnd?: ReactNode;
  /** 머리줄만 남긴다 */
  collapsed?: boolean;
}

/** 답장 작성기 — 공개 답변 ↔ 내부 메모(바탕색 · @동료), 답변 템플릿({이름} 채움), Ctrl+Enter 보내기 */
export function SupportComposer({
  mode,
  onMode,
  draft,
  onDraft,
  onSend,
  fieldRef,
  customerName,
  channelLabel,
  colleagues,
  rows = 2,
  maxRows = 8,
  leading,
  trailing,
  attachments,
  canSubmit,
  submitMenu,
  barEnd,
  collapsed = false,
}: SupportComposerProps) {
  const listId = `${useId()}-mentions`;
  const note = mode === 'note';
  const mentions = useMentions({
    candidates: colleagues.map((agent) => ({ key: agent.id, name: agent.name, description: '상담원' })),
    value: draft,
    onChange: onDraft,
    fieldRef,
    listId,
  });

  const insertCanned = (text: string) => {
    const filled = fillCanned(text, { name: customerName });
    onDraft(draft.trim() ? `${draft.trimEnd()}\n\n${filled}` : filled);
    requestAnimationFrame(() => {
      const field = fieldRef.current;
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    });
  };

  return (
    <div className={cx('support-compose', note && 'support-compose--note')}>
      <div className={cx('support-compose-bar', Boolean(barEnd) && 'support-compose-bar--end')}>
        <Join segmented role="group" aria-label="쓸 글">
          <Button size="xs" aria-pressed={!note} aria-keyshortcuts="R" leftIcon={<Icon name="send" size={13} />} onClick={() => onMode('reply')}>
            공개 답변
          </Button>
          <Button size="xs" aria-pressed={note} aria-keyshortcuts="N" leftIcon={<Icon name="lock" size={13} />} onClick={() => onMode('note')}>
            내부 메모
          </Button>
        </Join>
        <span className="support-compose-who">
          {note ? (
            '상담원에게만 보여요'
          ) : (
            <>
              <strong>{customerName}</strong>님에게 {josa(channelLabel, '으로/로')}
            </>
          )}
        </span>
        {barEnd && <span className="support-compose-end">{barEnd}</span>}
      </div>
      {!collapsed && (
        <div className="support-compose-box">
          {mentions.suggestions && note && <Suggestions {...mentions.suggestions} className="support-mentions" label="부를 동료" empty="일치하는 동료가 없어요" />}
          <Composer
            ref={fieldRef}
            {...(note ? mentions.fieldProps : {})}
            layout="stacked"
            rows={rows}
            maxRows={maxRows}
            maxLength={4000}
            submitKey="mod-enter"
            showSubmitLabel
            submitLabel={note ? '메모 남기기' : '보내기'}
            submitMenu={note ? undefined : submitMenu}
            aria-label={note ? '내부 메모' : `${customerName}님에게 답변`}
            placeholder={note ? '팀에게 남길 메모 — @로 동료를 부를 수 있어요' : '답변을 쓰거나 템플릿을 골라 주세요'}
            value={draft}
            onChange={(event) => {
              onDraft(event.target.value);
              if (note) mentions.detect(event.target.value, event.target.selectionStart);
            }}
            onKeyDown={(event) => {
              if (note) mentions.onKeyDown(event);
            }}
            attachments={attachments}
            canSubmit={canSubmit ?? Boolean(draft.trim())}
            onSubmit={(text) => {
              mentions.close();
              onSend(text);
            }}
            tools={
              <>
                {!note && leading}
                <Dropdown
                  size="sm"
                  placement="top"
                  trigger={
                    <Button size="xs" variant="ghost" leftIcon={<Icon name="file-text" size={13} />} rightIcon={<Icon name="chevron-down" size={12} />}>
                      템플릿
                    </Button>
                  }
                  items={[{ key: 'title', type: 'title', label: '답변 템플릿' }, ...CANNED.map((item) => ({ key: item.id, label: item.title, onClick: () => insertCanned(item.text) }))]}
                />
                {!note && trailing}
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
