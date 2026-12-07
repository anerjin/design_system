import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Icon } from '../src/react/Icon';

describe('Icon', () => {
  it('spin — 리터럴 클래스 하나, 기본은 없음', () => {
    const { container, rerender } = render(<Icon name="refresh-cw" spin className="x" />);
    expect(container.querySelector('svg')?.getAttribute('class')).toContain('nw-icon nw-icon--spin x');
    rerender(<Icon name="refresh-cw" />);
    expect(container.querySelector('svg')?.getAttribute('class')).not.toContain('nw-icon--spin');
  });
});
