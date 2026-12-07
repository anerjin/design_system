import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Dock } from '../src/react/Dock';

const items = [
  { id: 'home', icon: <svg />, label: '홈', active: true },
  { id: 'compose', icon: <svg />, label: '새 글', primary: true },
  { id: 'me', icon: <svg />, label: '내 정보' },
];

describe('Dock', () => {
  it('기본은 bar · labels always, 고르면 리터럴 클래스 하나씩', () => {
    const { container, rerender } = render(<Dock items={items} />);
    expect(container.firstElementChild?.className).toBe('nw-dock nw-dock--md nw-dock--bar nw-dock--labels-always');
    rerender(<Dock items={items} variant="floating" labels="active" />);
    expect(container.firstElementChild?.className).toBe('nw-dock nw-dock--md nw-dock--floating nw-dock--labels-active');
  });

  it('primary 항목은 원 안 아이콘, 이름은 글자 그대로 남는다', () => {
    render(<Dock items={items} labels="none" />);
    const compose = screen.getByRole('button', { name: '새 글' });
    expect(compose.className).toContain('nw-dock__item--primary');
    expect(compose.querySelector('.nw-dock__primary svg')).not.toBeNull();
    expect(screen.getByRole('button', { name: '홈' }).getAttribute('aria-current')).toBe('page');
  });
});
