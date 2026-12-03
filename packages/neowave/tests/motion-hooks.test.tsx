import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { renderToString } from 'react-dom/server';
import {
  useActiveIndicator,
  useCountUp,
  usePointerVars,
  usePresence,
  withViewTransition,
  type CountUpOptions,
} from '../src/react/motion';

/* ------------------------------------------------------------------ */
/* 환경 모의                                                           */
/* ------------------------------------------------------------------ */

const FAKE = ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] as const;

function mockMatchMedia({ reduce = false, fine = true }: { reduce?: boolean; fine?: boolean } = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') ? reduce : query.includes('pointer: fine') ? fine : false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
}

/** `data-rect="left,top,width,height"`로 getBoundingClientRect를 흉내 낸다 */
function mockRects() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const [left, top, width, height] = (this.dataset.rect ?? '0,0,0,0').split(',').map(Number);
    return { x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON() {} } as DOMRect;
  });
}

/** 퇴장 지속 시간만 바꾼 getComputedStyle (다른 요소는 원래 값) */
function mockMotionStyle(duration: string) {
  const original = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudo?: string | null) => {
    if (!element.hasAttribute('data-presence')) return original(element, pseudo);
    return {
      transitionProperty: 'opacity, translate',
      transitionDuration: duration,
      transitionDelay: '0s',
      animationName: 'none',
      animationDuration: '0s',
      animationDelay: '0s',
      animationIterationCount: '1',
    } as CSSStyleDeclaration;
  });
}

const frame = (ms = 16) => act(() => vi.advanceTimersByTime(ms));

afterEach(() => {
  vi.unstubAllGlobals();
});

/* ------------------------------------------------------------------ */
/* usePresence                                                         */
/* ------------------------------------------------------------------ */

