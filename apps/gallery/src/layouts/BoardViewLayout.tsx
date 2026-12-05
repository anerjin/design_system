import './board-view.css';
import { useEffect, useId, useRef, useState } from 'react';
import { Attachment, Avatar, Button, CopyButton, EmptyState, Icon, Modal, SlidingNumber } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { downloadFile } from '../shared/download';
import { fileSize } from '../shared/format';
import { notify } from '../shared/toast';
import {
  ME,
  addView,
  adjacentPosts,
  boardHref,
  canRead,
  commentsOf,
  deletePost,
  filterPosts,
  getPost,
  goBoard,
  isMine,
  isRecommended,
  toggleRecommend,
  useBoard,
  useBoardParam,
  type BoardAttachment,
  type BoardPost,
} from './board-data';
import { BoardBody, BoardCategoryBadge, BoardFrame, BoardPostMeta, BoardPostTable } from './board-shared';
import { BoardViewComments } from './board-view-comments';

/*
 * NW-L-BOARD-VIEW — 게시판 글 보기(목록·글쓰기는 54의 NW-L-BOARD-LIST·WRITE, 틀·저장소는 board-shared·board-data).
 *
 *   글: 분류 배지 → 제목 → 글쓴이·날짜·조회·추천 → 첨부(내려받기) → 본문 → 추천(다시 누르면 취소)·링크 복사
 *   이전 글·다음 글 → 댓글(board-view-comments) → 목록·수정·삭제(확인 창 → 목록으로)·글쓰기 → 같은 분류 목록
 *   비밀글을 남이 열면 ‘비밀글입니다’, 번호가 없거나 지워진 글이면 EmptyState + 목록으로. 열 때마다 조회 +1(방문당 한 번).
 */

function BoardViewFile({ file }: { file: BoardAttachment }) {
  const image = file.type.startsWith('image/');
  return (
    <li>
      <Attachment
        name={file.name}
        meta={fileSize(file.size)}
        icon={<Icon name={image ? 'image' : 'file'} size={18} />}
        action={
          file.url ? (
            <Button as="a" href={file.url} download={file.name} size="xs" variant="ghost" shape="square" aria-label={`${file.name} 내려받기`}>
              <Icon name="download" size={14} />
            </Button>
          ) : (
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label={`${file.name} 내려받기`}
              onClick={() => downloadFile(file.name, `NEOWAVE 커뮤니티 데모 첨부 파일 — ${file.name}`)}
            >
              <Icon name="download" size={14} />
            </Button>
          )
        }
      />
    </li>
  );
}

function BoardViewAdjacent({ post, category }: { post: BoardPost; category: string | null }) {
  const { newer, older } = adjacentPosts(post.id, category ?? undefined);
  const row = (label: string, icon: 'chevron-up' | 'chevron-down', target: BoardPost | undefined) => (
    <li className="board-view-adjacent-row">
      <span className="board-view-adjacent-label">
        <Icon name={icon} size={14} />
        {label}
      </span>
      {target ? (
        <a className="board-view-adjacent-link" href={boardHref.view(target.id, category ?? undefined)}>
          {canRead(target) ? target.title : '비밀글입니다'}
        </a>
      ) : (
        <span className="board-view-adjacent-none">{label}이 없어요</span>
      )}
    </li>
  );
  return (
    <nav className="board-view-adjacent" aria-label="이전 글·다음 글">
      <ul>
        {row('다음 글', 'chevron-up', newer)}
        {row('이전 글', 'chevron-down', older)}
      </ul>
    </nav>
  );
}

function BoardViewMissing({ title, description, icon }: { title: string; description: string; icon: 'search' | 'lock' }) {
  const category = useBoardParam('category');
  return (
    <EmptyState
      className="board-view-missing"
      icon={<Icon name={icon} size={26} />}
      title={title}
      description={description}
      actions={
        <Button as="a" href={boardHref.list(category ?? undefined)} variant="surface" leftIcon={<Icon name="list" size={16} />}>
          목록으로
        </Button>
      }
    />
  );
}

