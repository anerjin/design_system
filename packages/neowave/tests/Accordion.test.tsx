import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Accordion } from '../src/react/Accordion';

const items = [
  { id: 'a', title: '1장', content: <ul><li>설치</li></ul> },
  { id: 'b', title: '2장', content: <ul><li>토큰</li></ul> },
];

describe('Accordion', () => {
  it('제어 모드: 누르면 onChange로 다음 열림 목록을 알리고, activeIds를 따른다', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Accordion items={items} activeIds={['a']} onChange={onChange} />);
    const [first, second] = screen.getAllByRole('button');
    expect(first.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(second);
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
    expect(second.getAttribute('aria-expanded')).toBe('false');
    rerender(<Accordion items={items} activeIds={['a', 'b']} onChange={onChange} />);
    expect(second.getAttribute('aria-expanded')).toBe('true');
  });

  it('headingLevel이면 제목을 그 수준의 제목 요소로 감싼다', () => {
    render(<Accordion items={items} headingLevel={3} />);
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map((node) => node.textContent)).toEqual(['1장', '2장']);
    expect(headings[0].querySelector('[role="button"]')).not.toBeNull();
  });

  it('flush는 nw-accordion--flush, 제목 수준이 없으면 감싸지 않는다', () => {
    const { container } = render(<Accordion items={items} variant="flush" />);
    expect(container.firstElementChild?.className).toContain('nw-accordion--flush');
    expect(screen.queryAllByRole('heading')).toHaveLength(0);
  });
});