function Presence({ open }: { open: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { isMounted, presenceProps } = usePresence(open, ref);
  if (!isMounted) return null;
  return (
    <div ref={ref} data-testid="root" data-presence="" {...presenceProps}>
      <span data-testid="child">내용</span>
    </div>
  );
}

describe('usePresence', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });

  it('진입: 첫 프레임에만 data-starting-style을 붙인다', () => {
    mockMotionStyle('0.2s, 0.1s');
    render(<Presence open />);
    expect(screen.getByTestId('root').hasAttribute('data-starting-style')).toBe(true);
    frame();
    expect(screen.getByTestId('root').hasAttribute('data-starting-style')).toBe(false);
  });

  it('닫혀 있으면 렌더하지 않고, 열리면 data-starting-style로 마운트한다', () => {
    mockMotionStyle('0.2s, 0.1s');
    const { rerender } = render(<Presence open={false} />);
    expect(screen.queryByTestId('root')).toBeNull();
    rerender(<Presence open />);
    expect(screen.getByTestId('root').hasAttribute('data-starting-style')).toBe(true);
  });

  it('퇴장: data-ending-style을 붙이고 루트 자신의 transitionend에서 언마운트한다(자식 이벤트는 무시)', () => {
    mockMotionStyle('0.2s, 0.1s');
    const { rerender } = render(<Presence open />);
    frame();
    rerender(<Presence open={false} />);
    const root = screen.getByTestId('root');
    expect(root.hasAttribute('data-ending-style')).toBe(true);

    fireEvent.transitionEnd(screen.getByTestId('child'));
    expect(screen.queryByTestId('root')).not.toBeNull();

    fireEvent.transitionEnd(root);
    expect(screen.queryByTestId('root')).toBeNull();
  });

  it('끝 이벤트가 없으면 최대 지속 시간 + 50ms 뒤에 언마운트한다', () => {
    mockMotionStyle('0.2s, 0.1s');
    const { rerender } = render(<Presence open />);
    frame();
    rerender(<Presence open={false} />);
    act(() => vi.advanceTimersByTime(240));
    expect(screen.queryByTestId('root')).not.toBeNull();
    act(() => vi.advanceTimersByTime(20));
    expect(screen.queryByTestId('root')).toBeNull();
  });

  it('퇴장 중에 다시 열면 퇴장을 취소한다', () => {
    mockMotionStyle('0.2s, 0.1s');
    const { rerender } = render(<Presence open />);
    frame();
    rerender(<Presence open={false} />);
    const root = screen.getByTestId('root');
    rerender(<Presence open />);
    expect(screen.getByTestId('root')).toBe(root);
    expect(root.hasAttribute('data-ending-style')).toBe(false);
    expect(root.hasAttribute('data-starting-style')).toBe(false);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByTestId('root')).toBe(root);
  });

  it('reduced motion이면 바로 언마운트한다', () => {
    mockMatchMedia({ reduce: true });
    mockMotionStyle('0.2s, 0.1s');
    const { rerender } = render(<Presence open />);
    frame();
    rerender(<Presence open={false} />);
    expect(screen.queryByTestId('root')).toBeNull();
  });

  it('퇴장 지속 시간이 0이면 바로 언마운트한다', () => {
    mockMotionStyle('0s, 0s');
    const { rerender } = render(<Presence open />);
    frame();
    rerender(<Presence open={false} />);
    expect(screen.queryByTestId('root')).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* useActiveIndicator                                                  */
/* ------------------------------------------------------------------ */

const KEYS = ['a', 'b', 'c'];

function Tabs({ active, hover = false }: { active: string | null; hover?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useActiveIndicator(ref, {
    active: '[aria-selected="true"]',
    hover: hover ? '[role="tab"]' : undefined,
    deps: [active],
  });
  return (
    <div ref={ref} data-testid="list" data-rect="10,20,300,40">
      {KEYS.map((key, i) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={key === active}
          data-rect={`${14 + i * 100},24,90,32`}
        >
          {key}
        </button>
      ))}
    </div>
  );
}

const vars = (el: HTMLElement) =>
  ['--_ind-x', '--_ind-y', '--_ind-w', '--_ind-h'].map((name) => el.style.getPropertyValue(name));

describe('useActiveIndicator', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    mockRects();
  });

  it('활성 항목의 위치·크기를 컨테이너 기준 변수로 쓰고 init → ready로 간다', () => {
    render(<Tabs active="a" />);
    const list = screen.getByTestId('list');
    expect(vars(list)).toEqual(['4px', '4px', '90px', '32px']);
    expect(list.getAttribute('data-indicator')).toBe('init');
    frame();
    expect(list.getAttribute('data-indicator')).toBe('ready');
  });

  it('deps가 바뀌면 다시 재고 ready를 유지한다(미끄러짐)', () => {
    const { rerender } = render(<Tabs active="a" />);
    frame();
    rerender(<Tabs active="c" />);
    const list = screen.getByTestId('list');
    expect(vars(list)[0]).toBe('204px');
    expect(list.getAttribute('data-indicator')).toBe('ready');
  });

  it('컨테이너 스크롤을 더한다', () => {
    const { rerender } = render(<Tabs active="a" />);
    const list = screen.getByTestId('list');
    list.scrollLeft = 50;
    rerender(<Tabs active="b" />);
    expect(vars(list)[0]).toBe('154px');
  });

  it('대상이 없으면 hidden, 다시 생기면 init을 거친다', () => {
    const { rerender } = render(<Tabs active="a" />);
    frame();
    rerender(<Tabs active={null} />);
    const list = screen.getByTestId('list');
    expect(list.getAttribute('data-indicator')).toBe('hidden');
    expect(vars(list)[0]).toBe('4px'); // 마지막 자리에서 사라진다
    rerender(<Tabs active="b" />);
    expect(list.getAttribute('data-indicator')).toBe('init');
    expect(vars(list)[0]).toBe('104px');
    frame();
    expect(list.getAttribute('data-indicator')).toBe('ready');
  });

  it('상자가 없는 대상(0×0, display:none 조상)은 hidden이고, 크기가 생기면 ResizeObserver로 init부터 다시 잰다', () => {
    let notify: () => void = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          notify = () => callback([], this as unknown as ResizeObserver);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    render(<Tabs active="b" />);
    const list = screen.getByTestId('list');
    const tab = screen.getByRole('tab', { name: 'b' });
    // 조상이 display:none이 되면 상자가 0×0이 된다
    tab.dataset.rect = '0,0,0,0';
    act(() => notify());
    expect(list.getAttribute('data-indicator')).toBe('hidden');
    const kept = vars(list);

    tab.dataset.rect = '114,24,90,32';
    act(() => notify());
    expect(list.getAttribute('data-indicator')).toBe('init');
    expect(vars(list)).toEqual(['104px', '4px', '90px', '32px']);
    expect(kept[0]).toBe('104px'); // 숨는 동안에는 마지막 값을 지킨다
    frame();
    expect(list.getAttribute('data-indicator')).toBe('ready');
  });

  it('처음부터 상자가 없으면 0에서 자라지 않도록 변수를 쓰지 않고 hidden', () => {
    function Hidden() {
      const ref = useRef<HTMLDivElement>(null);
      useActiveIndicator(ref, { active: '[aria-selected="true"]' });
      return (
        <div ref={ref} data-testid="hidden-list" data-rect="10,20,300,40">
          <button type="button" role="tab" aria-selected data-rect="0,0,0,0">
            a
          </button>
        </div>
      );
    }
    render(<Hidden />);
    const list = screen.getByTestId('hidden-list');
    expect(list.getAttribute('data-indicator')).toBe('hidden');
    expect(list.style.getPropertyValue('--_ind-w')).toBe('');
  });

  it('hover 모드: 올라간 항목을 따라가고 컨테이너를 떠나면 활성 항목으로 돌아간다', () => {
    render(<Tabs active="a" hover />);
    frame();
    const list = screen.getByTestId('list');
    fireEvent.pointerEnter(screen.getByRole('tab', { name: 'c' }));
    expect(vars(list)[0]).toBe('204px');
    fireEvent.pointerLeave(list);
    expect(vars(list)[0]).toBe('4px');
    fireEvent.focusIn(screen.getByRole('tab', { name: 'b' }));
    expect(vars(list)[0]).toBe('104px');
  });

  it('ResizeObserver로 컨테이너와 항목을 관찰하고, 알림이 오면 다시 재며, 언마운트하면 정리한다', () => {
    const observers: { callback: ResizeObserverCallback; observed: Element[]; disconnect: ReturnType<typeof vi.fn> }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observed: Element[] = [];
        disconnect = vi.fn();
        constructor(public callback: ResizeObserverCallback) {
          observers.push(this);
        }
        observe(element: Element) {
          this.observed.push(element);
        }
        unobserve() {}
      },
    );
    const { unmount } = render(<Tabs active="a" />);
    const list = screen.getByTestId('list');
    const [observer] = observers;
    expect(observer.observed).toContain(list);
    expect(observer.observed).toContain(screen.getByRole('tab', { name: 'a' }));

    screen.getByRole('tab', { name: 'a' }).dataset.rect = '14,24,120,32';
    act(() => observer.callback([], observer as unknown as ResizeObserver));
    expect(vars(list)[2]).toBe('120px');

    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* useCountUp                                                          */
/* ------------------------------------------------------------------ */

function Count({ value, ...options }: CountUpOptions & { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span ref={ref} data-testid="count">
      {useCountUp(value, { ...options, ref })}
    </span>
  );
}

const countText = () => screen.getByTestId('count').textContent;

describe('useCountUp', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
  });

  it('0에서 시작해 duration 뒤 최종값(포맷 적용)에 닿는다', () => {
    render(<Count value={1234} locale="en-US" />);
    expect(countText()).toBe('0');
    frame(300);
    const mid = Number(countText()!.replace(/,/g, ''));
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1234);
    frame(1000);
    expect(countText()).toBe('1,234');
  });

  it('중간값은 목표의 소수 자릿수로 반올림한다', () => {
    render(<Count value={50} locale="en-US" />);
    frame(100);
    expect(countText()).toMatch(/^\d+$/);
  });

  it('값이 바뀌면 이전 값에서 이어 센다', () => {
    const { rerender } = render(<Count value={100} locale="en-US" />);
    frame(1300);
    expect(countText()).toBe('100');
    rerender(<Count value={200} locale="en-US" />);
    expect(countText()).toBe('100');
    frame(100);
    const mid = Number(countText());
    expect(mid).toBeGreaterThan(100);
    expect(mid).toBeLessThan(200);
    frame(1300);
    expect(countText()).toBe('200');
  });

  it('reduced motion이면 바로 최종값', () => {
    mockMatchMedia({ reduce: true });
    render(<Count value={1234} locale="en-US" format={{ style: 'currency', currency: 'USD' }} />);
    expect(countText()).toBe('$1,234.00');
  });

  it("start: 'visible'이면 보일 때까지 기다린다", () => {
    let notify: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          notify = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<Count value={10} start="visible" />);
    frame(2000);
    expect(countText()).toBe('0');
    act(() => notify([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    frame(2000);
    expect(countText()).toBe('10');
  });

  it('서버 렌더는 최종값', () => {
    const html = renderToString(<Count value={1234} locale="en-US" />);
    expect(html).toContain('1,234');
  });
});

