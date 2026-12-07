import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dropdown } from '../src/react/Dropdown';

const items = [
  { key: 'profile', label: '프로필' },
  { key: 'settings', label: '설정' },
  { key: 'logout', label: '로그아웃' },
];

function trigger() {
  return screen.getByRole('button', { name: '계정' });
}

describe('Dropdown — 트리거 ARIA와 포커스 복귀', () => {
  it('트리거에 aria-haspopup·aria-controls가 붙고, 포커스가 들어오면 aria-expanded가 true가 된다', () => {
    render(<Dropdown label="계정" items={items} />);
    const button = trigger();
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    const menuId = button.getAttribute('aria-controls')!;
    expect(document.getElementById(menuId)?.classList.contains('nw-dropdown__content')).toBe(true);

    fireEvent.focus(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('항목을 고르면 onClick이 불리고 포커스가 트리거로 돌아가며 메뉴는 닫힌 채로 남는다', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container } = render(<Dropdown label="계정" items={[{ key: 'a', label: '프로필', onClick }]} />);
    await user.click(trigger());
    await user.click(screen.getByRole('button', { name: '프로필' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('.nw-dropdown')?.classList.contains('is-dismissed')).toBe(true);
  });

  it('Esc는 메뉴를 닫고 트리거로 포커스를 돌리며, 바깥으로 전파하지 않는다', async () => {
    const user = userEvent.setup();
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <Dropdown label="계정" items={items} />
      </div>,
    );
    await user.click(trigger());
    screen.getByRole('button', { name: '설정' }).focus();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(outer).not.toHaveBeenCalled();
  });

  it('닫아 둔 뒤 트리거에서 Enter를 누르면 다시 열린다', async () => {
    const user = userEvent.setup();
    render(<Dropdown label="계정" items={items} />);
    await user.click(trigger());
    fireEvent.keyDown(trigger(), { key: 'Escape' });
    expect(trigger().getAttribute('aria-expanded')).toBe('false');

    fireEvent.keyDown(trigger(), { key: 'Enter' });
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
  });

  it('↓는 트리거에서 첫 항목으로, 메뉴 안에서는 다음 항목으로(끝에서 처음으로) 옮긴다', async () => {
    const user = userEvent.setup();
    render(<Dropdown label="계정" items={items} />);
    await user.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: '프로필' })));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '설정' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '로그아웃' }));
  });

  it('직접 넣은 trigger에도 ARIA가 붙는다 (이미 준 값은 지킨다)', () => {
    render(
      <Dropdown
        trigger={
          <button type="button" aria-haspopup="true">
            더 보기
          </button>
        }
        items={items}
      />,
    );
    const button = screen.getByRole('button', { name: '더 보기' });
    expect(button.getAttribute('aria-haspopup')).toBe('true');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-controls')).toBeTruthy();
  });
});

describe('Dropdown — columns(격자)', () => {
  const grid = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((key) => ({ key, icon: <svg />, label: `반응 ${key}` }));

  it('격자 클래스 · 칸 수, 이름은 화면 읽기에만, ←→ 한 칸 · ↓ 한 줄', async () => {
    const user = userEvent.setup();
    const { container } = render(<Dropdown label="반응" columns={3} items={grid} />);
    const menu = container.querySelector('.nw-dropdown__content') as HTMLElement;
    expect(menu.className).toContain('nw-dropdown__content--grid');
    expect(menu.style.getPropertyValue('--_columns')).toBe('3');
    const first = screen.getByRole('button', { name: '반응 a' });
    expect(first.querySelector('.nw-sr-only')?.textContent).toBe('반응 a');
    await user.click(screen.getByRole('button', { name: '반응' }));
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '반응 b' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '반응 e' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '반응 d' }));
  });
});

