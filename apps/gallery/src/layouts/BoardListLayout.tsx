/**
 * 게시판 목록(NW-L-BOARD-LIST) — owner: 54
 *
 * 목록 줄(core FilterBar: 글 수 · 쪽, 정렬, 쪽당 글 수, 검색 버튼) → 분류 탭(글 수) → 고정 공지 줄 + 글 표
 * (번호 · 제목[댓글] N 첨부 그림 자물쇠 · 글쓴이 · 작성일 · 조회 · 추천) → 쪽 번호(core Pagination).
 * 검색은 버튼이 여는 대화상자(core Modal: 검색 범위 + 검색어)에서 정하고 [검색]으로 적용한다 — 목록 줄에 결과 수와 지우기.
 * 좁으면 표가 두 줄 카드로(BoardPostTable). 운영자는 분류 관리 대화상자. 글쓰기는 링크(분류를 실어 간다).
 * 주소 &category=로 분류를 열고, 탭을 바꾸면 주소도 조용히 바꾼다(뒤로 가기·보기에서 돌아올 때 그 분류).
 */
import './board-list.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, EmptyState, FilterBar, Icon, Input, Join, Modal, Pagination, Select } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import {
  BOARD_ALL,
  ME,
  boardHref,
  categoryName,
  filterPosts,
  useBoard,
  useBoardParam,
  type BoardSearchField,
  type BoardSort,
} from './board-data';
import { BoardCategoryTabs, BoardFrame, BoardPostTable } from './board-shared';
import { BoardCategoryManager } from './board-list-categories';

const FIELDS: { value: BoardSearchField; label: string }[] = [
  { value: 'titleBody', label: '제목+내용' },
  { value: 'title', label: '제목' },
  { value: 'body', label: '내용' },
  { value: 'author', label: '글쓴이' },
];
const SORTS: { value: BoardSort; label: string }[] = [
  { value: 'latest', label: '최신순' },
  { value: 'views', label: '조회순' },
  { value: 'recommends', label: '추천순' },
];
const PER_PAGE = [10, 15, 20, 30];

