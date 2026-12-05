import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar, Badge, Button, Checkbox, Comment, Composer, EmptyState, Icon, Modal, SlidingNumber } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { scrollBehavior } from '../shared/motion';
import { relativeTime, useNow } from '../shared/time';
import {
  addComment,
  canSeeComment,
  editComment,
  isMine,
  removeComment,
  type BoardComment,
  type BoardPost,
} from './board-data';

/*
 * 게시판 보기의 댓글: 개수 · 등록순/최신순 · 한 단계 답글 · 비밀 댓글 · 내 댓글 수정·삭제 · 글쓴이 표시.
 * 댓글 하나는 core Comment, 쓰는 칸은 core Composer(Ctrl+Enter, 한글 조합 중 Enter는 Composer가 거른다).
 * 새로 단 댓글은 Comment fresh로 튀어 나온다. 지운 댓글은 답글이 있으면 자리만 남는다(저장소 규칙).
 */

const MAX = 500;
const FRESH_MS = 2000;

type Order = 'asc' | 'desc';

const ORDERS: { key: Order; label: string }[] = [
  { key: 'asc', label: '등록순' },
  { key: 'desc', label: '최신순' },
];

/** "@이름 "으로 시작하는 답글은 언급을 구분해 보여 준다 */
function CommentText({ text }: { text: string }) {
  const match = /^@(\S+)\s/.exec(text);
  if (!match) return <>{text}</>;
  return (
    <>
      <span className="board-view-mention">@{match[1]}</span> {text.slice(match[0].length)}
    </>
  );
}

/** 이 화면 안에서 쓰는 Esc — 한글 조합을 끝내는 Esc는 건드리지 않는다 */
const isEscape = (event: React.KeyboardEvent) =>
  event.key === 'Escape' && !event.nativeEvent.isComposing && event.keyCode !== 229;

export interface BoardViewCommentsProps {
  post: BoardPost;
  /** commentsOf(post.id) — 지운 자리 포함, 오래된 순 */
  comments: BoardComment[];
}

