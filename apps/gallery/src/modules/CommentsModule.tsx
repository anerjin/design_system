import './comments.css';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Comment,
  Composer,
  EmptyState,
  Icon,
  Join,
  MentionText,
  Modal,
  SlidingNumber,
  Suggestions,
  cx,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { useMentions, type MentionCandidate } from '../shared/mention';
import { relativeTime, useNow } from '../shared/time';
import {
  demoThread,
  olderThread,
  THREAD_ME,
  THREAD_PEOPLE,
  type ThreadComment,
  type ThreadPerson,
  type ThreadSort,
} from './commentsData';

export type { ThreadComment, ThreadPerson, ThreadSort } from './commentsData';

export interface CommentsModuleProps {
  /** 처음 댓글(기본: 결제 화면 개편안 데모). []면 빈 상태부터 */
  initialComments?: ThreadComment[];
  /** 쓴 사람·@언급 후보 (기본: 데모 팀) */
  people?: readonly ThreadPerson[];
  /** 나 — 새 댓글의 글쓴이, 나를 부른 언급 강조 */
  me?: ThreadPerson;
  /** 머리 제목 @default '댓글' */
  title?: string;
  /** 글 칸 안내 @default '의견을 남겨 주세요. @로 사람을 부를 수 있어요' */
  placeholder?: string;
  /** 댓글 크기 — 옆 패널 안이면 sm @default 'md' */
  size?: 'sm' | 'md';
  /** 정렬 고르기 @default true */
  sortable?: boolean;
  /** "이전 댓글 보기"(가짜 불러오기 — 처음 한 번은 실패) @default initialComments가 없으면 true */
  older?: boolean;
  /** 빈 상태 문구 */
  emptyTitle?: string;
  emptyDescription?: string;
  /** 댓글이 바뀔 때마다(페이지가 개수·마지막 메모를 쓸 때) */
  onChange?: (comments: ThreadComment[]) => void;
  className?: string;
}

const SORTS: { value: ThreadSort; label: string }[] = [
  { value: 'newest', label: '최신순' },
  { value: 'oldest', label: '오래된순' },
  { value: 'popular', label: '공감순' },
];

/** 답글은 마지막 몇 개만 보이고 나머지는 "이전 답글 n개" 뒤에 */
const REPLIES_SHOWN = 2;
/** 지우는 댓글이 접히는 시간 = --nw-transition-height */
const LEAVE_MS = 300;

const countOf = (list: ThreadComment[]): number =>
  list.reduce((sum, item) => sum + (item.deleted ? 0 : 1) + countOf(item.replies ?? []), 0);

function sortThread(list: ThreadComment[], sort: ThreadSort) {
  const copy = [...list];
  if (sort === 'newest') copy.sort((a, b) => b.at - a.at);
  else if (sort === 'oldest') copy.sort((a, b) => a.at - b.at);
  else copy.sort((a, b) => b.likes - a.likes || b.at - a.at);
  return copy;
}

/** 목록의 어디에 있든 id인 댓글을 바꾼다(맨 위 · 답글) */
function updateIn(list: ThreadComment[], id: string, change: (item: ThreadComment) => ThreadComment | null): ThreadComment[] {
  return list.flatMap((item) => {
    if (item.id === id) {
      const next = change(item);
      return next ? [next] : [];
    }
    if (!item.replies?.length) return [item];
    const replies = updateIn(item.replies, id, change);
    // 지운 댓글은 답글이 다 사라지면 자리도 뺀다
    if (item.deleted && !replies.length) return [];
    return [{ ...item, replies }];
  });
}

interface ThreadComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  onCancel?: () => void;
  candidates: readonly MentionCandidate[];
  label: string;
  placeholder: string;
  submitLabel: string;
  autoFocus?: boolean;
  avatar: ReactNode;
  className?: string;
}

