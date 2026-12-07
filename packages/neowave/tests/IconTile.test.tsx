import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IconTile } from '../src/react/Icon';

describe('IconTile', () => {
  it('기본은 장식(aria-hidden) · md · 회색, 안에 아이콘 하나', () => {
    const { container } = render(<IconTile name="folder" />);
    const tile = container.firstElementChild as HTMLElement;
    expect(tile.className).toBe('nw-icon-tile');
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    expect(tile.querySelectorAll('svg')).toHaveLength(1);
  });

  it('aria-label이 있으면 그림으로 읽고, category가 tone보다 앞선다', () => {
    render(<IconTile name="check" size="xl" shape="circle" tone="success" category={2} variant="solid" aria-label="결제 완료" />);
    const tile = screen.getByRole('img', { name: '결제 완료' });
    expect(tile.className).toContain('nw-icon-tile--xl');
    expect(tile.className).toContain('nw-icon-tile--circle');
    expect(tile.className).toContain('nw-icon-tile--cat-2');
    expect(tile.className).not.toContain('nw-icon-tile--success');
    expect(tile.className).toContain('nw-icon-tile--solid');
  });

  it('name이 없으면 children(글자)을 넣는다', () => {
    const { container } = render(<IconTile size="lg">PDF</IconTile>);
    expect(container.textContent).toBe('PDF');
    expect(container.querySelector('svg')).toBeNull();
  });
});
