import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Kbd, KbdGroup } from '../src/react/Kbd';

describe('Kbd', () => {
  it('기본은 raised — 모양 클래스가 없다', () => {
    const { container } = render(<Kbd>K</Kbd>);
    expect(container.querySelector('kbd')?.className).toBe('nw-kbd nw-kbd--md');
  });

  it('variant · pressed는 클래스, KbdGroup은 variant를 모든 키에 넘긴다', () => {
    const { container, rerender } = render(
      <Kbd variant="outline" pressed>
        K
      </Kbd>,
    );
    const kbd = container.querySelector('kbd')!;
    expect(kbd.classList.contains('nw-kbd--outline')).toBe(true);
    expect(kbd.classList.contains('nw-kbd--pressed')).toBe(true);
    rerender(<KbdGroup keys={['Ctrl', 'K']} variant="soft" />);
    expect(Array.from(container.querySelectorAll('kbd')).every((el) => el.classList.contains('nw-kbd--soft'))).toBe(true);
  });
});
