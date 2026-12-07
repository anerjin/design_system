import { describe, expect, it } from 'vitest';
import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { CommentList } from '../src/react/CommentList';

describe('CommentList', () => {
  it('기본은 간격만 — ul > li > body, 클래스는 기본값이면 붙지 않는다', () => {
    const ref = createRef<HTMLUListElement>();
    render(
      <CommentList ref={ref} aria-label="댓글 2개">
        <CommentList.Item>하나</CommentList.Item>
        <CommentList.Item>둘</CommentList.Item>
      </CommentList>,
    );
    const list = screen.getByRole('list', { name: '댓글 2개' });
    expect(ref.current).toBe(list);
    expect(list.className).toBe('nw-comment-list');
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.className)).toEqual(['nw-comment-list__item', 'nw-comment-list__item']);
    expect(items[0].firstElementChild?.className).toBe('nw-comment-list__body');
  });

  it('divided · size · leaving은 클래스로, li 속성은 그대로 간다', () => {
    render(
      <CommentList divided size="sm">
        <CommentList.Item id="c1" leaving data-x="1">
          하나
        </CommentList.Item>
      </CommentList>,
    );
    expect(screen.getByRole('list').className).toBe('nw-comment-list nw-comment-list--divided nw-comment-list--sm');
    const item = screen.getByRole('listitem');
    expect(item.className).toBe('nw-comment-list__item is-leaving');
    expect(item.id).toBe('c1');
    expect(item.getAttribute('data-x')).toBe('1');
  });

  it('줄이 없으면 empty를 대신 그리고, empty가 없으면 빈 목록을 그린다', () => {
    const { rerender } = render(<CommentList empty={<p>아직 댓글이 없어요</p>}>{[]}</CommentList>);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('아직 댓글이 없어요')).toBeTruthy();
    rerender(<CommentList>{[]}</CommentList>);
    expect(screen.getByRole('list')).toBeTruthy();
  });
});