function BoardViewPost({ post }: { post: BoardPost }) {
  const uid = useId();
  const board = useBoard();
  const category = useBoardParam('category');
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [message, announce] = useAnnouncer();
  const comments = commentsOf(post.id, board);
  const recommended = isRecommended(post.id, board);
  const mine = isMine(post);
  const listHref = boardHref.list(category ?? undefined);
  const url = `${window.location.origin}${window.location.pathname}${boardHref.view(post.id)}`;

  // 다음 글로 넘어오면 제목으로 포커스 — 화면 낭독기가 새 글을 바로 읽는다
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [post.id]);

  const recommend = () => {
    const on = toggleRecommend(post.id);
    announce(on ? '이 글을 추천했어요.' : '추천을 취소했어요.');
  };

  const remove = () => {
    deletePost(post.id);
    setConfirm(false);
    notify.info('글을 삭제했어요.');
    goBoard(listHref);
  };

  return (
    <>
      <article className="board-view-post" aria-labelledby={`${uid}-title`}>
        <header className="board-view-head">
          <BoardCategoryBadge categoryId={post.categoryId} />
          <h1 ref={titleRef} id={`${uid}-title`} className="board-view-title" tabIndex={-1}>
            {post.secret && <Icon name="lock" size={20} className="board-view-title-lock" aria-label="비밀글" />}
            {post.title}
          </h1>
          <div className="board-view-byline">
            <Avatar size="sm" name={post.authorName} initials={post.authorName.slice(1)} color={mine ? 'primary' : 'neutral'} aria-hidden="true" />
            <BoardPostMeta post={post} date="full" comments={comments.filter((comment) => !comment.deleted).length} />
          </div>
        </header>

        {post.attachments.length > 0 && (
          <section className="board-view-files" aria-label={`첨부 파일 ${post.attachments.length}개`}>
            <ul>
              {post.attachments.map((file) => (
                <BoardViewFile key={file.id} file={file} />
              ))}
            </ul>
          </section>
        )}

        <BoardBody text={post.body} attachments={post.attachments} headingLevel={2} />

        <div className="board-view-reactions">
          <Button
            variant="outline"
            pressed={recommended}
            className="board-view-recommend"
            leftIcon={<Icon name="thumbs-up" size={18} />}
            aria-label={`추천 ${post.recommends}개${recommended ? ', 추천함' : ''}`}
            onClick={recommend}
          >
            <span aria-hidden="true">추천</span>
            <SlidingNumber value={post.recommends} aria-hidden="true" />
          </Button>
          <CopyButton value={url} label="링크 복사" copiedLabel="복사됨" />
        </div>
      </article>

      <BoardViewAdjacent post={post} category={category} />

      <BoardViewComments key={post.id} post={post} comments={comments} />

      <div className="board-view-actions">
        <Button as="a" href={listHref} variant="surface" leftIcon={<Icon name="list" size={16} />}>
          목록
        </Button>
        <span className="board-view-actions-spacer" />
        {mine && (
          <Button as="a" href={boardHref.edit(post.id)} variant="outline" leftIcon={<Icon name="pencil" size={16} />}>
            수정
          </Button>
        )}
        {(mine || ME.admin) && (
          <Button variant="outline" color="error" leftIcon={<Icon name="trash-2" size={16} />} aria-haspopup="dialog" onClick={() => setConfirm(true)}>
            삭제
          </Button>
        )}
        <Button as="a" href={boardHref.write(category ?? post.categoryId)} color="primary" leftIcon={<Icon name="pencil" size={16} />}>
          글쓰기
        </Button>
      </div>

      <section className="board-view-list" aria-label="같은 분류의 다른 글">
        <BoardPostTable posts={filterPosts(board.posts, { categoryId: category ?? undefined })} category={category ?? undefined} currentId={post.id} />
      </section>

      <Modal
        open={confirm}
        size="sm"
        title="글을 삭제할까요?"
        onClose={() => setConfirm(false)}
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(false)}>
              취소
            </Button>
            <Button color="error" onClick={remove}>
              삭제
            </Button>
          </>
        }
      >
        <p className="board-view-confirm-text">
          ‘{post.title}’과 댓글 {comments.filter((comment) => !comment.deleted).length}개가 함께 지워지고 되살릴 수 없어요.
        </p>
      </Modal>
      <LiveRegion message={message} />
    </>
  );
}

function BoardViewPage() {
  const board = useBoard();
  const id = useBoardParam('post');
  const post = getPost(id, board);
  const readable = post ? canRead(post) : false;

  // 열 때마다 조회 +1 — 저장소가 방문마다 한 번만 센다. 못 읽는 비밀글은 세지 않는다
  useEffect(() => {
    if (post && readable) addView(post.id);
  }, [post?.id, readable]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!post) {
    return (
      <BoardViewMissing
        icon="search"
        title={id ? '글을 찾을 수 없어요' : '볼 글을 고르지 않았어요'}
        description={id ? `${id}번 글은 지워졌거나 없는 글이에요.` : '목록에서 읽을 글을 골라 주세요.'}
      />
    );
  }
  if (!readable) {
    return <BoardViewMissing icon="lock" title="비밀글입니다" description="글쓴이만 읽을 수 있는 글이에요." />;
  }
  return <BoardViewPost post={post} />;
}

export function BoardViewLayout() {
  return (
    <BoardFrame>
      <div className="board-view">
        <BoardViewPage />
      </div>
    </BoardFrame>
  );
}
