import React, { forwardRef } from 'react';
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
   * 거르기 컨트롤 — Select·Join·Toggle·체크박스 칩. 제 폭으로 놓이고,
   * Select·Input은 기본 20rem 대신 10rem에서 시작해 자기들끼리 한 줄에 남으면 그 폭을 나눠 갖는다
   */
  children?: React.ReactNode;
}

/**
 * NEOWAVE FilterBar — `nw-filter-bar`
 *
 * 목록·표 위의 검색·거르기 줄. 검색 칸은 남는 폭을 쓰고, 거르기 컨트롤은 제 폭으로, 동작은 오른쪽 끝에 붙는다.
 * 폭이 모자라면 줄을 바꾼다 — 검색이 첫 줄을 차지하고 거르기가 다음 줄을 나눈다(컨테이너 쿼리 없이 줄바꿈만으로).
 * 바 자체는 배치만 한다 — 이름(`aria-label`)이나 `role`은 쓰는 쪽이 정한다.
 *
 * @example
 * ```tsx
 * <FilterBar
 *   search={<Input type="search" size="sm" aria-label="이름 또는 이메일 검색" leftIcon={<Icon name="search" size={16} />} />}
 *   actions={<Button size="sm" color="primary">초대</Button>}
 * >
 *   <Select size="sm" aria-label="역할" options={ROLES} />
 * </FilterBar>
 * ```
 */
export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(({ search, actions, children, className, ...props }, ref) => (
  <div ref={ref} className={cx('nw-filter-bar', className)} {...props}>
    {search != null && search !== false && <div className="nw-filter-bar__search">{search}</div>}
    {children}
    {actions != null && actions !== false && <div className="nw-filter-bar__actions">{actions}</div>}
  </div>
));

FilterBar.displayName = 'FilterBar';

export default FilterBar;
