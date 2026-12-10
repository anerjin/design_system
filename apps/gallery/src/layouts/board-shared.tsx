/**
 * 게시판 공용 부품(NW-L-BOARD-LIST · VIEW · WRITE) — owner: 54
 *
 *   <BoardFrame>             페이지 틀: 게시판 이름 머리(목록으로) + 오른쪽 동작(기본 글쓰기) + 본문
 *   <BoardCategoryTabs>      분류 탭(core Tabs, 글 수) — 전체 + 분류들
 *   <BoardCategoryBadge>     분류 이름 알약 / 고정 글은 '공지'
 *   <BoardTitleMarks>        제목 뒤 [댓글 수] · N(새 글) · 첨부 · 그림 · 자물쇠
 *   <BoardPostMeta>          글쓴이 · 날짜 · 조회 · 추천(· 댓글)
 *   <BoardPostTable>         글 목록 표(넓으면 core Table, 좁으면 두 줄 카드 core List) — 보기 아래 목록도 이것
 *   <BoardBody>              본문(간단한 마크다운) — 보기와 글쓰기 미리보기가 같은 것을 쓴다
 */
import './board-shared.css';
import { Fragment, useRef, type ReactNode } from 'react';
import { Badge, Button, Checkbox, HighlightText, Icon, Link, List, Table, Tabs, type TableColumn } from '@neowave/core';
import { useNow } from '../shared/time';
import { useElementWidth } from '../shared/size';
import { formatNumber } from '../shared/format';
import {
  BOARD_ALL,
  BOARD_TITLE,
  boardDate,
  boardDateTime,
  boardHref,
  canRead,
  categoryName,
  commentCounts,
  hasImage,
  isNew,
  postCounts,
  useBoard,
  type BoardAttachment,
  type BoardPost,
  type BoardSearchField,
} from './board-data';

/* ---- 틀 ------------------------------------------------------------------------------- */

