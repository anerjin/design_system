import './community-sub.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Badge, Breadcrumb, Button, Card, EmptyState, FilterBar, FilterChips, Icon, IconTile, Join, Menu, Pagination, Radio, RadioGroup, Select, type IconName, type MenuItem } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { useHashParam } from '../shared/hash';
import { useElementWidth } from '../shared/size';
import { BOARDS, DAY, HOT_LIKES, boardOf, isBoardId, queryPosts, rankPosts, scopeFrom, type CommunityPost, type CommunityScope, type CommunitySort } from './community-data';
import { communityHref, openWrite, toggleJoin, useCommunity } from './community-store';
import { CommunityCard, CommunityLines, CommunityPanel, CommunityPollPanel, CommunityRow, CommunitySite, boardSummary } from './community-shared';
import { CommunityPostView } from './community-sub-post';

/*
 * 커뮤니티 서브 (NW-L-COMMUNITY-SUB) — 게시판 하나(또는 모아 보기)의 글 목록과 글 읽기. 첫 화면은 NW-L-COMMUNITY-MAIN.
 *   왼쪽 메뉴: 모아 보기(전체 · 인기 · 저장 · 내 글) + 게시판 여섯
 *   가운데: 위치 줄 → 게시판 머리(소개 · 구독) → 말머리 · 정렬 · 목록/카드 보기 → 글 → 쪽 번호
 *           &post=가 있으면 그 자리에 글(community-sub-post) + 같은 목록의 다른 글
 *   오른쪽: 이 게시판 인기글 · 규칙 · 투표
 *   주소: &board=cook | hot | saved | mine · &post=1030 · &q=검색어
 */

const COLLECTIONS: Record<Exclude<CommunityScope, (typeof BOARDS)[number]['id']>, { name: string; icon: IconName; description: string }> = {
  all: { name: '전체글', icon: 'list', description: '모든 게시판의 글을 한 줄로 모아 봐요.' },
  hot: { name: '인기글', icon: 'flame', description: `공감을 ${HOT_LIKES}개 넘게 받은 글이 모여요.` },
  saved: { name: '저장한 글', icon: 'bookmark', description: '나중에 읽으려고 책갈피로 저장한 글이에요.' },
  mine: { name: '내가 쓴 글', icon: 'user-round', description: '내가 마당에 남긴 글이에요.' },
};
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

const scopeInfo = (scope: CommunityScope) => (isBoardId(scope) ? boardOf(scope) : COLLECTIONS[scope]);

