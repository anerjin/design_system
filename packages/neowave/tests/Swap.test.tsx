import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Swap } from '../src/react/Swap';

describe('Swap', () => {
  it('기본은 체크박스로 켜고 끈다', () => {
    render(<Swap label="테마" on="낮" off="밤" />);
    expect(screen.getByRole('checkbox', { name: '테마' })).toBeTruthy();
  });

  it('interactive={false} — 체크박스 없이 checked가 쪽을 정하고, 숨은 쪽은 읽히지 않는다', () => {
    const { container, rerender } = render(<Swap interactive={false} effect="slide" on="복사됨" off="복사" />);
    const root = container.firstElementChild as HTMLElement;
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(root.tagName).toBe('SPAN');
    expect(root.className).toBe('nw-swap nw-swap--static nw-swap--slide');
    expect(root.hasAttribute('data-checked')).toBe(false);
    expect(root.querySelector('.nw-swap__on')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.nw-swap__off')?.hasAttribute('aria-hidden')).toBe(false);
    rerender(<Swap interactive={false} effect="slide" checked on="복사됨" off="복사" />);
    expect(root.hasAttribute('data-checked')).toBe(true);
    expect(root.querySelector('.nw-swap__off')?.getAttribute('aria-hidden')).toBe('true');
  });
});
