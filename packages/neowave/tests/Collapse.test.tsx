import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Collapse } from '../src/react/Collapse';

describe('Collapse', () => {
  it('누르거나 Enter · Space로 열고 닫는다', () => {
    const onOpenChange = vi.fn();
    render(
      <Collapse title="자세히" onOpenChange={onOpenChange}>
        본문
      </Collapse>,
    );
    const trigger = screen.getByRole('button', { name: '자세히' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(trigger, { key: ' ' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
  });

  it('description · extra는 버튼 이름에 함께 들고, 없으면 제목만 그대로 둔다', () => {
    const { container, rerender } = render(
      <Collapse title="알림" description="받을 곳" extra="2개 켜짐">
        본문
      </Collapse>,
    );
    expect(screen.getByRole('button').textContent).toBe('알림받을 곳2개 켜짐');
    expect(container.querySelector('.nw-collapse__heading > .nw-collapse__title')?.textContent).toBe('알림');
    expect(container.querySelector('.nw-collapse__trigger > .nw-collapse__extra')?.textContent).toBe('2개 켜짐');
    rerender(<Collapse title="알림">본문</Collapse>);
    expect(container.querySelector('.nw-collapse__heading')).toBeNull();
  });

  it('size · iconPosition은 클래스, 기본에는 없다', () => {
    const { container, rerender } = render(<Collapse title="a">b</Collapse>);
    const root = container.firstElementChild!;
    expect(root.className).toBe('nw-collapse nw-collapse--arrow nw-collapse--bordered');
    rerender(
      <Collapse title="a" size="sm" iconPosition="start">
        b
      </Collapse>,
    );
    expect(root.classList.contains('nw-collapse--sm')).toBe(true);
    expect(root.classList.contains('nw-collapse--icon-start')).toBe(true);
  });
});
