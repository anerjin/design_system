import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Select } from '../src/react/Select';

describe('Select', () => {
  it('fit · shape는 클래스, 기본에는 없다', () => {
    const { rerender } = render(<Select aria-label="정렬" options={[{ value: 'a', label: '최신순' }]} />);
    const select = screen.getByRole('combobox');
    expect(select.className).toBe('nw-select nw-select--md');
    rerender(<Select aria-label="정렬" fit shape="pill" options={[{ value: 'a', label: '최신순' }]} />);
    expect(select.classList.contains('nw-select--fit')).toBe(true);
    expect(select.classList.contains('nw-select--pill')).toBe(true);
  });
});
