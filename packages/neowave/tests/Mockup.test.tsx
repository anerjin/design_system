import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MockupBrowser, MockupCode, MockupPhone, MockupWindow } from '../src/react/Mockup';

describe('MockupPhone', () => {
  it('기본은 내용을 화면에 바로 넣고 가운데 알약 카메라를 그린다', () => {
    const { container } = render(<MockupPhone>앱</MockupPhone>);
    expect(container.querySelector('.nw-mockup__display')?.textContent).toBe('앱');
    expect(container.querySelector('.nw-mockup__camera')).not.toBeNull();
    expect(container.querySelector('.nw-mockup__screen')).toBeNull();
  });

  it('상태 표시줄 · 홈 막대를 켜면 내용은 그 사이 칸에 들어가고, 장식은 읽지 않는다', () => {
    const { container } = render(
      <MockupPhone statusBar homeIndicator time="10:24">
        앱
      </MockupPhone>,
    );
    const status = container.querySelector('.nw-mockup__status');
    expect(status?.textContent).toBe('10:24');
    expect(status?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.nw-mockup__screen')?.textContent).toBe('앱');
    expect(container.querySelector('.nw-mockup__home')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('카메라 모양 · 가로 방향은 클래스로, none이면 카메라가 없다', () => {
    const { container, rerender } = render(
      <MockupPhone camera="notch" orientation="landscape">
        앱
      </MockupPhone>,
    );
    const phone = container.firstElementChild;
    expect(phone?.classList.contains('nw-mockup--camera-notch')).toBe(true);
    expect(phone?.classList.contains('nw-mockup--landscape')).toBe(true);
    rerender(<MockupPhone camera="none">앱</MockupPhone>);
    expect(container.querySelector('.nw-mockup__camera')).toBeNull();
  });
});

describe('MockupBrowser', () => {
  it('탭을 주면 지금 탭을 표시하고 주소는 아래 줄로 간다', () => {
    const { container } = render(
      <MockupBrowser url="https://example.com" navigation tabs={['첫 탭', '둘째 탭']} activeTab={1}>
        화면
      </MockupBrowser>,
    );
    const tabs = container.querySelectorAll('.nw-mockup__tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[1].hasAttribute('data-active')).toBe(true);
    expect(tabs[0].hasAttribute('data-active')).toBe(false);
    const row = container.querySelector('.nw-mockup__addressbar');
    expect(row?.querySelector('.nw-mockup__nav')).not.toBeNull();
    expect(row?.textContent).toContain('https://example.com');
  });

  it('windows 창 버튼은 오른쪽 끝에 그리고 읽지 않는다', () => {
    const { container } = render(
      <MockupBrowser url="https://example.com" buttons="windows">
        화면
      </MockupBrowser>,
    );
    expect(container.firstElementChild?.classList.contains('nw-mockup--buttons-windows')).toBe(true);
    expect(container.querySelector('.nw-mockup__window-buttons')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('MockupWindow', () => {
  it('창 이름을 제목 표시줄에 쓴다', () => {
    render(<MockupWindow title="메모">내용</MockupWindow>);
    expect(screen.getByText('메모').classList.contains('nw-mockup__title')).toBe(true);
  });
});

describe('MockupCode', () => {
  it('lineNumbers는 1부터 번호를, 줄의 prefix가 있으면 그것을 쓴다 · tone · highlight는 클래스로', () => {
    const { container } = render(
      <MockupCode lineNumbers lines={[{ content: 'a' }, { content: 'b', prefix: '>', tone: 'error' }, { content: 'c', highlight: true }]} />,
    );
    const lines = container.querySelectorAll('.nw-mockup__line');
    expect(Array.from(lines).map((line) => line.getAttribute('data-prefix'))).toEqual(['1', '>', '3']);
    expect(lines[1].classList.contains('nw-mockup__line--error')).toBe(true);
    expect(lines[2].classList.contains('nw-mockup__line--highlight')).toBe(true);
  });

  it('diff 줄은 +/− 표식, 바뀌지 않은 줄은 빈 칸으로 맞춘다', () => {
    const { container } = render(
      <MockupCode lines={[{ content: 'a' }, { content: 'b', diff: 'removed' }, { content: 'c', diff: 'added' }]} />,
    );
    const lines = container.querySelectorAll('.nw-mockup__line');
    expect(Array.from(lines).map((line) => line.getAttribute('data-prefix'))).toEqual([' ', '−', '+']);
    expect(lines[2].classList.contains('nw-mockup__line--added')).toBe(true);
  });

  it('title이 있으면 창 버튼 줄에 이름을 쓴다', () => {
    const { container } = render(<MockupCode title="app.ts" buttons="windows" lines={[{ content: 'x' }]} />);
    expect(container.firstElementChild?.classList.contains('nw-mockup--code-titled')).toBe(true);
    expect(screen.getByText('app.ts').classList.contains('nw-mockup__title')).toBe(true);
    expect(container.querySelector('.nw-mockup__window-buttons')).toBeTruthy();
  });
});
