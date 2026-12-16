import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Navbar } from '../src/react/Navbar';

describe('Navbar center', () => {
  it('메뉴가 없으면 가운데에 내용을 놓는다', () => {
    const { container } = render(<Navbar brand="NEO" center={<button type="button">에이전트</button>} actions="끝" />);
    expect(container.querySelector('.nw-navbar__center')?.contains(screen.getByRole('button', { name: '에이전트' }))).toBe(true);
    expect(container.querySelector('.nw-navbar__menu')).toBeNull();
  });

  it('메뉴가 있으면 메뉴가 그 자리를 쓴다', () => {
    const { container } = render(<Navbar items={[{ id: 'home', label: '홈', href: '#' }]} center="가운데" />);
    expect(container.querySelector('.nw-navbar__center')).toBeNull();
    expect(screen.getByRole('link', { name: '홈' })).toBeTruthy();
  });
});
