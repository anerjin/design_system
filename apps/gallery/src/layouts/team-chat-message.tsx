import { Fragment, type ReactNode } from 'react';
import { Avatar, Dropdown, Icon, Tooltip, type IconName } from '@neowave/core';
import {
  TC_ME,
  tcReactionLabel,
  tcReactionSet,
  tcUser,
  tcUsers,
  type TcFile,
  type TcMessage,
  type TcStatus,
} from './team-chat-data';

/* ---- time & text helpers ---------------------------------------------------------- */

export const clock = (at: number) =>
  new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

export function dayLabel(at: number) {
  const date = new Date(at);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return '오늘';
  if (date.toDateString() === yesterday.toDateString()) return '어제';
  return date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
}

export function ago(at: number, now: number) {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

/** 검색어를 <mark>로 감싼다 */
function marked(text: string, query: string, key: string): ReactNode {
  const needle = query.trim();
  if (!needle) return text;
  const parts = text.split(new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark key={`${key}-m${index}`} className="team-chat-mark">
        {part}
      </mark>
    ) : (
      <Fragment key={`${key}-t${index}`}>{part}</Fragment>
    ),
  );
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(_[^_\n]+_)|(~[^~\n]+~)|(@[가-힣A-Za-z0-9]+)|(https?:\/\/[^\s)]+)/g;

function inline(text: string, query: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(<Fragment key={`${key}-${index++}`}>{marked(text.slice(last, start), query, `${key}-${index}`)}</Fragment>);
    const token = match[0];
    const k = `${key}-${index++}`;
    if (match[1]) nodes.push(<code key={k}>{token.slice(1, -1)}</code>);
    else if (match[2]) nodes.push(<strong key={k}>{marked(token.slice(2, -2), query, k)}</strong>);
    else if (match[3]) nodes.push(<em key={k}>{marked(token.slice(1, -1), query, k)}</em>);
    else if (match[4]) nodes.push(<s key={k}>{marked(token.slice(1, -1), query, k)}</s>);
    else if (match[5]) {
      const name = token.slice(1);
      const user = tcUsers.find((candidate) => candidate.name === name || candidate.handle === name);
      const broadcast = name === 'here' || name === 'channel';
      if (user || broadcast)
        nodes.push(
          <span key={k} className="team-chat-mention" data-me={user?.id === TC_ME || broadcast || undefined}>
            @{user ? user.name : name}
          </span>,
        );
      else nodes.push(<Fragment key={k}>{token}</Fragment>);
    } else if (match[6])
      nodes.push(
        <a key={k} href={token} target="_blank" rel="noreferrer" className="team-chat-link">
          {marked(token.replace(/^https?:\/\//, ''), query, k)}
        </a>,
      );
    last = start + token.length;
  }
  if (last < text.length) nodes.push(<Fragment key={`${key}-${index}`}>{marked(text.slice(last), query, `${key}-end`)}</Fragment>);
  return nodes;
}

/** **굵게** _기울임_ ~취소선~ `코드` ```코드 블록``` @멘션 링크 */
export function formatMessage(text: string, query = ''): ReactNode {
  const parts = text.split(/```\n?([\s\S]*?)\n?```/g);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <pre key={index} className="team-chat-pre">
        {part}
      </pre>
    ) : (
      part
        .split('\n')
        .filter((line, lineIndex, lines) => line !== '' || (lineIndex > 0 && lineIndex < lines.length - 1))
        .map((line, lineIndex) =>
          line.startsWith('- ') ? (
            <span key={`${index}-${lineIndex}`} className="team-chat-line team-chat-bullet">
              {inline(line.slice(2), query, `${index}-${lineIndex}`)}
            </span>
          ) : (
            <span key={`${index}-${lineIndex}`} className="team-chat-line">
              {inline(line, query, `${index}-${lineIndex}`)}
            </span>
          ),
        )
    ),
  );
}

export const mentionsMe = (text: string) => {
  const me = tcUser(TC_ME);
  return text.includes(`@${me.name}`) || text.includes(`@${me.handle}`) || /@(here|channel)\b/.test(text);
};

const FILE_ICON: Record<TcFile['kind'], IconName> = {
  pdf: 'file',
  image: 'image',
  zip: 'package',
  fig: 'pen-tool',
  doc: 'table',
};
export const fileIcon = (kind: TcFile['kind']) => FILE_ICON[kind];

/* ---- presence ----------------------------------------------------------------------- */

const STATUS_LABEL: Record<TcStatus, string> = { online: '온라인', away: '자리 비움', offline: '오프라인' };
export const statusLabel = (status: TcStatus) => STATUS_LABEL[status];

export function TcAvatar({ userId, className, size = 'xs' }: { userId: string; className?: string; size?: 'xs' | 'sm' }) {
  const user = tcUser(userId);
  return (
    <Avatar
      size={size}
      initials={user.initials}
      color={user.color}
      status={user.status === 'online' ? 'online' : 'offline'}
      className={className}
      data-presence={user.status}
      aria-hidden="true"
    />
  );
}

/* ---- message row -------------------------------------------------------------------- */

export interface TcMessageRowProps {
  message: TcMessage;
  compact: boolean;
  query: string;
  now: number;
  flash: boolean;
  inThread?: boolean;
  onReact: (message: TcMessage, icon: IconName) => void;
  onOpenThread?: (message: TcMessage, trigger: HTMLElement) => void;
  onTogglePin?: (message: TcMessage) => void;
}

