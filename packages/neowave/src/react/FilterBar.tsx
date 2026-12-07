import React, { forwardRef, useRef } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { cx } from './utils';

export interface FilterBarProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 검색 칸 — 보통 `<Input type="search" aria-label=… />`. 남는 폭을 다 쓰고(16rem부터),
   * 줄이 좁으면 혼자 한 줄을 차지한다
   */
  search?: React.ReactNode;

  /** 오른쪽 끝 — 새로 만들기·초대·내보내기 버튼, 저장 상태 배지 */
  actions?: React.ReactNode;

  /**
   * 적용한 거르기 줄 — 보통 `<FilterChips items={…} onClearAll={…} />`. 바 아래에 한 줄을 차지하고, 비면 그리지 않는다
   */
  chips?: React.ReactNode;

  /**
   * 스크롤 영역 위에 붙는다(목록이 길 때 거르기가 늘 보이게). 바탕은 페이지 바탕(`--nw-canvas`),
   * 아래로 스크롤하기 시작하면 아래 선이 생긴다(scroll-driven, 지원하는 브라우저). 카드 안이면 className으로 바탕을 맞춘다
   * @default false
   */
  sticky?: boolean;

  /**
   * 거르기 컨트롤 — Select·Join·Toggle·체크박스 칩. 제 폭으로 놓이고,
   * Select·Input은 기본 20rem 대신 10rem에서 시작해 자기들끼리 한 줄에 남으면 그 폭을 나눠 갖는다
   */
  children?: React.ReactNode;
}

const has = (node: React.ReactNode) => node != null && node !== false;

/**
 * NEOWAVE FilterBar — `nw-filter-bar`
 *
 * 목록·표 위의 검색·거르기 줄. 검색 칸은 남는 폭을 쓰고, 거르기 컨트롤은 제 폭으로, 동작은 오른쪽 끝에 붙는다.
 * 폭이 모자라면 줄을 바꾼다 — 검색이 첫 줄을 차지하고 거르기가 다음 줄을 나눈다(컨테이너 쿼리 없이 줄바꿈만으로).
 * 적용한 거르기는 아래 줄(`chips` — `FilterChips`), 긴 목록 위에 붙이려면 `sticky`.
 * 바 자체는 배치만 한다 — 이름(`aria-label`)이나 `role`은 쓰는 쪽이 정한다.
 *
 * @example
 * ```tsx
 * <FilterBar
 *   search={<Input type="search" size="sm" aria-label="이름 또는 이메일 검색" leftIcon={<Icon name="search" size={16} />} />}
 *   actions={<Button size="sm" color="primary">초대</Button>}
 *   chips={<FilterChips items={applied} onClearAll={reset} />}
 * >
 *   <Select size="sm" aria-label="역할" options={ROLES} />
 * </FilterBar>
 * ```
 */
export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(
  ({ search, actions, chips, sticky = false, children, className, ...props }, ref) => (
    <div ref={ref} className={cx('nw-filter-bar', sticky && 'nw-filter-bar--sticky', className)} {...props}>
      {has(search) && <div className="nw-filter-bar__search">{search}</div>}
      {children}
      {has(actions) && <div className="nw-filter-bar__actions">{actions}</div>}
      {has(chips) && <div className="nw-filter-bar__chips">{chips}</div>}
    </div>
  ),
);

FilterBar.displayName = 'FilterBar';

/** 적용한 거르기 하나 */
export interface FilterChip {
  key: string;
  /** 칩 글(“서울 · 강남구”, “4점 이상”) */
  label: React.ReactNode;
  /** ✕를 눌렀을 때 — 그 거르기를 푼다 */
  onRemove: () => void;
  /** ✕ 버튼 이름 @default `${label} 필터 빼기`(label이 글일 때), 아니면 '필터 빼기' */
  removeLabel?: string;
}

export interface FilterChipsProps extends Omit<React.HTMLAttributes<HTMLUListElement>, 'children'> {
  /** 적용한 거르기. 비면 아무것도 그리지 않는다 */
  items: FilterChip[];
  /** 주면 끝에 '모두 지우기' 링크 버튼 */
  onClearAll?: () => void;
  /**
   * @default '모두 지우기'
   */
  clearAllLabel?: string;
  /**
   * 칩 크기(Badge)
   * @default 'md'
   */
  size?: 'sm' | 'md';
  /**
   * 칩이 다 사라졌을 때(마지막 칩 · 모두 지우기) 포커스를 받을 곳 — 결과 개수 · 목록 제목.
   * 없으면 포커스를 옮기지 않는다
   */
  focusFallback?: () => HTMLElement | null | undefined;
}

/**
 * NEOWAVE FilterChips — `nw-filter-chips`
 *
 * 적용한 거르기를 ✕가 달린 칩으로 늘어놓고, 끝에 '모두 지우기'. 누른 칩이 사라지면 포커스는 같은 자리의 칩으로,
 * 칩이 다 사라지면 `focusFallback`으로 옮긴다. 목록 이름은 `aria-label`(기본 '적용한 필터').
 *
 * @example
 * ```tsx
 * <FilterChips
 *   items={[{ key: 'area', label: '강남구', onRemove: () => setArea(null) }]}
 *   onClearAll={reset}
 *   focusFallback={() => countRef.current}
 * />
 * ```
 */
export const FilterChips = forwardRef<HTMLUListElement, FilterChipsProps>(
  ({ items, onClearAll, clearAllLabel = '모두 지우기', size = 'md', focusFallback, className, ...props }, ref) => {
    const listRef = useRef<HTMLUListElement | null>(null);
    const setRefs = (node: HTMLUListElement | null) => {
      listRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    /** 다시 그린 뒤 — 같은 자리의 칩, 없으면 fallback */
    const refocus = (index: number) =>
      requestAnimationFrame(() => {
        const left = listRef.current?.querySelectorAll<HTMLElement>('.nw-badge__close');
        if (left?.length) left[Math.min(index, left.length - 1)].focus();
        else focusFallback?.()?.focus();
      });

    if (!items.length) return null;
    return (
      <ul ref={setRefs} aria-label="적용한 필터" className={cx('nw-filter-chips', className)} {...props}>
        {items.map((chip, index) => (
          <li key={chip.key}>
            <Badge
              variant="outline"
              size={size}
              closable
              closeLabel={chip.removeLabel ?? (typeof chip.label === 'string' ? `${chip.label} 필터 빼기` : '필터 빼기')}
              onClose={() => {
                chip.onRemove();
                refocus(index);
              }}
            >
              {chip.label}
            </Badge>
          </li>
        ))}
        {onClearAll && (
          <li>
            <Button
              variant="link"
              inline
              className="nw-filter-chips__clear"
              onClick={() => {
                onClearAll();
                requestAnimationFrame(() => focusFallback?.()?.focus());
              }}
            >
              {clearAllLabel}
            </Button>
          </li>
        )}
      </ul>
    );
  },
);

FilterChips.displayName = 'FilterChips';

export default FilterBar;