/** 글 칸 + @언급 목록. 맨 위 새 댓글과 답글 칸이 같이 쓴다 */
function ThreadComposer({ value, onChange, onSubmit, onCancel, candidates, label, placeholder, submitLabel, autoFocus, avatar, className }: ThreadComposerProps) {
  const listId = `${useId()}-mentions`;
  const field = useRef<HTMLTextAreaElement>(null);
  const mentions = useMentions({ candidates, value, onChange, fieldRef: field, listId });

  useEffect(() => {
    if (!autoFocus) return;
    const element = field.current;
    element?.focus();
    element?.setSelectionRange(element.value.length, element.value.length);
  }, [autoFocus]);

  return (
    <div className={cx('comments-compose', className)}>
      {avatar}
      <div className="comments-compose-box">
        {mentions.suggestions && (
          <Suggestions {...mentions.suggestions} className="comments-mentions" label="언급할 사람" empty="일치하는 사람이 없어요" />
        )}
        <Composer
          ref={field}
          {...mentions.fieldProps}
          layout="inline"
          rows={1}
          maxRows={6}
          maxLength={1000}
          aria-label={label}
          placeholder={placeholder}
          submitLabel={submitLabel}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            mentions.detect(event.target.value, event.target.selectionStart);
          }}
          onKeyDown={(event) => {
            if (mentions.onKeyDown(event)) return;
            if (event.key === 'Escape' && onCancel && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onCancel();
            }
          }}
          canSubmit={Boolean(value.trim())}
          onSubmit={(text) => {
            mentions.close();
            onSubmit(text);
          }}
        />
      </div>
    </div>
  );
}

/**
 * 댓글 스레드 — core Comment + Composer. 공감, 답글(들여 놓인 목록, 많으면 접힘), @언급(core Suggestions →
 * MentionText), 정렬(최신·오래된·공감), 내 댓글 지우기(확인 창, 답글이 있으면 "삭제된 댓글" 자리만 남김),
 * 이전 댓글 불러오기(진행 중 · 실패 → 다시 시도). 고객 지원·고객 관리 화면의 메모도 이것으로 쓴다.
 */
