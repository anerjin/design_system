import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ResendButton } from '../src/react/ResendButton';

/** 1초씩 — 다음 초는 다시 그린 뒤의 effect가 건다 */
const tick = (seconds: number) => {
  for (let i = 0; i < seconds; i += 1) act(() => vi.advanceTimersByTime(1000));
};

describe('ResendButton', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('처음에는 세고, 다 세면 버튼이 된다. 숫자는 live가 아닌 timer', () => {
    const { container } = render(<ResendButton seconds={3} />);
    expect(container.textContent).toContain('초 뒤에 다시 보낼 수 있습니다');
    const timer = screen.getByRole('timer');
    expect(timer.getAttribute('aria-live')).toBe('off');
    tick(3);
    expect(screen.getByRole('button', { name: '다시 보내기' })).toBeTruthy();
  });

  it('누르면 onResend, 다시 센다 — 포커스는 대기 글자로, 다 세면 다시 버튼으로', () => {
    const onResend = vi.fn();
    render(
      <ResendButton seconds={2} waiting={false} onResend={onResend}>
        코드 다시 보내기
      </ResendButton>,
    );
    const button = screen.getByRole('button', { name: '코드 다시 보내기' });
    button.focus();
    fireEvent.click(button);
    expect(onResend).toHaveBeenCalledTimes(1);
    expect((document.activeElement as HTMLElement).className).toContain('nw-resend-button__wait');
    tick(2);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '코드 다시 보내기' }));
  });

  it('포커스가 밖에 있으면 옮기지 않는다', () => {
    render(<ResendButton seconds={1} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(document.activeElement).toBe(document.body);
  });
});
