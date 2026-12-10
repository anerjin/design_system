import { useEffect, useId, useRef, useState } from 'react';
import { Avatar, AvatarLabel, Badge, Button, Card, CopyButton, EmptyState, Icon, Modal, SlidingNumber } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { relativeTime, useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { CommentsModule } from '../modules/CommentsModule';
import { BoardBody } from './board-shared';
import { LEVELS, ME, PEOPLE, commentsIn, personOf, queryPosts, type CommunityPost, type CommunityScope } from './community-data';
import { communityHref, deletePost, openWrite, seePost, setThread, toggleLike, toggleSave, toggleSolved, useCommunity } from './community-store';
import { CommunityBoardBadge, CommunityCoverArt, CommunityLines, CommunityMore, CommunityPanel, CommunitySolved } from './community-shared';

/*
 * 커뮤니티 서브의 글 읽기 — 머리(게시판 · 제목 · 글쓴이) → 그림 → 본문(board-shared BoardBody) → 공감 · 저장 · 링크
 *   → 댓글(CommentsModule) → 같은 목록의 다른 글. 내 글이면 고치기(글쓰기 대화상자) · 지우기(확인), 질문이면 해결 표시.
 */

export function CommunityPostView({ id, scope }: { id: number; scope: CommunityScope }) {
  const { posts } = useCommunity();
  const post = posts.find((item) => item.id === id);
  if (!post) {
    return (
      <EmptyState
        variant="dashed"
        size="lg"
        icon={<Icon name="search-x" />}
        title="글을 찾을 수 없어요"
        titleAs="h2"
        description="지워졌거나 주소가 바뀐 글이에요."
        actions={
          <Button as="a" href={communityHref.list(scope)} size="sm" variant="surface">
            목록으로
          </Button>
        }
      />
    );
  }
  return <CommunityPostBody post={post} scope={scope} />;
}

function CommunityPostBody({ post, scope }: { post: CommunityPost; scope: CommunityScope }) {
  const uid = useId();
  const { posts, liked, saved } = useCommunity();
  const now = useNow();
  const [confirm, setConfirm] = useState(false);
  const [message, announce] = useAnnouncer();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const author = personOf(post.authorId);
  const mine = post.authorId === ME.id;
  const isLiked = liked.includes(post.id);
  const isSaved = saved.includes(post.id);
  // 저장한 글 · 내 글에서 왔어도 이어 읽을 것은 같은 게시판에서
  const related = queryPosts(posts, { scope: post.boardId }).filter((item) => item.id !== post.id).slice(0, 5);

  // 글을 열면 제목으로 포커스 — 화면 낭독기가 새 글을 바로 읽는다
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    seePost(post.id);
  }, [post.id]);

  const remove = () => {
    setConfirm(false);
    window.location.hash = communityHref.list(scope);
    deletePost(post.id);
    notify.info('글을 지웠어요.');
  };

  return (
    <>
      <Card variant="border" className="community-sub-post">
        <article aria-labelledby={`${uid}-title`}>
          <header className="community-sub-post-head">
            <span className="community-row-badges">
              <CommunityBoardBadge boardId={post.boardId} size="sm" />
              <Badge size="sm" variant="outline">
                {post.notice ? '공지' : post.head}
              </Badge>
              <CommunitySolved post={post} size="sm" />
            </span>
            <h1 ref={titleRef} id={`${uid}-title`} tabIndex={-1}>
              {post.title}
            </h1>
            <div className="community-sub-byline">
              <AvatarLabel
                avatar={<Avatar size="sm" initials={author.initials} color={mine ? 'primary' : 'neutral'} alt="" />}
                title={author.name}
                description={`${author.staff ? '운영진' : LEVELS[author.level]} · ${relativeTime(post.createdAt, now)}${post.updatedAt ? ' (고침)' : ''} · 조회 ${formatNumber(post.views)}`}
              />
              {mine && (
                <span className="community-sub-own">
                  {post.solved !== undefined && (
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Icon name="circle-check" size={16} />}
                      pressed={post.solved}
                      onClick={() => {
                        toggleSolved(post.id);
                        announce(post.solved ? '다시 답을 기다려요.' : '해결된 질문으로 바꿨어요.');
                      }}
                    >
                      해결됐어요
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" aria-haspopup="dialog" onClick={() => openWrite(post.boardId, post.id)}>
                    고치기
                  </Button>
                  <Button size="sm" variant="ghost" color="error" aria-haspopup="dialog" onClick={() => setConfirm(true)}>
                    지우기
                  </Button>
                </span>
              )}
            </div>
          </header>

          {post.cover && (
            <div className="community-sub-post-cover">
              <CommunityCoverArt post={post} iconSize={72} />
            </div>
          )}
          <BoardBody text={post.body} headingLevel={2} />

          <div className="community-sub-actions">
            <Button
              variant="outline"
              pressed={isLiked}
              leftIcon={<Icon name="heart" size={18} />}
              aria-label={`공감 ${post.likes}개`}
              onClick={() => announce(toggleLike(post.id) ? '이 글에 공감했어요.' : '공감을 취소했어요.')}
            >
              <span aria-hidden="true">공감</span>
              <SlidingNumber value={post.likes} aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              pressed={isSaved}
              leftIcon={<Icon name="bookmark" size={18} />}
              onClick={() => {
                toggleSave(post.id);
                announce(isSaved ? '저장을 취소했어요.' : '저장한 글에 넣었어요.');
              }}
            >
              저장
            </Button>
            <CopyButton value={`${window.location.origin}${window.location.pathname}${communityHref.post(post.id)}`} label="링크 복사" copiedLabel="복사됨" />
          </div>
        </article>
      </Card>

      <Card variant="border" role="region" aria-label={`댓글 ${commentsIn(post.thread)}개`}>
        <Card.Body>
          <CommentsModule
            initialComments={post.thread}
            people={PEOPLE}
            me={ME}
            placeholder={post.solved === undefined ? '이웃에게 한마디 남겨 주세요. @로 부를 수 있어요' : '아는 만큼 답해 주세요. @로 부를 수 있어요'}
            emptyTitle={post.solved === undefined ? '아직 댓글이 없어요' : '아직 답이 없어요'}
            emptyDescription={post.solved === undefined ? '첫 이야기를 건네 보세요.' : '첫 번째로 도와주세요.'}
            onChange={(thread) => setThread(post.id, thread)}
          />
        </Card.Body>
      </Card>

      {related.length > 0 && (
        <CommunityPanel flush title="이어서 읽기" extra={<CommunityMore href={communityHref.list(post.boardId)} label="같은 게시판" />}>
          <CommunityLines posts={related} scope={post.boardId} label="같은 게시판의 다른 글" />
        </CommunityPanel>
      )}

      <Modal
        open={confirm}
        size="sm"
        title="글을 지울까요?"
        onClose={() => setConfirm(false)}
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(false)}>
              취소
            </Button>
            <Button color="error" onClick={remove}>
              지우기
            </Button>
          </>
        }
      >
        글과 댓글 {commentsIn(post.thread)}개가 함께 지워지고 되살릴 수 없어요.
      </Modal>
      <LiveRegion message={message} />
    </>
  );
}