export function BoardViewComments({ post, comments }: BoardViewCommentsProps) {
  const uid = useId();
  const now = useNow();
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [order, setOrder] = useState<Order>('asc');
  const [secret, setSecret] = useState(false);
  const [replyTo, setReplyTo] = useState<{ parentId: string; mention?: string; from: string } | null>(null);
  const [replySecret, setReplySecret] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<BoardComment | null>(null);
  const [message, announce] = useAnnouncer();

  // 처음 그릴 때 있던 댓글은 그대로, 그 뒤에 생긴 댓글만 FRESH_MS 동안 fresh(튀어 나옴 + 바탕 강조)
  const [known] = useState(() => new Set(comments.map((comment) => comment.id)));
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const fresh = comments.filter((comment) => !known.has(comment.id) && !settled.has(comment.id)).map((comment) => comment.id);
  const freshKey = fresh.join(' ');
  useEffect(() => {
    if (!fresh.length) return undefined;
    const timer = window.setTimeout(() => setSettled((done) => new Set([...done, ...fresh])), FRESH_MS);
    return () => window.clearTimeout(timer);
  }, [freshKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // 새 댓글이 화면 밖(최신순이면 맨 위)에 생기면 보이는 자리까지 옮긴다
  useLayoutEffect(() => {
    const last = fresh[fresh.length - 1];
    if (!last) return;
    document.getElementById(`${uid}-${last}`)?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior() });
  }, [freshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const count = comments.filter((comment) => !comment.deleted).length;
  const tops = comments.filter((comment) => !comment.parentId);
  if (order === 'desc') tops.reverse();
  const repliesOf = (id: string) => comments.filter((comment) => comment.parentId === id);

  /** 누른 버튼이 다시 그려진 뒤 같은 동작의 버튼으로 포커스를 돌린다 */
  const focusAction = (key: string) =>
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>(`[data-board-view-action="${key}"]`)?.focus({ preventScroll: true }),
    );

  const submit = (text: string) => {
    addComment({ postId: post.id, text, secret });
    announce(secret ? '비밀 댓글을 등록했어요.' : '댓글을 등록했어요.');
    setSecret(false);
  };

  const postReply = (text: string) => {
    if (!replyTo) return;
    const from = replyTo.from;
    addComment({ postId: post.id, parentId: replyTo.parentId, text, secret: replySecret });
    announce('답글을 등록했어요.');
    setReplyTo(null);
    setReplySecret(false);
    focusAction(`${from}:reply`);
  };

  const closeReply = () => {
    if (!replyTo) return;
    const from = replyTo.from;
    setReplyTo(null);
    focusAction(`${from}:reply`);
  };

  const saveEdit = (comment: BoardComment, text: string) => {
    if (text !== comment.text) {
      editComment(comment.id, text);
      announce('댓글을 고쳤어요.');
    }
    setEditing(null);
    focusAction(`${comment.id}:edit`);
  };

  const cancelEdit = (id: string) => {
    setEditing(null);
    focusAction(`${id}:edit`);
  };

  /** 지우지 않고 닫으면 눌렀던 삭제 버튼으로 */
  const closeConfirm = () => {
    const id = confirm?.id;
    setConfirm(null);
    if (id) focusAction(`${id}:delete`);
  };

  const remove = () => {
    if (!confirm) return;
    removeComment(confirm.id);
    announce('댓글을 삭제했어요.');
    setConfirm(null);
    // 누른 버튼이 사라졌으므로 댓글 제목(개수)으로. 창이 닫히며 포커스를 (사라진) 여는 버튼에 돌려주는 일이
    // 그린 뒤에 일어나므로 그다음 차례에 옮긴다 — 그사이 다른 곳으로 간 포커스는 둔다
    requestAnimationFrame(() =>
      window.setTimeout(() => {
        const active = document.activeElement;
        if (!active || active === document.body || !active.isConnected) headingRef.current?.focus({ preventScroll: true });
      }, 0),
    );
  };

  const replyComposer = (parent: BoardComment) =>
    replyTo?.parentId === parent.id && (
      <div className="board-view-reply-form">
        <Composer
          key={replyTo.from}
          autoFocus
          aria-label={`${parent.authorName} 님 댓글에 답글`}
          placeholder="답글을 남겨 주세요"
          defaultValue={replyTo.mention ? `@${replyTo.mention} ` : undefined}
          maxLength={MAX}
          rows={2}
          submitKey="mod-enter"
          submitLabel="등록"
          showSubmitLabel
          onSubmit={postReply}
          onKeyDown={(event) => {
            if (isEscape(event)) {
              event.preventDefault();
              closeReply();
            }
          }}
          tools={
            <>
              <Checkbox
                size="sm"
                label="비밀 답글"
                checked={replySecret}
                onChange={(event) => setReplySecret(event.target.checked)}
              />
              <Button size="xs" variant="ghost" onClick={closeReply}>
                취소
              </Button>
            </>
          }
        />
      </div>
    );

  const item = (comment: BoardComment, parent?: BoardComment): ReactNode => {
    const replies = parent ? [] : repliesOf(comment.id);
    const visible = canSeeComment(comment, post);
    const mine = isMine(comment);
    const isWriter = comment.authorId === post.authorId;
    const editingThis = editing === comment.id;
    const avatarSize = parent ? 'xs' : 'sm';

    const replyList =
      replies.length > 0 || replyTo?.parentId === comment.id ? (
        <>
          {replies.length > 0 && (
            <ul className="board-view-comment-list" aria-label={`답글 ${replies.length}개`}>
              {replies.map((reply) => item(reply, comment))}
            </ul>
          )}
          {replyComposer(comment)}
        </>
      ) : undefined;

    if (comment.deleted) {
      return (
        <li key={comment.id} id={`${uid}-${comment.id}`} className="board-view-comment-item">
          <Comment
            muted
            avatar={<Avatar size={avatarSize} initials="?" aria-hidden="true" />}
            author="알 수 없음"
            replies={replyList}
          >
            삭제된 댓글입니다.
          </Comment>
        </li>
      );
    }

    const reply = () => {
      // 답글의 답글은 같은 부모 아래에 이름을 불러 단다(한 단계까지만)
      setReplyTo({ parentId: parent?.id ?? comment.id, mention: parent ? comment.authorName : undefined, from: comment.id });
      setReplySecret(false);
      setEditing(null);
    };

    return (
      <li key={comment.id} id={`${uid}-${comment.id}`} className="board-view-comment-item">
        <Comment
          fresh={fresh.includes(comment.id)}
          muted={!visible}
          avatar={
            <Avatar
              size={avatarSize}
              name={comment.authorName}
              initials={comment.authorName.slice(1)}
              color={mine ? 'primary' : 'neutral'}
              aria-hidden="true"
            />
          }
          author={comment.authorName}
          badges={
            <>
              {isWriter && (
                <Badge size="xs" variant="soft">
                  작성자
                </Badge>
              )}
              {comment.secret && visible && (
                <Badge size="xs" variant="outline">
                  <Icon name="lock" size={10} />
                  비밀
                </Badge>
              )}
            </>
          }
          time={`${relativeTime(comment.createdAt, now)}${comment.updatedAt ? ' · 수정됨' : ''}`}
          dateTime={new Date(comment.updatedAt ?? comment.createdAt).toISOString()}
          actions={
            visible &&
            !editingThis && (
              <>
                {post.allowComments && (
                  <Button
                    variant="ghost"
                    size="xs"
                    leftIcon={<Icon name="message-circle" size={14} />}
                    aria-expanded={replyTo?.from === comment.id}
                    data-board-view-action={`${comment.id}:reply`}
                    onClick={replyTo?.from === comment.id ? closeReply : reply}
                  >
                    답글
                  </Button>
                )}
                {mine && (
                  <>
                    <Button
                      variant="ghost"
                      size="xs"
                      leftIcon={<Icon name="pencil" size={14} />}
                      data-board-view-action={`${comment.id}:edit`}
                      onClick={() => {
                        setEditing(comment.id);
                        setReplyTo(null);
                      }}
                    >
                      수정
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      color="error"
                      leftIcon={<Icon name="trash-2" size={14} />}
                      aria-haspopup="dialog"
                      data-board-view-action={`${comment.id}:delete`}
                      onClick={() => setConfirm(comment)}
                    >
                      삭제
                    </Button>
                  </>
                )}
              </>
            )
          }
          replies={replyList}
        >
          {!visible ? (
            <span className="board-view-comment-locked">
              <Icon name="lock" size={14} />
              비밀 댓글입니다.
            </span>
          ) : editingThis ? (
            <Composer
              autoFocus
              className="board-view-edit"
              aria-label="댓글 고치기"
              defaultValue={comment.text}
              maxLength={MAX}
              rows={2}
              submitKey="mod-enter"
              submitLabel="저장"
              showSubmitLabel
              onSubmit={(text) => saveEdit(comment, text)}
              onKeyDown={(event) => {
                if (isEscape(event)) {
                  event.preventDefault();
                  cancelEdit(comment.id);
                }
              }}
              tools={
                <Button size="xs" variant="ghost" onClick={() => cancelEdit(comment.id)}>
                  취소
                </Button>
              }
            />
          ) : (
            <CommentText text={comment.text} />
          )}
        </Comment>
      </li>
    );
  };

  return (
    <section ref={rootRef} className="board-view-comments" aria-labelledby={`${uid}-title`}>
      <div className="board-view-comments-head">
        <h2 ref={headingRef} id={`${uid}-title`} className="board-view-comments-title" tabIndex={-1}>
          댓글 <SlidingNumber value={count} className="board-view-comments-count" />
        </h2>
        {tops.length > 1 && (
          <div className="board-view-order" role="group" aria-label="댓글 정렬">
            {ORDERS.map((option) => (
              <Button
                key={option.key}
                size="xs"
                variant="ghost"
                pressed={order === option.key}
                onClick={() => setOrder(option.key)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {tops.length === 0 ? (
        <EmptyState
          variant="dashed"
          size="sm"
          icon={<Icon name="message-circle" size={22} />}
          title="아직 댓글이 없어요"
          description={post.allowComments ? '첫 댓글을 남겨 주세요.' : undefined}
        />
      ) : (
        <ul className="board-view-comment-list board-view-comment-list--top">{tops.map((comment) => item(comment))}</ul>
      )}

      {post.allowComments ? (
        <Composer
          className="board-view-composer"
          aria-label="댓글 쓰기"
          placeholder="댓글을 남겨 주세요. 서로 존중하는 말을 써 주세요."
          maxLength={MAX}
          rows={3}
          submitKey="mod-enter"
          submitLabel="등록"
          showSubmitLabel
          onSubmit={submit}
          tools={
            <Checkbox size="sm" label="비밀 댓글" checked={secret} onChange={(event) => setSecret(event.target.checked)} />
          }
        />
      ) : (
        <p className="board-view-comments-closed">
          <Icon name="lock" size={14} />
          글쓴이가 댓글을 막아 둔 글이에요.
        </p>
      )}

      <Modal
        open={confirm !== null}
        size="sm"
        title="댓글을 삭제할까요?"
        onClose={closeConfirm}
        footer={
          <>
            <Button variant="surface" onClick={closeConfirm}>
              취소
            </Button>
            <Button color="error" onClick={remove}>
              삭제
            </Button>
          </>
        }
      >
        <p className="board-view-confirm-text">
          {confirm && repliesOf(confirm.id).length > 0
            ? '답글이 달린 댓글이라 ‘삭제된 댓글입니다’로 자리만 남아요.'
            : '지운 댓글은 되살릴 수 없어요.'}
        </p>
      </Modal>
      <LiveRegion message={message} />
    </section>
  );
}
