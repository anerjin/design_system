import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Mention, MentionText, splitMentions } from '../src/react/Mention';

const mentions = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.nw-mention')).map((element) => [element.textContent, element.classList.contains('nw-mention--self')]);

describe('Mention', () => {
  it('@를 붙이고 self면 리터럴 클래스를 더한다', () => {
    const { container, rerender } = render(<Mention>김하린</Mention>);
    expect(container.firstElementChild?.className).toBe('nw-mention');
    expect(container.textContent).toBe('@김하린');
    rerender(<Mention self className="x">김하린</Mention>);
    expect(container.firstElementChild?.className).toBe('nw-mention nw-mention--self x');
  });
});

describe('splitMentions / MentionText', () => {
  it('아는 이름만, 긴 이름부터 앞부분을 맞춘다 — 붙은 조사는 글로 남는다', () => {
    expect(splitMentions('@김하린님 확인 @김하 부탁', ['김하', '김하린'])).toEqual([
      { text: '@김하린', mention: '김하린' },
      { text: '님 확인 ' },
      { text: '@김하', mention: '김하' },
      { text: ' 부탁' },
    ]);
  });

  it('메일 주소와 모르는 이름은 그대로 둔다', () => {
    expect(splitMentions('sales@neowave.example @모름', ['김하린'])).toEqual([{ text: 'sales@neowave.example @모름' }]);
  });

  it('이름 목록이 없으면 @ 뒤 낱말을 모두 언급으로 본다', () => {
    expect(splitMentions('@here 모두 봐 주세요').map((segment) => segment.mention ?? null)).toEqual(['here', null]);
  });

  it('원문 글자를 그대로 그리고 내 이름은 self 톤', () => {
    const text = '@박서준 님, @김하린 님 확인 부탁드려요.';
    const { container } = render(<MentionText text={text} names={['박서준', '김하린']} self="김하린" />);
    expect(container.textContent).toBe(text);
    expect(mentions(container)).toEqual([
      ['@박서준', false],
      ['@김하린', true],
    ]);
  });

  it('prefix · avatar · variant — 앞 글자를 바꾸고 아바타가 있으면 알약 칩', () => {
    const { container } = render(
      <Mention prefix="#" variant="plain" avatar={<i />}>
        디자인
      </Mention>,
    );
    const el = container.firstElementChild!;
    expect(el.textContent).toBe('#디자인');
    expect(el.className).toBe('nw-mention nw-mention--plain nw-mention--avatar');
    expect(el.querySelector('.nw-mention__avatar')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('href면 링크, onClick이면 버튼, 아니면 span', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Mention href="/u/harin">김하린</Mention>);
    expect(screen.getByRole('link', { name: '@김하린' }).getAttribute('href')).toBe('/u/harin');
    rerender(<Mention onClick={onClick}>김하린</Mention>);
    fireEvent.click(screen.getByRole('button', { name: '@김하린' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<Mention>김하린</Mention>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
