import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Diff } from '../src/react/Diff';

describe('Diff', () => {
  it('모서리 표시는 각 판 안에, 화살표 손잡이는 arrows일 때만 그린다', () => {
    const { container, rerender } = render(<Diff before="a" after="b" beforeLabel="전" afterLabel="후" />);
    expect(container.querySelector('.nw-diff__before .nw-diff__label--before')?.textContent).toBe('전');
    expect(container.querySelector('.nw-diff__after .nw-diff__label--after')?.textContent).toBe('후');
    expect(container.querySelector('.nw-diff__knob')).toBeNull();
    expect(container.querySelector('.nw-diff')?.classList.contains('nw-diff--bar')).toBe(true);
    rerender(<Diff before="a" after="b" handle="arrows" />);
    expect(container.querySelector('.nw-diff__knob')).not.toBeNull();
    expect(container.querySelector('.nw-diff')?.classList.contains('nw-diff--arrows')).toBe(true);
  });

  it('defaultPosition은 0–100으로 맞춰 --_pos에 넣고 소비자 style과 합친다', () => {
    const { container } = render(<Diff before="a" after="b" defaultPosition={140} style={{ height: 100 }} />);
    const figure = container.querySelector<HTMLElement>('.nw-diff')!;
    expect(figure.style.getPropertyValue('--_pos')).toBe('100');
    expect(figure.style.height).toBe('100px');
  });
});
