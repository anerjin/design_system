import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Timeline } from '../src/react/Timeline';

describe('Timeline', () => {
  it('item tone은 항목에 상태 클래스를, done과 함께여도 붙인다', () => {
    const { container } = render(
      <Timeline
        items={[
          { id: 'a', end: '배포', done: true },
          { id: 'b', end: '실패', done: true, tone: 'error' },
        ]}
      />,
    );
    const [first, second] = Array.from(container.querySelectorAll('li'));
    expect(first.className).toBe('nw-timeline__item is-active');
    expect(second.className).toBe('nw-timeline__item is-active nw-timeline__item--error');
  });

  it('fill은 루트에 클래스를 붙이고, 없으면 붙이지 않는다', () => {
    const { container, rerender } = render(<Timeline compact items={[{ id: 'a', end: '로그' }]} />);
    const root = container.querySelector('ul')!;
    expect(root.classList.contains('nw-timeline--fill')).toBe(false);
    rerender(<Timeline compact fill items={[{ id: 'a', end: '로그' }]} />);
    expect(root.classList.contains('nw-timeline--fill')).toBe(true);
  });
});
