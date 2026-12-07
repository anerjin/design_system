import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Footer } from '../src/react/Footer';

describe('Footer', () => {
  it('counts its columns for the track sizing when a closing row is set', () => {
    const { container } = render(
      <Footer brand={<p>브랜드</p>} bottom={<p>© 2026</p>}>
        <nav>가</nav>
        <nav>나</nav>
        <nav>다</nav>
      </Footer>,
    );
    const footer = container.querySelector('footer')!;
    // brand takes two tracks
    expect(footer.style.getPropertyValue('--_columns')).toBe('5');
    expect(footer.querySelector('.nw-footer__bottom')).not.toBeNull();
  });

  it('leaves the style alone without a closing row and keeps the caller style', () => {
    const { container } = render(
      <Footer style={{ color: 'red' }}>
        <nav>가</nav>
      </Footer>,
    );
    const footer = container.querySelector('footer')!;
    expect(footer.style.getPropertyValue('--_columns')).toBe('');
    expect(footer.style.color).toBe('red');
  });
});
