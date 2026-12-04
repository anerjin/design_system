import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Join } from '../src/react/Join';
import { Button } from '../src/react/Button';

describe('Join — segmented / fill', () => {
  it('기본 Join에는 segmented·fill 클래스가 없다', () => {
    render(
      <Join aria-label="기본">
        <Button>이전</Button>
        <Button>다음</Button>
      </Join>,
    );
    const group = screen.getByLabelText('기본');
    expect(group.classList.contains('nw-join')).toBe(true);
    expect(group.classList.contains('nw-join--horizontal')).toBe(true);
    expect(group.classList.contains('nw-join--segmented')).toBe(false);
    expect(group.classList.contains('nw-join--fill')).toBe(false);
  });

  it('segmented·fill이 클래스로 붙고, 다른 className과 함께 쓸 수 있다', () => {
    render(
      <Join segmented fill aria-label="기간" className="host">
        <Button aria-pressed>7일</Button>
        <Button aria-pressed={false}>30일</Button>
      </Join>,
    );
    const group = screen.getByLabelText('기간');
    for (const name of ['nw-join--segmented', 'nw-join--fill', 'host']) expect(group.classList.contains(name)).toBe(true);
  });

  it('segmented는 role="group"을 기본으로 달고, 기본 Join은 달지 않는다', () => {
    render(
      <>
        <Join segmented aria-label="기간">
          <Button aria-pressed>7일</Button>
        </Join>
        <Join aria-label="이동">
          <Button>이전</Button>
        </Join>
      </>,
    );
    expect(screen.getByRole('group', { name: '기간' })).toBeTruthy();
    expect(screen.getByLabelText('이동').getAttribute('role')).toBeNull();
  });

  it('segmented여도 role·aria 등 나머지 속성과 자식이 그대로 전달된다', () => {
    render(
      <Join segmented role="group" aria-label="보기">
        <Button aria-pressed>보드</Button>
        <Button aria-pressed={false}>목록</Button>
      </Join>,
    );
    const group = screen.getByRole('group', { name: '보기' });
    expect(group.querySelectorAll('button')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '보드' }).getAttribute('aria-pressed')).toBe('true');
  });
});
