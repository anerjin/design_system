import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Carousel, CarouselDots } from '../src/react/Carousel';

const items = ['a', 'b', 'c'].map((id) => ({ id, content: id.toUpperCase() }));

describe('CarouselDots', () => {
  it('누를 수 있는 점은 버튼이고 지금 슬라이드에 aria-current', () => {
    const onSelect = vi.fn();
    render(<CarouselDots count={3} index={1} onSelect={onSelect} />);
    const dots = screen.getAllByRole('button');
    expect(dots).toHaveLength(3);
    expect(dots[1].getAttribute('aria-current')).toBe('true');
    expect(dots[0].getAttribute('aria-current')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '3번째 슬라이드' }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it('onSelect가 없으면 보기만 하는 점 — "n / 전체"로 읽힌다', () => {
    render(<CarouselDots count={4} index={2} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByRole('img', { name: '3 / 4' })).toBeTruthy();
  });
});

describe('Carousel index', () => {
  it('index가 바뀌면 그 슬라이드로 스크롤한다', () => {
    const scrollTo = vi.fn();
    const { container, rerender } = render(<Carousel items={items} index={0} />);
    const scroller = container.querySelector<HTMLElement>('.nw-carousel')!;
    scroller.scrollTo = scrollTo;
    rerender(<Carousel items={items} index={2} />);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    rerender(<Carousel items={items} index={2} />);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
