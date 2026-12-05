import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, render } from '@testing-library/react';
import { Countdown, CountdownTimer } from '../src/react/Countdown';

const START = new Date(2025, 0, 1, 12, 0, 0).getTime();

/** 1초씩 흘려서 틱마다 React가 다시 그릴 틈을 준다 */
function tick(seconds: number, step = 1000) {
  for (let elapsed = 0; elapsed < seconds * 1000; elapsed += step) {
    act(() => {
      vi.advanceTimersByTime(step);
    });
  }
}

function secondsShown(container: HTMLElement) {
  const values = container.querySelectorAll('.nw-countdown-timer__value');
  return Number(values[values.length - 1].textContent);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});

describe('CountdownTimer — onComplete와 target (audit #6)', () => {
  it('인라인 onComplete가 부모를 다시 그려도 완료 콜백은 한 번만 불린다', () => {
    const onDone = vi.fn();
    const target = START + 3000;

    function Page() {
      const [, setRenders] = useState(0);
      return (
        <CountdownTimer
          target={new Date(target)}
          onComplete={() => {
            onDone();
            setRenders((n) => n + 1);
          }}
        />
      );
    }

    render(<Page />);
    tick(10);

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('같은 시각의 새 Date로 자주 다시 그려도 처음부터 다시 세지 않는다', () => {
    const onComplete = vi.fn();
    const target = START + 3000;
    const { container, rerender } = render(
      <CountdownTimer target={new Date(target)} onComplete={onComplete} />,
    );
    expect(secondsShown(container)).toBe(3);

    // 0.5초마다 부모가 다시 그린다고 가정 — 1초 간격 타이머보다 잦다
    for (let i = 0; i < 8; i++) {
      tick(0.5, 500);
      rerender(<CountdownTimer target={new Date(target)} onComplete={onComplete} />);
    }

    expect(secondsShown(container)).toBe(0);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('target이 바뀌면 새 목표에 대해 한 번 더 불린다', () => {
    const onComplete = vi.fn();
    const { rerender } = render(
      <CountdownTimer target={new Date(START + 2000)} onComplete={onComplete} />,
    );
    tick(3);
    expect(onComplete).toHaveBeenCalledTimes(1);

    rerender(<CountdownTimer target={new Date(START + 6000)} onComplete={onComplete} />);
    tick(5);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('완료 전에 onComplete가 바뀌면 최신 콜백을 부른다', () => {
    const first = vi.fn();
    const second = vi.fn();
    const target = new Date(START + 2000);
    const { rerender } = render(<CountdownTimer target={target} onComplete={first} />);

    tick(1);
    rerender(<CountdownTimer target={target} onComplete={second} />);
    tick(3);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('Countdown variant', () => {
  it('inline은 리터럴 클래스를, 기본은 아무것도 더하지 않는다', () => {
    const { container, rerender } = render(<Countdown value={5} />);
    expect(container.firstElementChild?.className).toBe('nw-countdown');
    rerender(<Countdown value={5} variant="inline" className="x" />);
    expect(container.firstElementChild?.className).toBe('nw-countdown nw-countdown--inline x');
  });
});

describe('CountdownTimer size', () => {
  it('md는 아무것도 더하지 않고, sm은 리터럴 클래스를 붙인다', () => {
    const target = new Date(Date.now() + 90_000);
    const { container, rerender } = render(<CountdownTimer target={target} />);
    expect(container.firstElementChild?.className).toBe('nw-countdown-timer');
    rerender(<CountdownTimer target={target} size="sm" className="x" />);
    expect(container.firstElementChild?.className).toBe('nw-countdown-timer nw-countdown-timer--sm x');
  });

  it('sm은 일만 보이고 시·분·초 이름은 화면 낭독기에만 남긴다', () => {
    const target = new Date(Date.now() + 2 * 86400_000 + 3 * 3600_000);
    const { container } = render(<CountdownTimer target={target} size="sm" />);
    const labels = [...container.querySelectorAll('.nw-countdown-timer__label')];
    expect(labels.map((label) => label.textContent)).toEqual(['일', '시간', '분', '초']);
    expect(labels.map((label) => label.classList.contains('nw-sr-only'))).toEqual([false, true, true, true]);
  });
});

describe('Countdown live (매초 읽지 않기)', () => {
  const live = (root: Element | null) => root?.querySelector('[role="timer"]')?.getAttribute('aria-live');

  it('기본은 읽고, inline은 끄고, live로 바꿀 수 있다', () => {
    const { container, rerender } = render(<Countdown value={5} />);
    expect(live(container)).toBe('polite');
    rerender(<Countdown value={5} variant="inline" />);
    expect(live(container)).toBe('off');
    rerender(<Countdown value={5} variant="inline" live />);
    expect(live(container)).toBe('polite');
    rerender(<Countdown value={5} live={false} />);
    expect(live(container)).toBe('off');
  });

  it('CountdownTimer는 기본으로 읽지 않고 묶음이 timer다', () => {
    const target = new Date(Date.now() + 90_000);
    const { container, rerender } = render(<CountdownTimer target={target} showDays={false} />);
    const timer = container.firstElementChild;
    expect(timer?.getAttribute('role')).toBe('timer');
    expect(container.querySelectorAll('[aria-live="polite"]').length).toBe(0);
    rerender(<CountdownTimer target={target} showDays={false} live />);
    expect(container.querySelectorAll('[aria-live="polite"]').length).toBe(3);
  });
});
