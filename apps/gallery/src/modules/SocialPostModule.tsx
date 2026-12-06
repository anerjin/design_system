import './social-post.css';
import { useId, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  AutoHeight,
  Avatar,
  AvatarGroup,
  AvatarLabel,
  Button,
  Card,
  Comment,
  Composer,
  Dropdown,
  Icon,
  SlidingNumber,
  cx,
} from '@neowave/core';
import { notify } from '../shared/toast';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyText } from '../shared/clipboard';
import { formatNumber } from '../shared/format';
import { newId } from '../shared/ids';
import { relativeTime } from '../shared/time';
import { SocialArt } from './social-art';
import { SOCIAL_ME, demoPost, type SocialPerson, type SocialPost } from './socialData';

export type { SocialComment, SocialPerson, SocialPost } from './socialData';

export type SocialPostVariant = 'card' | 'flush';

const VARIANT: Record<SocialPostVariant, string> = {
  card: 'social-post--card',
  flush: 'social-post--flush',
};

export interface SocialPostModuleProps {
  /** 게시물. `onPostChange`와 함께 주면 제어 — 좋아요 · 저장 · 댓글이 바뀔 때마다 부른다. 없으면 성산 일출봉 데모 */
  post?: SocialPost;
  onPostChange?: (next: SocialPost) => void;
  /** 나 — 새 댓글의 글쓴이, 좋아요한 사람 맨 앞 */
  me?: SocialPerson;
  /** card: 테두리 카드(기본) · flush: 휴대폰 피드처럼 테두리 없이, 사진이 화면 끝까지 */
  variant?: SocialPostVariant;
  /** 댓글 단추 · "모두 보기"가 댓글 화면을 연다(피드). 주면 글 칸을 그리지 않는다 */
  onOpenComments?: () => void;
  /** 글쓴이 이름을 누르면(프로필 열기) */
  onOpenAuthor?: () => void;
  /** 댓글을 처음부터 모두 펼친다(상세 화면) */
  defaultExpanded?: boolean;
  /** 처음 그릴 때 댓글 칸에 포커스(댓글 단추로 연 상세 화면) */
  autoFocusComment?: boolean;
  className?: string;
}

const MAX_COMMENT = 200;

