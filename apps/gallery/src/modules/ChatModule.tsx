import './chat.css';
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  ChatBubble,
  FileInput,
  Icon,
  Input,
  ShimmeringText,
  Textarea,
  type Color,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

type Status = 'sending' | 'sent' | 'read' | 'failed';
type Message = {
  id: string;
  from: string; // 'me' or a member name
  text?: string;
  file?: { name: string; size: number };
  at: number;
  status?: Status;
};
type Conversation = {
  id: string;
  name: string;
  initials: string;
  color: Color;
  subtitle: string;
  online: boolean;
  unread: number;
  members?: string[];
  replies: { from: string; text: string }[];
  /** First send fails — shows the retry state */
  flaky?: boolean;
  messages: Message[];
};

const MINUTE = 60_000;
const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const clock = (at: number) =>
  new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
const dayLabel = (at: number) => {
  const date = new Date(at);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return '오늘';
  if (date.toDateString() === yesterday.toDateString()) return '어제';
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
};
const preview = (message?: Message) =>
  !message ? '아직 대화가 없습니다' : message.file ? `파일: ${message.file.name}` : (message.text ?? '');

function seed(): Conversation[] {
  const now = Date.now();
  const ago = (minutes: number) => now - minutes * MINUTE;
  let n = 0;
  const m = (
    from: string,
    minutes: number,
    body: string | { name: string; size: number },
    status?: Status,
  ) => ({
    id: `seed-${(n += 1)}`,
    from,
    at: ago(minutes),
    status,
    ...(typeof body === 'string' ? { text: body } : { file: body }),
  });
  return [
    {
      id: 'minji',
      name: '김민지',
      initials: '민지',
      color: 'neutral',
      subtitle: '프로덕트 디자이너',
      online: true,
      unread: 2,
      replies: [
        { from: '김민지', text: '확인 감사해요! 말씀하신 부분 반영해서 오후에 다시 공유드릴게요.' },
        { from: '김민지', text: '좋아요 😊 그럼 B안 기준으로 진행할게요.' },
        { from: '김민지', text: '넵, 4시 회의 때 화면 같이 봐요!' },
      ],
      messages: [
        m('김민지', 48, '안녕하세요! 어제 말씀하신 온보딩 화면 시안 정리했어요.'),
        m('김민지', 47, '세 가지 버전 중에 B안이 제일 괜찮은 것 같은데 한번 봐 주실래요?'),
        m('me', 35, '네 좋아요. 지금 바로 확인해 볼게요 👀', 'read'),
        m('김민지', 12, { name: '온보딩_시안_B.fig', size: 9.8 * 1024 * 1024 }),
        m('김민지', 11, '특히 두 번째 단계 일러스트 부분 의견 부탁드려요!'),
      ],
    },
    {
      id: 'marketing',
      name: '마케팅팀',
      initials: '마케',
      color: 'secondary',
      subtitle: '멤버 4명',
      online: true,
      unread: 3,
      members: ['이하윤', '최유나', '정우진'],
      replies: [
        { from: '이하윤', text: '좋아요, 그 방향으로 카피 한 번 더 다듬어 볼게요.' },
        { from: '정우진', text: '예산은 이번 주 안에 확정해서 공유드리겠습니다.' },
      ],
      messages: [
        m('최유나', 190, '12월 캠페인 배너 최종본 드라이브에 올렸습니다.'),
        m('이하윤', 64, '확인했어요. 메인 카피는 “올해의 마무리를 가볍게”로 가는 걸로 할까요?'),
        m('정우진', 30, '저는 좋습니다. 집행 매체는 SNS 두 곳으로 줄였어요.'),
        m('정우진', 29, '예산표도 곧 업데이트할게요.'),
      ],
    },
    {
      id: 'junho',
      name: '박준호',
      initials: '준호',
      color: 'accent',
      subtitle: '프론트엔드 개발',
      online: false,
      unread: 0,
      replies: [{ from: '박준호', text: '확인했습니다. 내일 오전에 QA 결과 공유드릴게요.' }],
      messages: [
        m('me', 26 * 60, '이번 릴리스 배포 일정 공유 부탁드려요.', 'read'),
        m('박준호', 25 * 60, '목요일 오후 6시에 배포 예정입니다. QA는 수요일까지 마무리할게요.'),
      ],
    },
    {
      id: 'doyun',
      name: '이도윤',
      initials: '도윤',
      color: 'neutral',
      subtitle: '외부 파트너 · 연결 불안정',
      online: true,
      unread: 0,
      flaky: true,
      replies: [{ from: '이도윤', text: '네, 계약서 검토 의견은 이번 주 금요일까지 메일로 드릴게요.' }],
      messages: [m('이도윤', 3 * 24 * 60, '다음 주 미팅 장소는 성수 오피스로 잡아 두었습니다.')],
    },
    {
      id: 'minseo',
      name: '정민서',
      initials: '민서',
      color: 'secondary',
      subtitle: '데이터 분석',
      online: false,
      unread: 0,
      replies: [{ from: '정민서', text: '안녕하세요! 메시지 확인했어요. 곧 답장드릴게요.' }],
      messages: [],
    },
  ];
}

