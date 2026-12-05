import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Progress } from '../src/react/Progress';

describe('Progress label', () => {
  it('보이는 라벨이 막대의 이름이 된다(호출부가 이름을 주면 그것을 쓴다)', () => {
    const { rerender } = render(<Progress value={40} label="업로드" />);
    expect(screen.getByRole('progressbar', { name: '업로드' })).toBeTruthy();
    rerender(<Progress value={40} label="업로드" aria-label="파일 업로드" />);
    expect(screen.getByRole('progressbar', { name: '파일 업로드' })).toBeTruthy();
  });
});

describe('Progress layout="inline"', () => {
  it('라벨 | 막대 | 값 순서의 span 한 줄이고 div가 없다(버튼 안에 넣을 수 있다)', () => {
    const { container } = render(<Progress layout="inline" value={30} label="5점" showValue />);
    const field = container.firstElementChild as HTMLElement;
    expect(field.tagName).toBe('SPAN');
    expect(field.className).toContain('nw-progress-field--inline');
    expect(Array.from(field.children).map((child) => child.className.split(' ')[0])).toEqual([
      'nw-progress-field__label',
      'nw-progress',
      'nw-progress-field__value',
    ]);
    expect(container.querySelector('div')).toBeNull();
  });

  it('라벨 없이 값만 있으면 막대 | 값', () => {
    const { container } = render(<Progress layout="inline" value={30} showValue aria-label="진행률" />);
    const field = container.firstElementChild as HTMLElement;
    expect(Array.from(field.children).map((child) => child.className.split(' ')[0])).toEqual([
      'nw-progress',
      'nw-progress-field__value',
    ]);
  });

  it('기본(stacked)은 그대로 — 머리 줄 아래 막대', () => {
    const { container } = render(<Progress value={30} label="업로드" showValue />);
    const field = container.firstElementChild as HTMLElement;
    expect(field.tagName).toBe('DIV');
    expect(field.querySelector('.nw-progress-field__header')).not.toBeNull();
  });
});

describe('Progress segments', () => {
  it('칸 N개를 그리고 각 칸에 순서를 준다. 값과 역할은 <progress>가 그대로 알린다', () => {
    const { container } = render(<Progress value={2} max={4} segments={4} aria-label="강도" />);
    const track = container.querySelector('.nw-progress') as HTMLElement;
    expect(track.className).toContain('nw-progress--segmented');
    expect(track.style.getPropertyValue('--_segments')).toBe('4');
    const cells = Array.from(container.querySelectorAll<HTMLElement>('.nw-progress__segment'));
    expect(cells.map((cell) => cell.style.getPropertyValue('--_i'))).toEqual(['0', '1', '2', '3']);
    expect(cells.every((cell) => cell.getAttribute('aria-hidden') === 'true')).toBe(true);
    const bar = screen.getByRole('progressbar', { name: '강도' }) as HTMLProgressElement;
    expect(bar.value).toBe(2);
    expect(bar.max).toBe(4);
  });

  it('2 미만이거나 진행률 미상이면 나누지 않는다', () => {
    for (const props of [{ segments: 1 }, { segments: 4, indeterminate: true }]) {
      const { container, unmount } = render(<Progress value={1} {...props} />);
      expect(container.querySelector('.nw-progress__segment')).toBeNull();
      expect(container.querySelector('.nw-progress--segmented')).toBeNull();
      unmount();
    }
  });
});
