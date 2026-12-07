import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Validator } from '../src/react/Validator';

describe('Validator', () => {
  it('help · success가 없으면 지금 그대로 — 입력 뒤 안내 한 줄', () => {
    const { container } = render(
      <Validator hint="이메일을 적어 주세요" reserveSpace={false}>
        <input type="email" required />
      </Validator>,
    );
    const root = container.firstElementChild!;
    expect(root.querySelector('.nw-validator__messages')).toBeNull();
    expect(root.lastElementChild?.className).toBe('nw-validator__hint nw-validator__hint--collapse');
  });

  it('help · success를 주면 도움말 · 오류 · 확인이 한 자리에, id와 아이콘도 붙는다', () => {
    const { container } = render(
      <Validator help="4–12자" hint="다시 적어 주세요" success="쓸 수 있어요" helpId="h" hintId="e" icon reserveSpace={false}>
        <input required />
      </Validator>,
    );
    const slot = container.querySelector('.nw-validator__messages')!;
    expect(Array.from(slot.children).map((el) => el.className)).toEqual([
      'nw-validator__help',
      'nw-validator__hint nw-validator__hint--icon',
      'nw-validator__success nw-validator__hint--icon',
    ]);
    expect(slot.children[0].id).toBe('h');
    expect(slot.children[1].id).toBe('e');
    expect(slot.querySelectorAll('svg')).toHaveLength(2);
  });
});
