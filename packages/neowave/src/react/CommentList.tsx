import React, { forwardRef } from 'react';
import { cx } from './utils';

/** 줄 간격 — sm 0.75rem(답글 · 좁은 칸), md 1.125rem, lg 1.25rem(글 아래 댓글) */
export type CommentListSize = 'sm' | 'md' | 'lg';

const SIZE: Record<CommentListSize, string> = {
  sm: 'nw-comment-list--sm',
  md: '',
  lg: 'nw-comment-list--lg',
};

export interface CommentListProps extends React.HTMLAttributes<HTMLUListElement> {
  /**
   * 줄 사이에 구분선을 긋는다 — 간격이 선 위아래로 나뉜다(게시판 · 글 아래 댓글)
   * @default false
   */
  divided?: boolean;

  /**
   * 줄 간격
   * @default 'md'
   */
  size?: CommentListSize;

  /** 줄이 하나도 없을 때 목록 대신 보일 것(core EmptyState 등). 주지 않으면 빈 목록을 그린다 */
  empty?: React.ReactNode;

  /** `CommentList.Item`들 — 하나에 Comment 하나 */
  children?: React.ReactNode;
}

export interface CommentListItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
  /**
   * 지우는 중 — 줄이 흐려지며 높이 · 간격과 함께 접힌다. 다 접힌 뒤(`--nw-duration-base`) 목록에서 빼면 된다
   * @default false
   */
  leaving?: boolean;
}

/**
 * CommentList.Item — 댓글 한 줄(`li`). 새로 들어온 줄은 살짝 떠오르고, `leaving`이면 접히며 사라진다.
 */
export const CommentListItem = forwardRef<HTMLLIElement, CommentListItemProps>(({ leaving = false, className, children, ...props }, ref) => (
  <li ref={ref} className={cx('nw-comment-list__item', leaving && 'is-leaving', className)} {...props}>
    <div className="nw-comment-list__body">{children}</div>
  </li>
));

CommentListItem.displayName = 'CommentListItem';

/**
 * NEOWAVE CommentList — `nw-comment-list`
 *
 * Comment를 줄로 늘어놓는 목록. 간격(`size`) · 구분선(`divided`) · 빈 상태(`empty`) · 지울 때 접힘(`CommentList.Item leaving`)을 맡는다.
 * 답글은 Comment의 `replies`에 작은 CommentList(`size="sm"`)를 다시 넣는다.
 *
 * @example
 * ```tsx
 * <CommentList divided aria-label="댓글 3개" empty={<EmptyState size="sm" title="아직 댓글이 없어요" />}>
 *   {comments.map((c) => (
 *     <CommentList.Item key={c.id} leaving={leaving.includes(c.id)}>
 *       <Comment author={c.name} time={c.time}>{c.text}</Comment>
 *     </CommentList.Item>
 *   ))}
 * </CommentList>
 * ```
 */
const CommentList = forwardRef<HTMLUListElement, CommentListProps>(({ divided = false, size = 'md', empty, className, children, ...props }, ref) => {
  if (empty != null && React.Children.count(children) === 0) return <>{empty}</>;
  return (
    <ul ref={ref} className={cx('nw-comment-list', divided && 'nw-comment-list--divided', SIZE[size], className)} {...props}>
      {children}
    </ul>
  );
});

CommentList.displayName = 'CommentList';

export interface CommentListComponent extends React.ForwardRefExoticComponent<CommentListProps & React.RefAttributes<HTMLUListElement>> {
  Item: typeof CommentListItem;
}

const CommentListWithItem = CommentList as CommentListComponent;
CommentListWithItem.Item = CommentListItem;

export { CommentListWithItem as CommentList };
export default CommentListWithItem;
