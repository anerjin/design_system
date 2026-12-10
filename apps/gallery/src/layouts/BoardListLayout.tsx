/**
 * 게시판 목록(NW-L-BOARD-LIST) — owner: 54
 *
 * 목록 본체는 board-post-list(목록 줄 · 검색 대화상자 · 고정 공지 + 글 표 · 쪽 번호) — 커뮤니티 게시판과 같은 것.
 * 여기에는 분류 탭(글 수)과 운영자의 분류 관리 대화상자. 글쓰기는 링크(분류를 실어 간다).
 * 주소 &category=로 분류를 열고, 탭을 바꾸면 주소도 조용히 바꾼다(뒤로 가기·보기에서 돌아올 때 그 분류).
 */
import './board-list.css';
import { useEffect, useState } from 'react';
import { Button, EmptyState, Icon } from '@neowave/core';
import { BOARD_ALL, ME, boardHref, categoryName, filterPosts, useBoard, useBoardParam } from './board-data';
import { BoardCategoryTabs, BoardFrame } from './board-shared';
import { BOARD_LIST_VIEW, BoardPostList } from './board-post-list';
import { BoardCategoryManager } from './board-list-categories';

export function BoardListLayout() {
  const board = useBoard();
  const param = useBoardParam('category');
  const [category, setCategory] = useState(param ?? BOARD_ALL);
  const [view, setView] = useState(BOARD_LIST_VIEW);
  const [managing, setManaging] = useState(false);

  // 주소가 바뀌면(사이드바·보기의 분류 링크) 그 분류로
  useEffect(() => {
    setCategory(param ?? BOARD_ALL);
    setView((now) => ({ ...now, page: 1 }));
  }, [param]);

  // 지운 분류를 보고 있었으면 전체로
  const active = category === BOARD_ALL || board.categories.some((item) => item.id === category) ? category : BOARD_ALL;

  const pick = (next: string) => {
    setCategory(next);
    setView((now) => ({ ...now, page: 1 }));
    // 화면을 다시 그리지 않고 주소만 — 보기에서 목록으로 돌아올 때 이 분류
    window.history.replaceState(window.history.state, '', boardHref.list(next));
  };

  return (
    <BoardFrame
      className="board-list"
      actions={
        <>
          {ME.admin && (
            <Button size="sm" variant="outline" leftIcon={<Icon name="sliders-horizontal" size={15} />} onClick={() => setManaging(true)}>
              분류 관리
            </Button>
          )}
          <Button as="a" href={boardHref.write(active)} size="sm" color="primary" leftIcon={<Icon name="pencil" size={16} />}>
            글쓰기
          </Button>
        </>
      }
    >
      <h1 className="nw-sr-only">{active === BOARD_ALL ? '전체 글' : `${categoryName(active, board)} 게시판`}</h1>
      <BoardPostList
        posts={filterPosts(board.posts, { categoryId: active })}
        pinned={board.posts.filter((post) => post.pinned).sort((a, b) => b.id - a.id)}
        name={categoryName(active, board)}
        category={active}
        view={view}
        onViewChange={(change) => setView((now) => ({ ...now, ...change }))}
        tabs={<BoardCategoryTabs value={active} onChange={pick} />}
        empty={
          <EmptyState
            variant="dashed"
            size="sm"
            icon={<Icon name="messages-square" />}
            title="아직 글이 없어요"
            description="이 분류의 첫 글을 남겨 보세요."
            actions={
              <Button as="a" href={boardHref.write(active)} size="sm" color="primary" leftIcon={<Icon name="pencil" size={16} />}>
                글쓰기
              </Button>
            }
          />
        }
      />
      <BoardCategoryManager open={managing} onClose={() => setManaging(false)} />
    </BoardFrame>
  );
}
