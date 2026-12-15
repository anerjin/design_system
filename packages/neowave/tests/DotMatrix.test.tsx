import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DotMatrix } from '../src/react/DotMatrix';

describe('DotMatrix', () => {
  it('읽기 전용이면 그림 하나로 읽히고 칸마다 밝기를 넘긴다', () => {
    const { container } = render(<DotMatrix cols={3} values={[0, 0.5, 1, 2]} marks={[2]} label="판" />);
    expect(screen.getByRole('img', { name: '판' })).toBeTruthy();
    const dots = container.querySelectorAll<HTMLElement>('.nw-dot-matrix__dot');
    expect(dots).toHaveLength(4);
    expect(dots[1].style.getPropertyValue('--_v')).toBe('0.5');
    expect(dots[3].style.getPropertyValue('--_v')).toBe('1'); // 1을 넘으면 1
    expect(dots[0].hasAttribute('data-on')).toBe(false);
    expect(dots[2].hasAttribute('data-mark')).toBe(true);
    expect(container.querySelector('button')).toBeNull();
  });

  it('fill은 --_tone으로, 크기 · 모양은 수정자 클래스로', () => {
    const { container } = render(
      <DotMatrix cols={2} values={[1, 0]} size="fluid" shape="square" fill="var(--nw-cat-2)" color="success" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('nw-dot-matrix--fluid');
    expect(root.className).toContain('nw-dot-matrix--square');
    expect(root.className).toContain('nw-dot-matrix--success');
    expect(root.style.getPropertyValue('--_tone')).toBe('var(--nw-cat-2)');
    expect(root.style.getPropertyValue('--_cols')).toBe('2');
  });

  it('editable: 누르면 그 칸을 켜고 끈다', () => {
    const onValuesChange = vi.fn();
    render(<DotMatrix cols={2} values={[0, 1, 0, 0]} editable onValuesChange={onValuesChange} label="그림판" />);
    expect(screen.getByRole('group', { name: '그림판' })).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole('button', { name: '1행 1열' }), { button: 0 });
    expect(onValuesChange).toHaveBeenLastCalledWith([1, 1, 0, 0]);
    fireEvent.pointerDown(screen.getByRole('button', { name: '1행 2열' }), { button: 0 });
    expect(onValuesChange).toHaveBeenLastCalledWith([0, 0, 0, 0]);
  });

  it('editable: 한 칸만 Tab에 서고 화살표로 옮기며 Space로 칠한다', () => {
    const onValuesChange = vi.fn();
    render(
      <DotMatrix
        cols={2}
        values={[0, 0, 0, 0]}
        editable
        onValuesChange={onValuesChange}
        cellLabel={(index) => `칸 ${index}`}
      />,
    );
    const first = screen.getByRole('button', { name: '칸 0' });
    expect(first.tabIndex).toBe(0);
    expect(screen.getByRole('button', { name: '칸 1' }).tabIndex).toBe(-1);
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    const below = screen.getByRole('button', { name: '칸 2' });
    expect(document.activeElement).toBe(below);
    expect(below.tabIndex).toBe(0);
    fireEvent.keyDown(below, { key: ' ' });
    expect(onValuesChange).toHaveBeenLastCalledWith([0, 0, 1, 0]);
    expect(below.getAttribute('aria-pressed')).toBe('false'); // 제어 값은 부모가 바꾼다
    fireEvent.keyDown(below, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '칸 3' }));
  });
});
