import { useEffect, useId, useRef, useState, type Dispatch, type FormEvent, type RefObject, type SetStateAction } from 'react';
import { EmptyState, Avatar, Badge, Button, Icon, KbdGroup, Label, SlidingNumber, Textarea, cx } from '@neowave/core';
import { COMMENT_MAX, ME, type ArticleComment } from './article-data';

/** 지워지는 댓글: instant로 사라지고 높이가 --nw-transition-height(.3s)로 접힌 뒤 목록에서 뺀다 */
const LEAVE_MS = 300;

interface ArticleCommentsProps {
  comments: ArticleComment[];
  setComments: Dispatch<SetStateAction<ArticleComment[]>>;
  announce: (message: string) => void;
  /** 스크롤 상자 안에서 요소가 보이게 옮긴다 (레이아웃이 소유) */
  reveal: (element: HTMLElement, align?: 'start' | 'center') => void;
  sectionRef: RefObject<HTMLElement>;
  headingRef: RefObject<HTMLHeadingElement>;
}

/** "@이름 " 으로 시작하는 답글은 언급 부분을 구분해 보여 준다 */
function CommentText({ text }: { text: string }) {
  const match = /^@(\S+)\s/.exec(text);
  if (!match) return <>{text}</>;
  return (
    <>
      <span className="article-mention">@{match[1]}</span> {text.slice(match[0].length)}
    </>
  );
}