/** 본문을 나눠 #태그에 색을 입힌다 */
const captionParts = (caption: string) => caption.split(/(#[^\s#]+)/g).filter(Boolean);

/* ---- Module ---------------------------------------------------------- */

export function SocialPostModule({
  post,
  onPostChange,
  me = SOCIAL_ME,
  variant = 'card',
  onOpenComments,
  onOpenAuthor,
  defaultExpanded = false,
  autoFocusComment = false,
  className,
}: SocialPostModuleProps) {
  const uid = useId();
  const commentsId = `${uid}-comments`;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastTap = useRef(0);
  const [inner, setInner] = useState<SocialPost>(() => post ?? demoPost());
  const current = post && onPostChange ? post : inner;
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [draft, setDraft] = useState('');
  const [announcement, announce] = useAnnouncer();

  const update = (change: (value: SocialPost) => SocialPost) => {
    const next = change(current);
    setInner(next);
    onPostChange?.(next);
  };

  const { author, liked, saved, comments } = current;
  const likes = current.likes + (liked ? 1 : 0);
  const visible = expanded ? comments : comments.slice(-1);
  const likers = current.likers.filter((person) => person.id !== me.id);
  const firstLiker = likers[0];

  const toggleLike = () => {
    update((value) => ({ ...value, liked: !value.liked }));
    announce(liked ? '좋아요를 취소했어요' : '좋아요를 눌렀어요');
  };

  /** 사진을 두 번 누르면(마우스 · 터치) 좋아요 — 피드가 흔히 그렇듯 취소는 하지 않는다 */
  const onPhotoTap = (event: MouseEvent<HTMLDivElement>) => {
    const now = event.timeStamp;
    if (now - lastTap.current > 320) {
      lastTap.current = now;
      return;
    }
    lastTap.current = 0;
    const rect = event.currentTarget.getBoundingClientRect();
    setBurst({
      id: now,
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
    if (!liked) {
      update((value) => ({ ...value, liked: true }));
      announce('좋아요를 눌렀어요');
    }
  };

  const copyLink = async () => {
    if (await copyText(current.url)) notify.success('링크를 복사했어요', { title: '공유 준비 완료' });
    else notify.error(`클립보드에 접근할 수 없어요. 주소를 직접 복사해 주세요: ${current.url}`);
  };

  const submit = (text: string) => {
    update((value) => ({
      ...value,
      comments: [
        ...value.comments,
        { id: newId('comment'), name: me.name, initials: me.initials, text, time: '방금', likes: 0, liked: false, mine: true, fresh: true },
      ],
    }));
    setDraft('');
    announce('댓글을 남겼어요');
  };

  const toggleCommentLike = (id: string) =>
    update((value) => ({
      ...value,
      comments: value.comments.map((item) => (item.id === id ? { ...item, liked: !item.liked, likes: item.likes + (item.liked ? -1 : 1) } : item)),
    }));

  const removeComment = (id: string) => {
    update((value) => ({ ...value, comments: value.comments.filter((item) => item.id !== id) }));
    announce('댓글을 삭제했어요');
    inputRef.current?.focus();
  };

  const openComments = () => {
    if (onOpenComments) {
      onOpenComments();
      return;
    }
    setExpanded(true);
    inputRef.current?.focus();
  };

  const authorName = <span id={`${uid}-author`}>{author.name}</span>;

  return (
    <Card
      variant={variant === 'flush' ? 'ghost' : 'border'}
      size="sm"
      className={cx('social-post', VARIANT[variant], className)}
      aria-labelledby={`${uid}-author`}
    >
      <Card.Body>
        <header className="social-post-header">
          <AvatarLabel
            className="social-post-author"
            avatar={<Avatar size="xs" name={author.name} color="neutral" />}
            title={
              onOpenAuthor ? (
                <Button variant="link" inline color="neutral" className="social-post-author-link" onClick={onOpenAuthor}>
                  {authorName}
                </Button>
              ) : (
                authorName
              )
            }
            description={current.place ? `${author.handle} · ${current.place}` : author.handle}
          />
          <time className="module-small" dateTime={new Date(current.at).toISOString()}>
            {relativeTime(current.at)}
          </time>
        </header>

        <p className="social-post-caption">
          {captionParts(current.caption).map((part, index) =>
            part.startsWith('#') ? (
              <span key={index} className="social-post-tag">
                {part}
              </span>
            ) : (
              part
            ),
          )}
        </p>

        <div
          className="social-post-photo"
          data-nw-palette="neutral"
          data-nw-mode="light"
          role="img"
          aria-label={current.alt}
          title="두 번 눌러 좋아요"
          onClick={onPhotoTap}
        >
          <SocialArt art={current.art} />
          {burst && (
            <span
              key={burst.id}
              className="social-post-burst"
              style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget.firstElementChild) setBurst(null);
              }}
            >
              <Icon name="heart" size={84} strokeWidth={1.5} />
            </span>
          )}
        </div>

        <div className="social-post-actions">
          <Button
            variant="ghost"
            size="sm"
            color="error"
            className="social-post-action social-post-like"
            pressed={liked}
            aria-label={`좋아요 ${formatNumber(likes)}개`}
            onClick={toggleLike}
          >
            <span className="social-post-heart">
              <Icon name="heart" size={18} />
            </span>
            <SlidingNumber value={likes} locale="ko-KR" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="social-post-action"
            aria-label={`댓글 ${comments.length}개, 댓글 달기`}
            onClick={openComments}
          >
            <Icon name="message-circle" size={18} />
            <SlidingNumber value={comments.length} aria-hidden="true" />
          </Button>
          <Dropdown
            className="social-post-share"
            trigger={
              <Button variant="ghost" size="sm" shape="circle" aria-label="공유">
                <Icon name="share-2" size={18} />
              </Button>
            }
            items={[
              { key: 'copy', label: '링크 복사', icon: <Icon name="link" size={16} />, onClick: copyLink },
              {
                key: 'mail',
                label: '이메일로 보내기',
                icon: <Icon name="mail" size={16} />,
                href: `mailto:?subject=${encodeURIComponent(`${author.name}님의 게시물`)}&body=${encodeURIComponent(current.url)}`,
              },
              { key: 'divider', type: 'divider' },
              {
                key: 'report',
                label: '게시물 신고',
                icon: <Icon name="flag" size={16} />,
                onClick: () => notify.info('신고가 접수되었어요. 검토 결과는 알림으로 알려 드릴게요.'),
              },
            ]}
          />
          <Button
            variant="ghost"
            size="sm"
            shape="circle"
            className="social-post-save"
            pressed={saved}
            aria-label="게시물 저장"
            onClick={() => {
              update((value) => ({ ...value, saved: !value.saved }));
              announce(saved ? '저장을 취소했어요' : '컬렉션에 저장했어요');
            }}
          >
            <Icon name="bookmark" size={18} />
          </Button>
        </div>

        {(liked || firstLiker) && (
          <div className="social-post-likers">
            <AvatarGroup size="2xs" max={3}>
              {[...(liked ? [me] : []), ...likers].slice(0, 3).map((person) => (
                <Avatar key={person.id} initials={person.initials.slice(0, 1)} />
              ))}
            </AvatarGroup>
            <span className="module-small">
              {liked && <strong className="social-post-strong">회원님</strong>}
              {liked && firstLiker && ', '}
              {firstLiker && <strong className="social-post-strong">{firstLiker.name}</strong>}
              {firstLiker ? '님 외 여러 명이 좋아합니다' : '이 좋아합니다'}
            </span>
          </div>
        )}

        <section className="social-post-thread" aria-label="댓글">
          {comments.length > 1 && (
            <Button
              variant="link"
              inline
              color="neutral"
              className="social-post-toggle"
              aria-expanded={onOpenComments ? undefined : expanded}
              aria-controls={onOpenComments ? undefined : commentsId}
              onClick={() => (onOpenComments ? onOpenComments() : setExpanded((value) => !value))}
            >
              {expanded ? '댓글 접기' : `댓글 ${comments.length}개 모두 보기`}
            </Button>
          )}
          <AutoHeight>
            {comments.length === 0 ? (
              <p className="module-small social-post-empty">아직 댓글이 없어요. 첫 댓글을 남겨 보세요.</p>
            ) : (
              <ul id={commentsId} className="social-post-comments">
                {visible.map((item, index) => (
                  <li
                    key={item.id}
                    className="social-post-comment"
                    data-reveal={expanded && !defaultExpanded && index < visible.length - 1 && !item.fresh ? '' : undefined}
                    style={{ '--i': index } as CSSProperties}
                    onAnimationEnd={(event) => {
                      // core Comment의 fresh 빛남이 진입 애니메이션의 마지막이다
                      if (event.animationName !== 'nw-comment-glow' || !item.fresh) return;
                      update((value) => ({
                        ...value,
                        comments: value.comments.map((entry) => (entry.id === item.id ? { ...entry, fresh: false } : entry)),
                      }));
                    }}
                  >
                    <Comment
                      size="sm"
                      fresh={item.fresh}
                      avatar={<Avatar size="2xs" initials={item.initials} color={item.mine ? 'primary' : 'neutral'} />}
                      author={item.name}
                      time={item.time}
                      extra={
                        <Button
                          variant="ghost"
                          size="xs"
                          shape="circle"
                          color="error"
                          pressed={item.liked}
                          aria-label={`${item.name}님의 댓글 좋아요`}
                          onClick={() => toggleCommentLike(item.id)}
                        >
                          <Icon name="heart" size={12} />
                        </Button>
                      }
                      actions={
                        (item.likes > 0 || item.mine) && (
                          <>
                            {item.likes > 0 && <span className="social-post-comment-likes">좋아요 {item.likes}개</span>}
                            {item.mine && (
                              <Button
                                variant="link"
                                inline
                                color="neutral"
                                aria-label={`내 댓글 "${item.text.slice(0, 20)}" 삭제`}
                                onClick={() => removeComment(item.id)}
                              >
                                삭제
                              </Button>
                            )}
                          </>
                        )
                      }
                    >
                      {item.text}
                    </Comment>
                  </li>
                ))}
              </ul>
            )}
          </AutoHeight>

          {!onOpenComments && (
            <>
              <div className="social-post-composer">
                <Avatar size="2xs" initials={me.initials} color="primary" />
                <Composer
                  ref={inputRef}
                  layout="inline"
                  submitKey="mod-enter"
                  showSubmitLabel
                  submitLabel="게시"
                  maxRows={4}
                  className="social-post-input"
                  placeholder="댓글 달기 · Ctrl+Enter로 게시"
                  aria-label="댓글 입력"
                  autoFocus={autoFocusComment}
                  value={draft}
                  maxLength={MAX_COMMENT}
                  onChange={(event) => setDraft(event.target.value)}
                  onSubmit={submit}
                />
              </div>
              {draft.length > MAX_COMMENT - 40 && (
                <p className="module-small social-post-count" aria-live="polite">
                  {draft.length} / {MAX_COMMENT}자
                </p>
              )}
            </>
          )}
        </section>

        <LiveRegion message={announcement} />
      </Card.Body>
    </Card>
  );
}
