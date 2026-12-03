import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { render, screen } from '@testing-library/react';
import { Rating } from '../src/react/Rating';

function submitted(form: HTMLFormElement, name: string) {
  return new FormData(form).get(name);
}

function renderInForm(ui: ReactElement) {
  const { container } = render(<form>{ui}</form>);
  return container.querySelector('form') as HTMLFormElement;
}

describe('Rating — 폼 값 (audit #7)', () => {
  it('각 라디오가 자기 점수를 value로 가진다', () => {
    render(<Rating name="score" />);

    const values = screen.getAllByRole<HTMLInputElement>('radio').map((radio) => radio.value);
    expect(values).toEqual(['0', '1', '2', '3', '4', '5']);
  });

  it('비제어 defaultValue가 폼에 숫자로 제출된다', () => {
    const form = renderInForm(<Rating name="score" defaultValue={3} />);
    expect(submitted(form, 'score')).toBe('3');
  });

  it('제어형 value가 폼에 제출된다', () => {
    const form = renderInForm(<Rating name="score" value={4} onChange={() => {}} />);
    expect(submitted(form, 'score')).toBe('4');
  });

  it('점수가 없으면 숨은 라디오의 "0"이 제출된다', () => {
    const form = renderInForm(<Rating name="score" />);
    expect(submitted(form, 'score')).toBe('0');
  });

  it('반 칸 모드는 0.5 단위 값을 제출한다', () => {
    const form = renderInForm(<Rating name="score" half defaultValue={2.5} />);
    expect(submitted(form, 'score')).toBe('2.5');
  });
});