export interface BoardFrameProps {
  /** 머리 오른쪽 — 기본은 글쓰기 버튼 */
  actions?: ReactNode;
  /** 머리 아래 한 줄 설명 */
  description?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** 세 페이지가 같은 머리를 쓴다. 게시판 이름은 목록으로 가는 링크 */
export function BoardFrame({ actions, description = '디자인 시스템을 쓰는 사람들이 묻고 나누는 곳', className, children }: BoardFrameProps) {
  return (
    <div className={['board', className].filter(Boolean).join(' ')}>
      <header className="board-head">
        <div className="board-head-text">
          <a className="board-name" href={boardHref.list()}>
            <Icon name="messages-square" size={20} aria-hidden="true" />
            {BOARD_TITLE}
          </a>
          {description && <p className="board-head-description">{description}</p>}
        </div>
        <div className="board-head-actions">
          {actions === undefined ? (
            <Button as="a" href={boardHref.write()} size="sm" color="primary" leftIcon={<Icon name="pencil" size={16} />}>
              글쓰기
            </Button>
          ) : (
            actions
          )}
        </div>
      </header>
      <div className="board-main">{children}</div>
    </div>
  );
}

/* ---- 분류 ------------------------------------------------------------------------------ */

export interface BoardCategoryTabsProps {
  value: string;
  onChange: (categoryId: string) => void;
  /** 탭 옆에 글 수 */
  showCounts?: boolean;
  className?: string;
}

export function BoardCategoryTabs({ value, onChange, showCounts = true, className }: BoardCategoryTabsProps) {
  const board = useBoard();
  const counts = postCounts(board);
  const items = [{ id: BOARD_ALL, name: '전체' }, ...board.categories].map((category) => ({
    key: category.id,
    label: category.name,
    count: showCounts ? counts[category.id] ?? 0 : undefined,
  }));
  return (
    <Tabs
      className={className}
      variant="border"
      items={items}
      activeKey={value}
      onChange={onChange}
      panels={false}
      listLabel="분류"
      countLabel={(count) => `글 ${count}개`}
    />
  );
}

export interface BoardCategoryBadgeProps {
  categoryId: string;
  /** 고정 글 — '공지' 진한 알약 */
  pinned?: boolean;
  className?: string;
}

export function BoardCategoryBadge({ categoryId, pinned, className }: BoardCategoryBadgeProps) {
  const board = useBoard();
  return pinned ? (
    <Badge size="sm" variant="solid" className={className}>
      공지
    </Badge>
  ) : (
    <Badge size="sm" variant="soft" className={className}>
      {categoryName(categoryId, board)}
    </Badge>
  );
}

/* ---- 제목 표시·메타 --------------------------------------------------------------------- */

export interface BoardTitleMarksProps {
  /** 게시판 글, 또는 첨부 · 비밀글이 없는 글(커뮤니티) */
  post: Pick<BoardPost, 'createdAt' | 'body'> & Partial<Pick<BoardPost, 'attachments' | 'secret'>>;
  /** 댓글 수 — 0이면 숨김 */
  comments?: number;
  /**
   * 새 글 표시 N — 오늘 글만 모은 순위처럼 모두 새 글이면 끈다
   * @default true
   */
  showNew?: boolean;
  now?: number;
}

/** 제목 뒤 표시. 읽는 이름이 붙고 아이콘은 숨긴다 */
export function BoardTitleMarks({ post, comments = 0, showNew = true, now }: BoardTitleMarksProps) {
  return (
    <span className="board-marks">
      {comments > 0 && (
        <span className="board-mark-comments">
          <span aria-hidden="true">[{comments}]</span>
          <span className="nw-sr-only">댓글 {comments}개</span>
        </span>
      )}
      {showNew && isNew(post, now) && (
        <span className="board-mark-new" title="새 글">
          <span aria-hidden="true">N</span>
          <span className="nw-sr-only">새 글</span>
        </span>
      )}
      {post.attachments?.some((file) => !file.type.startsWith('image/')) && <Mark icon="paperclip" label="첨부 파일" />}
      {hasImage(post) && <Mark icon="image" label="그림" />}
      {post.secret && <Mark icon="lock" label="비밀글" />}
    </span>
  );
}

function Mark({ icon, label }: { icon: 'paperclip' | 'image' | 'lock'; label: string }) {
  return (
    <span className="board-mark" title={label}>
      <Icon name={icon} size={14} aria-hidden="true" />
      <span className="nw-sr-only">{label}</span>
    </span>
  );
}

export interface BoardPostMetaProps {
  post: BoardPost;
  /** short = 목록 날짜(오늘이면 시각), full = "2026.12.03 14:05" */
  date?: 'short' | 'full';
  /** 주면 댓글 수도 */
  comments?: number;
  /** 글쓴이를 뺀다(표에서 따로 보일 때) */
  hideAuthor?: boolean;
  /** @default '추천' */
  recommendLabel?: string;
  now?: number;
  className?: string;
}

/** 글쓴이 · 날짜 · 조회 · 추천 — 작은 회색 한 줄 */
export function BoardPostMeta({ post, date = 'short', comments, hideAuthor, recommendLabel = '추천', now, className }: BoardPostMetaProps) {
  return (
    <span className={['board-meta', className].filter(Boolean).join(' ')}>
      {!hideAuthor && <span className="board-meta-author">{post.authorName}</span>}
      <time dateTime={new Date(post.createdAt).toISOString()}>
        {date === 'full' ? boardDateTime(post.createdAt) : boardDate(post.createdAt, now)}
      </time>
      <span>조회 {formatNumber(post.views)}</span>
      <span>
        {recommendLabel} {formatNumber(post.recommends)}
      </span>
      {comments !== undefined && <span>댓글 {formatNumber(comments)}</span>}
    </span>
  );
}

/* ---- 목록 표 ---------------------------------------------------------------------------- */

export interface BoardPostTableProps {
  /** 일반 글(번호 순서는 부르는 쪽이 정한다) */
  posts: BoardPost[];
  /** 맨 위 고정 글(공지) */
  pinned?: BoardPost[];
  /** 검색어 — 제목·글쓴이에 표시 */
  query?: string;
  /** 검색한 칸 — 글쓴이 검색이면 글쓴이만, 아니면 제목만 표시 */
  field?: BoardSearchField;
  /** 보기 링크에 실을 분류(이전 글·다음 글 범위) */
  category?: string;
  /** 보고 있는 글 — 그 줄을 표시한다(보기 아래 목록) */
  currentId?: number;
  /** 표 제목(스크린리더) */
  caption?: string;
  /** 글 주소 — 기본은 게시판 보기(NW-L-BOARD-VIEW) */
  hrefOf?: (post: BoardPost) => string;
  /** 댓글 수 — 기본은 게시판 저장소의 댓글 */
  commentsOf?: (post: BoardPost) => number;
  /** 제목 앞(말머리 · 게시판 이름) */
  leading?: (post: BoardPost) => ReactNode;
  /** 추천 칸의 이름 @default '추천' */
  recommendLabel?: string;
  /** 카드 안에 놓을 때 — 좁은 화면의 두 줄 목록에서 테두리를 뺀다 */
  plain?: boolean;
  className?: string;
}

type Row = BoardPost & { isPinned: boolean };

/** 좁을 때(이 폭 미만) 두 줄 카드 */
const NARROW = 640;

export function BoardPostTable({
  posts,
  pinned = [],
  query = '',
  field = 'titleBody',
  category,
  currentId,
  caption = '글 목록',
  hrefOf = (post) => boardHref.view(post.id, category),
  commentsOf,
  leading,
  recommendLabel = '추천',
  plain = false,
  className,
}: BoardPostTableProps) {
  const board = useBoard();
  const now = useNow(60_000);
  const root = useRef<HTMLDivElement>(null);
  const narrow = useElementWidth(root, 1200) < NARROW;
  const countOf = commentsOf ?? ((post: BoardPost) => commentCounts(board).get(post.id) ?? 0);
  const rows: Row[] = [...pinned.map((post) => ({ ...post, isPinned: true })), ...posts.map((post) => ({ ...post, isPinned: false }))];
  const titleQuery = field === 'author' ? '' : query;
  const authorQuery = field === 'author' ? query : '';

  const title = (row: Row) => {
    const current = row.id === currentId;
    const locked = !canRead(row);
    const text = <HighlightText text={row.title} query={titleQuery.trim().split(/\s+/).filter(Boolean)} />;
    return (
      <span className="board-title">
        {leading?.(row)}
        <a
          className="board-title-link"
          href={hrefOf(row)}
          aria-current={current ? 'page' : undefined}
          data-pinned={row.isPinned || undefined}
          data-locked={locked || undefined}
        >
          {row.isPinned ? <strong>{text}</strong> : text}
        </a>
        <BoardTitleMarks post={row} comments={countOf(row)} now={now} />
      </span>
    );
  };
  const number = (row: Row) =>
    row.id === currentId ? (
      <span className="board-current" title="지금 보는 글">
        <Icon name="chevron-right" size={16} aria-hidden="true" />
        <span className="nw-sr-only">지금 보는 글</span>
      </span>
    ) : row.isPinned ? (
      <BoardCategoryBadge categoryId={row.categoryId} pinned />
    ) : (
      row.id
    );
  const author = (row: Row) => <HighlightText text={row.authorName} query={authorQuery.trim() ? [authorQuery.trim()] : []} />;

  if (narrow)
    return (
      <div ref={root} className={['board-table', className].filter(Boolean).join(' ')}>
        <List
          aria-label={caption}
          variant={plain ? 'plain' : 'card'}
          className="board-cards"
          items={rows.map((row) => ({
            id: String(row.id) + (row.isPinned ? '-pin' : ''),
            content: (
              <span className="board-card-title" data-current={row.id === currentId || undefined}>
                {(row.isPinned || row.id === currentId) && number(row)}
                {title(row)}
              </span>
            ),
            wrapped: (
              <span className="board-card-meta">
                <span className="board-meta-author">{author(row)}</span>
                <BoardPostMeta post={row} hideAuthor recommendLabel={recommendLabel} now={now} />
              </span>
            ),
          }))}
        />
      </div>
    );

  const columns: TableColumn<Row>[] = [
    { key: 'id', label: '번호', width: 76, align: 'center', render: (_, row) => number(row) },
    { key: 'title', label: '제목', render: (_, row) => title(row) },
    { key: 'author', label: '글쓴이', width: 112, render: (_, row) => author(row) },
    { key: 'createdAt', label: '작성일', width: 92, align: 'center', render: (_, row) => <time dateTime={new Date(row.createdAt).toISOString()}>{boardDate(row.createdAt, now)}</time> },
    { key: 'views', label: '조회', width: 72, align: 'right', render: (_, row) => formatNumber(row.views) },
    { key: 'recommends', label: recommendLabel, width: 72, align: 'right', render: (_, row) => formatNumber(row.recommends) },
  ];
  return (
    <div ref={root} className={['board-table', className].filter(Boolean).join(' ')}>
      <Table
        aria-label={caption}
        size="sm"
        columns={columns}
        data={rows}
        rowKey={(row) => (row.isPinned ? `pin-${row.id}` : row.id)}
        rowClassName={(row) => [row.isPinned && 'board-row-pinned', row.id === currentId && 'board-row-current'].filter(Boolean).join(' ')}
      />
    </div>
  );
}

/* ---- 본문 ------------------------------------------------------------------------------- */

type Block =
  | { type: 'h'; depth: number; text: string }
  | { type: 'p'; lines: string[] }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'tasks'; items: { text: string; done: boolean; line: number }[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'code'; code: string }
  | { type: 'image'; alt: string; src: string };

const BLOCK_START = /^(#{1,3} |[-*] |\d+\. |> |```|!\[[^\]]*\]\([^)]*\)\s*$)/;

const TASK = /^[-*] \[([ xX])\] /;

/** ## 제목, - 목록, - [ ] 체크리스트, 1. 목록, > 인용, ``` 코드, ![그림](주소) 한 줄 — 나머지는 문단(줄바꿈 유지) */
export function parseBoardBody(text: string): Block[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push({ type: 'code', code: code.join('\n') });
      continue;
    }
    const heading = /^(#{1,3}) (.*)$/.exec(line);
    if (heading) {
      blocks.push({ type: 'h', depth: heading[1].length, text: heading[2] });
      i++;
      continue;
    }
    const image = /^!\[([^\]]*)\]\(([^)]*)\)\s*$/.exec(line);
    if (image) {
      blocks.push({ type: 'image', alt: image[1], src: image[2] });
      i++;
      continue;
    }
    const list = (pattern: RegExp, type: 'ul' | 'ol') => {
      const items: string[] = [];
      while (i < lines.length && pattern.test(lines[i])) items.push(lines[i++].replace(pattern, ''));
      blocks.push({ type, items });
    };
    if (TASK.test(line)) {
      const items: { text: string; done: boolean; line: number }[] = [];
      for (let task = TASK.exec(lines[i]); i < lines.length && task; task = TASK.exec(lines[++i] ?? '')) {
        items.push({ text: lines[i].replace(TASK, ''), done: task[1] !== ' ', line: i });
      }
      blocks.push({ type: 'tasks', items });
      continue;
    }
    if (/^[-*] /.test(line)) {
      list(/^[-*] (?!\[[ xX]\] )/, 'ul');
      continue;
    }
    if (/^\d+\. /.test(line)) {
      list(/^\d+\. /, 'ol');
      continue;
    }
    if (line.startsWith('> ') || line === '>') {
      const quote: string[] = [];
      while (i < lines.length && (lines[i].startsWith('> ') || lines[i] === '>')) quote.push(lines[i++].replace(/^> ?/, ''));
      blocks.push({ type: 'quote', lines: quote });
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i])) paragraph.push(lines[i++]);
    blocks.push({ type: 'p', lines: paragraph });
  }
  return blocks;
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
/** 링크는 http(s)·mailto·#(갤러리 안)만 — 나머지는 글자로 */
const SAFE_LINK = /^(https?:\/\/|mailto:|#)/i;

function inline(text: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(<Fragment key={`${key}-${index++}`}>{text.slice(last, start)}</Fragment>);
    const k = `${key}-${index++}`;
    if (match[1]) nodes.push(<code key={k}>{match[1].slice(1, -1)}</code>);
    else if (match[2]) nodes.push(<strong key={k}>{match[2].slice(2, -2)}</strong>);
    else if (SAFE_LINK.test(match[4])) {
      const external = /^https?:/i.test(match[4]);
      nodes.push(
        <Link key={k} href={match[4]} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
          {match[3]}
        </Link>,
      );
    } else nodes.push(<Fragment key={k}>{match[3]}</Fragment>);
    last = start + match[0].length;
  }
  if (last < text.length) nodes.push(<Fragment key={`${key}-end`}>{text.slice(last)}</Fragment>);
  return nodes;
}

