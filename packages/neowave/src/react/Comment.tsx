import React, { forwardRef } from 'react';
import { cx } from './utils';

export type CommentSize = 'sm' | 'md';
export type CommentVariant = 'plain' | 'bubble' | 'card';

const SIZE: Record<CommentSize, string> = {
  sm: 'nw-comment--sm',
  md: 'nw-comment--md',
};
const VARIANT: Record<CommentVariant, string> = {
  plain: '',
  bubble: 'nw-comment--bubble',
  card: 'nw-comment--card',
};

export interface CommentProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** 왼쪽 아바타(`Avatar`). 없으면 본문이 왼쪽 끝부터 시작한다 */
  avatar?: React.ReactNode;
  /** 쓴 사람 이름 */
  author: React.ReactNode;
  /** 이름 옆 표시 — ‘글쓴이’·‘나’ 같은 `Badge` */
  badges?: React.ReactNode;
  /** 쓴 때를 사람이 읽는 문구("3분 전", "11월 28일") */
  time?: React.ReactNode;
  /** `time`의 기계 값(ISO 8601). 있으면 `<time dateTime>`으로 그린다 */
  dateTime?: string;
  /** 머리 오른쪽 끝 — 더보기 메뉴 같은 것 */
  extra?: React.ReactNode;
  /** 본문 아래 동작 줄(좋아요·답글·수정·삭제 버튼) */
  actions?: React.ReactNode;
  /** 답글 목록(보통 `Comment`들의 `<ul>`). 본문 열 아래에 왼쪽 선과 함께 들여 놓인다 */
  replies?: React.ReactNode;
  /** 방금 단 댓글 — 튀어 나오며 바탕이 잠깐 밝아졌다 사라진다 */
  fresh?: boolean;
  /** 볼 수 없거나 지워진 댓글(비밀 댓글·삭제 안내) — 본문을 흐리게 */
  muted?: boolean;
  /**
   * 모양 — plain은 글만, bubble은 이름 · 본문을 옅은 말풍선에(소셜 · 모바일 댓글),
   * card는 머리 띠가 있는 테두리 상자(코드 리뷰 · 이슈 토론)
   * @default 'plain'
   */
  variant?: CommentVariant;
  /** 주소로 찾아온 · 고정한 댓글 — 선택색 바탕과 테두리로 계속 눈에 띄게 */
  highlighted?: boolean;
  /**
   * 크기. `sm` = 카드·사이드 패널 안의 작은 댓글(12px 글자, 좁은 간격)
   * @default 'md'
   */
  size?: CommentSize;
}

/**
 * NEOWAVE Comment — `nw-comment`
 *
 * 댓글 하나: 아바타 · 이름(+배지) · 시각 · 본문 · 동작 줄 · 답글. 모양만 맡고 상태(좋아요, 수정, 삭제)는 쓰는 쪽이 갖는다.
 * 본문은 줄바꿈을 그대로 보여 준다. `fresh`면 새로 단 댓글로 튀어 나온다(reduced motion에서는 바탕 강조만).
 * 모양은 글만(plain) · 말풍선(bubble, 이름 · 본문이 옅은 상자에 — 소셜 · 모바일) · 카드(card, 머리 띠가 있는 상자 — 코드 리뷰).
 * 주소로 찾아온 · 고정한 댓글은 `highlighted`.
 *
 * @example
 * ```tsx
 * <Comment
 *   avatar={<Avatar size="sm" initials="하린" />}
 *   author="김하린"
 *   badges={<Badge size="xs" variant="soft">글쓴이</Badge>}
 *   time="3분 전"
 *   dateTime="2026-12-05T10:12:00+09:00"
 *   actions={<Button variant="ghost" size="xs">답글</Button>}
 * >
 *   좋은 글 감사합니다.
 * </Comment>
 * ```
 */
export const Comment = forwardRef<HTMLElement, CommentProps>(
  (
    {
      avatar,
      author,
      badges,
      time,
      dateTime,
      extra,
      actions,
      replies,
      fresh,
      muted,
      size = 'md',
      variant = 'plain',
      highlighted,
      className,
      children,
      ...props
    },
    ref,
  ) => (
    <article
      ref={ref}
      className={cx(
        'nw-comment',
        SIZE[size],
        VARIANT[variant],
        !avatar && 'nw-comment--no-avatar',
        highlighted && 'nw-comment--highlighted',
        muted && 'nw-comment--muted',
        fresh && 'is-fresh',
        className,
      )}
      {...props}
    >
      {avatar && <div className="nw-comment__avatar">{avatar}</div>}
      <div className="nw-comment__main">
        <div className="nw-comment__content">
          <div className="nw-comment__head">
            <span className="nw-comment__author">{author}</span>
            {badges}
            {time != null &&
              time !== false &&
              (dateTime ? (
                <time className="nw-comment__time" dateTime={dateTime}>
                  {time}
                </time>
              ) : (
                <span className="nw-comment__time">{time}</span>
              ))}
            {extra && <span className="nw-comment__extra">{extra}</span>}
          </div>
          <div className="nw-comment__body">{children}</div>
        </div>
        {actions && <div className="nw-comment__actions">{actions}</div>}
        {replies && <div className="nw-comment__replies">{replies}</div>}
      </div>
    </article>
  ),
);

Comment.displayName = 'Comment';

export default Comment;
