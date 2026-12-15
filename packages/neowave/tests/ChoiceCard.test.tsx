import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChoiceCard } from '../src/react/ChoiceCard';
import { Radio, RadioGroup } from '../src/react/Radio';

describe('ChoiceCard', () => {
  it('이름표가 부품을 감싸 이름 · 설명 · 끝 값이 이름이 되고, 카드를 누르면 골라진다', () => {
    const onChange = vi.fn();
    render(
      <RadioGroup label="맵기" name="spicy" value="mild" onChange={(event) => onChange(event.target.value)}>
        <ChoiceCard control={<Radio value="mild" />}>순한맛</ChoiceCard>
        <ChoiceCard control={<Radio value="hot" />} description="고추기름" trailing="+500원" data-hot="">
          매운맛
        </ChoiceCard>
      </RadioGroup>,
    );
    const hot = screen.getByRole('radio', { name: /매운맛.*고추기름.*\+500원/ });
    expect((hot as HTMLInputElement).name).toBe('spicy');
    const card = hot.closest('label')!;
    expect(card.className).toBe('nw-choice-card');
    expect(card.hasAttribute('data-hot')).toBe(true);
    fireEvent.click(card);
    expect(onChange).toHaveBeenCalledWith('hot');
  });

  it('설명과 끝 값은 없으면 칸도 없다', () => {
    const { container } = render(<ChoiceCard control={<Radio name="a" />}>하나</ChoiceCard>);
    expect(container.querySelector('.nw-choice-card__description')).toBeNull();
    expect(container.querySelector('.nw-choice-card__trailing')).toBeNull();
  });
});
