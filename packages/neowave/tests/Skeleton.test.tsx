import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Skeleton } from '../src/react/Skeleton';

describe('Skeleton', () => {
  it('기본은 rect · sheen, 크기를 안 주면 style도 건드리지 않는다', () => {
    const { container } = render(<Skeleton />);
    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toBe('nw-skeleton nw-skeleton--rect nw-skeleton--sheen');
    expect(node.getAttribute('style')).toBeNull();
    expect(node.getAttribute('aria-hidden')).toBe('true');
  });

  it('size는 너비 · 높이 둘 다, 숫자는 px, width · height · style이 그 위에', () => {
    const { container } = render(<Skeleton shape="circle" size={40} height="3rem" style={{ width: 10 }} animation="none" />);
    const node = container.firstElementChild as HTMLElement;
    expect(node.className).toBe('nw-skeleton nw-skeleton--circle nw-skeleton--still');
    expect(node.style.height).toBe('3rem');
    expect(node.style.width).toBe('10px');
  });
});
