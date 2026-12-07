import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Link } from '../src/react/Link';

describe('Link', () => {
  it('external — 새 창 · rel을 붙이고 이름에 새 창 안내가 들어간다', () => {
    render(
      <Link href="https://example.com" external>
        예제
      </Link>,
    );
    const link = screen.getByRole('link', { name: '예제 (새 창에서 열림)' });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('쓰는 쪽이 준 target · rel이 먼저다, arrow는 리터럴 클래스', () => {
    render(
      <Link href="/a" external rel="noopener" arrow>
        보기
      </Link>,
    );
    const link = screen.getByRole('link');
    expect(link.getAttribute('rel')).toBe('noopener');
    expect(link.className).toBe('nw-link nw-link--arrow');
    expect(link.querySelector('.nw-link__arrow')).not.toBeNull();
  });
});
