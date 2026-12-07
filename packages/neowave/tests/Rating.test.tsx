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

  it('score는 모양 하나 + 소수 한 자리 점수 + 후기 수, 이름은 한 줄로 읽힌다', () => {
    const { container } = render(<Rating variant="score" size="xs" value={4.8} count={1204} />);
    const root = screen.getByRole('img', { name: '평점 4.8점 / 5점, 후기 1,204개' });
    expect(root.className).toBe('nw-rating nw-rating--score nw-rating--xs nw-rating--warning');
    expect(container.querySelectorAll('input')).toHaveLength(0);
    expect(root.textContent).toBe('4.8(1,204)');
  });

  it('showValue는 비제어에서도 고른 점수를 따라간다', () => {
    const { container } = render(<Rating defaultValue={2} showValue />);
    const value = () => container.querySelector('.nw-rating__value')?.textContent;
    expect(value()).toBe('2.0');
    screen.getByRole('radio', { name: '4점' }).click();
    expect(value()).toBe('4.0');
  });

  it('readOnly에 평균을 주면 가까운 칸까지 채우고, 숫자는 그대로 보인다', () => {
    const { container } = render(<Rating value={4.6} readOnly half showValue />);
    const checked = container.querySelector<HTMLInputElement>('input:checked');
    expect(checked?.value).toBe('4.5');
    expect(container.querySelector('.nw-rating__value')?.textContent).toBe('4.6');
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('4.6점 / 5점');
  });
});
