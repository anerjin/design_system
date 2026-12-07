import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Filter } from '../src/react/Filter';

const OPTIONS = [
  { value: 'korean', label: '한식', count: 12 },
  { value: 'chinese', label: '중식' },
];

describe('Filter', () => {
  it('count가 있으면 이름에 개수를 붙이고 글자 · 개수는 data 속성으로 그린다', () => {
    render(<Filter options={OPTIONS} />);
    const korean = screen.getByRole('radio', { name: '한식 12개' });
    expect(korean.getAttribute('data-label')).toBe('한식');
    expect(korean.getAttribute('data-count')).toBe('12');
    expect(screen.getByRole('radio', { name: '중식' }).hasAttribute('data-count')).toBe(false);
  });

  it('고르면 onChange, collapse={false} · size는 루트 클래스', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<Filter options={OPTIONS} onChange={onChange} />);
    const form = container.querySelector('form')!;
    expect(form.className).toBe('nw-filter');
    fireEvent.click(screen.getByRole('radio', { name: '중식' }));
    expect(onChange).toHaveBeenCalledWith('chinese');
    rerender(<Filter options={OPTIONS} onChange={onChange} collapse={false} size="md" />);
    expect(form.classList.contains('nw-filter--keep')).toBe(true);
    expect(form.classList.contains('nw-filter--md')).toBe(true);
  });
});
