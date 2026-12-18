import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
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

describe('Tabs — 키보드 탐색 (WAI-ARIA Tabs 패턴)', () => {
  const keyItems: TabItem[] = [
    { key: 'a', label: 'A', content: '내용 A' },
    { key: 'b', label: 'B', content: '내용 B' },
    { key: 'off', label: 'Off', content: '내용 Off', disabled: true },
    { key: 'c', label: 'C', content: '내용 C' },
  ];
  const selected = () => screen.getByRole('tab', { selected: true }).textContent;
  const press = (key: string) => fireEvent.keyDown(screen.getByRole('tablist'), { key });

  it('선택된 탭만 Tab 순서에 있다 (roving tabindex)', () => {
    render(<Tabs items={keyItems} defaultActiveKey="b" />);
    const tabIndexes = screen.getAllByRole('tab').map((tab) => tab.tabIndex);
    expect(tabIndexes).toEqual([-1, 0, -1, -1]);
  });

  it('→는 다음 활성 탭을 고르고 포커스를 옮긴다 — 비활성 탭은 건너뛰고 끝에서 처음으로 돈다', () => {
    const onChange = vi.fn();
    render(<Tabs items={keyItems} onChange={onChange} />);
    press('ArrowRight');
    expect(selected()).toBe('B');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'B' }));
    press('ArrowRight');
    expect(selected()).toBe('C');
    press('ArrowRight');
    expect(selected()).toBe('A');
    expect(onChange.mock.calls.map(([key]) => key)).toEqual(['b', 'c', 'a']);
  });

  it('←는 처음에서 끝으로 돌고, Home·End는 양 끝의 활성 탭으로 간다', () => {
    render(<Tabs items={keyItems} />);
    press('ArrowLeft');
    expect(selected()).toBe('C');
    press('Home');
    expect(selected()).toBe('A');
    press('End');
    expect(selected()).toBe('C');
  });

  it('RTL에서는 ←가 다음 탭이다', () => {
    render(
      <div dir="rtl" style={{ direction: 'rtl' }}>
        <Tabs items={keyItems} />
      </div>,
    );
    press('ArrowLeft');
    expect(selected()).toBe('B');
  });

  it('이미 선택된 탭을 다시 눌러도 onChange를 부르지 않는다', () => {
    const onChange = vi.fn();
    render(<Tabs items={keyItems} onChange={onChange} />);
    fireEvent.click(screen.getByRole('tab', { name: 'A' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Tabs — 개수 알약과 패널 여백', () => {
  it('count는 숫자를 보이고 화면 낭독기에는 countLabel로 읽힌다(0이면 숨김)', () => {
    render(
      <Tabs
        items={[
          { key: 'code', label: '코드', count: 6 },
          { key: 'log', label: '기록', count: 0 },
        ]}
        countLabel={(count) => `파일 ${count}개`}
        panels={false}
      />,
    );
    expect(screen.getByRole('tab', { name: /^코드\s*, 파일 6개$/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: '기록' }).querySelector('.nw-tabs__count')).toBeNull();
  });

  it('panelSpacing은 루트에 여백 클래스를 단다(기본 md)', () => {
    const { container, rerender } = render(<Tabs items={items} />);
    expect(container.firstElementChild?.className).toContain('nw-tabs--panel-md');
    rerender(<Tabs items={items} panelSpacing="none" />);
    expect(container.firstElementChild?.className).toContain('nw-tabs--panel-none');
  });
});

describe('Tabs — iconOnly · actions', () => {
  const iconItems: TabItem[] = [
    { key: 'list', label: '보기 목록', icon: <svg />, content: '목록' },
    { key: 'chat', label: '채팅', icon: <svg />, count: 2, content: '채팅' },
    { key: 'plain', label: '아이콘 없음', content: '글' },
  ];

  it('iconOnly면 라벨은 이름(화면 낭독기)과 툴팁으로 남고, 아이콘 없는 탭은 라벨을 그대로 보인다', () => {
    const { container } = render(<Tabs items={iconItems} iconOnly />);
    expect(container.firstElementChild?.classList.contains('nw-tabs--icon-only')).toBe(true);
    const list = screen.getByRole('tab', { name: '보기 목록' });
    expect(list.getAttribute('title')).toBe('보기 목록');
    expect(list.querySelector('.nw-sr-only')?.textContent).toBe('보기 목록');
    expect(screen.getByRole('tab', { name: /^채팅\s*, 2개$/ })).toBeTruthy();
    const plain = screen.getByRole('tab', { name: '아이콘 없음' });
    expect(plain.querySelector('.nw-sr-only')).toBeNull();
    expect(plain.getAttribute('title')).toBeNull();
  });

  it('actions는 탭 목록 밖, 탭 줄 끝에 놓이고 화살표 키 이동에 끼지 않는다', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Tabs items={iconItems.slice(0, 2)} actions={<button type="button" onClick={onClick}>접기</button>} />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains('nw-tabs--actions')).toBe(true);
    const tablist = screen.getByRole('tablist');
    const bar = root.querySelector('.nw-tabs__actions')!;
    expect(tablist.contains(bar)).toBe(false);
    expect(tablist.nextElementSibling).toBe(bar);
    const [first, second] = screen.getAllByRole('tab');
    first.focus();
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(first);
    fireEvent.click(screen.getByRole('button', { name: '접기' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('actions가 없으면 자리도 클래스도 없다', () => {
    const { container } = render(<Tabs items={items} actions={null} />);
    expect(container.querySelector('.nw-tabs__actions')).toBeNull();
    expect(container.firstElementChild?.classList.contains('nw-tabs--actions')).toBe(false);
  });
});

describe('Tabs — fill', () => {
  it('fill이면 루트에 리터럴 클래스 하나, 기본은 없음', () => {
    const { container, rerender } = render(<Tabs items={items} />);
    expect(container.firstElementChild?.classList.contains('nw-tabs--fill')).toBe(false);
    rerender(<Tabs items={items} fill />);
    expect(container.firstElementChild?.classList.contains('nw-tabs--fill')).toBe(true);
  });
});
