import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Tabs, type TabItem } from '../src/react/Tabs';
import { Accordion } from '../src/react/Accordion';

const items: TabItem[] = [
  { key: 'a', label: 'A', content: '내용 A' },
  { key: 'off', label: 'Off', content: '내용 Off', disabled: true },
  { key: 'b', label: 'B', content: '내용 B' },
];

function visiblePanels(container: HTMLElement) {
  return within(container)
    .queryAllByRole('tabpanel')
    .map((panel) => panel.textContent);
}

describe('Tabs·Accordion — 인스턴스마다 고유한 id (audit #13)', () => {
  it('같은 키를 쓰는 두 Tabs의 id가 겹치지 않고 ARIA가 자기 패널을 가리킨다', () => {
    const { container } = render(
      <>
        <Tabs items={items} />
        <Tabs items={items} />
      </>,
    );
    const ids = Array.from(container.querySelectorAll('[id]'), (el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);

    const [, second] = container.querySelectorAll<HTMLElement>('.nw-tabs');
    const tab = within(second).getAllByRole('tab')[0];
    const panel = document.getElementById(tab.getAttribute('aria-controls')!)!;
    expect(second.contains(panel)).toBe(true);
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
  });

  it('같은 id를 쓰는 두 Accordion의 패널 id가 겹치지 않는다', () => {
    const accordionItems = [{ id: 'q1', title: '질문', content: '답' }];
    const { container } = render(
      <>
        <Accordion items={accordionItems} />
        <Accordion items={accordionItems} />
      </>,
    );
    const triggers = container.querySelectorAll<HTMLElement>('.nw-accordion__trigger');
    const [first, second] = Array.from(triggers, (t) => t.getAttribute('aria-controls')!);
    expect(first).not.toBe(second);
    expect(triggers[1].closest('.nw-accordion')!.contains(document.getElementById(second))).toBe(true);
  });
});

describe('Tabs — items가 나중에 와도 탭이 보인다 (audit #14)', () => {
  it('비제어: 처음에 비어 있던 items가 오면 첫 활성 탭을 보여 준다', () => {
    const { container, rerender } = render(<Tabs items={[]} />);
    expect(visiblePanels(container)).toEqual([]);
    rerender(<Tabs items={[items[1], items[0], items[2]]} />);
    expect(visiblePanels(container)).toEqual(['내용 A']);
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('A');
  });

  it('비제어: defaultActiveKey는 그 키가 도착하면 적용된다', () => {
    const { container, rerender } = render(<Tabs items={[]} defaultActiveKey="b" />);
    rerender(<Tabs items={items} defaultActiveKey="b" />);
    expect(visiblePanels(container)).toEqual(['내용 B']);
  });

  it('제어: items에 없는 activeKey면 onChange 없이 첫 활성 탭을 보여 주고, 키가 생기면 그 탭을 고른다', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<Tabs items={[items[0]]} activeKey="b" onChange={onChange} />);
    expect(visiblePanels(container)).toEqual(['내용 A']);
    expect(onChange).not.toHaveBeenCalled();

    rerender(<Tabs items={items} activeKey="b" onChange={onChange} />);
    expect(visiblePanels(container)).toEqual(['내용 B']);
  });
});
