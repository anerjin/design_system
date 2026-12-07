import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Menu } from '../src/react/Menu';
import { Badge } from '../src/react/Badge';

const list = () => screen.getByRole('list');

describe('Menu', () => {
  it("variant: 기본 'card'는 수정자 없음, 'plain'은 nw-menu--plain", () => {
    const { rerender } = render(<Menu items={[{ id: 'a', label: '홈' }]} />);
    expect(list().className).toBe('nw-menu nw-menu--vertical nw-menu--md');
    rerender(<Menu variant="plain" size="sm" className="mine" items={[{ id: 'a', label: '홈' }]} />);
    expect(list().className).toBe('nw-menu nw-menu--vertical nw-menu--plain nw-menu--sm mine');
  });

  it('버튼 항목: 현재 항목에 aria-current, 누르면 onClick, 개수 Badge는 trailing에', () => {
    const onClick = vi.fn();
    render(
      <Menu
        variant="plain"
        items={[
          { id: 'inbox', label: '받은편지함', active: true, trailing: <Badge count={12} size="sm" /> },
          { id: 'sent', label: '보낸편지함', onClick },
        ]}
      />,
    );
    const inbox = screen.getByRole('button', { name: /받은편지함/ });
    expect(inbox.getAttribute('aria-current')).toBe('page');
    expect(inbox.querySelector('.nw-menu__trailing .nw-badge--count')?.textContent).toBe('12');
    fireEvent.click(screen.getByRole('button', { name: '보낸편지함' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("current로 aria-current 값을 바꾼다(같은 페이지의 구획은 'true'). 강조는 그대로", () => {
    render(<Menu items={[{ id: 'a', label: '개요', active: true, current: 'true' }]} />);
    const item = screen.getByRole('button', { name: '개요' });
    expect(item.getAttribute('aria-current')).toBe('true');
    expect(item.classList.contains('is-active')).toBe(true);
  });
});

describe('Menu 형태', () => {
  it('truncate · rail은 클래스를 더하고, rail에서도 이름은 접근 이름으로 남는다', () => {
    render(
      <Menu
        truncate
        rail
        items={[{ id: 'inbox', label: '받은편지함', icon: <span aria-hidden="true">✉</span>, trailing: <span>12</span> }]}
      />,
    );
    const list = screen.getByRole('list');
    expect(list.className).toContain('nw-menu--truncate');
    expect(list.className).toContain('nw-menu--rail');
    expect(screen.getByRole('button', { name: /받은편지함/ })).toBeTruthy();
  });
});
