import './community-board.css';
import { useId, useMemo, useState } from 'react';
import { Badge, Card, Select, Tabs } from '@neowave/core';
import { BOARD_LIST_VIEW, BoardPostList, type BoardListView } from './board-post-list';
import { BOARDS, asBoardPost, boardOf, commentsIn, isBoardId, queryPosts, scopeInfo, type CommunityScope } from './community-data';
import { communityBoardHref, useCommunity } from './community-store';
import { CommunityBoardBadge, CommunitySite, CommunitySolved } from './community-shared';
import { CommunityAside, CommunityEmpty, CommunityHead, CommunityPath, useCommunityPlace } from './community-place';
import { CommunityPostView } from './community-post';

/*
 * 커뮤니티 게시판 (NW-L-COMMUNITY-BOARD) — 커뮤니티 틀에 글 목록(NW-L-BOARD-LIST)의 표를 붙인 화면.
 *   위치 줄 → 게시판 머리 → 목록 카드(board-post-list: 글 수 · 말머리 · 정렬 · 검색 → 게시판 탭 → 고정 공지 + 번호 표 → 쪽) | 인기글 · 규칙 · 투표
 *   &post=가 있으면 머리 자리에 글(community-post)이 오고, 그 아래에 같은 목록이 지금 글을 표시한 채 이어진다.
 *   주소: &board=cook | hot | saved | mine · &post=1030 · &q=검색어. 글 · 공감 · 댓글은 메인 · 서브와 같은 저장소.
 */

/** 게시판 탭 — 모아 보기는 짧은 이름으로 한 줄에 다 보이게 */
const TABS: { key: CommunityScope; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'hot', label: '인기' },
  ...BOARDS.map((board) => ({ key: board.id, label: board.name })),
  { key: 'saved', label: '저장' },
  { key: 'mine', label: '내 글' },
];

export function CommunityBoardLayout() {
  const uid = useId();
  const { posts, saved } = useCommunity();
  const { scope, postId, query, search, bodyRef } = useCommunityPlace(communityBoardHref);
  const [choice, setChoice] = useState<Omit<BoardListView, 'query'>>(BOARD_LIST_VIEW);
  // 말머리는 게시판마다 다르다 — 다른 탭으로 가면 말머리와 쪽만 처음부터, 정렬 · 쪽당 글 수 · 검색어는 그대로
  const [filter, setFilter] = useState({ scope, head: '' });
  if (filter.scope !== scope) {
    setFilter({ scope, head: '' });
    setChoice({ ...choice, page: 1 });
  }
  const { head } = filter;
  const board = isBoardId(scope) ? boardOf(scope) : null;
  const { name } = scopeInfo(scope);
  const byId = useMemo(() => new Map(posts.map((post) => [post.id, post])), [posts]);

  const pickHead = (next: string) => {
    setFilter({ scope, head: next });
    setChoice((now) => ({ ...now, page: 1 }));
  };

  return (
    <CommunitySite
      links={communityBoardHref}
      current={scope === 'hot' ? 'hot' : scope === 'saved' ? 'saved' : 'boards'}
      boardId={board?.id}
      bodyRef={bodyRef}
      search={{
        value: query,
        onChange: (value) => {
          search(value);
          setChoice((now) => ({ ...now, field: 'titleBody', page: 1 }));
        },
      }}
    >
      <div className="community-board">
        <div className="community-board-grid">
          <div className="community-board-main">
            <CommunityPath scope={scope} postId={postId} query={query} />
            {postId ? <CommunityPostView key={postId} id={postId} scope={scope} showRelated={false} /> : <CommunityHead scope={scope} />}
            <Card variant="border" size="sm" role="region" aria-labelledby={`${uid}-list`}>
              <Card.Body className="community-board-list">
                <h2 id={`${uid}-list`} className="nw-sr-only">
                  {board ? `${name} 게시판의 글` : name}
                </h2>
                <BoardPostList
                  plain
                  posts={queryPosts(posts, { scope, head, saved }).map(asBoardPost)}
                  pinned={scope === 'all' || (board && !head) ? posts.filter((post) => post.notice).map(asBoardPost) : []}
                  name={name.replace(/\s*글$/, '')} // "인기글" → "인기 글 12개"
                  currentId={postId ?? undefined}
                  view={{ ...choice, query }}
                  onViewChange={({ query: next, ...change }) => {
                    setChoice((now) => ({ ...now, ...change }));
                    if (next !== undefined) search(next, true);
                  }}
                  hrefOf={(post) => communityBoardHref.post(post.id, scope, query)}
                  commentsOf={(post) => commentsIn(byId.get(post.id)?.thread ?? [])}
                  recommendLabel="공감"
                  leading={({ id }) => {
                    const post = byId.get(id);
                    if (!post || post.notice) return null;
                    if (!board) return <CommunityBoardBadge boardId={post.boardId} />;
                    return (
                      <>
                        <Badge size="xs" variant="outline">
                          {post.head}
                        </Badge>
                        <CommunitySolved post={post} />
                      </>
                    );
                  }}
                  filters={
                    board && (
                      <Select
                        size="sm"
                        aria-label="말머리"
                        value={head}
                        onChange={(event) => pickHead(event.target.value)}
                        options={[{ value: '', label: '말머리 전체' }, ...board.heads.map((item) => ({ value: item, label: item }))]}
                      />
                    )
                  }
                  // 글을 읽는 동안은 탭 없이 — 화살표로 탭을 훑다가 글을 떠나지 않게
                  tabs={
                    !postId && (
                      <Tabs
                        variant="border"
                        size="sm"
                        panels={false}
                        listLabel="게시판"
                        countLabel={(count) => `글 ${count}개`}
                        activeKey={scope}
                        onChange={(next) => {
                          window.location.hash = communityBoardHref.list(next as CommunityScope, query);
                        }}
                        items={TABS.map((tab) => ({ ...tab, count: queryPosts(posts, { scope: tab.key, saved }).length }))}
                      />
                    )
                  }
                  empty={<CommunityEmpty scope={scope} filtered={!!head} onReset={() => pickHead('')} />}
                />
              </Card.Body>
            </Card>
          </div>
          <CommunityAside scope={scope} className="community-board-aside" />
        </div>
      </div>
    </CommunitySite>
  );
}
