import './chat.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Avatar, Badge, Button, ChatBubble, EmptyState, Icon, Loading, ShimmeringText, cx } from '@neowave/core';
import { fileSize } from '../shared/format';
import { newId } from '../shared/ids';
import { clock } from '../shared/time';
import {
  CHAT_MINUTE,
  chatDayLabel,
  chatPreview,
  seedConversations,
  type ChatConversation,
  type ChatMessage,
  type ChatStatus,
} from './chatData';

/*
 * 메신저 조각 — 메신저 모듈(ChatModule)과 모바일 채팅 화면(NW-MB-CHAT)이 함께 쓴다.
 * - useChatThreads: 대화 상태 + 가짜 전송(보내는 중 → 전송됨 → 읽음 → 입력 중 → 답장, 불안정한 대화는 첫 전송 실패)
 * - ChatContactRow: 대화 목록 한 줄(아바타 · 이름 · 시각 · 마지막 메시지 또는 입력 중 · 안 읽음 수)
 * - ChatMessages: 대화 내용(날짜 구분선 · 보낸 사람별 묶음 · 상태 · 파일 · 입력 중 말풍선 · 빈 대화).
 *   스크롤 상자는 부르는 쪽이 정한다 — 모듈은 안쪽 스크롤, 모바일 화면은 문서 스크롤.
 */

/* ---- 상태 + 가짜 전송 ------------------------------------------------------------------ */

export interface ChatThreadsOptions {
  /** 처음 대화 @default seedConversations */
  initial?: () => ChatConversation[];
  /** 지금 열어 둔 대화 id(없으면 ''). 열면 읽음, 그 대화에 온 답은 안 읽음으로 세지 않는다 */
  viewing: string;
  /** 전송이 실패했을 때(알림 문구는 부르는 쪽이) */
  onFailed?: (conversation: ChatConversation) => void;
}

export type ChatDraftMessage = Pick<ChatMessage, 'text' | 'file'>;

export function useChatThreads({ initial = seedConversations, viewing, onFailed }: ChatThreadsOptions) {
  const [conversations, setConversations] = useState(initial);
  /** 대화 id → 입력 중인 사람 */
  const [typing, setTyping] = useState<Record<string, string>>({});
  const latest = useRef(conversations);
  latest.current = conversations;
  const viewingRef = useRef(viewing);
  viewingRef.current = viewing;
  const failedRef = useRef(onFailed);
  failedRef.current = onFailed;
  const timers = useRef<number[]>([]);
  const replyIndex = useRef<Record<string, number>>({});
  const failedOnce = useRef<Record<string, boolean>>({});
  const pending = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));

  const patch = useCallback(
    (id: string, update: (item: ChatConversation) => ChatConversation) =>
      setConversations((current) => current.map((item) => (item.id === id ? update(item) : item))),
    [],
  );
  const setMessageStatus = (id: string, messageId: string, next: ChatStatus) =>
    patch(id, (item) => ({
      ...item,
      messages: item.messages.map((message) => (message.id === messageId ? { ...message, status: next } : message)),
    }));

  // 열어 둔 대화는 읽음
  const viewedUnread = conversations.find((item) => item.id === viewing)?.unread ?? 0;
  useEffect(() => {
    if (!viewing || !viewedUnread) return;
    patch(viewing, (item) => ({ ...item, unread: 0 }));
  }, [viewing, viewedUnread, patch]);

  /** 전송 → (접속) → 읽음 → 입력 중 → 답장 */
  const deliver = (id: string, messageId: string) => {
    const conversation = latest.current.find((item) => item.id === id);
    if (!conversation) return;
    if (conversation.flaky && !failedOnce.current[id]) {
      failedOnce.current[id] = true;
      later(1100, () => {
        setMessageStatus(id, messageId, 'failed');
        failedRef.current?.(conversation);
      });
      return;
    }
    later(500, () => setMessageStatus(id, messageId, 'sent'));
    if (pending.current[id]) return; // 답이 이미 오는 중
    pending.current[id] = true;
    const index = replyIndex.current[id] ?? 0;
    const reply = conversation.replies[index % conversation.replies.length];
    replyIndex.current[id] = index + 1;
    // 자리를 비운 사람은 접속한 뒤에 답한다
    const wait = conversation.online ? 0 : 2600;
    if (!conversation.online) later(wait, () => patch(id, (item) => ({ ...item, online: true })));
    later(wait + 1100, () => {
      patch(id, (item) => ({
        ...item,
        messages: item.messages.map((message) =>
          message.from === 'me' && message.status === 'sent' ? { ...message, status: 'read' } : message,
        ),
      }));
      setTyping((current) => ({ ...current, [id]: reply.from }));
    });
    later(wait + 2400 + Math.min(1600, reply.text.length * 25), () => {
      pending.current[id] = false;
      setTyping((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      const watching = viewingRef.current === id;
      setConversations((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                unread: watching ? 0 : item.unread + 1,
                messages: [
                  ...item.messages.map((message) =>
                    message.from === 'me' && message.status === 'sent' ? { ...message, status: 'read' as const } : message,
                  ),
                  { id: newId('msg'), from: reply.from, text: reply.text, at: Date.now() },
                ],
              }
            : item,
        ),
      );
    });
  };

  const send = (id: string, message: ChatDraftMessage) => {
    const created: ChatMessage = { ...message, id: newId('msg'), from: 'me', at: Date.now(), status: 'sending' };
    patch(id, (item) => ({ ...item, messages: [...item.messages, created] }));
    deliver(id, created.id);
  };
  const retry = (id: string, message: ChatMessage) => {
    setMessageStatus(id, message.id, 'sending');
    deliver(id, message.id);
  };

  const totalUnread = conversations.reduce((sum, item) => sum + item.unread, 0);
  return { conversations, setConversations, patch, typing, send, retry, totalUnread };
}

