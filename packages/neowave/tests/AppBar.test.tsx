import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AppBar, AppBarAction } from '../src/react/AppBar';
import { Dock } from '../src/react/Dock';

describe('AppBar', () => {
  it('<header> 랜드마크에 h1 제목, 작은 글', () => {
    render(<AppBar title="장바구니" subtitle="상품 3개" />);
    const header = screen.getByRole('banner');
    expect(header.classList.contains('nw-app-bar--sticky')).toBe(true);
    expect(screen.getByRole('heading', { level: 1, name: '장바구니' })).toBeTruthy();
    expect(screen.getByText('상품 3개')).toBeTruthy();
  });

  it('onBack을 주면 뒤로 버튼(기본 이름 "뒤로"), 이름은 backLabel로', () => {
    const onBack = vi.fn();
    const { rerender } = render(<AppBar title="상세" onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: '뒤로' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    rerender(<AppBar title="상세" onBack={onBack} backLabel="목록으로" />);
    expect(screen.getByRole('button', { name: '목록으로' })).toBeTruthy();
  });

  it('onBack이 없으면 뒤로 버튼이 없다', () => {
    render(<AppBar title="홈" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(document.querySelector('.nw-app-bar__leading')).toBeNull();
  });

  it('large — 제목은 큰 제목 하나만 heading이고 머리의 작은 제목은 낭독기에서 숨긴다', () => {
    render(<AppBar large title="알림" />);
    expect(screen.getAllByRole('heading', { name: '알림' })).toHaveLength(1);
    expect(document.querySelector('.nw-app-bar__large-title')?.tagName).toBe('H1');
    expect(document.querySelector('.nw-app-bar__heading')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('스크롤하면 data-scrolled', () => {
    render(
      <div data-testid="scroller" style={{ overflowY: 'auto', height: 100 }}>
        <AppBar title="목록" />
      </div>,
    );
    const header = screen.getByRole('banner');
    expect(header.hasAttribute('data-scrolled')).toBe(false);
    const scroller = screen.getByTestId('scroller');
    scroller.scrollTop = 40;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    fireEvent.scroll(scroller);
    expect(header.hasAttribute('data-scrolled')).toBe(true);
    vi.restoreAllMocks();
  });

  it('align · divider · titleAs 수정자', () => {
    render(<AppBar title="상품" align="center" divider="always" titleAs="h2" />);
    const header = screen.getByRole('banner');
    expect(header.classList.contains('nw-app-bar--center')).toBe(true);
    expect(header.classList.contains('nw-app-bar--divider-always')).toBe(true);
    expect(screen.getByRole('heading', { level: 2, name: '상품' })).toBeTruthy();
  });
});

describe('AppBarAction', () => {
  it('아이콘 버튼 이름 = label, 개수가 있으면 이름에 더하고 보이는 숫자는 숨긴다', () => {
    const onClick = vi.fn();
    render(<AppBarAction icon={<svg />} label="장바구니" badge={3} onClick={onClick} />);
    const button = screen.getByRole('button', { name: '장바구니, 3개' });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalled();
    expect(button.querySelector('.nw-badge')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('badge 0이면 표시 없음, true면 점', () => {
    const { rerender } = render(<AppBarAction icon={<svg />} label="알림" badge={0} />);
    expect(screen.getByRole('button', { name: '알림' }).querySelector('.nw-badge')).toBeNull();
    rerender(<AppBarAction icon={<svg />} label="알림" badge />);
    const button = screen.getByRole('button', { name: '알림, 새 소식 있음' });
    expect(button.querySelector('.nw-badge--dot')).toBeTruthy();
  });
});

describe('Dock — badge · href', () => {
  it('개수는 99+로 줄이고 낭독기 문구를 덧붙인다', () => {
    render(<Dock items={[{ id: 'chat', icon: <svg />, label: '채팅', badge: 120 }]} />);
    const item = screen.getByRole('button', { name: /채팅.*120개/ });
    expect(item.querySelector('.nw-badge')?.textContent).toBe('99+');
  });

  it('badgeLabel로 문구를 바꾼다', () => {
    render(<Dock items={[{ id: 'cart', icon: <svg />, label: '장바구니', badge: 2, badgeLabel: '담은 상품 2개' }]} />);
    expect(screen.getByRole('button', { name: /장바구니.*담은 상품 2개/ })).toBeTruthy();
  });

  it('href를 주면 링크로, 현재 항목은 aria-current', () => {
    render(<Dock items={[{ id: 'me', icon: <svg />, label: '내 정보', href: '#me', active: true }]} />);
    const link = screen.getByRole('link', { name: '내 정보' });
    expect(link.getAttribute('href')).toBe('#me');
    expect(link.getAttribute('aria-current')).toBe('page');
  });
});

describe('AppBar — 아래 줄 · 진행 선 · 투명', () => {
  it('bottom은 머리 안 아래 줄, progress는 0–100으로 자른 progressbar', () => {
    const { container } = render(<AppBar title="가입" bottom={<span>칩</span>} progress={140} progressLabel="가입 진행" transparent />);
    const header = container.querySelector('header')!;
    expect(header.className).toContain('nw-app-bar--transparent');
    expect(header.querySelector('.nw-app-bar__bottom')?.textContent).toBe('칩');
    const bar = screen.getByRole('progressbar', { name: '가입 진행' });
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
    expect(bar.getAttribute('style')).toContain('--_progress: 1');
  });

  it('주지 않으면 아래 줄 · 진행 선이 없다', () => {
    const { container } = render(<AppBar title="홈" />);
    expect(container.querySelector('.nw-app-bar__bottom, .nw-app-bar__progress')).toBeNull();
    expect(container.querySelector('header')?.className).not.toContain('--transparent');
  });
});

