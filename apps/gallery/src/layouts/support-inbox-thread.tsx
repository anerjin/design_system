import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Attachment, Avatar, Button, ChatBubble, Divider, Dropdown, Icon, Loading, Status, Tooltip } from '@neowave/core';
import { fileSize } from '../shared/format';
import { prefersReducedMotion } from '../shared/motion';
import { dayLabel } from '../shared/time';
import { useUploads } from '../shared/upload';
import type { Agent, TicketMessage } from './helpdesk-data';
import { SupportComposer, SupportMessage, type ComposeMode } from './support-parts';
import { CHANNEL, STATUSES, STATUS_COLOR, STATUS_LABEL, type Contact, type Conversation, type InboxStatus } from './support-inbox-data';

/* 상담 받은편지함의 대화 칸 — 머리(이름 · 제목 · 상태 · 더 보기), 날짜로 나눈 대화,
 * 답장 작성기(첨부 · 이모지 · 템플릿 · AI 초안 · 보내고 상태 바꾸기). */

const EMOJI = [
  { value: '😊', label: '미소' },
  { value: '🙏', label: '감사' },
  { value: '👍', label: '좋아요' },
  { value: '🎉', label: '축하' },
  { value: '🙇', label: '죄송' },
  { value: '👋', label: '인사' },
  { value: '✅', label: '완료' },
  { value: '💡', label: '도움말' },
];

type ComposerSize = 'mini' | 'normal' | 'tall';

export interface InboxThreadProps {
  conversation: Conversation;
  contact: Contact;
  agents: Map<string, Agent>;
  agentList: Agent[];
  me: string;
  now: number;
  titleId: string;
  /** 고객이 쓰는 중 */
  typing: boolean;
  mode: ComposeMode;
  onMode: (mode: ComposeMode) => void;
  draft: string;
  onDraft: (text: string) => void;
  /** after를 주면 보낸 뒤 그 상태로 */
  onSend: (mode: ComposeMode, text: string, files: string[], after?: InboxStatus) => void;
  onRetry: (messageId: string) => void;
  onStatus: (status: InboxStatus) => void;
  onUnread: () => void;
  onCopy: () => void;
  onHelp: () => void;
  onCommand: () => void;
  announce: (message: string) => void;
  composeRef: RefObject<HTMLTextAreaElement>;
  /** 한 칸 화면 — 목록으로 */
  onBack?: () => void;
  detailsOpen: boolean;
  onDetails: () => void;
}

/** 날짜가 바뀌는 곳마다 묶는다 */
function groupByDay(messages: TicketMessage[], now: number) {
  const groups: { label: string; messages: TicketMessage[] }[] = [];
  for (const message of messages) {
    const label = dayLabel(message.at, now);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.messages.push(message);
    else groups.push({ label, messages: [message] });
  }
  return groups;
}

