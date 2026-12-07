import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RatingSummary } from '../src/react/RatingSummary';

describe('RatingSummary', () => {
  it('평균을 counts로 계산하고 개수 문장을 쓴다', () => {
    const { container } = render(<RatingSummary counts={[3, 1, 0, 0, 0]} />);
    // (3×5 + 1×4) / 4 = 4.75 → 4.8
    expect(container.querySelector('.nw-rating-summary__value')?.textContent).toBe('4.8');
    expect(container.querySelector('.nw-rating-summary__total')?.textContent).toBe('리뷰 4개');
    expect(screen.getByRole('list', { name: '별점 분포' })).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('onSelect가 있으면 점수 줄이 토글 버튼이 되고 0개 점수는 막힌다', () => {
    const onSelect = vi.fn();
    const { rerender } = render(<RatingSummary counts={[5, 0, 1, 0, 0]} selected={null} onSelect={onSelect} />);
    const five = screen.getByRole('button', { name: /^5점 리뷰만 보기/ });
    expect(screen.getByRole('button', { name: '전체 리뷰' }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByRole('button', { name: /^4점 리뷰만 보기/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(five);
    expect(onSelect).toHaveBeenLastCalledWith(5);

    rerender(<RatingSummary counts={[5, 0, 1, 0, 0]} selected={5} onSelect={onSelect} />);
    expect(five.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(five);
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it('allLabel이 빈 문자열이면 전체 버튼이 없고, 막대 비율이 --_share로 간다', () => {
    const { container } = render(<RatingSummary counts={[1, 3]} onSelect={() => {}} allLabel="" average={1.2} />);
    expect(screen.queryByRole('button', { name: '전체 리뷰' })).toBeNull();
    const rows = container.querySelectorAll<HTMLElement>('.nw-rating-summary__row');
    expect(rows).toHaveLength(2);
    expect(rows[1].style.getPropertyValue('--_share')).toBe('0.75');
    expect(container.querySelector('.nw-rating-summary__value')?.textContent).toBe('1.2');
  });

  it('aspects는 분포 아래 이름 있는 목록, 값은 만점 안으로 맞춘다', () => {
    render(<RatingSummary counts={[3, 1, 0, 0, 0]} aspects={[{ label: '청결도', value: 4.9 }, { label: '위치', value: 7 }]} />);
    const list = screen.getByRole('list', { name: '항목별 점수' });
    const items = Array.from(list.querySelectorAll('li')).map((li) => li.getAttribute('aria-label'));
    expect(items).toEqual(['청결도 5점 만점에 4.9점', '위치 5점 만점에 5.0점']);
  });

  it("countFormat='percent'면 줄 끝에 비율", () => {
    const { container } = render(<RatingSummary counts={[3, 1, 0, 0, 0]} countFormat="percent" />);
    const counts = Array.from(container.querySelectorAll('.nw-rating-summary__row .nw-rating-summary__count')).map((el) => el.textContent);
    expect(counts).toEqual(['75%', '25%', '0%', '0%', '0%']);
  });
});
