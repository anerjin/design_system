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

  it('display="button"은 세는 동안에도 버튼(aria-disabled)이 남아 포커스를 지키고 남은 시간을 담는다', () => {
    const onResend = vi.fn();
    render(
      <ResendButton seconds={2} waiting={false} display="button" onResend={onResend}>
        다시 받기
      </ResendButton>,
    );
    const button = screen.getByRole('button', { name: '다시 받기' });
    button.focus();
    fireEvent.click(button);
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.textContent).toContain('2');
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onResend).toHaveBeenCalledTimes(1);
    tick(2);
    expect(button.hasAttribute('aria-disabled')).toBe(false);
  });

  it('format="clock"은 분:초를 하나의 timer로 읽는다', () => {
    render(<ResendButton seconds={125} format="clock" />);
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('2분 5초');
  });

  it('maxAttempts를 다 쓰면 대기가 끝난 뒤 버튼 대신 limitText(포커스도 따라간다)', () => {
    render(<ResendButton seconds={1} waiting={false} maxAttempts={1} limitText="그만" />);
    const button = screen.getByRole('button', { name: '다시 보내기' });
    button.focus();
    fireEvent.click(button);
    tick(1);
    expect(screen.queryByRole('button')).toBeNull();
    expect(document.activeElement?.textContent).toBe('그만');
  });

  it('onResend가 Promise면 끝날 때까지 aria-busy, 실패하면 세지 않고 버튼으로 남는다', async () => {
    let fail!: () => void;
    render(<ResendButton seconds={3} waiting={false} onResend={() => new Promise<void>((_, reject) => (fail = reject))} />);
    const button = screen.getByRole('button', { name: '다시 보내기' });
    fireEvent.click(button);
    expect(button.getAttribute('aria-busy')).toBe('true');
    await act(async () => fail());
    expect(button.hasAttribute('aria-busy')).toBe(false);
    expect(screen.getByRole('button', { name: '다시 보내기' })).toBe(button);
  });
});
