import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Checkbox, CheckboxGroup } from '../src/react/Checkbox';
import { Radio, RadioGroup } from '../src/react/Radio';

describe('Checkbox / Radio variant="chip"', () => {
  it('chip은 label.nw-chip 안에 작은 상자와 글을 둔다(라벨을 눌러 고른다)', () => {
    const { container } = render(
      <CheckboxGroup label="소식">
        <Checkbox variant="chip" label="디자인 팁" />
      </CheckboxGroup>,
    );
    const chip = container.querySelector('label.nw-chip')!;
    const box = screen.getByRole('checkbox', { name: '디자인 팁' }) as HTMLInputElement;
    expect(box.className).toBe('nw-checkbox nw-checkbox--sm');
    expect(chip.querySelector('.nw-chip__label')?.textContent).toBe('디자인 팁');
    fireEvent.click(chip.querySelector('.nw-chip__label')!);
    expect(box.checked).toBe(true);
  });

  it('size를 주면 그 크기, 기본 모양은 그대로', () => {
    render(
      <>
        <Checkbox variant="chip" size="md" label="가" />
        <Checkbox label="나" />
      </>,
    );
    expect(screen.getByRole('checkbox', { name: '가' }).className).toBe('nw-checkbox nw-checkbox--md');
    expect(screen.getByRole('checkbox', { name: '나' }).closest('label')?.className).toBe('nw-checkbox-label');
  });

  it('Radio chip은 RadioGroup의 값으로 하나만 고른다', () => {
    render(
      <RadioGroup aria-label="분류" name="tag" value="code" onChange={() => {}}>
        <Radio variant="chip" value="all" label="전체" />
        <Radio variant="chip" value="code" label="코드" />
      </RadioGroup>,
    );
    const code = screen.getByRole('radio', { name: '코드' }) as HTMLInputElement;
    expect(code.checked).toBe(true);
    expect(code.closest('label')?.className).toBe('nw-chip');
    expect(code.className).toBe('nw-radio nw-radio--sm');
  });
});
