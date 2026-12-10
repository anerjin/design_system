import './community-sub.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Badge, Button, Card, FilterBar, FilterChips, Icon, Join, Menu, Pagination, Radio, RadioGroup, Select, type MenuItem } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { useElementWidth } from '../shared/size';
import { BOARDS, DAY, boardOf, isBoardId, queryPosts, scopeInfo, type CommunityPost, type CommunityScope, type CommunitySort } from './community-data';
import { communityHref, useCommunity } from './community-store';
import { CommunityCard, CommunityRow, CommunitySite } from './community-shared';
import { CommunityAside, CommunityEmpty, CommunityHead, CommunityPath, useCommunityPlace } from './community-place';
import { CommunityPostView } from './community-post';

/*
 * 커뮤니티 서브 (NW-L-COMMUNITY-SUB) — 게시판 하나(또는 모아 보기)의 글 목록과 글 읽기. 첫 화면은 NW-L-COMMUNITY-MAIN, 표로 보는 목록은 NW-L-COMMUNITY-BOARD.
 *   왼쪽 메뉴: 모아 보기(전체 · 인기 · 저장 · 내 글) + 게시판 여섯
 *   가운데: 위치 줄 → 게시판 머리(소개 · 구독) → 말머리 · 정렬 · 목록/카드 보기 → 글 → 쪽 번호
 *           &post=가 있으면 그 자리에 글(community-post) + 같은 목록의 다른 글
 *   오른쪽: 이 게시판 인기글 · 규칙 · 투표
 *   주소: &board=cook | hot | saved | mine · &post=1030 · &q=검색어
 */

const COLLECTION_IDS = ['all', 'hot', 'saved', 'mine'] as const;

const SORTS: { value: CommunitySort; label: string }[] = [
  { value: 'latest', label: '최신순' },
  { value: 'likes', label: '공감순' },
  { value: 'comments', label: '댓글순' },
];
const PER_PAGE = { list: 10, card: 12 };
type View = keyof typeof PER_PAGE;

/** 목록에서 고른 것 — 글을 읽고 돌아와도 남고, 다른 게시판으로 가면 처음부터 */
interface ListChoice {
  scope: CommunityScope;
  /** 말머리 — ''면 전체 */
  head: string;
  sort: CommunitySort;
  page: number;
}

const freshChoice = (scope: CommunityScope): ListChoice => ({ scope, head: '', sort: 'latest', page: 1 });

export function CommunitySubLayout() {
  const { posts, saved } = useCommunity();
  const { scope, postId, query, search: searchFor, bodyRef } = useCommunityPlace(communityHref);
  const [view, setView] = useState<View>('list');
  const [choice, setChoice] = useState<ListChoice>(() => freshChoice(scope));
  if (choice.scope !== scope) setChoice(freshChoice(scope));
  const search = (value: string) => {
    searchFor(value);
    setChoice((now) => ({ ...now, page: 1 }));
  };

  return (
    <CommunitySite
      current={scope === 'hot' ? 'hot' : scope === 'saved' ? 'saved' : 'boards'}
      boardId={isBoardId(scope) ? scope : undefined}
      bodyRef={bodyRef}
      search={{ value: query, onChange: search }}
    >
      <div className="community-sub">
        <div className="community-sub-grid">
          <CommunitySubNav scope={scope} posts={posts} saved={saved} />
          <div className="community-sub-main">
            <CommunityPath scope={scope} postId={postId} query={query} />
            {postId ? (
              <CommunityPostView key={postId} id={postId} scope={scope} />
            ) : (
              <CommunityList
                choice={choice}
                onChoiceChange={(next) => setChoice((now) => ({ ...now, page: 1, ...next }))}
                query={query}
                onQueryChange={search}
                view={view}
                onViewChange={setView}
              />
            )}
          </div>
          <CommunityAside scope={scope} className="community-sub-aside" />
        </div>
      </div>
    </CommunitySite>
  );
}

/* ---- 왼쪽 메뉴 --------------------------------------------------------------------------- */

/** 넓으면 세로 메뉴, 좁으면 같은 항목을 가로로 미는 한 줄 */
function CommunitySubNav({ scope, posts, saved }: { scope: CommunityScope; posts: CommunityPost[]; saved: number[] }) {
  const ref = useRef<HTMLElement>(null);
  // 세로 메뉴 칸은 200px 남짓 — 그보다 넓으면 한 줄 배치로 바뀐 것
  const row = useElementWidth(ref, 200) > 260;
  const now = Date.now();
  const entry = (id: CommunityScope, count: number): MenuItem => {
    const { name, icon } = scopeInfo(id);
    return {
      id,
      label: name,
      icon: <Icon name={icon} size={16} />,
      href: communityHref.list(id),
      active: scope === id,
      trailing: count > 0 && !row ? <Badge count={count} size="sm" /> : undefined,
    };
  };
  const collections = COLLECTION_IDS.map((id) => entry(id, id === 'saved' ? saved.length : 0));
  // 게시판 옆 숫자는 하루 안에 올라온 글
  const boards = BOARDS.map((board) => entry(board.id, posts.filter((post) => post.boardId === board.id && !post.notice && now - post.createdAt < DAY).length));

  // 한 줄일 때 지금 항목이 보이게
  useEffect(() => {
    const list = ref.current;
    const current = list?.querySelector<HTMLElement>('[aria-current]');
    if (!row || !list || !current) return;
    const item = current.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    list.scrollLeft += item.left + item.width / 2 - (box.left + box.width / 2);
  }, [row, scope]);

  return (
    <nav ref={ref} className="community-sub-nav" aria-label="게시판">
      <Menu
        variant="plain"
        size="sm"
        direction={row ? 'horizontal' : 'vertical'}
        items={
          row
            ? [...collections, ...boards]
            : [{ id: 't-collections', type: 'title', label: '모아 보기' }, ...collections, { id: 't-boards', type: 'title', label: '게시판' }, ...boards]
        }
      />
    </nav>
  );
}