/* ---- Module ---------------------------------------------------------- */

export function ChatModule() {
  const rootRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const replyIndex = useRef<Record<string, number>>({});
  const failedOnce = useRef<Record<string, boolean>>({});
  const pending = useRef<Record<string, boolean>>({});
  const viewing = useRef('');
  const lastView = useRef('');

  const [conversations, setConversations] = useState(seed);
  const [activeId, setActiveId] = useState('minji');
  const [pane, setPane] = useState<'list' | 'thread'>('thread');
  const [narrow, setNarrow] = useState(true);
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [typing, setTyping] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');

  const active = conversations.find((item) => item.id === activeId)!;
  const draft = drafts[activeId] ?? '';
  const visible = conversations.filter((item) => item.name.includes(query.trim()));
  const totalUnread = conversations.reduce((sum, item) => sum + item.unread, 0);
  viewing.current = narrow && pane === 'list' ? '' : activeId;

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setNarrow(node.clientWidth < 600));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));

  // Opening a conversation reads it
  useEffect(() => {
    if (narrow && pane === 'list') return;
    setConversations((current) =>
      current.map((item) => (item.id === activeId && item.unread ? { ...item, unread: 0 } : item)),
    );
  }, [activeId, pane, narrow, active.unread]);

  // Stay at the newest message: jump when switching, glide when one arrives
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const view = `${activeId}:${pane}`;
    const switched = lastView.current !== view;
    lastView.current = view;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    log.scrollTo({ top: log.scrollHeight, behavior: switched || reduced ? 'auto' : 'smooth' });
  }, [activeId, active.messages.length, typing, pane]);

  // Composer grows with its content up to four lines
  useLayoutEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(node.scrollHeight, 112)}px`;
  }, [draft, activeId]);

  const patch = (id: string, update: (item: Conversation) => Conversation) =>
    setConversations((current) => current.map((item) => (item.id === id ? update(item) : item)));
  const setMessageStatus = (id: string, messageId: string, next: Status) =>
    patch(id, (item) => ({
      ...item,
      messages: item.messages.map((message) =>
        message.id === messageId ? { ...message, status: next } : message,
      ),
    }));

  /** Delivery → (comes online) → read receipt → typing → reply */
  const deliver = (conversation: Conversation, messageId: string) => {
    const id = conversation.id;
    if (conversation.flaky && !failedOnce.current[id]) {
      failedOnce.current[id] = true;
      later(1100, () => {
        setMessageStatus(id, messageId, 'failed');
        setStatus('메시지를 보내지 못했습니다. 다시 보내기를 눌러 주세요.');
      });
      return;
    }
    later(500, () => setMessageStatus(id, messageId, 'sent'));
    if (pending.current[id]) return; // a reply is already on its way
    pending.current[id] = true;
    const index = replyIndex.current[id] ?? 0;
    const reply = conversation.replies[index % conversation.replies.length];
    replyIndex.current[id] = index + 1;
    // Someone who is away answers later, after coming back online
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
      const watching = viewing.current === id;
      setConversations((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                unread: watching ? 0 : item.unread + 1,
                messages: [
                  ...item.messages.map((message) =>
                    message.from === 'me' && message.status === 'sent'
                      ? { ...message, status: 'read' as const }
                      : message,
                  ),
                  { id: crypto.randomUUID(), from: reply.from, text: reply.text, at: Date.now() },
                ],
              }
            : item,
        ),
      );
    });
  };

  const send = (message: Omit<Message, 'id' | 'at' | 'from' | 'status'>) => {
    const created: Message = {
      ...message,
      id: crypto.randomUUID(),
      from: 'me',
      at: Date.now(),
      status: 'sending',
    };
    patch(activeId, (item) => ({ ...item, messages: [...item.messages, created] }));
    deliver(active, created.id);
  };
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    send({ text });
    setDrafts((current) => ({ ...current, [activeId]: '' }));
    setStatus('');
  };
  const retry = (message: Message) => {
    setMessageStatus(activeId, message.id, 'sending');
    setStatus('');
    deliver(active, message.id);
  };
  const openConversation = (id: string) => {
    setActiveId(id);
    setPane('thread');
    setStatus('');
    requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
  };

  // Consecutive messages from one sender within five minutes form a group
  const groups: { key: string; from: string; day?: string; messages: Message[] }[] = [];
  active.messages.forEach((message, index) => {
    const previous = active.messages[index - 1];
    const newDay = !previous || dayLabel(previous.at) !== dayLabel(message.at);
    const last = groups[groups.length - 1];
    if (last && !newDay && last.from === message.from && message.at - previous.at < 5 * MINUTE)
      last.messages.push(message);
    else
      groups.push({
        key: message.id,
        from: message.from,
        day: newDay ? dayLabel(message.at) : undefined,
        messages: [message],
      });
  });
  const avatarFor = (from: string) =>
    active.members ? (
      <Avatar size="xs" initials={from.slice(1)} color="neutral" aria-hidden="true" />
    ) : (
      <Avatar size="xs" initials={active.initials} color={active.color} aria-hidden="true" />
    );
  const typer = typing[activeId];
  const showList = !narrow || pane === 'list';
  const showThread = !narrow || pane === 'thread';

  return (
    <div ref={rootRef} className="chat" data-layout={narrow ? 'stack' : 'split'}>
      {showList && (
        <section
          className="chat-sidebar"
          aria-label="대화 목록"
          data-pane={narrow ? 'enter-back' : undefined}
        >
          <div className="chat-sidebar-head">
            <strong>
              대화 <span className="module-small">· 안 읽음 {totalUnread}</span>
            </strong>
          </div>
          <Input
            size="sm"
            type="search"
            aria-label="대화 검색"
            placeholder="이름 검색"
            leftIcon={<Icon name="search" size={14} />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="chat-list">
            {visible.map((item) => {
              const last = item.messages[item.messages.length - 1];
              const isActive = item.id === activeId && !(narrow && pane === 'list');
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="chat-contact"
                    aria-current={isActive || undefined}
                    aria-label={`${item.name}${item.unread ? `, 안 읽은 메시지 ${item.unread}개` : ''}${
                      typing[item.id] ? ', 입력 중' : ''
                    }`}
                    onClick={() => openConversation(item.id)}
                  >
                    <Avatar
                      size="xs"
                      initials={item.initials}
                      color={item.color}
                      status={item.members ? undefined : item.online ? 'online' : 'offline'}
                    />
                    <span className="chat-contact-body">
                      <span className="chat-contact-line">
                        <strong className="chat-contact-name">{item.name}</strong>
                        {last && (
                          <span className="chat-contact-time">
                            {dayLabel(last.at) === '오늘' ? clock(last.at) : dayLabel(last.at)}
                          </span>
                        )}
                      </span>
                      <span className="chat-contact-line">
                        {typing[item.id] ? (
                          <ShimmeringText className="chat-contact-preview">
                            {item.members ? `${typing[item.id]}님이 ` : ''}입력 중…
                          </ShimmeringText>
                        ) : (
                          <span className="chat-contact-preview">
                            {last?.from === 'me' ? '나: ' : item.members && last ? `${last.from}: ` : ''}
                            {preview(last)}
                          </span>
                        )}
                        {item.unread > 0 && (
                          <Badge
                            key={item.unread}
                            size="sm"
                            color="primary"
                            className="chat-unread"
                            aria-hidden="true"
                          >
                            {item.unread}
                          </Badge>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="chat-list-empty">
                <Icon name="search" size={18} />‘{query.trim()}’와(과) 일치하는 대화가 없습니다.
              </li>
            )}
          </ul>
        </section>
      )}

      {showThread && (
        <section
          key={narrow ? activeId : 'split'}
          className="chat-thread"
          aria-label={`${active.name} 대화`}
          data-pane={narrow ? 'enter' : undefined}
        >
          <header className="chat-thread-head">
            {narrow && (
              <Button
                size="sm"
                shape="circle"
                variant="ghost"
                aria-label={`대화 목록${totalUnread ? `, 안 읽음 ${totalUnread}` : ''}`}
                onClick={() => setPane('list')}
              >
                <Icon name="arrow-left" size={18} />
              </Button>
            )}
            <Avatar
              size="xs"
              initials={active.initials}
              color={active.color}
              status={active.members ? undefined : active.online ? 'online' : 'offline'}
            />
            <div className="chat-thread-title">
              <strong>{active.name}</strong>
              <span className="module-small">
                {typer ? (
                  <ShimmeringText>{active.members ? `${typer}님이 ` : ''}입력 중…</ShimmeringText>
                ) : active.members ? (
                  `${active.subtitle} · ${active.members.join(', ')}`
                ) : (
                  `${active.online ? '온라인' : '자리 비움'} · ${active.subtitle}`
                )}
              </span>
            </div>
          </header>

          <div
            ref={logRef}
            className="chat-log"
            role="log"
            aria-label={`${active.name}와(과)의 메시지`}
            tabIndex={0}
          >
            {active.messages.length === 0 && (
              <div className="chat-empty">
                <Avatar size="md" initials={active.initials} color={active.color} />
                <strong>{active.name}님과의 첫 대화</strong>
                <span className="module-small">인사를 건네 대화를 시작해 보세요.</span>
                <Button size="xs" variant="surface" onClick={() => send({ text: '안녕하세요! 👋' })}>
                  👋 인사 보내기
                </Button>
              </div>
            )}
            {groups.map((group) => {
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
                        className="chat-bubble"
                        data-status={message.status}
                        data-first={first || undefined}
                        avatar={
                          mine ? undefined : lastInGroup ? (
                            avatarFor(group.from)
                          ) : (
                            <span className="chat-avatar-spacer" aria-hidden="true" />
                          )
                        }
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
                                <Button size="xs" variant="link" onClick={() => retry(message)}>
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
                          <span className="chat-text">{message.text}</span>
                        )}
                      </ChatBubble>
                    );
                  })}
                </div>
              );
            })}
            {typer && (
              <ChatBubble
                side="start"
                className="chat-bubble chat-typing-bubble"
                avatar={avatarFor(typer)}
                aria-hidden="true"
              >
                <span className="chat-typing">
                  <span />
                  <span />
                  <span />
                </span>
              </ChatBubble>
            )}
          </div>
          <p className="nw-sr-only" role="status">
            {typer ? `${typer}님이 입력 중입니다.` : status}
          </p>

          <form className="chat-composer" onSubmit={submit}>
            <FileInput
              ref={fileRef}
              hidden
              aria-label="보낼 파일"
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const file = event.target.files?.[0];
                if (file) send({ file: { name: file.name, size: file.size } });
                event.target.value = '';
              }}
            />
            <Button
              type="button"
              size="sm"
              shape="circle"
              variant="ghost"
              aria-label="파일 보내기"
              title="파일 보내기"
              onClick={() => fileRef.current?.click()}
            >
              <Icon name="paperclip" size={18} />
            </Button>
            <Textarea
              ref={textareaRef}
              rows={1}
              size="sm"
              className="chat-input"
              aria-label={`${active.name}에게 메시지`}
              aria-describedby={`chat-hint-${activeId}`}
              placeholder={`${active.name}에게 메시지 보내기`}
              maxLength={1000}
              value={draft}
              onChange={(event) => setDrafts((current) => ({ ...current, [activeId]: event.target.value }))}
              onKeyDown={(event) => {
                // Enter sends, Shift+Enter breaks the line; never send mid-composition (Korean IME)
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
            <span id={`chat-hint-${activeId}`} className="nw-sr-only">
              Enter로 보내고 Shift+Enter로 줄을 바꿉니다.
            </span>
            <Button
              type="submit"
              size="sm"
              shape="circle"
              color="primary"
              aria-label="보내기"
              title="보내기"
              disabled={!draft.trim()}
            >
              <Icon name="send" size={16} />
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