export interface BoardBodyProps {
  /** 본문 마크다운 */
  text: string;
  /** ![설명](attachment:<id>)이 가리키는 파일 */
  attachments?: BoardAttachment[];
  /**
   * ## 제목의 단계(### 는 하나 아래)
   * @default 3
   */
  headingLevel?: 2 | 3 | 4;
  /** 체크리스트 항목을 눌렀을 때(원문 줄 번호, 새 상태) — 없으면 체크는 보기 전용 */
  onToggleTask?: (line: number, done: boolean) => void;
  className?: string;
}

/** 본문 — dangerouslySetInnerHTML 없이 요소로 만든다. 그림은 첨부 파일만(주소가 없으면 자리 표시) */
export function BoardBody({ text, attachments = [], headingLevel = 3, onToggleTask, className }: BoardBodyProps) {
  const blocks = parseBoardBody(text);
  return (
    <div className={['board-body', className].filter(Boolean).join(' ')}>
      {blocks.map((block, index) => {
        const key = `b${index}`;
        switch (block.type) {
          case 'h': {
            const level = Math.min(6, headingLevel + Math.max(0, block.depth - 2));
            const Heading = `h${level}` as 'h3';
            return <Heading key={key}>{inline(block.text, key)}</Heading>;
          }
          case 'ul':
          case 'ol': {
            const ListTag = block.type;
            return (
              <ListTag key={key}>
                {block.items.map((item, n) => (
                  <li key={n}>{inline(item, `${key}-${n}`)}</li>
                ))}
              </ListTag>
            );
          }
          case 'tasks':
            return (
              <ul key={key} className="board-body-tasks">
                {block.items.map((item) => (
                  <li key={item.line} data-done={item.done || undefined}>
                    <Checkbox
                      size="sm"
                      checked={item.done}
                      disabled={!onToggleTask}
                      onChange={() => onToggleTask?.(item.line, !item.done)}
                      strike
                      label={inline(item.text, `${key}-${item.line}`)}
                    />
                  </li>
                ))}
              </ul>
            );
          case 'quote':
            return (
              <blockquote key={key}>
                {block.lines.map((line, n) => (
                  <Fragment key={n}>
                    {n > 0 && <br />}
                    {inline(line, `${key}-${n}`)}
                  </Fragment>
                ))}
              </blockquote>
            );
          case 'code':
            return (
              <pre key={key}>
                <code>{block.code}</code>
              </pre>
            );
          case 'image': {
            const id = block.src.startsWith('attachment:') ? block.src.slice('attachment:'.length) : null;
            const file = id ? attachments.find((attachment) => attachment.id === id) : undefined;
            return (
              <figure key={key} className="board-body-figure">
                {file?.url ? (
                  <img src={file.url} alt={block.alt} />
                ) : (
                  <div className="board-body-placeholder" role="img" aria-label={block.alt || '그림'}>
                    <Icon name="image" size={28} aria-hidden="true" />
                  </div>
                )}
                {block.alt && <figcaption>{block.alt}</figcaption>}
              </figure>
            );
          }
          default:
            return (
              <p key={key}>
                {block.lines.map((line, n) => (
                  <Fragment key={n}>
                    {n > 0 && <br />}
                    {inline(line, `${key}-${n}`)}
                  </Fragment>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
