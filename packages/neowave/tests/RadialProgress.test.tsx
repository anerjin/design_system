import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { RadialProgress } from '../src/react/RadialProgress';

describe('RadialProgress', () => {
  it('역할 색은 클래스로, 인라인 --_tone은 없다', () => {
    const { container } = render(<RadialProgress value={40} color="success" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains('nw-radial-progress--success')).toBe(true);
    expect(root.style.getPropertyValue('--_tone')).toBe('');
    expect(root.getAttribute('aria-valuenow')).toBe('40');
  });

  it('fill은 CSS 색을 --_tone으로 주고 color보다 앞선다, 넘긴 style은 지킨다', () => {
    const { container } = render(<RadialProgress value={40} color="info" fill="var(--nw-cat-2)" style={{ marginInline: 4 }} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--_tone')).toBe('var(--nw-cat-2)');
    expect(root.style.marginInline).toBe('4px');
    expect(root.getAttribute('fill')).toBeNull();
  });

  it('fill을 바꾸면 같은 링이 새 색을 받는다(배경 링 클래스는 그대로)', () => {
    const { container, rerender } = render(<RadialProgress value={10} fill="var(--nw-cat-1)" />);
    rerender(<RadialProgress value={10} fill="var(--nw-cat-3)" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--_tone')).toBe('var(--nw-cat-3)');
    expect(root.querySelector('.nw-radial-progress__track')).not.toBeNull();
  });
});
