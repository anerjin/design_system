import './board-post-list.css';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, EmptyState, FilterBar, Icon, Input, Join, Modal, Pagination, Select } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { filterPosts, type BoardPost, type BoardSearchField, type BoardSort } from './board-data';
import { BoardPostTable, type BoardPostTableProps } from './board-shared';

/*
 * 게시판 글 목록 — 글 목록(NW-L-BOARD-LIST)과 커뮤니티 게시판(NW-L-COMMUNITY-BOARD)이 같이 쓴다.
 *   목록 줄(글 수 · 쪽 | 거르기 · 정렬 · 쪽당 글 수 · 검색) → 탭(부르는 쪽) → 고정 공지 + 글 표(BoardPostTable) → 쪽 번호
 * 검색은 버튼이 여는 대화상자(범위 + 검색어)에서 정하고 [검색]으로 적용한다 — 목록 줄에 결과 수와 지우기.
 * 어느 글을 보일지(분류)와 고른 것(view)은 부르는 쪽이 갖는다 — 글을 읽고 돌아와도 남게.
 */

const FIELDS: { value: BoardSearchField; label: string }[] = [
  { value: 'titleBody', label: '제목+내용' },
  { value: 'title', label: '제목' },
  { value: 'body', label: '내용' },
  { value: 'author', label: '글쓴이' },
];
const PER_PAGE = [10, 15, 20, 30];

/** 목록에서 고른 것 */
export interface BoardListView {
  field: BoardSearchField;
  query: string;
  sort: BoardSort;
  perPage: number;
  page: number;
}

export const BOARD_LIST_VIEW: BoardListView = { field: 'titleBody', query: '', sort: 'latest', perPage: 15, page: 1 };

export interface BoardPostListProps extends Pick<BoardPostTableProps, 'category' | 'currentId' | 'hrefOf' | 'commentsOf' | 'leading' | 'recommendLabel' | 'plain'> {
  /** 지금 분류의 글 — 검색 · 정렬 · 쪽은 여기서 */
  posts: BoardPost[];
  /** 모든 쪽의 맨 위에 고정. 검색하는 동안은 숨기고, 아래 줄에는 다시 나오지 않는다 */
  pinned?: BoardPost[];
  /** 지금 분류의 이름 — "자유 글 12개" */
  name: string;
  view: BoardListView;
  /** 바뀐 것만 온다 */
  onViewChange: (change: Partial<BoardListView>) => void;
  /** 목록 줄과 표 사이(분류 탭) */
  tabs?: ReactNode;
  /** 정렬 앞에 더 놓을 거르기 */
  filters?: ReactNode;
  /** 검색하지 않았는데 글이 없을 때 */
  empty: ReactNode;
}

export function BoardPostList({ posts, pinned = [], name, view, onViewChange, tabs, filters, empty, recommendLabel = '추천', ...table }: BoardPostListProps) {
  const { field, query, sort, perPage, page } = view;
  const { currentId } = table;
  const [searchOpen, setSearchOpen] = useState(false);
  const [draftField, setDraftField] = useState<BoardSearchField>('titleBody');
  const [draftQuery, setDraftQuery] = useState('');
  const searchFormId = useId();
  const searchButton = useRef<HTMLElement>(null);
  const queryInput = useRef<HTMLInputElement>(null);
  const listTop = useRef<HTMLDivElement>(null);
  const [message, announce] = useAnnouncer();

  const words = query.trim();
  const searching = words !== '';
  const top = searching ? [] : pinned;
  const rows = filterPosts(posts, { field, query, sort }).filter((post) => !top.some((item) => item.id === post.id));
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, totalPages);
  const shown = rows.slice((current - 1) * perPage, current * perPage);

  // 검색을 적용하면 결과 수를 알린다
  useEffect(() => {
    if (searching) announce(rows.length ? `검색 결과 ${rows.length}개` : '검색 결과가 없습니다');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, field, name]);

  // 글 아래에 놓인 목록은 보고 있는 글이 든 쪽을 편다 — 글을 다른 분류로 옮기거나 정렬 · 쪽당 글 수를 바꿔도
  useEffect(() => {
    const index = currentId === undefined ? -1 : rows.findIndex((post) => post.id === currentId);
    if (index >= 0) onViewChange({ page: Math.floor(index / perPage) + 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, name, sort, perPage]);

  const turn = (next: number) => {
    onViewChange({ page: next });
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
    onViewChange({ field: draftField, query: draftQuery.trim(), page: 1 });
    setSearchOpen(false);
  };
  // 지우기 버튼이 사라지므로 포커스는 검색 버튼으로
  const clearSearch = () => {
    onViewChange({ query: '', page: 1 });
    searchButton.current?.focus();
  };

  return (
    <>
      <FilterBar
        ref={listTop}
        className="board-post-list-bar"
        aria-label="글 목록 보기"
        search={
          <div className="board-post-list-summary">
            {searching ? (
              <span>
                <strong>‘{words}’</strong> 검색 결과 {formatNumber(rows.length)}개
              </span>
            ) : (
              <span>
                {name} 글 {formatNumber(rows.length)}개
              </span>
            )}
            <span className="board-post-list-page">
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
        {filters}
        <Select
          size="sm"
          aria-label="정렬"
          value={sort}
          onChange={(event) => onViewChange({ sort: event.target.value as BoardSort })}
          options={[
            { value: 'latest', label: '최신순' },
            { value: 'views', label: '조회순' },
            { value: 'recommends', label: `${recommendLabel}순` },
          ]}
        />
        <Select
          size="sm"
          aria-label="쪽당 글 수"
          value={String(perPage)}
          onChange={(event) => onViewChange({ perPage: Number(event.target.value), page: 1 })}
          options={PER_PAGE.map((n) => ({ value: String(n), label: `${n}개씩` }))}
        />
      </FilterBar>

      {tabs}

      {(top.length > 0 || shown.length > 0) && (
        <BoardPostTable
          {...table}
          posts={shown}
          pinned={top}
          query={query}
          field={field}
          recommendLabel={recommendLabel}
          caption={`${name} 글 목록, ${current}쪽`}
        />
      )}

      {shown.length === 0 &&
        (searching ? (
          <EmptyState
            variant="dashed"
            size="sm"
            icon={<Icon name="search" />}
            title="찾는 글이 없어요"
            description={`‘${words}’에 맞는 글이 없습니다. 검색 범위(${FIELDS.find((item) => item.value === field)?.label})나 분류를 바꿔 보세요.`}
            actions={
              <Button size="sm" variant="surface" onClick={clearSearch}>
                검색어 지우기
              </Button>
            }
          />
        ) : (
          empty
        ))}

      {totalPages > 1 && (
        <Pagination
          className="board-post-list-pages"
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
          <Join className="board-post-list-search">
            <Select
              className="board-post-list-field"
              aria-label="검색 범위"
              value={draftField}
              onChange={(event) => setDraftField(event.target.value as BoardSearchField)}
              options={FIELDS}
            />
            <Input
              ref={queryInput}
              className="board-post-list-query"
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
      <LiveRegion message={message} />
    </>
  );
}