/* ---- 목록 -------------------------------------------------------------------------------- */

interface CommunityListProps {
  choice: ListChoice;
  /** 쪽을 주지 않으면 첫 쪽으로 */
  onChoiceChange: (next: Partial<ListChoice>) => void;
  query: string;
  onQueryChange: (query: string) => void;
  view: View;
  onViewChange: (view: View) => void;
}

function CommunityList({ choice, onChoiceChange, query, onQueryChange, view, onViewChange }: CommunityListProps) {
  const uid = useId();
  const { posts, saved } = useCommunity();
  const { scope, head, sort, page } = choice;
  const [message, announce] = useAnnouncer();
  const countRef = useRef<HTMLParagraphElement>(null);
  const board = isBoardId(scope) ? boardOf(scope) : null;
  const info = scopeInfo(scope);
  const words = query.trim();

  const results = queryPosts(posts, { scope, head, query, sort, saved });
  const perPage = PER_PAGE[view];
  const pages = Math.max(1, Math.ceil(results.length / perPage));
  const current = Math.min(page, pages);
  const shown = results.slice((current - 1) * perPage, current * perPage);
  const notice = !words && !head && current === 1 && (scope === 'all' || board) ? posts.find((post) => post.notice) : undefined;

  useEffect(() => {
    if (words) announce(`검색 결과 ${results.length}개`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  const turn = (next: number) => {
    onChoiceChange({ page: next });
    countRef.current?.focus({ preventScroll: true });
    countRef.current?.scrollIntoView({ block: 'nearest' });
  };
  const reset = () => {
    onQueryChange('');
    onChoiceChange({ head: '' });
    countRef.current?.focus();
  };
  const count = (
    <p ref={countRef} tabIndex={-1} className="community-sub-count">
      글 <strong>{formatNumber(results.length)}</strong>개{pages > 1 && ` · ${current} / ${pages}쪽`}
    </p>
  );

  return (
    <>
      <CommunityHead scope={scope} />

      <FilterBar
        aria-label="글 거르기"
        search={
          board ? (
            <RadioGroup className="community-sub-heads" name={`${uid}-head`} aria-label="말머리" inline value={head} onChange={(event) => onChoiceChange({ head: event.target.value })}>
              {['', ...board.heads].map((name) => (
                <Radio key={name} variant="chip" size="sm" value={name} label={name || '전체'} />
              ))}
            </RadioGroup>
          ) : (
            count // 모아 보기에는 말머리가 없어 그 자리에 글 수
          )
        }
        actions={
          <Join segmented role="group" aria-label="보기">
            <Button size="sm" shape="square" aria-label="목록으로 보기" aria-pressed={view === 'list'} onClick={() => onViewChange('list')}>
              <Icon name="list" size={16} />
            </Button>
            <Button size="sm" shape="square" aria-label="카드로 보기" aria-pressed={view === 'card'} onClick={() => onViewChange('card')}>
              <Icon name="layout-grid" size={16} />
            </Button>
          </Join>
        }
        chips={words ? <FilterChips items={[{ key: 'q', label: `‘${words}’`, onRemove: () => onQueryChange('') }]} focusFallback={() => countRef.current} /> : undefined}
      >
        <Select size="sm" aria-label="정렬" value={sort} options={SORTS} onChange={(event) => onChoiceChange({ sort: event.target.value as CommunitySort })} />
      </FilterBar>

      <section className="community-sub-list" aria-labelledby={`${uid}-list`}>
        <h2 id={`${uid}-list`} className="nw-sr-only">
          {info.name} 글 목록
        </h2>
        {board && count}
        {shown.length === 0 ? (
          <CommunityEmpty scope={scope} filtered={!!words || !!head} onReset={reset} />
        ) : view === 'list' ? (
          <Card variant="border" size="sm" className="community-sub-rows">
            <ul key={`${head}-${sort}-${current}`}>
              {[...(notice ? [notice] : []), ...shown].map((post, index) => (
                <li key={post.id} data-notice={post.notice || undefined} style={{ '--i': index } as CSSProperties}>
                  <CommunityRow post={post} scope={scope} query={words} showBoard={!board && !post.notice} />
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <ul key={`${head}-${sort}-${current}`} className="community-sub-cards">
            {shown.map((post, index) => (
              <li key={post.id} style={{ '--i': index } as CSSProperties}>
                <CommunityCard post={post} scope={scope} query={words} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && <Pagination align="center" size="sm" currentPage={current} totalPages={pages} onPageChange={turn} aria-label="글 목록 쪽" />}
      </section>
      <LiveRegion message={message} />
    </>
  );
}