/* ---- 대화 목록 한 줄 ------------------------------------------------------------------- */

export interface ChatContactRowProps {
  conversation: ChatConversation;
  /** 입력 중인 사람(없으면 마지막 메시지) */
  typing?: string;
  /** 지금 열린 대화 */
  current?: boolean;
  /** 마지막 메시지를 보인다(끄면 "새 메시지" · "메시지"만) @default true */
  showPreview?: boolean;
  /** sm 옆 칸 목록 · md 휴대폰 전체 폭 목록(아바타 48px, 누르는 곳 64px) @default 'sm' */
  size?: 'sm' | 'md';
  /** 알림을 끈 대화 — 이름 옆 종 꺼짐 아이콘, 안 읽음 숫자는 회색 */
  muted?: boolean;
  onOpen: () => void;
}

const CONTACT_SIZE = { sm: 'chat-contact--sm', md: 'chat-contact--md' } as const;
const CONTACT_AVATAR = { sm: 'xs', md: 'sm' } as const;

export function ChatContactRow({ conversation: item, typing, current, showPreview = true, size = 'sm', muted = false, onOpen }: ChatContactRowProps) {
  const last = item.messages[item.messages.length - 1];
  const day = last && chatDayLabel(last.at);
  return (
    <button
      type="button"
      className={cx('chat-contact', CONTACT_SIZE[size])}
      aria-current={current || undefined}
      aria-label={`${item.name}${muted ? ', 알림 꺼짐' : ''}${item.unread ? `, 안 읽은 메시지 ${item.unread}개` : ''}${typing ? ', 입력 중' : ''}`}
      onClick={onOpen}
    >
      <Avatar
        size={CONTACT_AVATAR[size]}
        initials={item.initials}
        color={item.color}
        status={item.members ? undefined : item.online ? 'online' : 'offline'}
      />
      <span className="chat-contact-body">
        <span className="chat-contact-line">
          <span className="chat-contact-who">
            <strong className="chat-contact-name">{item.name}</strong>
            {muted && <Icon name="bell-off" size={14} className="chat-contact-muted" aria-hidden="true" />}
          </span>
          {last && <span className="chat-contact-time">{day === '오늘' ? clock(last.at) : day}</span>}
        </span>
        <span className="chat-contact-line">
          {typing ? (
            <ShimmeringText className="chat-contact-preview">{item.members ? `${typing}님이 ` : ''}입력 중…</ShimmeringText>
          ) : (
            <span className="chat-contact-preview">
              {showPreview
                ? `${last?.from === 'me' ? '나: ' : item.members && last ? `${last.from}: ` : ''}${chatPreview(last)}`
                : item.unread
                  ? '새 메시지'
                  : last
                    ? '메시지'
                    : chatPreview(last)}
            </span>
          )}
          {item.unread > 0 && (
            <Badge key={item.unread} count={item.unread} size="sm" color={muted ? 'neutral' : 'primary'} className="chat-unread" aria-hidden="true" />
          )}
        </span>
      </span>
    </button>
  );
}

/* ---- 대화 내용 ------------------------------------------------------------------------- */

export interface ChatMessageGroup {
  key: string;
  from: string;
  /** 이 묶음 앞에 날짜 구분선 */
  day?: string;
  messages: ChatMessage[];
}