/* ------------------------------------------------------------------ */
/* withViewTransition                                                  */
/* ------------------------------------------------------------------ */

describe('withViewTransition', () => {
  afterEach(() => {
    delete (document as { startViewTransition?: unknown }).startViewTransition;
  });

  it('미지원이면 그냥 실행하고 undefined', () => {
    const update = vi.fn();
    expect(withViewTransition(update)).toBeUndefined();
    expect(update).toHaveBeenCalledOnce();
  });

  it('지원하면 startViewTransition 안에서 실행하고 transition을 돌려준다', () => {
    const transition = { finished: Promise.resolve() };
    const start = vi.fn((callback: () => void) => {
      callback();
      return transition;
    });
    Object.assign(document, { startViewTransition: start });
    const update = vi.fn();
    expect(withViewTransition(update)).toBe(transition);
    expect(start).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
  });

  it('reduced motion이면 View Transition을 쓰지 않는다', () => {
    mockMatchMedia({ reduce: true });
    const start = vi.fn();
    Object.assign(document, { startViewTransition: start });
    const update = vi.fn();
    expect(withViewTransition(update)).toBeUndefined();
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
  });
});

/* ------------------------------------------------------------------ */
/* usePointerVars                                                      */
/* ------------------------------------------------------------------ */

function Pointer() {
  const ref = useRef<HTMLDivElement>(null);
  usePointerVars(ref);
  return <div ref={ref} data-testid="pointer" data-rect="0,0,200,100" />;
}

