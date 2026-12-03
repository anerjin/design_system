import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

export type ChatSide = 'start' | 'end';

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

  /** 왼쪽/오른쪽 아바타 */
  avatar?: React.ReactNode;

  /** 말풍선 위 정보 (이름·시각) */
  header?: React.ReactNode;

  /** 말풍선 아래 정보 (읽음·전송 상태) */
  footer?: React.ReactNode;

  /** 말풍선 내용 */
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
 * ```
 */
export const ChatBubble = forwardRef<HTMLDivElement, ChatBubbleProps>(({
  side = 'start',
  color,
  avatar,
  header,
  footer,
  className,
  children,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-chat-bubble', SIDE[side], color && COLOR[color], className)} {...props}>
    {avatar && <div className="nw-chat-bubble__avatar">{avatar}</div>}
    {header && <div className="nw-chat-bubble__header">{header}</div>}
    <div className="nw-chat-bubble__message">{children}</div>
    {footer && <div className="nw-chat-bubble__footer">{footer}</div>}
  </div>
));

ChatBubble.displayName = 'ChatBubble';

export default ChatBubble;
