import './chat.css';
import { useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { Avatar, Button, Composer, EmptyState, FileInput, Icon, Input, ShimmeringText } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { scrollBehavior } from '../shared/motion';
import { useElementWidth } from '../shared/size';
import { ChatContactRow, ChatMessages, useChatThreads, type ChatDraftMessage } from './chat-parts';

/* 데모 대화는 chatData.ts, 목록 한 줄 · 대화 내용 · 가짜 전송은 chat-parts.tsx — 모바일 채팅 화면(NW-MB-CHAT)과 같이 쓴다. */

export function ChatModule() {
  const rootRef = useRef<HTMLDivElement>(null);
  // 좁으면 목록과 대화를 한 칸씩(뒤로 가기) 그린다
  const narrow = useElementWidth(rootRef) < 600;
  const logRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastView = useRef('');

  const [activeId, setActiveId] = useState('minji');
  const [pane, setPane] = useState<'list' | 'thread'>('thread');
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [announcement, announce] = useAnnouncer();
  const { conversations, typing, send: sendTo, retry: retryIn, totalUnread } = useChatThreads({
    viewing: narrow && pane === 'list' ? '' : activeId,
    onFailed: () => announce('메시지를 보내지 못했습니다. 다시 보내기를 눌러 주세요.'),
  });

  const active = conversations.find((item) => item.id === activeId)!;
  const draft = drafts[activeId] ?? '';
  const visible = conversations.filter((item) => item.name.includes(query.trim()));

  // Stay at the newest message: jump when switching, glide when one arrives
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const view = `${activeId}:${pane}`;
    const switched = lastView.current !== view;
    lastView.current = view;
    log.scrollTo({ top: log.scrollHeight, behavior: switched ? 'auto' : scrollBehavior() });
  }, [activeId, active.messages.length, typing, pane]);

  const send = (message: ChatDraftMessage) => sendTo(activeId, message);
  const submit = (text: string) => {
    send({ text });
    setDrafts((current) => ({ ...current, [activeId]: '' }));
    announce('');
  };
  const openConversation = (id: string) => {
    setActiveId(id);
    setPane('thread');
    announce('');
    requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
  };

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
              const isActive = item.id === activeId && !(narrow && pane === 'list');
              return (
                <li key={item.id}>
                  <ChatContactRow conversation={item} typing={typing[item.id]} current={isActive} onOpen={() => openConversation(item.id)} />
                </li>
              );
            })}
            {visible.length === 0 && (
              <li>
                <EmptyState
                  size="sm"
                  icon={<Icon name="search" size={16} />}
                  description={`‘${query.trim()}’와(과) 일치하는 대화가 없습니다.`}
                />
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
            <ChatMessages
              conversation={active}
              typing={typer}
              onRetry={(message) => {
                retryIn(activeId, message);
                announce('');
              }}
              onGreet={() => send({ text: '안녕하세요! 👋' })}
            />
          </div>
          <LiveRegion message={typer ? `${typer}님이 입력 중입니다.` : announcement} />

          <div className="chat-composer">
            <Composer
              ref={textareaRef}
              aria-label={`${active.name}에게 메시지`}
              placeholder={`${active.name}에게 메시지 보내기`}
              maxRows={4}
              maxLength={1000}
              value={draft}
              onChange={(event) => setDrafts((current) => ({ ...current, [activeId]: event.target.value }))}
              onSubmit={submit}
              tools={
                <>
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
                </>
              }
            />
          </div>
        </section>
      )}
    </div>
  );
}
