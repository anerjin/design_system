import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Breadcrumb } from '../src/react/Breadcrumb';

const deep = ['홈', '드라이브', '디자인팀', '2026', '4분기', '최종안'].map((label, index, all) => ({
  id: label,
  label,
  href: index < all.length - 1 ? '#' : undefined,
}));
const nextFrame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

describe('Breadcrumb', () => {
  it('기본은 꺾쇠, separator마다 리터럴 클래스 하나', () => {
    const { container, rerender } = render(<Breadcrumb items={deep} />);
    expect(container.firstElementChild?.className).toBe('nw-breadcrumb nw-breadcrumb--sm nw-breadcrumb--chevron nw-breadcrumb--scroll');
    rerender(<Breadcrumb items={deep} separator="slash" />);
    expect(container.firstElementChild?.classList.contains('nw-breadcrumb--slash')).toBe(true);
  });

  it('maxItems를 넘으면 가운데를 … 버튼으로 접고, 누르면 펼쳐 펼친 첫 링크로 포커스', async () => {
    render(<Breadcrumb items={deep} maxItems={4} />);
    // 앞 1 + … + 끝 2
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['홈', '…', '4분기', '최종안']);
    fireEvent.click(screen.getByRole('button', { name: '경로 3개 더 보기' }));
    await nextFrame();
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(document.activeElement).toBe(screen.getByRole('link', { name: '드라이브' }));
    expect(screen.getByText('최종안').closest('li')?.getAttribute('aria-current')).toBe('page');
  });

  it('maxItems 이하면 접지 않는다', () => {
    render(<Breadcrumb items={deep.slice(0, 3)} maxItems={3} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('overflow마다 리터럴 클래스 하나, 이름은 자를 수 있는 글 칸에', () => {
    const { container, rerender } = render(<Breadcrumb items={deep} overflow="truncate" />);
    expect(container.firstElementChild?.classList.contains('nw-breadcrumb--truncate')).toBe(true);
    expect(container.querySelector('[aria-current="page"] > .nw-breadcrumb__text')).not.toBeNull();
    rerender(<Breadcrumb items={deep} overflow="wrap" />);
    expect(container.firstElementChild?.classList.contains('nw-breadcrumb--wrap')).toBe(true);
  });
});

