import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { FilterBar, FilterChips } from '../src/react/FilterBar';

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

/** requestAnimationFrame 뒤의 포커스 이동까지 기다린다 */
const nextFrame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

function Applied({ onClear }: { onClear?: () => void }) {
  const [items, setItems] = useState(['서울', '무료 배송', '4점 이상']);
  const countRef = useRef<HTMLParagraphElement>(null);
  return (
    <>
      <FilterChips
        items={items.map((label) => ({ key: label, label, onRemove: () => setItems((list) => list.filter((item) => item !== label)) }))}
        onClearAll={() => {
          setItems([]);
          onClear?.();
        }}
        focusFallback={() => countRef.current}
      />
      <p ref={countRef} tabIndex={-1}>
        결과
      </p>
    </>
  );
}

describe('FilterChips', () => {
  it('✕를 누르면 그 거르기가 빠지고 같은 자리의 칩으로 포커스가 간다', async () => {
    render(<Applied />);
    expect(screen.getByRole('list', { name: '적용한 필터' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '무료 배송 필터 빼기' }));
    await nextFrame();
    expect(screen.queryByText('무료 배송')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '4점 이상 필터 빼기' }));
  });

  it('마지막 칩이 사라지면 focusFallback으로, 목록은 그리지 않는다', async () => {
    render(<Applied />);
    for (const label of ['서울', '무료 배송', '4점 이상']) {
      fireEvent.click(screen.getByRole('button', { name: `${label} 필터 빼기` }));
      await nextFrame();
    }
    expect(screen.queryByRole('list')).toBeNull();
    expect(document.activeElement).toBe(screen.getByText('결과'));
  });

  it('모두 지우기는 onClearAll을 부르고 포커스를 focusFallback으로 옮긴다', async () => {
    const onClear = vi.fn();
    render(<Applied onClear={onClear} />);
    fireEvent.click(screen.getByRole('button', { name: '모두 지우기' }));
    await nextFrame();
    expect(onClear).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(screen.getByText('결과'));
  });
});

describe('FilterBar — chips · sticky', () => {
  it('chips · sticky — 칩 줄은 있을 때만, sticky는 리터럴 클래스 하나', () => {
    const { container, rerender } = render(<FilterBar chips={false}>거르기</FilterBar>);
    expect(container.querySelector('.nw-filter-bar__chips')).toBeNull();
    expect(container.querySelector('.nw-filter-bar--sticky')).toBeNull();
    rerender(
      <FilterBar sticky chips={<span>칩</span>}>
        거르기
      </FilterBar>,
    );
    expect(container.querySelector('.nw-filter-bar__chips')?.textContent).toBe('칩');
    expect(container.firstElementChild?.className).toBe('nw-filter-bar nw-filter-bar--sticky');
  });
});
