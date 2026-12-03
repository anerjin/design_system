import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Alert } from '../src/react/Alert';

const FAKE = ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] as const;

/**
 * jsdom은 CSS를 읽지 않는다. `.nw-alert`의 퇴장 transition만 흉내 낸다:
 * opacity .12s, 높이 .3s(.12s 지연) → 가장 늦은 끝 420ms, usePresence 타임아웃은 +50ms.
 */
function mockExitStyle() {
  const original = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudo?: string | null) => {
    if (!element.classList.contains('nw-alert')) return original(element, pseudo);
    return {
      transitionProperty: 'opacity, height',
      transitionDuration: '0.12s, 0.3s',
      transitionDelay: '0s, 0.12s',
      animationName: 'none',
      animationDuration: '0s',
      animationDelay: '0s',
      animationIterationCount: '1',
      getPropertyValue: () => '',
    } as unknown as CSSStyleDeclaration;
  });
}

function mockReducedMotion() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
}

/** 진입 첫 프레임(data-starting-style)을 넘긴다 */
const frame = () => act(() => vi.advanceTimersByTime(16));

describe('Alert — 닫힐 때 퇴장을 보여 준 뒤 언마운트한다 (usePresence)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    mockExitStyle();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('닫기 버튼: onClose는 바로 한 번, 요소는 data-ending-style로 남았다가 transitionend에 빠진다', () => {
    const onClose = vi.fn();
    render(<Alert dismissible description="저장했습니다" onClose={onClose} />);
    const alert = screen.getByRole('alert');
    expect(alert.hasAttribute('data-starting-style')).toBe(true);
    frame();
    expect(alert.hasAttribute('data-starting-style')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toBe(alert);
    expect(alert.hasAttribute('data-ending-style')).toBe(true);

    // 퇴장 중에 다시 눌러도 onClose는 한 번
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    // 자식에서 올라온 끝 이벤트는 무시하고, 루트 자신의 끝 이벤트에서 언마운트한다
    fireEvent.transitionEnd(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('alert')).toBe(alert);
    fireEvent.transitionEnd(alert);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('autoClose: 끝 이벤트가 없으면 가장 늦은 transition + 50ms 뒤에 언마운트한다', () => {
    const onClose = vi.fn();
    render(<Alert description="저장했습니다" autoClose={1000} onClose={onClose} />);
    frame();
    act(() => vi.advanceTimersByTime(1000));
    expect(onClose).toHaveBeenCalledTimes(1);
    const alert = screen.getByRole('alert');
    expect(alert.hasAttribute('data-ending-style')).toBe(true);

    act(() => vi.advanceTimersByTime(400));
    expect(screen.queryByRole('alert')).toBe(alert);
    act(() => vi.advanceTimersByTime(100));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('visible=false도 같은 퇴장을 거친다 (onClose는 부르지 않는다)', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Alert description="업로드 중" visible onClose={onClose} />);
    frame();
    const alert = screen.getByRole('alert');

    rerender(<Alert description="업로드 중" visible={false} onClose={onClose} />);
    expect(screen.getByRole('alert')).toBe(alert);
    expect(alert.hasAttribute('data-ending-style')).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.transitionEnd(alert);
    expect(screen.queryByRole('alert')).toBeNull();

    // 다시 보이면 새로 진입한다
    rerender(<Alert description="업로드 중" visible onClose={onClose} />);
    expect(screen.getByRole('alert').hasAttribute('data-starting-style')).toBe(true);
  });

  it('reduced motion이면 기다리지 않고 바로 언마운트한다', () => {
    mockReducedMotion();
    const { rerender } = render(<Alert description="업로드 중" visible />);
    frame();
    rerender(<Alert description="업로드 중" visible={false} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
