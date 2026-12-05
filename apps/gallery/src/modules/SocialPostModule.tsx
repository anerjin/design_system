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
} from '@neowave/core';
import { notify } from '../shared/toast';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyText } from '../shared/clipboard';
import { formatNumber } from '../shared/format';

/* ---- Data ------------------------------------------------------------ */

type PostComment = {
  id: string;
  name: string;
  initials: string;
  text: string;
  time: string;
  likes: number;
  liked: boolean;
  mine?: boolean;
  /** Just posted: plays the enter highlight once */
  fresh?: boolean;
};

const AUTHOR = { name: '한서연', handle: '@seoyeon.walks', initials: '서연', place: '제주 서귀포시 성산읍' };
const ME = { name: '정우진', initials: '우진' };
const POST_URL = 'https://neowave.social/p/C7xK2mQ';
const CAPTION =
  '바람이 정말 많이 불던 날, 성산 일출봉 앞에서 해가 바다로 넘어가는 걸 끝까지 보고 왔어요. 사진으로는 반도 안 담기네요. #제주 #성산일출봉 #노을맛집 #주말산책';
const BASE_LIKES = 1284;
const LIKERS = [
  { name: '김민준', initials: '민준' },
  { name: '이지은', initials: '지은' },
  { name: '박도윤', initials: '도윤' },
];
const SEED: PostComment[] = [
  {
    id: 'c1',
    name: '김민준',
    initials: '민준',
    text: '하늘 색 진짜 말도 안 된다… 광치기 해변 쪽에서 찍은 거예요?',
    time: '1시간',
    likes: 4,
    liked: false,
  },
  {
    id: 'c2',
    name: '이지은',
    initials: '지은',
    text: '다음 달에 제주 가는데 산책 코스 공유해 주실 수 있나요?',
    time: '48분',
    likes: 2,
    liked: false,
  },
  {
    id: 'c3',
    name: '박도윤',
    initials: '도윤',
    text: '바람 부는 날 노을이 제일 예쁘더라고요. 잘 보고 갑니다!',
    time: '12분',
    likes: 0,
    liked: false,
  },
];
const MAX_COMMENT = 200;

