import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Legend, legendSeriesColor } from '../src/react/Legend';

describe('Legend', () => {
  it('색을 주지 않으면 Chart 계열 색을 순서대로, tone·color를 주면 그 색', () => {
    const { container } = render(
      <Legend items={[{ label: '가' }, { label: '나' }, { label: '다', tone: 'success' }, { label: '라', color: 'red' }]} />,
    );
    const colors = Array.from(container.querySelectorAll<HTMLElement>('.nw-legend__entry')).map((el) =>
      el.style.getPropertyValue('--_color'),
    );
    expect(colors).toEqual(['var(--nw-cat-1)', 'var(--nw-cat-2)', 'var(--nw-success)', 'red']);
    expect(legendSeriesColor(7)).toBe('var(--nw-cat-2)');
  });

  it('onToggle이 없으면 목록, 있으면 aria-pressed 버튼(보이는 중 = true)', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<Legend items={[{ key: 'a', label: '검색' }]} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('listitem').textContent).toBe('검색');

    rerender(<Legend items={[{ key: 'a', label: '검색' }, { key: 'b', label: '소셜', hidden: true }]} onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: '검색' }).getAttribute('aria-pressed')).toBe('true');
    const off = screen.getByRole('button', { name: '소셜' });
    expect(off.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(off);
    expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ key: 'b' }), 1);
  });

  it('모양·방향은 리터럴 클래스, 항목 모양이 전체 모양보다 앞선다. 값과 아이콘을 그린다', () => {
    const { container } = render(
      <Legend
        direction="vertical"
        shape="rect"
        items={[{ label: '가', value: '42%' }, { label: '나', shape: 'line' }, { label: '다', icon: <svg data-testid="i" /> }]}
      />,
    );
    expect(container.firstElementChild?.className).toBe('nw-legend nw-legend--vertical');
    const swatches = container.querySelectorAll('.nw-legend__swatch');
    expect(swatches[0].className).toContain('nw-legend__swatch--rect');
    expect(swatches[1].className).toContain('nw-legend__swatch--line');
    expect(swatches).toHaveLength(2);
    expect(container.querySelector('.nw-legend__value')?.textContent).toBe('42%');
    expect(screen.getByTestId('i').closest('.nw-legend__icon')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Legend dash', () => {
  it('dash는 리터럴 클래스이고, 꺼진 토글에서도 비우지 않는다(선만 있는 모양)', () => {
    const { container } = render(<Legend shape="dash" items={[{ label: '지난주', hidden: true }]} onToggle={() => {}} />);
    const swatch = container.querySelector('.nw-legend__swatch')!;
    expect(swatch.className).toBe('nw-legend__swatch nw-legend__swatch--dash');
  });

  it('variant · valueAlign은 루트 클래스, tick은 색 칸 모양', () => {
    const { container } = render(<Legend variant="chip" valueAlign="end" items={[{ label: '목표', shape: 'tick', value: '68%' }]} />);
    const root = container.querySelector('.nw-legend')!;
    expect(root.classList.contains('nw-legend--chip')).toBe(true);
    expect(root.classList.contains('nw-legend--value-end')).toBe(true);
    expect(container.querySelector('.nw-legend__swatch--tick')).not.toBeNull();
  });
});