export function InboxThread({
  conversation,
  contact,
  agents,
  agentList,
  me,
  now,
  titleId,
  typing,
  mode,
  onMode,
  draft,
  onDraft,
  onSend,
  onRetry,
  onStatus,
  onUnread,
  onCopy,
  onHelp,
  onCommand,
  announce,
  composeRef,
  onBack,
  detailsOpen,
  onDetails,
}: InboxThreadProps) {
  const [size, setSize] = useState<ComposerSize>('normal');
  const [drafting, setDrafting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const timer = useRef<number>();
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const uploads = useUploads({ max: 5, onAnnounce: announce });
  const groups = useMemo(() => groupByDay(conversation.messages, now), [conversation.messages, now]);
  const { status } = conversation;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // 새 글이 오면 맨 아래로 — 처음 열 때는 바로
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    box.scrollTo({ top: box.scrollHeight, behavior: first.current || prefersReducedMotion() ? 'auto' : 'smooth' });
    first.current = false;
  }, [conversation.messages.length, typing]);

  const focusField = () =>
    requestAnimationFrame(() => {
      const field = composeRef.current;
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    });

  const switchMode = (next: ComposeMode) => {
    if (size === 'mini') setSize('normal');
    onMode(next);
  };

  const suggest = () => {
    if (drafting) return;
    setDrafting(true);
    announce('AI가 답장 초안을 쓰고 있어요.');
    timer.current = window.setTimeout(() => {
      setDrafting(false);
      const current = draftRef.current.trimEnd();
      onDraft(current ? `${current}\n\n${conversation.draft}` : conversation.draft);
      announce('답장 초안을 넣었어요. 보내기 전에 확인해 주세요.');
      focusField();
    }, 900);
  };

  const canSend = !uploads.uploading && (Boolean(draft.trim()) || (mode === 'reply' && uploads.done.length > 0));
  const send = (text: string, after?: InboxStatus) => {
    if (!canSend) return;
    onSend(mode, text, mode === 'reply' ? uploads.done.map((file) => file.name) : [], after);
    if (mode === 'reply') uploads.clear();
  };

  return (
    <section className="support-inbox-thread" aria-labelledby={titleId}>
      <header className="support-inbox-head">
        {onBack && (
          <Button size="sm" variant="ghost" shape="square" aria-label="대화 목록으로" onClick={onBack}>
            <Icon name="arrow-left" size={18} />
          </Button>
        )}
        <div className="support-inbox-thread-title">
          <h2 id={titleId} tabIndex={-1}>
            {contact.name}
          </h2>
          <p>
            #{conversation.number} · {conversation.subject}
          </p>
        </div>
        <Dropdown
          size="sm"
          align="end"
          trigger={
            <Button
              size="sm"
              variant="surface"
              aria-label={`상태: ${STATUS_LABEL[status]}`}
              leftIcon={<Status key={status} color={STATUS_COLOR[status]} />}
              rightIcon={<Icon name="chevron-down" size={14} />}
            >
              {STATUS_LABEL[status]}
            </Button>
          }
          items={STATUSES.map((value) => ({
            key: value,
            label: STATUS_LABEL[value],
            icon: <Status color={STATUS_COLOR[value]} />,
            active: value === status,
            onClick: () => onStatus(value),
          }))}
        />
        <Dropdown
          size="sm"
          align="end"
          trigger={
            <Button size="sm" variant="ghost" shape="square" aria-label="대화 더 보기">
              <Icon name="ellipsis" size={18} />
            </Button>
          }
          items={[
            { key: 'command', label: '명령 열기', icon: <Icon name="command" size={15} />, onClick: onCommand },
            { key: 'unread', label: '안 읽음으로 바꾸기', icon: <Icon name="mail" size={15} />, onClick: onUnread },
            { key: 'copy', label: '대화 내용 복사', icon: <Icon name="copy" size={15} />, onClick: onCopy },
            { key: 'help', label: '단축키', icon: <Icon name="circle-help" size={15} />, onClick: onHelp },
          ]}
        />
        {!detailsOpen && (
          <Button size="sm" variant="ghost" shape="square" aria-label="고객 상세 열기" aria-expanded={false} onClick={onDetails}>
            <Icon name="panel-right" size={18} />
          </Button>
        )}
      </header>

      <div ref={scroller} className="support-inbox-thread-scroll">
        {groups.map((group) => (
          <section key={group.label} className="support-inbox-day" aria-label={group.label}>
            <Divider size="sm" spacing="sm">
              {group.label}
            </Divider>
            <ol className="support-msgs">
              {group.messages.map((message) => (
                <SupportMessage key={message.id} time="foot" avatarSize="xs" message={message} customer={contact} agents={agents} me={me} now={now} onRetry={onRetry} />
              ))}
            </ol>
          </section>
        ))}
        {typing && (
          <ChatBubble avatar={<Avatar size="xs" initials={contact.initials} alt="" />} className="support-inbox-typing">
            <Loading variant="dots" size="sm" label={`${contact.name}님이 쓰는 중`} />
          </ChatBubble>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          uploads.add(event.target.files);
          event.target.value = '';
        }}
      />
      <SupportComposer
        mode={mode}
        onMode={switchMode}
        draft={draft}
        onDraft={onDraft}
        onSend={(text) => send(text)}
        fieldRef={composeRef}
        customerName={contact.name}
        channelLabel={CHANNEL[conversation.channel].label}
        colleagues={agentList.filter((agent) => agent.id !== me)}
        rows={size === 'tall' ? 12 : 3}
        maxRows={size === 'tall' ? 16 : 8}
        collapsed={size === 'mini'}
        canSubmit={canSend}
        submitMenu={[
          { key: 'resolved', label: '보내고 해결로 바꾸기', icon: <Icon name="circle-check" size={15} />, onClick: () => send(draft.trim(), 'resolved') },
          { key: 'snoozed', label: '보내고 보류로 바꾸기', icon: <Icon name="clock" size={15} />, onClick: () => send(draft.trim(), 'snoozed') },
        ]}
        barEnd={
          <>
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label={size === 'mini' ? '답장 칸 펴기' : '답장 칸 접기'}
              aria-expanded={size !== 'mini'}
              onClick={() => setSize(size === 'mini' ? 'normal' : 'mini')}
            >
              <Icon name={size === 'mini' ? 'chevron-up' : 'minus'} size={16} />
            </Button>
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label={size === 'tall' ? '답장 칸 줄이기' : '답장 칸 크게'}
              onClick={() => {
                setSize(size === 'tall' ? 'normal' : 'tall');
                focusField();
              }}
            >
              <Icon name={size === 'tall' ? 'chevrons-down' : 'expand'} size={15} />
            </Button>
          </>
        }
        attachments={
          mode === 'reply' && uploads.files.length > 0 ? (
            <ul className="support-inbox-files" aria-label="보낼 파일">
              {uploads.files.map((file) => (
                <li key={file.id}>
                  <Attachment
                    size="sm"
                    name={file.name}
                    meta={fileSize(file.size)}
                    progress={file.progress}
                    error={file.error}
                    icon={<Icon name={file.type.startsWith('image/') ? 'image' : 'file-text'} size={14} />}
                    onRemove={() => uploads.remove(file.id)}
                  />
                </li>
              ))}
            </ul>
          ) : undefined
        }
        leading={
          <>
            <Tooltip content="파일 첨부" align="start">
              <Button size="xs" variant="ghost" shape="square" aria-label="파일 첨부" onClick={() => fileRef.current?.click()}>
                <Icon name="paperclip" size={15} />
              </Button>
            </Tooltip>
            <Dropdown
              columns={4}
              size="sm"
              placement="top"
              trigger={
                <Button size="xs" variant="ghost" shape="square" aria-label="이모지 넣기" title="이모지">
                  <Icon name="smile" size={15} />
                </Button>
              }
              items={EMOJI.map((emoji) => ({
                key: emoji.label,
                label: emoji.label,
                icon: emoji.value,
                onClick: () => {
                  onDraft(`${draft}${emoji.value}`);
                  focusField();
                },
              }))}
            />
            <Tooltip content="AI 답장 초안">
              <Button size="xs" variant="ghost" shape="square" aria-label="AI 답장 초안" loading={drafting} onClick={suggest}>
                {!drafting && <Icon name="sparkles" size={15} />}
              </Button>
            </Tooltip>
          </>
        }
      />
    </section>
  );
}