export function ArticleComments({ comments, setComments, announce, reveal, sectionRef, headingRef }: ArticleCommentsProps) {
  const id = useId();
  const fieldId = `${id}-field`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);
  const lastPost = useRef(0);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) {
      // 등록 직후의 두 번째 클릭(더블클릭)은 빈 칸 오류로 보지 않는다
      if (Date.now() - lastPost.current < 600) return;
      setError('댓글 내용을 입력해 주세요.');
      textareaRef.current?.focus();
      return;
    }
    if (text.length > COMMENT_MAX) {
      setError(`댓글은 ${COMMENT_MAX}자까지 쓸 수 있어요. 지금 ${text.length}자예요.`);
      textareaRef.current?.focus();
      return;
    }
    lastPost.current = Date.now();
    setComments((list) => [
      {
        id: `c-${Date.now()}`,
        name: ME.name,
        initials: ME.initials,
        time: '방금 전',
        text,
        likes: 0,
        liked: false,
        mine: true,
        fresh: true,
      },
      ...list,
    ]);
    setDraft('');
    setError('');
    announce('댓글을 등록했어요.');
  };

  const toggleLike = (commentId: string) =>
    setComments((list) =>
      list.map((comment) =>
        comment.id === commentId
          ? { ...comment, liked: !comment.liked, likes: comment.likes + (comment.liked ? -1 : 1), fresh: false }
          : comment,
      ),
    );

  const remove = (commentId: string) => {
    setLeaving((list) => [...list, commentId]);
    timers.current.push(
      window.setTimeout(() => {
        setComments((list) => list.filter((comment) => comment.id !== commentId));
        setLeaving((list) => list.filter((value) => value !== commentId));
        // 지운 버튼이 사라지므로 포커스를 목록 제목으로 옮긴다 — 목록에서 뺀 뒤라야 제목의 개수가 맞게 읽힌다
        requestAnimationFrame(() => {
          // 그사이 다른 곳으로 옮겨 간 포커스는 건드리지 않는다
          if (document.activeElement === document.body) headingRef.current?.focus({ preventScroll: true });
        });
      }, LEAVE_MS),
    );
    announce('댓글을 삭제했어요.');
  };

  const reply = (name: string) => {
    const mention = `@${name} `;
    // 답글 멘션을 붙여도 글자 수 한도를 넘지 않게 자른다
    setDraft((value) => (value.startsWith(mention) ? value : mention + value.replace(/^@\S+\s/, '')).slice(0, COMMENT_MAX));
    setError('');
    requestAnimationFrame(() => {
      const field = textareaRef.current;
      if (!field) return;
      field.focus({ preventScroll: true });
      field.setSelectionRange(field.value.length, field.value.length);
      reveal(field, 'center');
    });
  };

  const left = COMMENT_MAX - draft.length;

  return (
    <section ref={sectionRef} className="article-comments" aria-labelledby={`${id}-title`}>
      <h2 ref={headingRef} id={`${id}-title`} className="article-comments-title" tabIndex={-1}>
        댓글 <SlidingNumber value={comments.length} className="article-comments-count" />
      </h2>

      <form className="article-comment-form" onSubmit={submit} noValidate>
        <Avatar size="sm" initials={ME.initials} color="primary" className="article-comment-avatar" />
        <div className="article-comment-field">
          <Label htmlFor={fieldId} className="article-comment-label">
            {ME.name} 님으로 댓글 쓰기
          </Label>
          <Textarea
            ref={textareaRef}
            id={fieldId}
            className="article-comment-input"
            rows={3}
            value={draft}
            maxLength={COMMENT_MAX}
            placeholder="이 글에 대한 생각이나 질문을 남겨 주세요"
            color={error ? 'error' : undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${errorId} ${hintId}` : hintId}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error && event.target.value.trim()) setError('');
            }}
            onKeyDown={(event) => {
              // 한글 조합 중이거나 키를 누르고 있어 반복되는 Enter는 등록하지 않는다
              if (event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat) return;
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault();
                submit();
              }
            }}
          />
          {error && (
            <p id={errorId} className="article-comment-error" role="alert">
              <Icon name="circle-x" size={14} />
              {error}
            </p>
          )}
          <div className="article-comment-form-foot">
            <span id={hintId} className="article-comment-hint">
              <KbdGroup keys={['Ctrl', 'Enter']} size="xs" />
              <span>로 바로 등록 · 최대 {COMMENT_MAX}자</span>
            </span>
            <span className="article-comment-left" data-low={left <= 50 || undefined} aria-hidden="true">
              {draft.length} / {COMMENT_MAX}
            </span>
            <Button type="submit" color="primary" size="sm" leftIcon={<Icon name="send" size={14} />}>
              등록
            </Button>
          </div>
        </div>
      </form>

      {comments.length === 0 ? (
        <EmptyState
          variant="dashed"
          size="sm"
          className="article-comments-empty"
          icon={<Icon name="message-circle" />}
          title="아직 댓글이 없어요"
          description="첫 댓글을 남겨 주세요."
        />
      ) : (
        <ul className="article-comment-list">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className={cx(
                'article-comment',
                comment.fresh && 'is-fresh',
                leaving.includes(comment.id) && 'is-leaving',
              )}
            >
              <Avatar
                size="sm"
                initials={comment.initials}
                color={comment.mine ? 'primary' : comment.author ? 'accent' : 'neutral'}
                className="article-comment-avatar"
              />
              <div className="article-comment-main">
                <div className="article-comment-head">
                  <span className="article-comment-name">{comment.name}</span>
                  {comment.author && (
                    <Badge size="xs" variant="soft" color="neutral">
                      글쓴이
                    </Badge>
                  )}
                  {comment.mine && (
                    <Badge size="xs" variant="outline">
                      나
                    </Badge>
                  )}
                  <span className="article-comment-time">{comment.time}</span>
                </div>
                <p className="article-comment-text">
                  <CommentText text={comment.text} />
                </p>
                <div className="article-comment-actions">
                  <button
                    type="button"
                    className="article-comment-action article-like"
                    aria-pressed={comment.liked}
                    aria-label={`${comment.name} 님 댓글 좋아요 ${comment.likes}개`}
                    onClick={() => toggleLike(comment.id)}
                  >
                    <Icon name="heart" size={14} />
                    <SlidingNumber value={comment.likes} />
                  </button>
                  <button type="button" className="article-comment-action" onClick={() => reply(comment.name)}>
                    <Icon name="message-circle" size={14} />
                    답글
                  </button>
                  {comment.mine && (
                    <button
                      type="button"
                      className="article-comment-action article-comment-action--danger"
                      onClick={() => remove(comment.id)}
                    >
                      <Icon name="trash-2" size={14} />
                      삭제
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
