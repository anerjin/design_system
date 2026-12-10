import './community-place.css';
import { useEffect, useRef, useState } from 'react';
import { Breadcrumb, Button, Card, EmptyState, Icon, IconTile } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { useHashParam } from '../shared/hash';
import { DAY, boardOf, isBoardId, rankPosts, scopeFrom, scopeInfo, type CommunityScope } from './community-data';
import { openWrite, toggleJoin, useCommunity, useCommunityLinks, type CommunityLinks } from './community-store';
import { CommunityLines, CommunityPanel, CommunityPollPanel, boardSummary } from './community-shared';

/*
 * 커뮤니티의 목록 화면 공용 — 서브(NW-L-COMMUNITY-SUB)와 게시판(NW-L-COMMUNITY-BOARD).
 *   useCommunityPlace   주소(&board · &post · &q)를 따라가고, 옮기면 맨 위로 · 제목으로 포커스
 *   CommunityPath       위치 줄(홈 › 게시판 › 요리 › 글 보기)
 *   CommunityHead       게시판 머리(아이콘 · 이름 · 소개 · 구독)
 *   CommunityAside      옆 칸(인기글 · 규칙 · 투표)
 *   CommunityEmpty      글이 없을 때
 */

export function useCommunityPlace(links: CommunityLinks) {
  const scope = scopeFrom(useHashParam('board'));
  const postId = Number(useHashParam('post')) || null;
  const queryParam = useHashParam('q') ?? '';
  const [query, setQuery] = useState(queryParam);
  const bodyRef = useRef<HTMLDivElement>(null);
  const opened = useRef(postId);

  useEffect(() => setQuery(queryParam), [queryParam]);
  /**
   * 검색어는 주소에도 — 글을 읽고 돌아오거나 새로 고쳐도 남는다. 입력할 때마다 뒤로 가기가 쌓이지 않게 주소만 바꾼다.
   * 글을 읽다 검색하면 목록으로 간다 — 글 아래에 결과가 보이면 keepPost로 머문다.
   */
  const search = (value: string, keepPost = false) => {
    setQuery(value);
    if (postId && !keepPost) window.location.hash = links.list(scope, value);
    else window.history.replaceState(window.history.state, '', postId ? links.post(postId, scope, value) : links.list(scope, value));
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

  return { scope, postId, query, search, bodyRef };
}

export function CommunityPath({ scope, postId, query }: { scope: CommunityScope; postId: number | null; query: string }) {
  const links = useCommunityLinks();
  const { name } = scopeInfo(scope);
  return (
    <Breadcrumb
      size="sm"
      items={[
        { id: 'home', label: '홈', href: links.main() },
        ...(scope === 'all' ? [] : [{ id: 'boards', label: '게시판', href: links.list() }]),
        postId ? { id: 'scope', label: name, href: links.list(scope, query) } : { id: 'scope', label: name },
        ...(postId ? [{ id: 'post', label: '글 보기' }] : []),
      ]}
    />
  );
}

export function CommunityHead({ scope }: { scope: CommunityScope }) {
  const { posts, joined } = useCommunity();
  const [message, announce] = useAnnouncer();
  const info = scopeInfo(scope);
  const board = isBoardId(scope) ? boardOf(scope) : null;
  const isJoined = board !== null && joined.includes(board.id);
  return (
    <Card variant="border" size="sm">
      <Card.Body>
        <div className="community-place-head">
          <IconTile name={info.icon} size="xl" category={board?.cat} />
          <div className="community-place-text">
            <h1 tabIndex={-1}>{info.name}</h1>
            <p>{info.description}</p>
            {board && <p className="community-place-summary">{boardSummary(board.id, posts)}</p>}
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
          <LiveRegion message={message} />
        </div>
      </Card.Body>
    </Card>
  );
}

export function CommunityAside({ scope, className }: { scope: CommunityScope; className?: string }) {
  const { posts } = useCommunity();
  const { name } = scopeInfo(scope);
  const board = isBoardId(scope) ? boardOf(scope) : null;
  const popular = rankPosts(board ? posts.filter((post) => post.boardId === board.id) : posts, 30 * DAY).slice(0, 5);
  return (
    <aside className={['community-place-aside', className].filter(Boolean).join(' ')} aria-label={`${name} 안내`}>
      {popular.length > 0 && (
        <CommunityPanel flush title={board ? `${name} 인기글` : '이번 달 인기글'}>
          <CommunityLines posts={popular} scope={scope === 'saved' || scope === 'mine' ? 'all' : scope} rankFrom={1} trailing="none" label="인기글" />
        </CommunityPanel>
      )}
      {board && (
        <CommunityPanel title="함께 지켜요">
          <ol className="community-place-rules">
            {board.rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </CommunityPanel>
      )}
      <CommunityPollPanel />
    </aside>
  );
}

export function CommunityEmpty({ scope, filtered, onReset }: { scope: CommunityScope; filtered: boolean; onReset: () => void }) {
  const links = useCommunityLinks();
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
          <Button as="a" href={links.list('hot')} size="sm" variant="surface">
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
