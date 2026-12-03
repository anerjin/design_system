import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Drawer } from '../src/react/Drawer';

describe('Drawer — toggleId로 비제어 Drawer를 바깥에서 연다 (audit #12)', () => {
  it('<label htmlFor={toggleId}>를 누르면 열리고 onOpenChange가 불린다', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(
      <>
        <label htmlFor="app-drawer">메뉴 열기</label>
        <Drawer toggleId="app-drawer" onOpenChange={onOpenChange} sidebar={<nav>메뉴</nav>}>
          본문
        </Drawer>
      </>,
    );
    const toggle = container.querySelector<HTMLInputElement>('.nw-drawer__toggle')!;
    expect(toggle.id).toBe('app-drawer');
    expect(toggle.checked).toBe(false);

    await user.click(screen.getByText('메뉴 열기'));
    expect(toggle.checked).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it('toggleId가 없으면 인스턴스마다 다른 id를 만든다', () => {
    const { container } = render(
      <>
        <Drawer sidebar={null}>하나</Drawer>
        <Drawer sidebar={null}>둘</Drawer>
      </>,
    );
    const [a, b] = Array.from(container.querySelectorAll('.nw-drawer__toggle'), (el) => el.id);
    expect(a).toBeTruthy();
    expect(a).not.toBe(b);
  });
});
