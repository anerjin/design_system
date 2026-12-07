import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { Comment } from '../src/react/Comment';

describe('Comment', () => {
  it('이름·본문·시각을 그리고 dateTime이 있으면 <time>으로', () => {
    const { container } = render(
      <Comment author="김하린" time="3분 전" dateTime="2026-12-05T10:12:00+09:00">
        좋은 글 감사합니다.
      </Comment>,
    );
    expect(screen.getByRole('article')).toBeTruthy();
    expect(screen.getByText('김하린').className).toBe('nw-comment__author');
    expect(screen.getByText('좋은 글 감사합니다.').className).toBe('nw-comment__body');
    const time = container.querySelector('time');
    expect(time?.getAttribute('datetime')).toBe('2026-12-05T10:12:00+09:00');
    expect(time?.textContent).toBe('3분 전');
  });

  it('dateTime이 없으면 시각은 span, time이 없으면 그리지 않는다', () => {
    const { container, rerender } = render(<Comment author="가" time="어제">본문</Comment>);
    expect(container.querySelector('time')).toBeNull();
    expect(container.querySelector('.nw-comment__time')?.tagName).toBe('SPAN');
    rerender(<Comment author="가">본문</Comment>);
    expect(container.querySelector('.nw-comment__time')).toBeNull();
  });

  it('아바타가 없으면 한 열, 동작·답글·extra는 줄 때만', () => {
    const { container, rerender } = render(<Comment author="가">본문</Comment>);
    const root = container.querySelector('.nw-comment')!;
    expect(root.classList.contains('nw-comment--no-avatar')).toBe(true);
    expect(container.querySelector('.nw-comment__actions')).toBeNull();
    expect(container.querySelector('.nw-comment__replies')).toBeNull();
    expect(container.querySelector('.nw-comment__extra')).toBeNull();
    rerender(
      <Comment author="가" avatar={<span>A</span>} actions={<button type="button">답글</button>} replies={<p>답</p>} extra={<button type="button">더보기</button>}>
        본문
      </Comment>,
    );
    expect(root.classList.contains('nw-comment--no-avatar')).toBe(false);
    expect(container.querySelector('.nw-comment__avatar')?.textContent).toBe('A');
    expect(screen.getByRole('button', { name: '답글' }).closest('.nw-comment__actions')).toBeTruthy();
    expect(screen.getByText('답').closest('.nw-comment__replies')).toBeTruthy();
    expect(screen.getByRole('button', { name: '더보기' }).closest('.nw-comment__extra')).toBeTruthy();
  });

  it('size·fresh·muted 클래스, className과 나머지 속성, ref', () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <Comment ref={ref} author="가" size="sm" fresh muted className="x" id="c1" aria-label="가 님 댓글">
        본문
      </Comment>,
    );
    const root = container.querySelector('.nw-comment')!;
    expect(root.className).toBe('nw-comment nw-comment--sm nw-comment--no-avatar nw-comment--muted is-fresh x');
    expect(root.id).toBe('c1');
    expect(ref.current).toBe(root);
    expect(screen.getByRole('article', { name: '가 님 댓글' })).toBe(root);
  });

  it('variant · highlighted는 루트 클래스, 이름과 본문은 __content 하나에 든다', () => {
    const { container } = render(
      <Comment variant="card" highlighted author="김하린" time="방금">
        본문
      </Comment>,
    );
    const root = container.firstElementChild!;
    expect(root.classList.contains('nw-comment--card')).toBe(true);
    expect(root.classList.contains('nw-comment--highlighted')).toBe(true);
    const content = root.querySelector('.nw-comment__main > .nw-comment__content')!;
    expect(content.querySelector('.nw-comment__head .nw-comment__author')?.textContent).toBe('김하린');
    expect(content.querySelector('.nw-comment__body')?.textContent).toBe('본문');
  });
});
