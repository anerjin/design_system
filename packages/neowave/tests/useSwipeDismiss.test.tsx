import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import { useSwipeDismiss, type SwipeDirection } from '../src/react/motion';
import { Drawer } from '../src/react/Drawer';
import { toast } from '../src/react/Toast';

// jsdom에는 레이아웃과 PointerEvent가 없다. 포인터 이벤트는 MouseEvent에 pointerId 등을 붙여 흉내 내고,
// 끄는 축의 크기(offsetWidth)는 요소마다 지정한다.

let clock = 1000;

function pointer(type: string, target: Element, x: number, y = 0, advance = 16) {
  clock += advance;
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    pointerType: { value: 'mouse' },
    timeStamp: { value: clock },
  });
  act(() => {
    target.dispatchEvent(event);
  });
}

/** (x0, y0)에서 누르고 steps 단계로 (x1, y1)까지 끈 뒤 놓는다 */
function drag(target: Element, from: [number, number], to: [number, number], { steps = 5, stepMs = 16, release = true } = {}) {
  pointer('pointerdown', target, from[0], from[1], 0);
  for (let i = 1; i <= steps; i += 1) {
    const x = from[0] + ((to[0] - from[0]) * i) / steps;
    const y = from[1] + ((to[1] - from[1]) * i) / steps;
    pointer('pointermove', target, x, y, stepMs);
  }
  if (release) pointer('pointerup', target, to[0], to[1], stepMs);
}

function withWidth(element: Element, width: number) {
  Object.defineProperty(element, 'offsetWidth', { configurable: true, value: width });
  Object.defineProperty(element, 'offsetHeight', { configurable: true, value: 60 });
}

function Card({ direction = 'right', onDismiss }: { direction?: SwipeDirection | SwipeDirection[]; onDismiss: (d: SwipeDirection) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwipeDismiss(ref, { direction, onDismiss });
  return (
    <div ref={ref} data-testid="card">
      <button type="button" onClick={() => document.body.setAttribute('data-clicked', '')}>
        동작
      </button>
    </div>
  );
}

afterEach(() => {
  document.body.removeAttribute('data-clicked');
});

describe('useSwipeDismiss', () => {
  it('폭의 35%를 넘겨 놓으면 그 방향으로 닫힌다', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    const card = screen.getByTestId('card');
    withWidth(card, 200);

    drag(card, [0, 0], [90, 0], { stepMs: 40 });

    expect(onDismiss).toHaveBeenCalledWith('right');
    expect(card.getAttribute('data-swipe-out')).toBe('right');
    expect(card.hasAttribute('data-swiping')).toBe(false);
  });

  it('끄는 동안 따라오고(data-swiping), 임계값 전에 놓으면 제자리(0px)로 돌아간다', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    const card = screen.getByTestId('card');
    withWidth(card, 200);

    drag(card, [0, 0], [40, 0], { stepMs: 60, release: false });
    expect(card.hasAttribute('data-swiping')).toBe(true);
    expect(card.style.getPropertyValue('--_swipe-x')).toBe('40px');

    pointer('pointerup', card, 40, 0, 60);
    expect(onDismiss).not.toHaveBeenCalled();
    expect(card.style.getPropertyValue('--_swipe-x')).toBe('0px');
    expect(card.hasAttribute('data-swipe-out')).toBe(false);
  });

  it('짧아도 빠르게 튕기면(플릭) 닫힌다', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    const card = screen.getByTestId('card');
    withWidth(card, 400);

    drag(card, [0, 0], [30, 0], { steps: 3, stepMs: 10 }); // 30px / 30ms = 1px/ms

    expect(onDismiss).toHaveBeenCalledWith('right');
  });

  it('닫히지 않는 쪽으로는 조금만 따라오고 닫히지 않는다', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    const card = screen.getByTestId('card');
    withWidth(card, 200);

    drag(card, [100, 0], [0, 0], { stepMs: 40, release: false });
    expect(card.style.getPropertyValue('--_swipe-x')).toBe('-15px');

    pointer('pointerup', card, 0, 0, 40);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('다른 축으로 먼저 움직이면 끌기를 시작하지 않는다(스크롤에 맡김)', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    const card = screen.getByTestId('card');
    withWidth(card, 200);

    drag(card, [0, 0], [10, 120], { stepMs: 40 });

    expect(card.hasAttribute('data-swiping')).toBe(false);
    expect(card.style.getPropertyValue('--_swipe-x')).toBe('');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('끈 뒤의 click은 막고, 끌지 않은 click은 그대로 둔다', () => {
    render(<Card onDismiss={vi.fn()} />);
    const card = screen.getByTestId('card');
    withWidth(card, 200);
    const button = screen.getByRole('button', { name: '동작' });

    drag(button, [0, 0], [30, 0], { stepMs: 60 });
    act(() => button.click());
    expect(document.body.hasAttribute('data-clicked')).toBe(false);

    pointer('pointerdown', button, 0, 0);
    pointer('pointerup', button, 0, 0);
    act(() => button.click());
    expect(document.body.hasAttribute('data-clicked')).toBe(true);
  });
});

describe('Drawer — 끌어서 닫기', () => {
  it('열린 오버레이 패널을 닫는 쪽(start면 왼쪽)으로 끌면 onOpenChange(false)', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer open onOpenChange={onOpenChange} sidebar={<nav>메뉴</nav>}>
        본문
      </Drawer>,
    );
    // jsdom에는 스타일시트가 없다 — 작은 화면의 오버레이(position: fixed)를 흉내 낸다
    (container.querySelector('.nw-drawer__side') as HTMLElement).style.position = 'fixed';
    const panel = container.querySelector('.nw-drawer__panel') as HTMLElement;
    withWidth(panel, 288);

    drag(panel, [250, 10], [100, 10], { stepMs: 40 });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('여는 쪽으로 끌거나 넓은 화면에 붙은 사이드바면 닫지 않는다', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer open onOpenChange={onOpenChange} sidebar={<nav>메뉴</nav>}>
        본문
      </Drawer>,
    );
    const side = container.querySelector('.nw-drawer__side') as HTMLElement;
    const panel = container.querySelector('.nw-drawer__panel') as HTMLElement;
    withWidth(panel, 288);

    side.style.position = 'fixed';
    drag(panel, [100, 10], [250, 10], { stepMs: 40 });
    expect(onOpenChange).not.toHaveBeenCalled();

    side.style.position = 'sticky'; // 붙은 사이드바
    drag(panel, [250, 10], [50, 10], { stepMs: 40 });
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('toast — 밀어서 닫기', () => {
  it('끝(end) 자리의 토스트를 오른쪽으로 밀면 onClose가 한 번 불린다', () => {
    const onClose = vi.fn();
    act(() => {
      toast.show({ description: '저장했습니다', placement: 'bottom-end', autoClose: 0, onClose });
    });
    const slot = document.querySelector('[data-neowave-toast="bottom-end"] > div') as HTMLElement;
    withWidth(slot, 320);

    drag(slot, [0, 0], [200, 0], { stepMs: 40 });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(slot.getAttribute('data-swipe-out')).toBe('right');
    act(() => toast.closeAll());
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