/** 같은 사람이 5분 안에 이어 보낸 메시지를 한 묶음으로 */
export function groupChatMessages(messages: readonly ChatMessage[]): ChatMessageGroup[] {
  const groups: ChatMessageGroup[] = [];
  messages.forEach((message, index) => {
    const previous = messages[index - 1];
    const newDay = !previous || chatDayLabel(previous.at) !== chatDayLabel(message.at);
    const last = groups[groups.length - 1];
    if (last && !newDay && last.from === message.from && message.at - previous.at < 5 * CHAT_MINUTE) last.messages.push(message);
    else groups.push({ key: message.id, from: message.from, day: newDay ? chatDayLabel(message.at) : undefined, messages: [message] });
  });
  return groups;
}

export interface ChatMessagesProps {
  conversation: ChatConversation;
  /** 입력 중인 사람 — 끝에 점 세 개 말풍선 */
  typing?: string;
  onRetry: (message: ChatMessage) => void;
  /** 빈 대화의 "인사 보내기" */
  onGreet: () => void;
}

/** 대화 내용. 감싸는 상자(role="log", 스크롤)는 부르는 쪽이 그린다 */
export function ChatMessages({ conversation: active, typing, onRetry, onGreet }: ChatMessagesProps) {
  const avatarFor = (from: string) =>
    active.members ? (
      <Avatar size="xs" name={from} color="neutral" aria-hidden="true" />
    ) : (
      <Avatar size="xs" initials={active.initials} color={active.color} aria-hidden="true" />
    );

  return (
    <>
      {active.messages.length === 0 && (
        <EmptyState
          size="sm"
          className="chat-empty"
          icon={<Avatar size="md" initials={active.initials} color={active.color} />}
          title={`${active.name}님과의 첫 대화`}
          description="인사를 건네 대화를 시작해 보세요."
          actions={
            <Button size="xs" variant="surface" onClick={onGreet}>
              👋 인사 보내기
            </Button>
          }
        />
      )}
      {groupChatMessages(active.messages).map((group) => {
        const mine = group.from === 'me';
        return (
          <div key={group.key} className="chat-group" data-side={mine ? 'end' : 'start'}>
            {group.day && (
              <p className="chat-day" role="separator" aria-label={group.day}>
                <span>{group.day}</span>
              </p>
            )}
            {group.messages.map((message, index) => {
              const first = index === 0;
              const lastInGroup = index === group.messages.length - 1;
              const failed = message.status === 'failed';
              return (
                <ChatBubble
                  key={message.id}
                  side={mine ? 'end' : 'start'}
                  color={mine ? 'primary' : undefined}
                  size="sm"
                  position={group.messages.length === 1 ? 'single' : first ? 'first' : lastInGroup ? 'last' : 'middle'}
                  status={message.status === 'sending' ? 'sending' : failed ? 'failed' : undefined}
                  className="chat-bubble"
                  data-first={first || undefined}
                  avatar={mine ? undefined : avatarFor(group.from)}
                  header={
                    first ? (
                      <>
                        {mine ? <span className="nw-sr-only">나</span> : group.from}
                        <time className="chat-time" dateTime={new Date(message.at).toISOString()}>
                          {clock(message.at)}
                        </time>
                      </>
                    ) : (
                      <span className="nw-sr-only">
                        {mine ? '나' : group.from}, {clock(message.at)}
                      </span>
                    )
                  }
                  footer={
                    mine && (failed || lastInGroup) ? (
                      failed ? (
                        <span className="chat-failed">
                          <Icon name="circle-x" size={12} />
                          전송 실패
                          <Button size="xs" variant="link" inline onClick={() => onRetry(message)}>
                            다시 보내기
                          </Button>
                        </span>
                      ) : message.status === 'sending' ? (
                        '보내는 중…'
                      ) : message.status === 'read' ? (
                        '읽음'
                      ) : (
                        '전송됨'
                      )
                    ) : undefined
                  }
                >
                  {message.file ? (
                    <span className="chat-file">
                      <span className="chat-file-icon" aria-hidden="true">
                        <Icon name="file" size={16} />
                      </span>
                      <span className="chat-file-body">
                        <strong>{message.file.name}</strong>
                        <span>{fileSize(message.file.size)}</span>
                      </span>
                    </span>
                  ) : (
                    message.text
                  )}
                </ChatBubble>
              );
            })}
          </div>
        );
      })}
      {typing && (
        <ChatBubble side="start" size="sm" className="chat-bubble chat-typing-bubble" avatar={avatarFor(typing)} aria-hidden="true">
          <Loading variant="dots" size="xs" />
        </ChatBubble>
      )}
    </>
  );
}