export function TcMessageRow({
  message,
  compact,
  query,
  now,
  flash,
  inThread = false,
  onReact,
  onOpenThread,
  onTogglePin,
}: TcMessageRowProps) {
  const author = tcUser(message.author);
  const time = clock(message.at);
  const mention = message.author !== TC_ME && mentionsMe(message.text);
  const lastReply = message.replies[message.replies.length - 1];
  const replyAuthors = Array.from(new Set(message.replies.map((reply) => reply.author))).slice(0, 3);

  return (
    <article
      id={`team-chat-msg-${message.id}`}
      className="team-chat-msg"
      data-compact={compact || undefined}
      data-mention={mention || undefined}
      data-fresh={message.fresh || undefined}
      data-pending={message.pending || undefined}
      data-flash={flash || undefined}
      data-pinned={message.pinned || undefined}
      aria-label={`${author.name}, ${time}`}
    >
      <div className="team-chat-msg-gutter">
        {compact ? (
          <time className="team-chat-msg-gutter-time" dateTime={new Date(message.at).toISOString()} aria-hidden="true">
            {time.replace(/^(오전|오후)\s/, '')}
          </time>
        ) : (
          <TcAvatar userId={message.author} className="team-chat-msg-avatar" />
        )}
      </div>
      <div className="team-chat-msg-body">
        {!compact && (
          <header className="team-chat-msg-head">
            <strong>{author.name}</strong>
            {author.id === TC_ME && <span className="team-chat-msg-me">나</span>}
            <time dateTime={new Date(message.at).toISOString()}>{time}</time>
            {message.pinned && (
              <span className="team-chat-msg-pin">
                <Icon name="bookmark" size={12} aria-hidden="true" />
                고정됨
              </span>
            )}
          </header>
        )}
        <div className="team-chat-msg-text">{formatMessage(message.text, query)}</div>
        {message.file && (
          <div className="team-chat-file">
            <span className="team-chat-file-icon" data-kind={message.file.kind} aria-hidden="true">
              <Icon name={fileIcon(message.file.kind)} size={18} />
            </span>
            <span className="team-chat-file-meta">
              <strong>{message.file.name}</strong>
              <small>{message.file.size}</small>
            </span>
            <a
              className="team-chat-file-download"
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(`${message.file.name} (예제 파일)`)}`}
              download={`${message.file.name}.txt`}
              aria-label={`${message.file.name} 내려받기`}
            >
              <Icon name="download" size={16} aria-hidden="true" />
            </a>
          </div>
        )}
        {message.pending && <span className="team-chat-msg-sending">보내는 중…</span>}
        {message.reactions.length > 0 && (
          <div className="team-chat-reactions" role="group" aria-label="반응">
            {message.reactions.map((reaction) => {
              const mine = reaction.users.includes(TC_ME);
              const names = reaction.users.map((id) => (id === TC_ME ? '나' : tcUser(id).name)).join(', ');
              return (
                <Tooltip key={reaction.icon} content={`${names} · ${tcReactionLabel(reaction.icon)}`} placement="top">
                  <button
                    type="button"
                    className="team-chat-reaction"
                    aria-pressed={mine}
                    aria-label={`${tcReactionLabel(reaction.icon)} ${reaction.users.length}명${mine ? ', 내 반응 포함' : ''}`}
                    onClick={() => onReact(message, reaction.icon)}
                  >
                    <Icon name={reaction.icon} size={14} aria-hidden="true" />
                    <span key={reaction.users.length} className="team-chat-reaction-count">
                      {reaction.users.length}
                    </span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
        )}
        {!inThread && message.replies.length > 0 && onOpenThread && (
          <button
            type="button"
            className="team-chat-thread-link"
            onClick={(event) => onOpenThread(message, event.currentTarget)}
          >
            <span className="team-chat-thread-avatars" aria-hidden="true">
              {replyAuthors.map((id) => (
                <TcAvatar key={id} userId={id} className="team-chat-mini-avatar" />
              ))}
            </span>
            <strong>답글 {message.replies.length}개</strong>
            {lastReply && <span>마지막 답글 {ago(lastReply.at, now)}</span>}
            <Icon name="chevron-right" size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="team-chat-msg-actions" role="toolbar" aria-label={`${author.name}의 메시지 작업`}>
        <Dropdown
          align="end"
          size="sm"
          menuClassName="team-chat-picker"
          trigger={
            <span role="button" tabIndex={0} className="team-chat-action" aria-label="반응 추가" aria-haspopup="menu" title="반응 추가">
              <Icon name="smile-plus" size={16} aria-hidden="true" />
            </span>
          }
          items={tcReactionSet.map((reaction) => ({
            key: reaction.icon,
            icon: <Icon name={reaction.icon} size={18} aria-hidden="true" />,
            label: <span className="nw-sr-only">{reaction.label}</span>,
            active: message.reactions.some((item) => item.icon === reaction.icon && item.users.includes(TC_ME)),
            onClick: () => onReact(message, reaction.icon),
          }))}
        />
        {onOpenThread && (
          <button
            type="button"
            className="team-chat-action"
            aria-label="스레드에서 답장"
            title="스레드에서 답장"
            onClick={(event) => onOpenThread(message, event.currentTarget)}
          >
            <Icon name="message-square-more" size={16} aria-hidden="true" />
          </button>
        )}
        {onTogglePin && (
          <button
            type="button"
            className="team-chat-action"
            aria-pressed={Boolean(message.pinned)}
            aria-label={message.pinned ? '고정 해제' : '채널에 고정'}
            title={message.pinned ? '고정 해제' : '채널에 고정'}
            onClick={() => onTogglePin(message)}
          >
            <Icon name="bookmark" size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}
