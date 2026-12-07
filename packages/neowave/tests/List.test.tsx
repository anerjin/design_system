import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { List } from '../src/react/List';

describe('List', () => {
  it('onClick이 있는 행은 행 전체가 버튼이고 누르면 부른다', () => {
    const onClick = vi.fn();
    const { container } = render(<List items={[{ id: 'a', content: '생활비 통장', trailing: '1,000원', chevron: true, onClick }]} />);
    const row = screen.getByRole('button', { name: /생활비 통장/ });
    expect(row.closest('li')?.classList.contains('nw-list__item')).toBe(true);
    expect(row?.classList.contains('nw-list__row')).toBe(true);
    expect(row?.classList.contains('nw-list__row--action')).toBe(true);
    expect(container.querySelector('.nw-list__chevron')).not.toBeNull();
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('href가 있는 행은 링크, 꺼진 행은 이동하지 않는다', () => {
    render(
      <List
        items={[
          { id: 'a', content: '보안', href: '#security' },
          { id: 'b', content: '해지한 계좌', href: '#closed', disabled: true },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: '보안' })?.getAttribute('href')).toBe('#security');
    expect(screen.getByText('해지한 계좌').closest('a')?.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('해지한 계좌').closest('a')?.hasAttribute('href')).toBe(false);
  });

  it('누르지 않는 행은 그대로 li 행, tone error · plain 변형 클래스', () => {
    const { container } = render(<List variant="plain" items={[{ id: 'a', content: '로그아웃', tone: 'error' }]} />);
    expect(container.querySelector('ul')?.classList.contains('nw-list')).toBe(true);
    expect(container.querySelector('ul')?.classList.contains('nw-list--plain')).toBe(true);
    expect(container.querySelector('li.nw-list__row')?.classList.contains('nw-list__row--error')).toBe(true);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('description은 이름 줄 아래 한 줄, 없으면 본문을 그대로 둔다', () => {
    const { container } = render(
      <List
        items={[
          { id: 'a', content: '입출금 통장', description: '123-45-678901' },
          { id: 'b', content: '적금' },
        ]}
      />,
    );
    const [first, second] = Array.from(container.querySelectorAll('.nw-list__grow'));
    expect(first.querySelector('.nw-list__label')?.textContent).toBe('입출금 통장');
    expect(first.querySelector('.nw-list__description')?.textContent).toBe('123-45-678901');
    expect(second.children).toHaveLength(0);
    expect(second.textContent).toBe('적금');
  });

  it('selected는 aria-current — 링크는 page, 버튼 · 정적 행은 true', () => {
    render(
      <List
        items={[
          { id: 'a', content: '프로필', href: '#profile', selected: true },
          { id: 'b', content: '알림', onClick: () => {}, selected: true },
          { id: 'c', content: '보안', onClick: () => {} },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: '프로필' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: '알림' }).getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('button', { name: '보안' }).hasAttribute('aria-current')).toBe(false);
  });

  it("size='sm'은 루트 클래스", () => {
    const { container } = render(<List size="sm" items={[{ id: 'a', content: 'x' }]} />);
    expect(container.querySelector('ul')?.classList.contains('nw-list--sm')).toBe(true);
  });
});
