import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Checkbox } from '../src/react/Checkbox';

describe('Checkbox', () => {
  it('strike — 라벨에 리터럴 클래스, 이름은 __name 칸에', () => {
    const { container } = render(<Checkbox strike label="시안 공유하기" description="오늘까지" defaultChecked />);
    const label = container.querySelector('label')!;
    expect(label.className).toBe('nw-checkbox-label nw-checkbox-label--strike');
    expect(label.querySelector('.nw-checkbox-label__name')?.textContent).toBe('시안 공유하기');
    expect(screen.getByRole('checkbox', { name: /시안 공유하기/ })).toBeTruthy();
  });

  it('기본 라벨에는 strike 클래스가 없다', () => {
    const { container } = render(<Checkbox label="동의" />);
    expect(container.querySelector('label')?.className).toBe('nw-checkbox-label');
  });
});