describe('usePointerVars', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    mockRects();
  });

  it('fine 포인터에서 --_px/--_py를 rAF로 쓰고, 나가면 0.5로 되돌린다', () => {
    mockMatchMedia({ fine: true });
    render(<Pointer />);
    const el = screen.getByTestId('pointer');
    act(() => {
      el.dispatchEvent(new MouseEvent('pointerenter', { clientX: 50, clientY: 25 }));
    });
    expect(el.getAttribute('data-pointer')).toBe('in');
    act(() => {
      el.dispatchEvent(new MouseEvent('pointermove', { clientX: 150, clientY: 75 }));
    });
    frame();
    expect(el.style.getPropertyValue('--_px')).toBe('0.7500');
    expect(el.style.getPropertyValue('--_py')).toBe('0.7500');
    act(() => {
      el.dispatchEvent(new MouseEvent('pointerleave'));
    });
    expect(el.hasAttribute('data-pointer')).toBe(false);
    expect(el.style.getPropertyValue('--_px')).toBe('0.5');
  });

  it('coarse 포인터에서는 아무것도 하지 않는다', () => {
    mockMatchMedia({ fine: false });
    render(<Pointer />);
    const el = screen.getByTestId('pointer');
    act(() => {
      el.dispatchEvent(new MouseEvent('pointerenter', { clientX: 50, clientY: 25 }));
    });
    expect(el.hasAttribute('data-pointer')).toBe(false);
  });
});
