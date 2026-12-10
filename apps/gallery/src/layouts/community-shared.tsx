import './community-shared.css';
import { useId, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react';
import { Avatar, Badge, Button, Card, FieldsetHint, HighlightText, Icon, IconTile, Input, Label, Link, List, Modal, Radio, RadioGroup, Select, Textarea } from '@neowave/core';
import { compactNumber, formatNumber } from '../shared/format';
import { hashParam } from '../shared/hash';
import { notify } from '../shared/toast';
import { relativeTime, useNow } from '../shared/time';
import { PollModule } from '../modules/PollModule';
import { SocialArt } from '../modules/social-art';
import { BoardTitleMarks } from './board-shared';
import { ListingCard } from './listing-card';
import { SiteFrame } from './site-frame';
import { ThumbArt } from './thumb-art';
import { BOARDS, COMMUNITY_NAME, boardOf, commentsIn, excerptOf, isBoardId, personOf, type BoardId, type CommunityPost, type CommunityScope } from './community-data';
import {
  CommunityLinksContext,
  POLL,
  closeWrite,
  communityHref,
  createPost,
  openWrite,
  setVote,
  toggleSave,
  updatePost,
  useCommunity,
  useCommunityLinks,
  type CommunityLinks,
  type CommunityWriting,
} from './community-store';

/*
 * 커뮤니티 공용 — 메인(NW-L-COMMUNITY-MAIN) · 서브(NW-L-COMMUNITY-SUB) · 게시판(NW-L-COMMUNITY-BOARD)이 같이 쓴다.
 * 목록 화면 둘(서브 · 게시판)만의 공용은 community-place, 글 읽기는 community-post.
 *   CommunitySite        머리줄(홈 · 게시판 · 인기글 · 검색 · 글쓰기) + 스크롤 본문(site-frame) + 글쓰기 대화상자
 *   CommunityPanel       제목 줄이 있는 카드(옆 칸 · 게시판별 새 글). flush면 목록을 카드 끝까지
 *   CommunityLines       제목만 있는 짧은 목록(순위 · 게시판별 새 글 · 공지)
 *   CommunityRow         글 한 줄 — 배지 · 제목 · 첫머리 · 글쓴이 · 숫자 · 그림
 *   CommunityCard        그림 카드(listing-card + 저장)
 *   CommunityBoardBadge · CommunityCoverArt · CommunityPollPanel
 */

/* ---- 틀 -------------------------------------------------------------------------------- */

export interface CommunitySiteProps {
  current: 'home' | 'boards' | 'hot' | 'saved';
  /** 글쓰기를 누르면 먼저 골라 둘 게시판 */
  boardId?: BoardId;
  /** 서브는 검색어를 직접 다룬다. 없으면 Enter로 서브에 넘긴다 */
  search?: { value: string; onChange: (value: string) => void };
  bodyRef?: Ref<HTMLDivElement>;
  /** 게시판 · 글 링크가 가는 화면 @default communityHref(서브) */
  links?: CommunityLinks;
  children: ReactNode;
}

export function CommunitySite({ links = communityHref, ...props }: CommunitySiteProps) {
  return (
    <CommunityLinksContext.Provider value={links}>
      <CommunitySiteFrame {...props} />
    </CommunityLinksContext.Provider>
  );
}

function CommunitySiteFrame({ current, boardId, search, bodyRef, children }: Omit<CommunitySiteProps, 'links'>) {
  const links = useCommunityLinks();
  const { saved } = useCommunity();
  const [draft, setDraft] = useState('');
  return (
    <SiteFrame
      className="community-site"
      brand={{ icon: 'messages-square', label: COMMUNITY_NAME, href: links.main() }}
      navLabel="커뮤니티"
      nav={[
        { label: '홈', href: links.main(), current: current === 'home' },
        { label: '게시판', href: links.list(), current: current === 'boards' },
        { label: '인기글', href: links.list('hot'), current: current === 'hot' },
        { label: '저장', href: links.list('saved'), current: current === 'saved', count: saved.length },
      ]}
      search={{
        label: '글 검색',
        placeholder: '궁금한 이야기를 찾아보세요',
        value: search ? search.value : draft,
        onChange: (value) => (search ? search.onChange(value) : setDraft(value)),
        onSubmit: search
          ? undefined
          : (value) => {
              if (value.trim()) window.location.hash = links.list('all', value.trim());
            },
      }}
      actions={
        <Button size="sm" color="primary" className="community-write-button" leftIcon={<Icon name="pencil" size={16} />} aria-haspopup="dialog" onClick={() => openWrite(boardId)}>
          글쓰기
        </Button>
      }
      bodyRef={bodyRef}
    >
      {children}
      <CommunityWriteDialog />
    </SiteFrame>
  );
}

/* ---- 조각 ------------------------------------------------------------------------------ */

export function CommunityBoardBadge({ boardId, size = 'xs' }: { boardId: BoardId; size?: 'xs' | 'sm' }) {
  const board = boardOf(boardId);
  return (
    <Badge size={size} variant="soft" category={board.cat}>
      {board.name}
    </Badge>
  );
}

/** 글 그림 — 장면이 있으면 장면, 없으면 톤 + 아이콘. 부모의 칸을 채운다 */
export function CommunityCoverArt({ post, iconSize = 28 }: { post: CommunityPost; iconSize?: number }) {
  if (!post.cover) return null;
  return (
    <span className="community-cover" aria-hidden="true">
      {post.cover.art ? <SocialArt art={post.cover.art} /> : <ThumbArt tone={post.cover.tone} icon={post.cover.icon} iconSize={iconSize} className="community-cover-fill" />}
    </span>
  );
}

export interface CommunityPanelProps {
  title: ReactNode;
  /** 제목 줄 끝(더 보기 · 기간 고르기) */
  extra?: ReactNode;
  /** 목록을 카드 양 끝까지 */
  flush?: boolean;
  className?: string;
  children: ReactNode;
}

export function CommunityPanel({ title, extra, flush = false, className, children }: CommunityPanelProps) {
  const id = useId();
  return (
    <Card variant="border" size="sm" role="region" aria-labelledby={id} className={className}>
      <Card.Header>
        <Card.Title id={id} level="h2">
          {title}
        </Card.Title>
        {extra}
      </Card.Header>
      {flush ? <div className="community-flush">{children}</div> : <Card.Body>{children}</Card.Body>}
    </Card>
  );
}

/** 게시판 제목 — 색 아이콘 + 이름 */
export function CommunityBoardTitle({ boardId }: { boardId: BoardId }) {
  const board = boardOf(boardId);
  return (
    <span className="community-board-title">
      <IconTile name={board.icon} size="sm" category={board.cat} />
      {board.name}
    </span>
  );
}

export function CommunityMore({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} hoverOnly arrow className="community-more" aria-label={`${label} 더 보기`}>
      더 보기
    </Link>
  );
}

