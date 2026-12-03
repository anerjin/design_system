import { Icon } from './Icon';
import React, { forwardRef, useMemo, useState } from 'react';
import { Checkbox } from './Checkbox';
import { Loading } from './Loading';
import { cx, type Size } from './utils';

export type TableAlign = 'left' | 'center' | 'right';
export type SortDirection = 'asc' | 'desc';

const SIZE: Record<Size, string> = {
  xs: 'nw-table--xs',
  sm: 'nw-table--sm',
  md: 'nw-table--md',
  lg: 'nw-table--lg',
  xl: 'nw-table--xl',
};

const ALIGN: Record<TableAlign, string> = {
  left: 'nw-table__cell--left',
  center: 'nw-table__cell--center',
  right: 'nw-table__cell--right',
};

export interface TableColumn<T = Record<string, unknown>> {
  /** 컬럼 식별자. 기본 렌더에서는 행 객체의 키로도 쓰인다 */
  key: string;

  /** 헤더에 표시할 내용 */
  label: React.ReactNode;

  /** 컬럼 너비 */
  width?: string | number;

  /** 셀 정렬 */
  align?: TableAlign;

  /** 정렬 가능 여부 */
  sortable?: boolean;

  /**
   * 셀 렌더 함수.
   * `index`는 `data` 배열에서의 원래 위치다 — 정렬해도 바뀌지 않는다.
   */
  render?: (value: unknown, row: T, index: number) => React.ReactNode;

  /** 커스텀 비교 함수 */
  sortFn?: (a: T, b: T) => number;
}

export interface SortConfig {
  key: string;
  direction: SortDirection;
}

export interface TableProps<T = Record<string, unknown>> extends Omit<
  React.TableHTMLAttributes<HTMLTableElement>,
  'onSelect'
> {
  /** 컬럼 정의 */
  columns: TableColumn<T>[];

  /** 표시할 데이터 */
  data: T[];

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 줄무늬 배경
   * @default false
   */
  zebra?: boolean;

  /**
   * 행에 마우스를 올리면 강조
   * @default false
   */
  hoverable?: boolean;

  /**
   * 표 바깥 테두리
   * @default false
   */
  bordered?: boolean;

  /**
   * 스크롤해도 헤더가 붙어 있게 한다
   * @default false
   */
  pinRows?: boolean;

  /**
   * 가로 스크롤 시 첫 열을 고정한다
   * @default false
   */
  pinCols?: boolean;

  /**
   * 헤더 표시
   * @default true
   */
  showHeader?: boolean;

  /**
   * 행 선택 체크박스 표시
   * @default false
   */
  selectable?: boolean;

  /**
   * 선택된 행 키 목록 (제어).
   * 지금 `data`에 없는 키(서버 페이지네이션의 다른 쪽 등)가 섞여 있어도 된다 —
   * 전체 선택 체크박스는 지금 보이는 행만 보고 판단하고, 그 키들은 그대로 남긴다.
   */
  selectedRowKeys?: string[];

  /** 선택이 바뀔 때 호출된다 */
  onSelectionChange?: (selectedKeys: string[]) => void;

  /**
   * 행 키 추출 함수.
   * `index`는 `data` 배열에서의 원래 위치다 — 정렬해도 바뀌지 않는다.
   * 데이터가 바뀌거나 페이지를 넘기는 표라면 행마다 고유한 값(id 등)을 돌려준다.
   * @default (row, index) => index
   */
  rowKey?: (row: T, index: number) => string | number;

  /**
   * 로딩 상태
   * @default false
   */
  loading?: boolean;

  /** 데이터가 없을 때 표시할 내용 */
  emptyText?: React.ReactNode;

  /** 정렬 상태 (제어) */
  sortConfig?: SortConfig;

  /** 정렬이 바뀔 때 호출된다 */
  onSortChange?: (key: string, direction: SortDirection) => void;

  /** 세로 스크롤을 위한 최대 높이 */
  maxHeight?: string | number;

  /**
   * 행 클릭 핸들러.
   * `index`는 `data` 배열에서의 원래 위치다 — 정렬해도 바뀌지 않는다.
   */
  onRowClick?: (row: T, index: number) => void;

  /**
   * 행별 추가 클래스.
   * `index`는 `data` 배열에서의 원래 위치다 — 정렬해도 바뀌지 않는다.
   */
  rowClassName?: (row: T, index: number) => string;

  /** 표 아래 요약 영역 */
  footer?: React.ReactNode;
}

