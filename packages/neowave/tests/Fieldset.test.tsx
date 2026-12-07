import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Fieldset, Label } from '../src/react/Fieldset';

describe('Fieldset', () => {
  it('description은 묶음의 aria-describedby에 붙고, 받은 aria-describedby도 남긴다', () => {
    render(
      <Fieldset legend="알림" description="받을 곳을 고릅니다" aria-describedby="extra-note">
        <input aria-label="새 댓글" type="checkbox" />
      </Fieldset>,
    );
    const group = screen.getByRole('group', { name: '알림' });
    const description = screen.getByText('받을 곳을 고릅니다');
    expect(group.getAttribute('aria-describedby')).toBe(`${description.id} extra-note`);
  });

  it('columns > 1이면 --_cols와 클래스, 없으면 둘 다 없다', () => {
    const { container, rerender } = render(<Fieldset legend="받는 분">x</Fieldset>);
    const fieldset = container.querySelector('fieldset')!;
    expect(fieldset.className).toBe('nw-fieldset');
    expect(fieldset.getAttribute('style')).toBeNull();
    rerender(
      <Fieldset legend="받는 분" columns={2}>
        x
      </Fieldset>,
    );
    expect(fieldset.classList.contains('nw-fieldset--columns')).toBe(true);
    expect(fieldset.style.getPropertyValue('--_cols')).toBe('2');
  });
});

describe('Label', () => {
  it('optional은 "(선택)"을 라벨 안에 붙여 이름에 함께 든다', () => {
    render(
      <>
        <Label htmlFor="review" optional>
          후기
        </Label>
        <textarea id="review" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: '후기 (선택)' })).toBeTruthy();
  });

  it('extra가 있으면 라벨과 한 줄로 감싸고 ref는 라벨에 간다', () => {
    let node: HTMLLabelElement | null = null;
    const { container } = render(
      <Label ref={(el) => (node = el)} htmlFor="pw" extra={<a href="#reset">비밀번호 찾기</a>}>
        비밀번호
      </Label>,
    );
    const row = container.firstElementChild!;
    expect(row.className).toBe('nw-label-row');
    expect(row.querySelector('.nw-label__extra a')?.textContent).toBe('비밀번호 찾기');
    expect(node).toBe(row.querySelector('label'));
  });
});
