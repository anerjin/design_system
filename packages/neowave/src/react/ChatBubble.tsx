import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

export type ChatSide = 'start' | 'end';
export type ChatBubbleSize = 'sm' | 'md';
/** `plain`: 말풍선 없이 글만(AI 답변처럼 폭을 다 쓰는 메시지) */
export type ChatBubbleVariant = 'bubble' | 'plain';
/** 같은 사람이 잇달아 보낸 묶음에서의 자리. 꼬리는 마지막(`last`·`single`)에만 */
export type ChatBubblePosition = 'single' | 'first' | 'middle' | 'last';
export type ChatBubbleStatus = 'sent' | 'sending' | 'failed';

const SIZE: Record<ChatBubbleSize, string> = {
  sm: 'nw-chat-bubble--sm',
  md: '',
};

const VARIANT: Record<ChatBubbleVariant, string> = {
  bubble: '',
  plain: 'nw-chat-bubble--plain',
};

const POSITION: Record<ChatBubblePosition, string> = {
  single: '',
  first: 'nw-chat-bubble--first',
  middle: 'nw-chat-bubble--middle',
  last: 'nw-chat-bubble--last',
};

const STATUS: Record<ChatBubbleStatus, string> = {
  sent: '',
  sending: 'nw-chat-bubble--sending',
  failed: 'nw-chat-bubble--failed',
};

const SIDE: Record<ChatSide, string> = {
  start: 'nw-chat-bubble--start',
  end: 'nw-chat-bubble--end',
};

const COLOR: Record<Color, string> = {
  neutral: 'nw-chat-bubble--neutral',
  primary: 'nw-chat-bubble--primary',
  secondary: 'nw-chat-bubble--secondary',
  accent: 'nw-chat-bubble--accent',
  info: 'nw-chat-bubble--info',
  success: 'nw-chat-bubble--success',
  warning: 'nw-chat-bubble--warning',
  error: 'nw-chat-bubble--error',
};

export interface ChatBubbleProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 말풍선이 놓이는 쪽. 보통 상대는 `start`, 나는 `end`.
   * @default 'start'
   */
  side?: ChatSide;

  /** 말풍선 색상 */
  color?: Color;

  /**
   * 크기. `sm`은 본문 14px — 카드·패널 안의 대화
   * @default 'md'
   */
  size?: ChatBubbleSize;

  /**
   * `plain`은 말풍선 없이 글만 둔다(배경·테두리·안쪽 여백 없음, 폭을 다 씀). 아바타는 위에 붙는다.
   * @default 'bubble'
   */
  variant?: ChatBubbleVariant;

  /**
   * 잇단 메시지 묶음에서의 자리. `first`·`middle`은 꼬리가 없고 아바타 자리를 비워 둔다(아바타는 `last`에만 보인다).
   * 이름은 보통 `first`의 `header`에만 준다.
   * @default 'single'
   */
  position?: ChatBubblePosition;

  /**
   * 보내는 중(흐리게)·실패(오류 톤, 한 번 흔들림). 실패 사유와 다시 보내기는 `footer`에 둔다.
   * @default 'sent'
   */
  status?: ChatBubbleStatus;

  /** 왼쪽/오른쪽 아바타 */
  avatar?: React.ReactNode;

  /** 말풍선 위 정보 (이름·시각) */
  header?: React.ReactNode;

  /**
   * 머리를 화면 읽기 프로그램에만 — 자리를 차지하지 않는다. 한 사람이 이어 보낸 둘째 줄부터,
   * 또는 내 말풍선처럼 이름을 보여 줄 필요가 없을 때(듣는 이에게는 "나, 오후 3:02"로 읽힌다)
   * @default false
   */
  headerHidden?: boolean;

  /**
   * 말풍선 최대 폭을 줄인다(min(80%, 30rem)) — 메신저 · 질문 말풍선처럼 줄이 짧아야 읽기 쉬울 때. plain에는 효과가 없다
   * @default false
   */
  narrow?: boolean;

  /** 말풍선 아래 정보 (읽음·전송 상태) */
  footer?: React.ReactNode;

  /** 말풍선 내용. 글의 줄바꿈은 그대로 보인다(pre-wrap) */
  children: React.ReactNode;
}

/**
 * NEOWAVE ChatBubble — `nw-chat-bubble`
 *
 * @example
 * ```tsx
 * <ChatBubble side="start" avatar={<Avatar src="/a.jpg" size="xs" />} header="김서준">
 *   안녕하세요!
 * </ChatBubble>
 * <ChatBubble side="end" color="primary" footer="읽음">
 *   네, 반갑습니다.
 * </ChatBubble>
 * <ChatBubble size="sm" position="first" header="김서준" avatar={avatar}>첫 줄</ChatBubble>
 * <ChatBubble size="sm" position="last" avatar={avatar}>마지막 줄 — 꼬리와 아바타</ChatBubble>
 * <ChatBubble variant="plain" size="sm" header="NEOWAVE" avatar={botAvatar}>긴 답변…</ChatBubble>
 * <ChatBubble side="end" size="sm" narrow header="나, 오후 3:02" headerHidden>둘째 줄</ChatBubble>
 * ```
 */
export const ChatBubble = forwardRef<HTMLDivElement, ChatBubbleProps>(({
  side = 'start',
  color,
  size = 'md',
  variant = 'bubble',
  position = 'single',
  status = 'sent',
  avatar,
  header,
  headerHidden = false,
  narrow = false,
  footer,
  className,
  children,
  ...props
}, ref) => (
  <div
    ref={ref}
    className={cx(
      'nw-chat-bubble',
      SIDE[side],
      color && COLOR[color],
      SIZE[size],
      VARIANT[variant],
      POSITION[position],
      STATUS[status],
      narrow && 'nw-chat-bubble--narrow',
      className,
    )}
    {...props}
  >
    {avatar && <div className="nw-chat-bubble__avatar">{avatar}</div>}
    {header && <div className={cx('nw-chat-bubble__header', headerHidden && 'nw-chat-bubble__header--hidden')}>{header}</div>}
    <div className="nw-chat-bubble__message">{children}</div>
    {footer && <div className="nw-chat-bubble__footer">{footer}</div>}
  </div>
));

ChatBubble.displayName = 'ChatBubble';

export default ChatBubble;