/** Splits the caption so hashtags can be styled */
const captionParts = CAPTION.split(/(#[^\s#]+)/g).filter(Boolean);

/* ---- Module ---------------------------------------------------------- */

export function SocialPostModule() {
  const uid = useId();
  const commentsId = `${uid}-comments`;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastTap = useRef(0);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const [comments, setComments] = useState<PostComment[]>(SEED);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState('');
  const [announcement, announce] = useAnnouncer();
  const counter = useRef(0);

  const likes = BASE_LIKES + (liked ? 1 : 0);
  const visible = expanded ? comments : comments.slice(-1);

  const toggleLike = () => {
    setLiked((value) => !value);
    announce(liked ? '좋아요를 취소했어요' : '좋아요를 눌렀어요');
  };

  /** Double tap (mouse or touch) on the photo likes it — never unlikes, like most feeds */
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
      setLiked(true);
      announce('좋아요를 눌렀어요');
    }
  };

  const copyLink = async () => {
    if (await copyText(POST_URL)) notify.success('링크를 복사했어요', { title: '공유 준비 완료' });
    else notify.error(`클립보드에 접근할 수 없어요. 주소를 직접 복사해 주세요: ${POST_URL}`);
  };

  const submit = (text: string) => {
    counter.current += 1;
    setComments((list) => [
      ...list,
      {
        id: `mine-${counter.current}`,
        name: ME.name,
        initials: ME.initials,
        text,
        time: '방금',
        likes: 0,
        liked: false,
        mine: true,
        fresh: true,
      },
    ]);
    setDraft('');
    announce('댓글을 남겼어요');
  };

  const toggleCommentLike = (id: string) =>
    setComments((list) =>
      list.map((comment) =>
        comment.id === id
          ? { ...comment, liked: !comment.liked, likes: comment.likes + (comment.liked ? -1 : 1) }
          : comment,
      ),
    );

  const removeComment = (id: string) => {
    setComments((list) => list.filter((comment) => comment.id !== id));
    announce('댓글을 삭제했어요');
    inputRef.current?.focus();
  };

  return (
    <Card variant="border" size="sm" className="social-post" aria-labelledby={`${uid}-author`}>
      <Card.Body>
        <header className="social-post-header">
          <AvatarLabel
            className="social-post-author"
            avatar={<Avatar size="xs" name={AUTHOR.name} color="neutral" />}
            title={<span id={`${uid}-author`}>{AUTHOR.name}</span>}
            description={`${AUTHOR.handle} · ${AUTHOR.place}`}
          />
          <time className="module-small" dateTime="PT2H">
            2시간 전
          </time>
        </header>

        <p className="social-post-caption">
          {captionParts.map((part, index) =>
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
          aria-label="성산 일출봉 앞바다 위로 해가 지는 풍경"
          title="두 번 눌러 좋아요"
          onClick={onPhotoTap}
        >
          <span className="social-post-sun" />
          <span className="social-post-sea" />
          <span className="social-post-peak" />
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
            onClick={() => {
              setExpanded(true);
              inputRef.current?.focus();
            }}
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
                href: `mailto:?subject=${encodeURIComponent(`${AUTHOR.name}님의 게시물`)}&body=${encodeURIComponent(POST_URL)}`,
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
              setSaved((value) => !value);
              announce(saved ? '저장을 취소했어요' : '컬렉션에 저장했어요');
            }}
          >
            <Icon name="bookmark" size={18} />
          </Button>
        </div>

        <div className="social-post-likers">
          <AvatarGroup size="2xs" max={3}>
            {[...(liked ? [ME] : []), ...LIKERS].slice(0, 3).map((person) => (
              <Avatar key={person.name} initials={person.initials.slice(0, 1)} />
            ))}
          </AvatarGroup>
          <span className="module-small">
            {liked ? (
              <>
                <strong className="social-post-strong">회원님</strong>, <strong className="social-post-strong">{LIKERS[0].name}</strong>님 외
                여러 명이 좋아합니다
              </>
            ) : (
              <>
                <strong className="social-post-strong">{LIKERS[0].name}</strong>님 외 여러 명이 좋아합니다
              </>
            )}
          </span>
        </div>

        <section className="social-post-thread" aria-label="댓글">
          {comments.length > 1 && (
            <Button
              variant="link"
              inline
              color="neutral"
              className="social-post-toggle"
              aria-expanded={expanded}
              aria-controls={commentsId}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? '댓글 접기' : `댓글 ${comments.length}개 모두 보기`}
            </Button>
          )}
          <AutoHeight>
            {comments.length === 0 ? (
              <p className="module-small social-post-empty">아직 댓글이 없어요. 첫 댓글을 남겨 보세요.</p>
            ) : (
              <ul id={commentsId} className="social-post-comments">
                {visible.map((comment, index) => (
                  <li
                    key={comment.id}
                    className="social-post-comment"
                    data-reveal={expanded && index < visible.length - 1 && !comment.fresh ? '' : undefined}
                    style={{ '--i': index } as CSSProperties}
                    onAnimationEnd={(event) => {
                      // the core Comment's fresh glow is the last of its entry animations
                      if (event.animationName !== 'nw-comment-glow' || !comment.fresh) return;
                      setComments((list) =>
                        list.map((item) => (item.id === comment.id ? { ...item, fresh: false } : item)),
                      );
                    }}
                  >
                    <Comment
                      size="sm"
                      fresh={comment.fresh}
                      avatar={<Avatar size="2xs" initials={comment.initials} color={comment.mine ? 'primary' : 'neutral'} />}
                      author={comment.name}
                      time={comment.time}
                      extra={
                        <Button
                          variant="ghost"
                          size="xs"
                          shape="circle"
                          color="error"
                          pressed={comment.liked}
                          aria-label={`${comment.name}님의 댓글 좋아요`}
                          onClick={() => toggleCommentLike(comment.id)}
                        >
                          <Icon name="heart" size={12} />
                        </Button>
                      }
                      actions={
                        (comment.likes > 0 || comment.mine) && (
                          <>
                            {comment.likes > 0 && <span className="social-post-comment-likes">좋아요 {comment.likes}개</span>}
                            {comment.mine && (
                              <Button
                                variant="link"
                                inline
                                color="neutral"
                                aria-label={`내 댓글 "${comment.text.slice(0, 20)}" 삭제`}
                                onClick={() => removeComment(comment.id)}
                              >
                                삭제
                              </Button>
                            )}
                          </>
                        )
                      }
                    >
                      {comment.text}
                    </Comment>
                  </li>
                ))}
              </ul>
            )}
          </AutoHeight>

          <div className="social-post-composer">
            <Avatar size="2xs" initials={ME.initials} color="primary" />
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
        </section>

        <LiveRegion message={announcement} />
      </Card.Body>
    </Card>
  );
}