export function BoardListLayout() {
  const board = useBoard();
  const param = useBoardParam('category');
  const [category, setCategory] = useState(param ?? BOARD_ALL);
  const [field, setField] = useState<BoardSearchField>('titleBody');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [draftField, setDraftField] = useState<BoardSearchField>('titleBody');
  const [draftQuery, setDraftQuery] = useState('');
  const searchFormId = useId();
  const searchButton = useRef<HTMLElement>(null);
  const queryInput = useRef<HTMLInputElement>(null);
  const [sort, setSort] = useState<BoardSort>('latest');
  const [perPage, setPerPage] = useState(15);
  const [page, setPage] = useState(1);
  const [managing, setManaging] = useState(false);
  const [message, announce] = useAnnouncer();
  const listTop = useRef<HTMLDivElement>(null);

  // 주소가 바뀌면(사이드바·보기의 분류 링크) 그 분류로
  useEffect(() => {
    setCategory(param ?? BOARD_ALL);
    setPage(1);
  }, [param]);

  // 지운 분류를 보고 있었으면 전체로
  const active = category === BOARD_ALL || board.categories.some((item) => item.id === category) ? category : BOARD_ALL;
  const searching = query !== '';
  const results = filterPosts(board.posts, { categoryId: active, field, query, sort });
  // 검색하지 않을 때는 고정 공지를 맨 위에 따로(모든 쪽), 일반 줄에서는 뺀다
  const pinned = searching ? [] : board.posts.filter((post) => post.pinned).sort((a, b) => b.id - a.id);
  const rows = searching ? results : results.filter((post) => !post.pinned);
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, totalPages);
  const shown = rows.slice((current - 1) * perPage, current * perPage);

  // 검색을 적용하면 결과 수를 알린다
  useEffect(() => {
    if (searching) announce(rows.length ? `검색 결과 ${rows.length}개` : '검색 결과가 없습니다');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, field, active]);

  const pick = (next: string) => {
    setCategory(next);
    setPage(1);
    // 화면을 다시 그리지 않고 주소만 — 보기에서 목록으로 돌아올 때 이 분류
    window.history.replaceState(window.history.state, '', boardHref.list(next));
  };
  const turn = (next: number) => {
    setPage(next);
    listTop.current?.scrollIntoView({ block: 'nearest' });
  };
  // 대화상자는 지금 적용된 검색에서 시작한다
  const openSearch = () => {
    setDraftField(field);
    setDraftQuery(query);
    setSearchOpen(true);
  };
  const applySearch = (event: FormEvent) => {
    event.preventDefault();
    setField(draftField);
    setQuery(draftQuery.trim());
    setPage(1);
    setSearchOpen(false);
  };
  // 지우기 버튼이 사라지므로 포커스는 검색 버튼으로
  const clearSearch = () => {
    setQuery('');
    setPage(1);
    searchButton.current?.focus();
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
      <FilterBar
        ref={listTop}
        className="board-list-bar"
        aria-label="글 목록 보기"
        search={
          <div className="board-list-summary">
            {searching ? (
              <span>
                <strong>‘{query}’</strong> 검색 결과 {formatNumber(rows.length)}개
              </span>
            ) : (
              <span>
                {active === BOARD_ALL ? '전체' : categoryName(active, board)} 글 {formatNumber(rows.length)}개
              </span>
            )}
            <span className="board-list-page">
              {current} / {totalPages}쪽
            </span>
            {searching && (
              <Button size="xs" variant="ghost" leftIcon={<Icon name="x" size={14} />} onClick={clearSearch}>
                검색 지우기
              </Button>
            )}
          </div>
        }
        actions={
          <Button
            ref={searchButton}
            size="sm"
            variant="outline"
            leftIcon={<Icon name="search" size={16} />}
            aria-haspopup="dialog"
            onClick={openSearch}
          >
            검색
          </Button>
        }
      >
        <Select size="sm" aria-label="정렬" value={sort} onChange={(event) => setSort(event.target.value as BoardSort)} options={SORTS} />
        <Select
          size="sm"
          aria-label="쪽당 글 수"
          value={String(perPage)}
          onChange={(event) => {
            setPerPage(Number(event.target.value));
            setPage(1);
          }}
          options={PER_PAGE.map((n) => ({ value: String(n), label: `${n}개씩` }))}
        />
      </FilterBar>

      <BoardCategoryTabs value={active} onChange={pick} />

      {(pinned.length > 0 || shown.length > 0) && (
        <BoardPostTable
          posts={shown}
          pinned={pinned}
          query={query}
          field={field}
          category={active}
          caption={`${active === BOARD_ALL ? '전체' : categoryName(active, board)} 글 목록, ${current}쪽`}
        />
      )}

      {shown.length === 0 &&
        (searching ? (
          <EmptyState
            variant="dashed"
            size="sm"
            icon={<Icon name="search" />}
            title="찾는 글이 없어요"
            description={`‘${query}’에 맞는 글이 없습니다. 검색 범위(${FIELDS.find((item) => item.value === field)?.label})나 분류를 바꿔 보세요.`}
            actions={
              <Button size="sm" variant="surface" onClick={clearSearch}>
                검색어 지우기
              </Button>
            }
          />
        ) : (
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
        ))}

      {totalPages > 1 && (
        <Pagination
          className="board-list-pages"
          align="center"
          size="sm"
          currentPage={current}
          totalPages={totalPages}
          onPageChange={turn}
          visiblePages={5}
          showFirstLast
          aria-label="글 목록 쪽"
        />
      )}

      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpen={() => queryInput.current?.select()}
        title="글 검색"
        size="sm"
        placement="top"
        footer={
          <>
            <Button variant="surface" onClick={() => setSearchOpen(false)}>
              취소
            </Button>
            <Button type="submit" form={searchFormId} color="primary" leftIcon={<Icon name="search" size={16} />}>
              검색
            </Button>
          </>
        }
      >
        <form id={searchFormId} role="search" aria-label="글 검색" onSubmit={applySearch}>
          <Join className="board-list-search">
            <Select
              className="board-list-field"
              aria-label="검색 범위"
              value={draftField}
              onChange={(event) => setDraftField(event.target.value as BoardSearchField)}
              options={FIELDS}
            />
            <Input
              ref={queryInput}
              className="board-list-query"
              type="search"
              aria-label="검색어"
              placeholder="검색어를 입력하세요"
              leftIcon={<Icon name="search" size={16} />}
              clearable
              value={draftQuery}
              onChange={(event) => setDraftQuery(event.target.value)}
            />
          </Join>
        </form>
      </Modal>
      <BoardCategoryManager open={managing} onClose={() => setManaging(false)} />
      <LiveRegion message={message} />
    </BoardFrame>
  );
}