export interface CommunityLinesProps {
  posts: CommunityPost[];
  /** 줄을 누르면 이 목록에서 온 것으로 */
  scope?: CommunityScope;
  /** 앞에 순위 — 이 번호부터 */
  rankFrom?: number;
  /** 줄 끝 @default 'time' */
  trailing?: 'time' | 'board' | 'none';
  label: string;
}

export function CommunityLines({ posts, scope, rankFrom, trailing = 'time', label }: CommunityLinesProps) {
  const links = useCommunityLinks();
  const now = useNow();
  return (
    <List
      variant="plain"
      size="sm"
      className="community-lines"
      aria-label={label}
      items={posts.map((post, index) => ({
        id: String(post.id),
        href: links.post(post.id, scope),
        leading:
          rankFrom === undefined ? undefined : (
            <span className="community-rank" data-top={rankFrom + index <= 3 || undefined}>
              {rankFrom + index}
              <span className="nw-sr-only">위</span>
            </span>
          ),
        content: (
          <span className="community-line">
            <span className="community-line-title">{post.title}</span>
            <BoardTitleMarks post={post} comments={commentsIn(post.thread)} showNew={rankFrom === undefined} now={now} />
          </span>
        ),
        trailing:
          trailing === 'board' ? (
            <CommunityBoardBadge boardId={post.boardId} />
          ) : trailing === 'time' ? (
            <span className="community-muted">{relativeTime(post.createdAt, now)}</span>
          ) : undefined,
      }))}
    />
  );
}

