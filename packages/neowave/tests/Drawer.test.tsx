import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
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

// ---- 오버레이로 열린 Drawer = 모달 (포커스·inert·Tab 순환·Esc) ----------------------------------
// jsdom은 패키지 CSS를 읽지 않는다. 오버레이 판정(측면 레이어가 position: fixed)만 스타일로 흉내 낸다.
function useOverlayStyle() {
  let style: HTMLStyleElement;
  beforeEach(() => {
    style = document.createElement('style');
    style.textContent = '.nw-drawer__side { position: fixed; }';
    document.head.appendChild(style);
  });
  afterEach(() => style.remove());
}

function ControlledDrawer({ onOpenChange, keepOpener = true }: { onOpenChange?: (open: boolean) => void; keepOpener?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button">바깥 버튼</button>
      <Drawer
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange?.(next);
        }}
        sidebarProps={{ 'aria-label': '메뉴' }}
        sidebar={
          <>
            <a href="#first">첫째</a>
            <button type="button">둘째</button>
            <button type="button">셋째</button>
          </>
        }
      >
        {(keepOpener || !open) && (
          <button type="button" onClick={() => setOpen(true)}>
            메뉴 열기
          </button>
        )}
      </Drawer>
    </>
  );
}

describe('Drawer — 오버레이로 열리면 모달처럼 동작한다', () => {
  useOverlayStyle();

  it('열면 패널 첫 요소로 포커스가 가고, 본문은 inert, 패널은 이름 있는 dialog가 된다', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledDrawer />);
    await user.click(screen.getByRole('button', { name: '메뉴 열기' }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('link', { name: '첫째' })));
    expect(container.querySelector('.nw-drawer__content')?.hasAttribute('inert')).toBe(true);
    const dialog = screen.getByRole('dialog', { name: '메뉴' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });

  it('Tab·Shift+Tab이 패널 안에서 돈다 — 바깥으로 나가지 않는다', async () => {
    const user = userEvent.setup();
    render(<ControlledDrawer />);
    await user.click(screen.getByRole('button', { name: '메뉴 열기' }));
    const first = screen.getByRole('link', { name: '첫째' });
    const last = screen.getByRole('button', { name: '셋째' });
    await waitFor(() => expect(document.activeElement).toBe(first));

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('Esc로 닫히고(onOpenChange(false)) 연 버튼으로 포커스가 돌아간다', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(<ControlledDrawer onOpenChange={onOpenChange} />);
    const opener = screen.getByRole('button', { name: '메뉴 열기' });
    await user.click(opener);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('link', { name: '첫째' })));

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(document.activeElement).toBe(opener));
    expect(container.querySelector('.nw-drawer__content')?.hasAttribute('inert')).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('연 요소가 사라졌으면 포커스를 옮기지 않는다', async () => {
    const user = userEvent.setup();
    render(<ControlledDrawer keepOpener={false} />);
    await user.click(screen.getByRole('button', { name: '메뉴 열기' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('link', { name: '첫째' })));

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    // 다시 그려진 "메뉴 열기"는 새 요소다 — 옛 요소로 돌리지 않고, 오류도 없다
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: '메뉴 열기' }));
  });

  it('비제어: label로 열고 Esc로 닫으면 체크박스가 풀린다', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <label htmlFor="un-drawer">메뉴 열기</label>
        <Drawer toggleId="un-drawer" sidebar={<button type="button">항목</button>}>
          본문
        </Drawer>
      </>,
    );
    const toggle = container.querySelector<HTMLInputElement>('.nw-drawer__toggle')!;
    await user.click(screen.getByText('메뉴 열기'));
    expect(toggle.checked).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: '항목' })));

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(toggle.checked).toBe(false);
  });
});

describe('Drawer — 오버레이가 아니면(붙은 사이드바) 모달로 만들지 않는다', () => {
  it('측면 레이어가 fixed가 아니면 inert·dialog·포커스 이동이 없다', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledDrawer />);
    const opener = screen.getByRole('button', { name: '메뉴 열기' });
    await user.click(opener);
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(container.querySelector('.nw-drawer__content')?.hasAttribute('inert')).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('숨은 토글 체크박스는 탭 순서와 보조 기술에서 빠진다', () => {
    const { container } = render(<Drawer sidebar={null}>본문</Drawer>);
    const toggle = container.querySelector<HTMLInputElement>('.nw-drawer__toggle')!;
    expect(toggle.tabIndex).toBe(-1);
    expect(toggle.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Drawer size', () => {
  it('기본은 sm, size마다 리터럴 클래스 하나만 붙는다', () => {
    const { container, rerender } = render(<Drawer sidebar={<nav>메뉴</nav>}>본문</Drawer>);
    const root = () => container.firstElementChild!;
    expect(root().classList.contains('nw-drawer--sm')).toBe(true);
    for (const size of ['md', 'lg', 'xl'] as const) {
      rerender(
        <Drawer size={size} sidebar={<nav>메뉴</nav>}>
          본문
        </Drawer>,
      );
      expect(root().classList.contains(`nw-drawer--${size}`)).toBe(true);
      expect([...root().classList].filter((name) => /^nw-drawer--(sm|md|lg|xl)$/.test(name))).toHaveLength(1);
    }
  });
});

describe('Drawer fill', () => {
  it('fill이면 nw-drawer--fill로 부모 높이를 채운다(없으면 붙지 않는다)', () => {
    const { container, rerender } = render(<Drawer sidebar={<nav>메뉴</nav>}>본문</Drawer>);
    expect(container.firstElementChild?.classList.contains('nw-drawer--fill')).toBe(false);
    rerender(<Drawer fill sidebar={<nav>메뉴</nav>}>본문</Drawer>);
    expect(container.firstElementChild?.classList.contains('nw-drawer--fill')).toBe(true);
  });
});

describe('Drawer — title · footer', () => {
  useOverlayStyle();

  function CartDrawer({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
    const [open, setOpen] = useState(true);
    return (
      <Drawer
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange(next);
        }}
        title="장바구니"
        footer={<button type="button">주문하기</button>}
        sidebar={<p>담은 상품</p>}
      >
        <p>본문</p>
      </Drawer>
    );
  }

  it('제목이 패널 이름이 되고, 머리의 닫기 버튼이 onOpenChange(false)를 부른다', async () => {
    const onOpenChange = vi.fn();
    const { container } = render(<CartDrawer onOpenChange={onOpenChange} />);
    const dialog = await screen.findByRole('dialog', { name: '장바구니' });
    expect(dialog.querySelector('.nw-drawer__body')?.textContent).toBe('담은 상품');
    expect(dialog.querySelector('.nw-drawer__footer button')?.textContent).toBe('주문하기');
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(container.querySelector<HTMLInputElement>('.nw-drawer__toggle')?.checked).toBe(false);
  });

  it('sidebarProps로 준 이름이 제목보다 먼저다. title이 없으면 짜지 않는다', () => {
    const { container, rerender } = render(
      <Drawer open title="필터" sidebarProps={{ 'aria-label': '검색 조건' }} sidebar={<p>조건</p>}>
        <p>본문</p>
      </Drawer>,
    );
    const panel = container.querySelector('.nw-drawer__panel')!;
    expect(panel.getAttribute('aria-label')).toBe('검색 조건');
    expect(panel.hasAttribute('aria-labelledby')).toBe(false);
    rerender(
      <Drawer open sidebar={<p>조건</p>}>
        <p>본문</p>
      </Drawer>,
    );
    expect(container.querySelector('.nw-drawer__panel--composed')).toBeNull();
    expect(container.querySelector('.nw-drawer__panel')?.textContent).toBe('조건');
  });
});

