import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DotNumber } from '../src/react/DotNumber';

const lit = (root: Element) => root.querySelectorAll('.nw-dot-number__dot[data-on]').length;

describe('DotNumber', () => {
  it('글자마다 svg 하나로 그리고 값은 글자로 읽힌다', () => {
    const { container } = render(<DotNumber value="15:03" />);
    expect(container.querySelector('.nw-sr-only')?.textContent).toBe('15:03');
    const chars = [...container.querySelectorAll('.nw-dot-number__char')];
    expect(chars).toHaveLength(5);
    expect(chars.every((char) => char.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(chars.map((char) => char.getAttribute('viewBox'))).toEqual(['0 0 5 7', '0 0 5 7', '0 0 1 7', '0 0 5 7', '0 0 5 7']);
    expect(lit(chars[2])).toBe(2); // 콜론은 점 둘
  });

  it('label을 주면 그 말로 읽히고, 그릴 수 없는 글자는 건너뛴다', () => {
    const { container } = render(<DotNumber value="3시간" label="세 시간" />);
    expect(container.querySelector('.nw-sr-only')?.textContent).toBe('세 시간');
    expect(container.querySelectorAll('.nw-dot-number__char')).toHaveLength(1);
  });

  it('자리가 늘어도 끝자리 숫자의 점은 그대로 이어진다', () => {
    const { container, rerender } = render(<DotNumber value={9} />);
    const ones = container.querySelector('.nw-dot-number__char');
    rerender(<DotNumber value={10} />);
    const chars = container.querySelectorAll('.nw-dot-number__char');
    expect(chars).toHaveLength(2);
    expect(chars[1]).toBe(ones);
  });

  it('모양 · 꺼진 점은 수정자 클래스로', () => {
    const { container } = render(<DotNumber value={1} shape="square" ghost className="mine" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains('nw-dot-number--square')).toBe(true);
    expect(root.classList.contains('nw-dot-number--ghost')).toBe(true);
    expect(root.classList.contains('mine')).toBe(true);
  });
});