/** 조회 · 공감 · 댓글 — 아이콘 + 숫자 */
export function CommunityCounts({ post, views = true }: { post: CommunityPost; views?: boolean }) {
  const items = [
    ...(views ? [{ icon: 'eye' as const, label: '조회', value: post.views }] : []),
    { icon: 'heart' as const, label: '공감', value: post.likes },
    { icon: 'message-circle' as const, label: '댓글', value: commentsIn(post.thread) },
  ];
  return (
    <span className="community-counts">
      {items.map((item) => (
        <span key={item.label}>
          <Icon name={item.icon} size={13} aria-hidden="true" />
          <span className="nw-sr-only">{item.label} </span>
          {compactNumber(item.value)}
        </span>
      ))}
    </span>
  );
}

/** 질문 글의 상태 — 답을 찾음 / 기다리는 중 */
export function CommunitySolved({ post, size = 'xs' }: { post: CommunityPost; size?: 'xs' | 'sm' }) {
  if (post.solved === undefined) return null;
  return (
    <Badge size={size} variant="soft" color={post.solved ? 'success' : 'warning'}>
      {post.solved ? '해결됨' : '답변 대기'}
    </Badge>
  );
}

export interface CommunityRowProps {
  post: CommunityPost;
  scope: CommunityScope;
  query?: string;
  /** 모아 보기에서는 게시판 이름도 */
  showBoard?: boolean;
}

export function CommunityRow({ post, scope, query, showBoard = false }: CommunityRowProps) {
  const links = useCommunityLinks();
  const now = useNow();
  const author = personOf(post.authorId);
  return (
    <article className="community-row">
      <div className="community-row-text">
        <span className="community-row-badges">
          {showBoard && <CommunityBoardBadge boardId={post.boardId} />}
          <Badge size="xs" variant="outline">
            {post.notice ? '공지' : post.head}
          </Badge>
          <CommunitySolved post={post} />
        </span>
        <h3 className="community-row-title">
          <a href={links.post(post.id, scope, query)}>
            <HighlightText text={post.title} query={query} />
          </a>
          <BoardTitleMarks post={post} now={now} />
        </h3>
        <p className="community-row-excerpt">
          <HighlightText text={excerptOf(post.body)} query={query} />
        </p>
        <span className="community-row-meta">
          <Avatar size="2xs" initials={author.initials.slice(0, 1)} alt="" />
          <span className="community-row-author">{author.name}</span>
          <time dateTime={new Date(post.createdAt).toISOString()}>{relativeTime(post.createdAt, now)}</time>
          <CommunityCounts post={post} />
        </span>
      </div>
      {post.cover && (
        <div className="community-row-cover">
          <CommunityCoverArt post={post} iconSize={24} />
        </div>
      )}
    </article>
  );
}

export function CommunityCard({ post, scope, query }: { post: CommunityPost; scope?: CommunityScope; query?: string }) {
  const links = useCommunityLinks();
  const { saved } = useCommunity();
  const now = useNow();
  return (
    <ListingCard
      className="community-card"
      media={
        <div className="community-card-cover">
          {post.cover ? <CommunityCoverArt post={post} iconSize={34} /> : <span className="community-card-quote">{excerptOf(post.body)}</span>}
        </div>
      }
      wish={{ kind: 'bookmark', pressed: saved.includes(post.id), label: `${post.title} 저장`, onToggle: () => toggleSave(post.id) }}
      before={
        <span className="community-row-badges">
          <CommunityBoardBadge boardId={post.boardId} />
          <CommunitySolved post={post} />
        </span>
      }
      title={<HighlightText text={post.title} query={query} />}
      href={links.post(post.id, scope, query)}
      foot={<CommunityCounts post={post} />}
    >
      <span className="community-muted">
        {personOf(post.authorId).name} · {relativeTime(post.createdAt, now)}
      </span>
    </ListingCard>
  );
}

export function CommunityPollPanel() {
  const { vote } = useCommunity();
  return (
    <CommunityPanel title="오늘의 투표">
      <PollModule poll={POLL} vote={vote} onVoteChange={setVote} />
    </CommunityPanel>
  );
}

/* ---- 글쓰기 ---------------------------------------------------------------------------- */

const TITLE_MAX = 60;
const BODY_MAX = 2000;

function CommunityWriteDialog() {
  const { writing } = useCommunity();
  // 닫히는 동안에도 방금 쓰던 폼을 그린다
  const last = useRef<CommunityWriting | null>(null);
  if (writing) last.current = writing;
  const formId = useId();
  const editing = last.current?.editId !== undefined;
  return (
    <Modal
      open={writing !== null}
      onClose={closeWrite}
      size="lg"
      title={editing ? '글 고치기' : '글쓰기'}
      footer={
        <>
          <Button variant="surface" onClick={closeWrite}>
            취소
          </Button>
          <Button type="submit" form={formId} color="primary">
            {editing ? '고치기' : '올리기'}
          </Button>
        </>
      }
    >
      {last.current && <CommunityWriteForm key={last.current.key} id={formId} writing={last.current} />}
    </Modal>
  );
}

