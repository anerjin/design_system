import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Status } from '../src/react/Status';

describe('Status', () => {
  it('기본은 속이 찬 점 · md, 역할 색은 클래스로', () => {
    const { container } = render(<Status color="success" label="온라인" />);
    const dot = container.firstElementChild as HTMLElement;
    expect(dot.className).toBe('nw-status nw-status--success nw-status--md');
    expect(dot.getAttribute('aria-label')).toBe('온라인');
    expect(dot.style.getPropertyValue('--_tone')).toBe('');
  });

  it('fill은 CSS 색을 --_tone으로 주고, 넘긴 style은 지킨다', () => {
    const { container } = render(<Status color="info" fill="var(--nw-cat-3)" style={{ marginInline: 4 }} aria-hidden="true" />);
    const dot = container.firstElementChild as HTMLElement;
    expect(dot.style.getPropertyValue('--_tone')).toBe('var(--nw-cat-3)');
    expect(dot.style.marginInline).toBe('4px');
    expect(dot.getAttribute('aria-hidden')).toBe('true');
  });

  it('variant="outline"은 속이 빈 고리 클래스, solid는 클래스 없음', () => {
    const { container, rerender } = render(<Status variant="outline" size="sm" />);
    const dot = container.firstElementChild as HTMLElement;
    expect(dot.classList.contains('nw-status--outline')).toBe(true);
    expect(dot.classList.contains('nw-status--sm')).toBe(true);
    rerender(<Status variant="solid" size="sm" />);
    expect((container.firstElementChild as HTMLElement).classList.contains('nw-status--outline')).toBe(false);
  });
});
