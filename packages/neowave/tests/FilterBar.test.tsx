import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FilterBar } from '../src/react/FilterBar';

describe('FilterBar', () => {
  it('검색 → 거르기 → 동작 순서로 놓고, 바깥 속성은 루트에 붙인다', () => {
    const { container } = render(
      <FilterBar aria-label="목록 거르기" className="x" search={<input aria-label="검색" />} actions={<button type="button">초대</button>}>
        <select aria-label="역할" />
      </FilterBar>,
    );
    const bar = container.firstElementChild as HTMLElement;
    expect(bar.className).toBe('nw-filter-bar x');
    expect(bar.getAttribute('aria-label')).toBe('목록 거르기');
    expect([...bar.children].map((node) => node.className || node.tagName.toLowerCase())).toEqual([
      'nw-filter-bar__search',
      'select',
      'nw-filter-bar__actions',
    ]);
  });

  it('검색·동작이 없으면 그 자리를 그리지 않는다', () => {
    const { container } = render(
      <FilterBar search={false}>
        <select aria-label="역할" />
      </FilterBar>,
    );
    expect(container.querySelector('.nw-filter-bar__search')).toBeNull();
    expect(container.querySelector('.nw-filter-bar__actions')).toBeNull();
  });
});
