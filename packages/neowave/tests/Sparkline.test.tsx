import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Sparkline } from '../src/react/Sparkline';

describe('Sparkline', () => {
  it('그림 하나로 읽히고 선과 끝 점을 그린다', () => {
    const { container } = render(<Sparkline values={[1, 3, 2]} label="추이 설명" />);
    expect(screen.getByRole('img', { name: '추이 설명' })).toBeTruthy();
    const line = container.querySelector('.nw-sparkline__line');
    expect(line?.getAttribute('d')).toMatch(/^M0\.00 94\.00 L50\.00 6\.00 L100\.00 50\.00$/);
    const marker = container.querySelector<HTMLElement>('.nw-sparkline__marker');
    expect(marker?.style.getPropertyValue('--_x')).toBe('100');
    expect(container.querySelector('.nw-sparkline__area')).toBeNull();
  });

  it('area는 면을, marker={false}는 점을 빼고, highlight는 점을 옮긴다', () => {
    const { container, rerender } = render(<Sparkline variant="area" values={[1, 2, 3]} marker={false} />);
    expect(container.querySelector('.nw-sparkline__area')).toBeTruthy();
    expect(container.querySelector('.nw-sparkline__marker')).toBeNull();
    rerender(<Sparkline values={[1, 2, 3]} highlight={0} />);
    expect(container.querySelector<HTMLElement>('.nw-sparkline__marker')?.style.getPropertyValue('--_x')).toBe('0');
  });

  it('막대는 0부터 높이를 재고, 강조 막대와 이름 줄을 그린다', () => {
    const { container } = render(
      <Sparkline variant="bar" values={[2, 4]} highlight={1} labels={['월', '화']} fill="var(--nw-cat-3)" />,
    );
    const bars = container.querySelectorAll<HTMLElement>('.nw-sparkline__bar');
    expect(bars).toHaveLength(2);
    expect(bars[0].style.getPropertyValue('--_level')).toBe('0.5');
    expect(bars[1].hasAttribute('data-highlight')).toBe(true);
    expect(container.querySelectorAll('.nw-sparkline__label')[1].textContent).toBe('화');
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('nw-sparkline--bottom');
    expect(root.style.getPropertyValue('--_tone')).toBe('var(--nw-cat-3)');
    expect(root.style.getPropertyValue('--_count')).toBe('2');
  });

  it('min · max로 범위를 고정하고 범위 밖 값은 끝에 붙인다', () => {
    const { container } = render(<Sparkline variant="bar" align="center" values={[-1, 0.5, 9]} min={0} max={1} />);
    const levels = [...container.querySelectorAll<HTMLElement>('.nw-sparkline__bar')].map((bar) =>
      bar.style.getPropertyValue('--_level'),
    );
    expect(levels).toEqual(['0', '0.5', '1']);
    expect((container.firstElementChild as HTMLElement).className).toContain('nw-sparkline--center');
  });

  it('값이 없으면 빈 칸만 그린다', () => {
    const { container } = render(<Sparkline values={[]} />);
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('img', { name: '추이' })).toBeTruthy();
  });

  it('선의 이름은 그 값의 점과 같은 x에 놓이고, 이름이 없으면 줄도 없다', () => {
    const { container, rerender } = render(<Sparkline values={[1, 2, 3]} highlight={0} labels={['지금', '1시', '2시']} />);
    const names = [...container.querySelectorAll<HTMLElement>('.nw-sparkline__label')];
    expect(names.map((name) => name.style.getPropertyValue('--_x'))).toEqual(['0', '50', '100']);
    expect(names[0].hasAttribute('data-highlight')).toBe(true);
    expect((container.firstElementChild as HTMLElement).className).toContain('nw-sparkline--named');
    rerender(<Sparkline values={[1, 2, 3]} />);
    expect(container.querySelector('.nw-sparkline__labels')).toBeNull();
    expect((container.firstElementChild as HTMLElement).className).not.toContain('nw-sparkline--named');
  });
});