function CommunityWriteForm({ id, writing }: { id: string; writing: CommunityWriting }) {
  const links = useCommunityLinks();
  const { posts } = useCommunity();
  const [source] = useState(() => posts.find((post) => post.id === writing.editId));
  const [boardId, setBoardId] = useState<BoardId>(source?.boardId ?? writing.boardId);
  const [head, setHead] = useState(source?.head ?? boardOf(writing.boardId).heads[0]!);
  const [title, setTitle] = useState(source?.title ?? '');
  const [body, setBody] = useState(source?.body ?? '');
  const [tried, setTried] = useState(false);
  const errors = {
    title: tried && !title.trim() ? '제목을 적어 주세요.' : '',
    body: tried && body.trim().length < 5 ? '내용을 다섯 글자 이상 적어 주세요.' : '',
  };
  const invalid = (field: 'title' | 'body') =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-${field}-hint`, color: 'error' as const } : {};

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    const missing = !title.trim() ? 'title' : body.trim().length < 5 ? 'body' : null;
    if (missing) {
      document.getElementById(`${id}-${missing}`)?.focus();
      return;
    }
    const input = { boardId, head, title: title.trim(), body: body.trim() };
    closeWrite();
    if (source) {
      updatePost(source.id, input);
      // 게시판 목록에서 읽던 글을 다른 게시판으로 옮기면 메뉴 · 위치 줄도 따라간다
      if (boardId !== source.boardId && isBoardId(hashParam('board'))) window.location.hash = links.post(source.id, boardId, hashParam('q') ?? undefined);
      notify.success('글을 고쳤어요.');
      return;
    }
    window.location.hash = links.post(createPost(input), boardId);
    notify.success(`${boardOf(boardId).name} 게시판에 글을 올렸어요.`);
  };

  return (
    <form id={id} className="community-form" noValidate onSubmit={submit}>
      <div className="community-form-where">
        <div className="community-field">
          <Label htmlFor={`${id}-board`}>게시판</Label>
          <Select
            id={`${id}-board`}
            block
            value={boardId}
            options={BOARDS.map((board) => ({ value: board.id, label: board.name }))}
            onChange={(event) => {
              const next = event.target.value as BoardId;
              setBoardId(next);
              setHead(boardOf(next).heads[0]!);
            }}
          />
        </div>
        <RadioGroup label="말머리" name={`${id}-head`} inline value={head} onChange={(event) => setHead(event.target.value)}>
          {boardOf(boardId).heads.map((name) => (
            <Radio key={name} variant="chip" size="sm" value={name} label={name} />
          ))}
        </RadioGroup>
      </div>
      <div className="community-field">
        <Label htmlFor={`${id}-title`} required>
          제목
        </Label>
        <Input id={`${id}-title`} block maxLength={TITLE_MAX} showCount autoComplete="off" value={title} onChange={(event) => setTitle(event.target.value)} {...invalid('title')} />
        {errors.title && (
          <FieldsetHint id={`${id}-title-hint`} color="error" icon>
            {errors.title}
          </FieldsetHint>
        )}
      </div>
      <div className="community-field">
        <Label htmlFor={`${id}-body`} required>
          내용
        </Label>
        <Textarea
          id={`${id}-body`}
          block
          rows={9}
          maxLength={BODY_MAX}
          showCount
          placeholder={'이웃에게 들려주고 싶은 이야기를 적어 주세요.\n## 소제목, - 목록, **굵게**를 쓸 수 있어요.'}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          {...invalid('body')}
        />
        {errors.body && (
          <FieldsetHint id={`${id}-body-hint`} color="error" icon>
            {errors.body}
          </FieldsetHint>
        )}
      </div>
    </form>
  );
}

/** "이웃 12,870명 · 글 24개" — 게시판 머리의 한 줄 */
export const boardSummary = (boardId: BoardId, posts: CommunityPost[]) =>
  `이웃 ${formatNumber(boardOf(boardId).members)}명 · 글 ${formatNumber(posts.filter((post) => !post.notice && post.boardId === boardId).length)}개`;