/**
 * NEOWAVE Table — `nw-table`
 *
 * 카드처럼 둥근 컨테이너(`nw-table`) 안에 `<table class="nw-table__table">`을 둔다.
 * `ref`와 `className` 등 나머지 속성은 `<table>`에 붙는다.
 * 정렬·선택 로직은 React가 담당한다. 이전 `stickyHeader`는 `pinRows`로 이름이 바뀌었다.
 *
 * @example
 * ```tsx
 * <Table
 *   zebra
 *   columns={[
 *     { key: 'name', label: '이름' },
 *     { key: 'age', label: '나이', align: 'right', sortable: true },
 *   ]}
 *   data={rows}
 * />
 * ```
 */
function TableImpl<T>(
  {
    columns,
    data,
    size = 'md',
    zebra = false,
    hoverable = false,
    bordered = false,
    pinRows = false,
    pinCols = false,
    showHeader = true,
    selectable = false,
    selectedRowKeys,
    onSelectionChange,
    rowKey = (_, index) => index,
    loading = false,
    emptyText = '데이터가 없습니다',
    sortConfig,
    onSortChange,
    maxHeight,
    onRowClick,
    rowClassName,
    footer,
    className,
    ...props
  }: TableProps<T>,
  ref: React.ForwardedRef<HTMLTableElement>,
) {
  const isSelectionControlled = selectedRowKeys !== undefined;
  const isSortControlled = sortConfig !== undefined;

  const [innerSelection, setInnerSelection] = useState<string[]>([]);
  const [innerSort, setInnerSort] = useState<SortConfig | undefined>(sortConfig);

  const selection = isSelectionControlled ? selectedRowKeys : innerSelection;
  const sort = isSortControlled ? sortConfig : innerSort;

  // 정렬해도 각 행의 원래 index를 함께 들고 다닌다. 기본 행 키와 콜백은 이 index를 쓴다 —
  // 화면 위치를 쓰면 정렬할 때 선택이 다른 행으로 옮겨 간다.
  const sortedRows = useMemo(() => {
    const rows = data.map((row, index) => ({ row, index }));
    if (!sort) return rows;

    const column = columns.find((col) => col.key === sort.key);
    if (!column) return rows;

    const sorted = rows.sort(({ row: a }, { row: b }) => {
      if (column.sortFn) return column.sortFn(a, b);

      const av = (a as Record<string, unknown>)[column.key];
      const bv = (b as Record<string, unknown>)[column.key];

      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv);
      return av < bv ? -1 : 1;
    });

    return sort.direction === 'desc' ? sorted.reverse() : sorted;
  }, [data, columns, sort]);

  // 전체 선택은 지금 보이는 행의 키로만 판단한다. 개수로 비교하면 다른 쪽(서버 페이지네이션)
  // 키가 섞인 선택에서 틀린다.
  const allKeys = data.map((row, index) => String(rowKey(row, index)));
  const selectedSet = new Set(selection);
  const allSelected = allKeys.length > 0 && allKeys.every((key) => selectedSet.has(key));
  const someSelected = !allSelected && allKeys.some((key) => selectedSet.has(key));

  const applySelection = (next: string[]) => {
    if (!isSelectionControlled) setInnerSelection(next);
    onSelectionChange?.(next);
  };

  // 이 쪽 키만 빼거나 더한다. 다른 쪽에서 고른 키는 그대로 둔다.
  const toggleAll = () => {
    if (allSelected) {
      const pageKeys = new Set(allKeys);
      applySelection(selection.filter((key) => !pageKeys.has(key)));
    } else {
      applySelection([...selection, ...allKeys.filter((key) => !selectedSet.has(key))]);
    }
  };

  const toggleSort = (key: string) => {
    const column = columns.find((col) => col.key === key);
    if (!column?.sortable) return;

    const direction: SortDirection = sort?.key === key && sort.direction === 'asc' ? 'desc' : 'asc';

    if (!isSortControlled) setInnerSort({ key, direction });
    onSortChange?.(key, direction);
  };

  const colSpan = columns.length + (selectable ? 1 : 0);

  return (
    <div
      className={cx(
        'nw-table',
        SIZE[size],
        zebra && 'nw-table--zebra',
        hoverable && 'nw-table--hover',
        bordered && 'nw-table--bordered',
        pinRows && 'nw-table--pin-rows',
        pinCols && 'nw-table--pin-cols',
      )}
      style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}
    >
      <table ref={ref} className={cx('nw-table__table', className)} {...props}>
        {showHeader && (
          <thead>
            <tr>
              {selectable && (
                <th className="nw-table__select">
                  <Checkbox
                    size="sm"
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={toggleAll}
                    aria-label="전체 선택"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width }}
                  className={cx(
                    column.align && ALIGN[column.align],
                    column.sortable && 'nw-table__sortable',
                  )}
                  aria-sort={
                    sort?.key === column.key
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                  onClick={() => toggleSort(column.key)}
                >
                  <span className="nw-table__head-label">
                    {column.label}
                    {column.sortable &&
                      (sort?.key === column.key ? (
                        <Icon
                          name={sort.direction === 'asc' ? 'chevron-up' : 'chevron-down'}
                          size="1em"
                          className="nw-table__sort-icon is-active"
                        />
                      ) : (
                        <Icon name="arrow-up-down" size="1em" className="nw-table__sort-icon" />
                      ))}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
        )}

        <tbody>
          {loading && (
            <tr>
              <td colSpan={colSpan} className="nw-table__loading">
                <Loading size="md" />
              </td>
            </tr>
          )}

          {!loading && sortedRows.length === 0 && (
            <tr>
              <td colSpan={colSpan} className="nw-table__empty">
                {emptyText}
              </td>
            </tr>
          )}

          {!loading &&
            sortedRows.map(({ row, index }, position) => {
              const key = String(rowKey(row, index));
              const isSelected = selectedSet.has(key);

              return (
                <tr
                  key={key}
                  className={cx(
                    'nw-table__row',
                    onRowClick && 'nw-table__row--clickable',
                    isSelected && 'is-selected',
                    rowClassName?.(row, index),
                  )}
                  onClick={() => onRowClick?.(row, index)}
                >
                  {selectable && (
                    <td className="nw-table__select">
                      <Checkbox
                        size="sm"
                        checked={isSelected}
                        onChange={() =>
                          applySelection(
                            isSelected ? selection.filter((k) => k !== key) : [...selection, key],
                          )
                        }
                        onClick={(event) => event.stopPropagation()}
                        aria-label={`${position + 1}행 선택`}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className={cx(column.align && ALIGN[column.align])}>
                      {column.render
                        ? column.render((row as Record<string, unknown>)[column.key], row, index)
                        : String((row as Record<string, unknown>)[column.key] ?? '')}
                    </td>
                  ))}
                </tr>
              );
            })}
        </tbody>

        {footer && (
          <tfoot>
            <tr>
              <td colSpan={colSpan}>{footer}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/**
 * `forwardRef`는 제네릭을 잃어버려 `TableProps<unknown>`으로 굳어버린다.
 * 그래서 감싼 뒤 원래의 제네릭 시그니처로 되돌린다 — 이렇게 해야 소비자가
 * `Table<Member>`처럼 행 타입을 유지할 수 있고, 스토리에서 캐스팅이 필요 없다.
 */
const TableWithRef = forwardRef(TableImpl);
TableWithRef.displayName = 'Table';

export const Table = TableWithRef as <T = Record<string, unknown>>(
  props: TableProps<T> & React.RefAttributes<HTMLTableElement>,
) => React.ReactElement | null;

export default Table;
