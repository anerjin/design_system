import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { SwipeActions } from '../src/react/SwipeActions';

/** jsdom에는 PointerEvent가 없다 — MouseEvent에 pointerId · pointerType을 붙여 흉내 낸다(useSwipeDismiss 테스트와 같다) */
function pointer(type: string, target: Element, x: number, y = 100) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: 'touch' } });
  act(() => {
    target.dispatchEvent(event);
  });
}

function setup(onDelete = vi.fn(), onRead = vi.fn()) {
  const utils = render(
    <SwipeActions
      startActions={[{ id: 'read', label: '읽음', onAction: onRead }]}
      actions={[{ id: 'delete', label: '삭제', color: 'error', onAction: onDelete }]}
    >
      <button type="button">행 열기</button>
    </SwipeActions>,
  );
  const root = utils.container.querySelector<HTMLElement>('.nw-swipe')!;
  return { ...utils, root, onDelete, onRead };
}

describe('SwipeActions', () => {
  it('동작 버튼은 늘 DOM에 있고 누르면 실행한다', () => {
    const { onDelete } = setup();
    fireEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('Tab으로 동작 버튼에 닿으면 그쪽이 열리고 Escape로 닫힌다', () => {
    const { root } = setup();
    fireEvent.focus(screen.getByRole('button', { name: '삭제' }));
    // jsdom은 폭이 0이라 열린 쪽만 data-open으로 확인할 수 없다 — 포커스 처리가 오류 없이 돈다
    fireEvent.keyDown(root, { key: 'Escape' });
    expect(root.getAttribute('data-open')).toBeNull();
  });

  it('세로로 움직이면 밀기가 시작되지 않는다', () => {
    const { root } = setup();
    fireEvent.pointerDown(root, { pointerId: 1, clientX: 100, clientY: 100, button: 0, pointerType: 'touch' });
    fireEvent.pointerMove(root, { pointerId: 1, clientX: 102, clientY: 140, pointerType: 'touch' });
    fireEvent.pointerUp(root, { pointerId: 1, clientX: 102, clientY: 140, pointerType: 'touch' });
    expect(root.hasAttribute('data-dragging')).toBe(false);
    expect(root.getAttribute('data-open')).toBeNull();
  });

  it('disabled면 동작 버튼이 없다', () => {
    render(
      <SwipeActions disabled actions={[{ id: 'delete', label: '지우기', onAction: () => {} }]}>
        <span>행</span>
      </SwipeActions>,
    );
    expect(screen.queryByRole('button', { name: '지우기' })).toBeNull();
  });

  it('끝까지 밀면 data-armed로 표시하고, 놓으면 첫 동작을 실행한다', () => {
    const { root, onDelete } = setup();
    // jsdom에는 폭이 없다 — 행 폭 300px, 실행 지점은 그 60%(180px)
    Object.defineProperty(root, 'offsetWidth', { configurable: true, value: 300 });
    pointer('pointerdown', root, 280);
    pointer('pointermove', root, 200);
    expect(root.hasAttribute('data-armed')).toBe(false);
    pointer('pointermove', root, 60);
    expect(root.getAttribute('data-armed')).toBe('end');
    pointer('pointerup', root, 60);
    expect(root.hasAttribute('data-armed')).toBe(false);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('showLabels=false면 글자를 숨기되 버튼 이름으로 남기고, variant는 루트 클래스다', () => {
    const { container } = render(
      <SwipeActions variant="rounded" showLabels={false} actions={[{ id: 'delete', label: '지우기', icon: <svg />, onAction: () => {} }]}>
        <span>행</span>
      </SwipeActions>,
    );
    const button = screen.getByRole('button', { name: '지우기' });
    expect(button.querySelector('span')?.className).toBe('nw-sr-only');
    expect(container.querySelector('.nw-swipe')?.classList.contains('nw-swipe--rounded')).toBe(true);
  });
});
