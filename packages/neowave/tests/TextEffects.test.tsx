import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { RotatingText } from '../src/react/RotatingText';
import { ShimmeringText } from '../src/react/ShimmeringText';
import { SlidingNumber } from '../src/react/SlidingNumber';
import { TypingText } from '../src/react/TypingText';

describe('ShimmeringText', () => {
  it('기본은 band — 글자를 나누지 않는다', () => {
    const { container } = render(<ShimmeringText>생각하는 중</ShimmeringText>);
    const root = container.firstElementChild!;
    expect(root.className).toBe('nw-shimmering-text');
    expect(root.textContent).toBe('생각하는 중');
  });

  it('variant="wave"는 글자마다 --i를 단 칸으로 나누고, 전체 문구를 한 번 읽힌다', () => {
    const { container } = render(
      <ShimmeringText variant="wave" tone="muted">
        생각 중
      </ShimmeringText>,
    );
    const root = container.firstElementChild!;
    expect(root.classList.contains('nw-shimmering-text--wave')).toBe(true);
    expect(root.classList.contains('nw-shimmering-text--muted')).toBe(true);
    const chars = root.querySelectorAll<HTMLElement>('.nw-shimmering-text__char');
    expect(chars).toHaveLength(4);
    expect(chars[3].style.getPropertyValue('--i')).toBe('3');
    expect(chars[0].parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('생각 중');
  });

  it('children이 문자열이 아니면 wave여도 band로 그린다', () => {
    const { container } = render(
      <ShimmeringText variant="wave">
        <b>굵게</b>
      </ShimmeringText>,
    );
    expect(container.querySelector('.nw-shimmering-text__char')).toBeNull();
    expect(container.firstElementChild?.classList.contains('nw-shimmering-text--wave')).toBe(false);
  });
});

describe('RotatingText', () => {
  it('effect · emphasis가 클래스로 붙고, 기본 rise · none은 클래스가 없다', () => {
    const { container, rerender } = render(<RotatingText words={['하나', '둘']} />);
    expect(container.querySelector('.nw-rotating-text')?.className).toBe('nw-rotating-text');
    rerender(<RotatingText words={['하나', '둘']} effect="flip" emphasis="box" />);
    const root = container.querySelector('.nw-rotating-text')!;
    expect(root.classList.contains('nw-rotating-text--flip')).toBe(true);
    expect(root.classList.contains('nw-rotating-text--box')).toBe(true);
  });
});

describe('TypingText', () => {
  it('unit="word"면 한 번에 낱말 하나(띄어쓰기 포함)씩 친다', () => {
    vi.useFakeTimers();
    const { container } = render(<TypingText unit="word" speed={100} text="빠르게 가볍게 만드세요" />);
    const value = () => container.querySelector('.nw-typing-text__value')?.textContent;
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(value()).toBe('빠르게 ');
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(value()).toBe('빠르게 가볍게 ');
    expect(container.querySelector('.nw-sr-only')?.textContent).toBe('빠르게 가볍게 만드세요');
  });

  it('caretShape가 클래스로 붙는다(기본 bar는 없음)', () => {
    const { container } = render(<TypingText text="a" caretShape="block" />);
    expect(container.firstElementChild?.classList.contains('nw-typing-text--caret-block')).toBe(true);
  });
});

describe('SlidingNumber', () => {
  it('trend면 오르면 up, 내리면 down을 잠깐 달고 지운다', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<SlidingNumber trend value={10} />);
    const root = () => container.firstElementChild!;
    expect(root().hasAttribute('data-trend')).toBe(false);
    rerender(<SlidingNumber trend value={12} />);
    expect(root().getAttribute('data-trend')).toBe('up');
    rerender(<SlidingNumber trend value={7} />);
    expect(root().getAttribute('data-trend')).toBe('down');
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(root().hasAttribute('data-trend')).toBe(false);
  });

  it('trend가 없으면 값이 바뀌어도 표시하지 않는다 · stagger는 자리마다 --p', () => {
    const { container, rerender } = render(<SlidingNumber stagger value={105} />);
    rerender(<SlidingNumber stagger value={210} />);
    const root = container.firstElementChild!;
    expect(root.hasAttribute('data-trend')).toBe(false);
    expect(root.classList.contains('nw-sliding-number--stagger')).toBe(true);
    const places = Array.from(root.querySelectorAll<HTMLElement>('.nw-sliding-number__reel, [style*="--p"]')).map((el) =>
      el.style.getPropertyValue('--p'),
    );
    expect(places.filter(Boolean)).toEqual(['3', '2', '1']);
  });
});