export function CommunitySubLayout() {
  const community = useCommunity();
  const { posts, saved } = community;
  const scope = scopeFrom(useHashParam('board'));
  const postId = Number(useHashParam('post')) || null;
  const queryParam = useHashParam('q') ?? '';
  const [query, setQuery] = useState(queryParam);
  const [view, setView] = useState<View>('list');
  const [choice, setChoice] = useState<ListChoice>(() => freshChoice(scope));
  if (choice.scope !== scope) setChoice(freshChoice(scope));
  const bodyRef = useRef<HTMLDivElement>(null);
  const opened = useRef(postId);
  const info = scopeInfo(scope);
  const boardId = isBoardId(scope) ? scope : undefined;

  useEffect(() => setQuery(queryParam), [queryParam]);
  // 검색어는 주소에도 — 글을 읽고 돌아오거나 새로 고쳐도 남는다. 입력할 때마다 뒤로 가기가 쌓이지 않게 주소만 바꾼다
  const search = (value: string) => {
    setQuery(value);
    setChoice((now) => ({ ...now, page: 1 }));
    const href = communityHref.list(scope, value);
    if (postId) window.location.hash = href; // 글을 읽다 검색하면 목록으로
    else window.history.replaceState(window.history.state, '', href);
  };
  // 다른 글 · 게시판으로 옮기면 맨 위부터. 누른 것이 사라졌으면(글 지우기 · 위치 줄) 새 화면의 제목으로 포커스
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    body.scrollTop = 0;
    if (opened.current !== postId && !postId && document.activeElement === document.body) {
      body.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    }
    opened.current = postId;
  }, [scope, postId]);

  const popular = rankPosts(boardId ? posts.filter((post) => post.boardId === boardId) : posts, 30 * DAY).slice(0, 5);

  return (
    <CommunitySite
      current={scope === 'hot' ? 'hot' : scope === 'saved' ? 'saved' : 'boards'}
      boardId={boardId}
      bodyRef={bodyRef}
      search={{ value: query, onChange: search }}
    >
      <div className="community-sub">
        <div className="community-sub-grid">
          <CommunitySubNav scope={scope} posts={posts} saved={saved} />
          <div className="community-sub-main">
            <Breadcrumb
              size="sm"
              items={[
                { id: 'home', label: '홈', href: communityHref.main() },
                ...(scope === 'all' ? [] : [{ id: 'boards', label: '게시판', href: communityHref.list() }]),
                postId ? { id: 'scope', label: info.name, href: communityHref.list(scope, query) } : { id: 'scope', label: info.name },
                ...(postId ? [{ id: 'post', label: '글 보기' }] : []),
              ]}
            />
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
          <aside className="community-sub-aside" aria-label={`${info.name} 안내`}>
            {popular.length > 0 && (
              <CommunityPanel flush title={boardId ? `${info.name} 인기글` : '이번 달 인기글'}>
                <CommunityLines posts={popular} scope={scope === 'saved' || scope === 'mine' ? 'all' : scope} rankFrom={1} trailing="none" label="인기글" />
              </CommunityPanel>
            )}
            {boardId && (
              <CommunityPanel title="함께 지켜요">
                <ol className="community-sub-rules">
                  {boardOf(boardId).rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ol>
              </CommunityPanel>
            )}
            <CommunityPollPanel />
          </aside>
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
  const { posts, saved, joined } = useCommunity();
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
  const isJoined = board !== null && joined.includes(board.id);
  const count = (
    <p ref={countRef} tabIndex={-1} className="community-sub-count">
      글 <strong>{formatNumber(results.length)}</strong>개{pages > 1 && ` · ${current} / ${pages}쪽`}
    </p>
  );

  return (
    <>
      <Card variant="border" size="sm" className="community-sub-head">
        <Card.Body>
          <div className="community-sub-head-row">
            <IconTile name={info.icon} size="xl" category={board?.cat} />
            <div className="community-sub-head-text">
              <h1 tabIndex={-1}>{info.name}</h1>
              <p>{info.description}</p>
              {board && <p className="community-sub-summary">{boardSummary(board.id, posts)}</p>}
            </div>
            {board && (
              <Button
                size="sm"
                variant="outline"
                pressed={isJoined}
                leftIcon={<Icon name={isJoined ? 'bell-ring' : 'bell'} size={16} />}
                onClick={() => {
                  toggleJoin(board.id);
                  announce(isJoined ? `${board.name} 구독을 껐어요.` : `${board.name} 게시판을 구독해요. 새 글을 알려 드릴게요.`);
                }}
              >
                {isJoined ? '구독 중' : '구독하기'}
              </Button>
            )}
          </div>
        </Card.Body>
      </Card>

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

function CommunityEmpty({ scope, filtered, onReset }: { scope: CommunityScope; filtered: boolean; onReset: () => void }) {
  if (filtered) {
    return (
      <EmptyState
        variant="dashed"
        icon={<Icon name="search-x" />}
        title="맞는 글이 없어요"
        description="다른 낱말로 찾거나 말머리를 바꿔 보세요."
        actions={
          <Button size="sm" variant="surface" onClick={onReset}>
            검색과 말머리 지우기
          </Button>
        }
      />
    );
  }
  if (scope === 'saved') {
    return (
      <EmptyState
        variant="dashed"
        icon={<Icon name="bookmark" />}
        title="저장한 글이 없어요"
        description="글에서 책갈피를 누르면 여기에 모여요."
        actions={
          <Button as="a" href={communityHref.list('hot')} size="sm" variant="surface">
            인기글 보러 가기
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      variant="dashed"
      icon={<Icon name="pencil" />}
      title="아직 글이 없어요"
      description="첫 이야기를 들려주세요."
      actions={
        <Button size="sm" color="primary" onClick={() => openWrite(isBoardId(scope) ? scope : undefined)}>
          글쓰기
        </Button>
      }
    />
  );
}