export function CommentsModule({
  initialComments,
  people = THREAD_PEOPLE,
  me = THREAD_ME,
  title = '댓글',
  placeholder = '의견을 남겨 주세요. @로 사람을 부를 수 있어요',
  size = 'md',
  sortable = true,
  older: olderEnabled = initialComments === undefined,
  emptyTitle = '아직 댓글이 없어요',
  emptyDescription = '첫 의견을 남겨 보세요.',
  onChange,
  className,
}: CommentsModuleProps) {
  const id = useId();
  const now = useNow();
  const [comments, setComments] = useState<ThreadComment[]>(() => initialComments ?? demoThread(Date.now()));
  const [sort, setSort] = useState<ThreadSort>('newest');
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState<{ parentId: string; text: string } | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [arrived, setArrived] = useState<string[]>([]);
  const [older, setOlder] = useState<'idle' | 'loading' | 'error' | 'done'>(olderEnabled ? 'idle' : 'done');
  const [confirm, setConfirm] = useState<ThreadComment | null>(null);
  const [message, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const attempts = useRef(0);
  const timers = useRef<number[]>([]);
  const focusAfter = useRef<string | null>(null);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  // 바뀐 댓글을 페이지에 — 처음 그릴 때는 알리지 않는다
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChange?.(comments);
    // onChange는 렌더마다 새 함수일 수 있어 댓글이 바뀔 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments]);

  // 답글을 보낸 뒤·닫은 뒤 그 댓글의 "답글" 버튼으로 돌아간다
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-reply-for="${target}"]`)?.focus();
  });

  const byId = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);
  const names = useMemo(() => people.map((person) => person.name), [people]);
  const candidates = useMemo<MentionCandidate[]>(
    () =>
      people
        .filter((person) => person.id !== me.id)
        .map((person) => ({
          key: person.id,
          name: person.name,
          description: person.title,
          icon: <Avatar size="2xs" initials={person.initials} alt="" />,
        })),
    [people, me.id],
  );
  const person = (authorId: string): ThreadPerson =>
    authorId === me.id ? me : byId.get(authorId) ?? { id: authorId, name: '알 수 없음', initials: '?' };

  const total = countOf(comments);
  const sorted = sortThread(comments, sort);
  const avatarSize = size === 'sm' ? 'xs' : 'sm';

  const post = (text: string) => {
    const comment: ThreadComment = { id: newId('comment'), authorId: me.id, at: Date.now(), text, likes: 0, fresh: true };
    setComments((list) => [...list, comment]);
    setDraft('');
    announce(sort === 'oldest' ? '댓글을 남겼어요. 목록 맨 아래에 있어요.' : '댓글을 남겼어요.');
  };

  const openReply = (parent: ThreadComment, to: ThreadComment) => {
    const name = person(to.authorId).name;
    const mention = to.authorId === me.id ? '' : `@${name} `;
    setReply({ parentId: parent.id, text: mention });
    // 답글 칸이 접힌 답글 아래에 열리니 펼쳐 둔다
    setExpanded((list) => (list.includes(parent.id) ? list : [...list, parent.id]));
  };

  const sendReply = (parentId: string, text: string) => {
    const comment: ThreadComment = { id: newId('reply'), authorId: me.id, at: Date.now(), text, likes: 0, fresh: true };
    setComments((list) => updateIn(list, parentId, (item) => ({ ...item, replies: [...(item.replies ?? []), comment] })));
    setReply(null);
    focusAfter.current = parentId;
    announce('답글을 남겼어요.');
  };

  const closeReply = (parentId: string) => {
    setReply(null);
    focusAfter.current = parentId;
  };

  const like = (comment: ThreadComment) => {
    setComments((list) =>
      updateIn(list, comment.id, (item) => ({ ...item, liked: !item.liked, likes: item.likes + (item.liked ? -1 : 1), fresh: false })),
    );
    announce(comment.liked ? '공감을 취소했어요.' : '공감했어요.');
  };

  const remove = (comment: ThreadComment) => {
    setConfirm(null);
    const keepsPlace = (comment.replies ?? []).some((item) => !item.deleted);
    if (keepsPlace) {
      setComments((list) => updateIn(list, comment.id, (item) => ({ ...item, deleted: true, text: '', likes: 0, liked: false })));
    } else {
      setLeaving((list) => [...list, comment.id]);
      later(() => {
        setComments((list) => updateIn(list, comment.id, () => null));
        setLeaving((list) => list.filter((value) => value !== comment.id));
      }, LEAVE_MS);
    }
    announce('댓글을 지웠어요.');
    // 누른 버튼(확인 창의 삭제)이 사라지므로 목록 제목으로
    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
  };

  const loadOlder = () => {
    setOlder('loading');
    attempts.current += 1;
    const fail = attempts.current === 1;
    later(() => {
      if (fail) {
        setOlder('error');
        announce('이전 댓글을 불러오지 못했어요.');
        return;
      }
      const loaded = olderThread(Date.now());
      setComments((list) => [...list, ...loaded]);
      setArrived(loaded.map((item) => item.id));
      setOlder('done');
      announce(`이전 댓글 ${loaded.length}개를 불러왔어요.`);
    }, 700);
  };

  const clearFresh = (commentId: string) =>
    setComments((list) => updateIn(list, commentId, (item) => (item.fresh ? { ...item, fresh: false } : item)));

  function renderComment(comment: ThreadComment, parent: ThreadComment | null): ReactNode {
    const author = person(comment.authorId);
    const mine = comment.authorId === me.id;
    const root = parent ?? comment;
    const replies = comment.replies ?? [];
    const open = expanded.includes(comment.id);
    const hidden = parent || open ? 0 : Math.max(0, replies.length - REPLIES_SHOWN);
    const replying = !parent && reply?.parentId === comment.id;

    return (
      <li
        key={comment.id}
        className="comments-item"
        data-leaving={leaving.includes(comment.id) || undefined}
        data-arrived={arrived.includes(comment.id) || undefined}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget.querySelector('.nw-comment') && event.animationName === 'nw-comment-glow') clearFresh(comment.id);
        }}
      >
        <div className="comments-item-inner">
          <Comment
            size={size}
            fresh={comment.fresh}
            muted={comment.deleted}
            avatar={<Avatar size={avatarSize} initials={author.initials} color={mine ? 'primary' : 'neutral'} alt="" />}
            author={comment.deleted ? '삭제된 댓글' : author.name}
            badges={
              !comment.deleted && mine ? (
                <Badge size="xs" variant="outline">
                  나
                </Badge>
              ) : undefined
            }
            time={comment.deleted ? undefined : relativeTime(comment.at, now)}
            dateTime={comment.deleted ? undefined : new Date(comment.at).toISOString()}
            actions={
              comment.deleted ? undefined : (
                <>
                  <Button
                    variant="ghost"
                    size="xs"
                    pressed={Boolean(comment.liked)}
                    aria-label={`${author.name} 님 댓글 공감 ${comment.likes}개`}
                    onClick={() => like(comment)}
                  >
                    <Icon name="heart" size={14} />
                    <SlidingNumber value={comment.likes} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    leftIcon={<Icon name="message-circle" size={14} />}
                    data-reply-for={parent ? undefined : comment.id}
                    aria-expanded={parent ? undefined : replying}
                    onClick={() => (replying ? closeReply(comment.id) : openReply(root, comment))}
                  >
                    답글
                  </Button>
                  {mine && (
                    <Button variant="ghost" size="xs" color="error" leftIcon={<Icon name="trash-2" size={14} />} onClick={() => setConfirm(comment)}>
                      삭제
                    </Button>
                  )}
                </>
              )
            }
            replies={
              !parent && (replies.length > 0 || replying) ? (
                <div className="comments-replies">
                  {hidden > 0 && (
                    <Button
                      variant="link"
                      size="xs"
                      className="comments-more-replies"
                      onClick={() => {
                        setExpanded((list) => [...list, comment.id]);
                        setArrived(replies.slice(0, hidden).map((item) => item.id));
                      }}
                    >
                      이전 답글 {hidden}개 보기
                    </Button>
                  )}
                  {replies.length > 0 && (
                    <ul className="comments-list" aria-label={`${author.name} 님 댓글의 답글`}>
                      {replies.slice(hidden).map((item) => renderComment(item, comment))}
                    </ul>
                  )}
                  {replying && reply && (
                    <ThreadComposer
                      className="comments-reply-compose"
                      value={reply.text}
                      onChange={(text) => setReply({ parentId: comment.id, text })}
                      onSubmit={(text) => sendReply(comment.id, text)}
                      onCancel={() => closeReply(comment.id)}
                      candidates={candidates}
                      label={`${author.name} 님 댓글에 답글`}
                      placeholder="답글을 남겨 주세요 · Esc로 닫기"
                      submitLabel="답글 보내기"
                      autoFocus
                      avatar={<Avatar size="xs" initials={me.initials} color="primary" alt="" />}
                    />
                  )}
                </div>
              ) : undefined
            }
          >
            {comment.deleted ? '글쓴이가 지운 댓글이에요.' : <MentionText text={comment.text} names={names} self={me.name} />}
          </Comment>
        </div>
      </li>
    );
  }

  return (
    <section ref={rootRef} className={cx('comments', className)} data-size={size} aria-labelledby={`${id}-title`}>
      <div className="comments-head">
        <span ref={titleRef} id={`${id}-title`} className="comments-title" tabIndex={-1}>
          {title} <SlidingNumber value={total} className="comments-count" />
        </span>
        {sortable && comments.length > 1 && (
          <Join segmented role="group" aria-label="댓글 정렬">
            {SORTS.map((item) => (
              <Button
                key={item.value}
                size="xs"
                aria-pressed={sort === item.value}
                onClick={() => {
                  setSort(item.value);
                  announce(`${item.label}으로 정렬했어요.`);
                }}
              >
                {item.label}
              </Button>
            ))}
          </Join>
        )}
      </div>

      <ThreadComposer
        value={draft}
        onChange={setDraft}
        onSubmit={post}
        candidates={candidates}
        label={`${title} 쓰기`}
        placeholder={placeholder}
        submitLabel="남기기"
        avatar={<Avatar size={avatarSize} initials={me.initials} color="primary" alt="" />}
      />

      {comments.length === 0 ? (
        <EmptyState
          size="sm"
          variant="dashed"
          icon={<Icon name="message-circle" size={20} />}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <ul key={sort} className="comments-list comments-list--top" aria-label={`${title} 목록`}>
          {sorted.map((comment) => renderComment(comment, null))}
        </ul>
      )}

      {older === 'error' && (
        <Alert
          className="comments-alert"
          color="error"
          icon={<Icon name="triangle-alert" size={18} />}
          title="이전 댓글을 불러오지 못했어요"
          description="연결을 확인하고 다시 시도해 주세요."
          actions={
            <Button size="xs" variant="surface" onClick={loadOlder}>
              다시 시도
            </Button>
          }
        />
      )}
      {(older === 'idle' || older === 'loading') && (
        <Button variant="ghost" size="sm" className="comments-older" loading={older === 'loading'} onClick={loadOlder}>
          {older === 'loading' ? '불러오는 중…' : '이전 댓글 보기'}
        </Button>
      )}

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        size="sm"
        title="댓글을 지울까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(null)}>
              취소
            </Button>
            <Button color="error" onClick={() => confirm && remove(confirm)}>
              지우기
            </Button>
          </>
        }
      >
        <p className="comments-confirm">
          {confirm && (confirm.replies ?? []).some((item) => !item.deleted)
            ? '답글은 남고, 이 댓글 자리에는 “삭제된 댓글”만 보여요.'
            : '지운 댓글은 되돌릴 수 없어요.'}
        </p>
      </Modal>
      <LiveRegion message={message} />
    </section>
  );
}
