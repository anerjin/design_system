import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Tabs, type TabItem } from '../src/react/Tabs';

const items: TabItem[] = [
  { key: 'a', label: 'a.ts', closable: true },
  { key: 'b', label: 'b.ts', closable: true, dirty: true, title: 'src/b.ts', hint: 'src' },
  { key: 'c', label: 'c.ts' },
];

describe('Tabs — 닫기·순서 바꾸기·탭 줄만', () => {
  it('×를 누르면 onClose만 불린다(탭이 선택되지 않는다)', () => {
    const onClose = vi.fn();
    const onChange = vi.fn();
    const { container } = render(<Tabs items={items} activeKey="a" onClose={onClose} onChange={onChange} panels={false} />);
    const close = container.querySelectorAll('.nw-tabs__close');
    expect(close).toHaveLength(2); // closable인 두 탭만
    fireEvent.click(close[1]);
    expect(onClose).toHaveBeenCalledWith('b');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('가운데 버튼 클릭(auxclick)으로 닫고, closable이 아닌 탭은 닫지 않는다', () => {
    const onClose = vi.fn();
    render(<Tabs items={items} onClose={onClose} panels={false} />);
    fireEvent(screen.getByRole('tab', { name: /b\.ts/ }), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    fireEvent(screen.getByRole('tab', { name: 'c.ts' }), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(onClose.mock.calls).toEqual([['b']]);
  });

  it('Delete는 포커스한(=선택된) closable 탭을 닫고 aria-keyshortcuts로 알린다', () => {
    const onClose = vi.fn();
    render(<Tabs items={items} activeKey="a" onClose={onClose} panels={false} />);
    const tab = screen.getByRole('tab', { name: 'a.ts' });
    expect(tab.getAttribute('aria-keyshortcuts')).toBe('Delete');
    expect(screen.getByRole('tab', { name: 'c.ts' }).getAttribute('aria-keyshortcuts')).toBeNull();
    fireEvent.keyDown(tab, { key: 'Delete' });
    expect(onClose).toHaveBeenCalledWith('a');
  });

  it('dirty는 화면 낭독기에 읽히고, title·hint가 붙는다', () => {
    render(<Tabs items={items} onClose={() => {}} panels={false} />);
    const tab = screen.getByRole('tab', { name: /b\.ts/ });
    expect(tab.textContent).toContain('저장 안 됨');
    expect(tab.className).toContain('is-dirty');
    expect(tab.getAttribute('title')).toBe('src/b.ts');
    expect(tab.querySelector('.nw-tabs__hint')?.textContent).toBe('src');
  });

  it('Alt+Shift+→/← 로 순서를 바꾼다', () => {
    const onReorder = vi.fn();
    render(<Tabs items={items} activeKey="a" onReorder={onReorder} panels={false} />);
    const tab = screen.getByRole('tab', { name: 'a.ts' });
    fireEvent.keyDown(tab, { key: 'ArrowRight', altKey: true, shiftKey: true });
    fireEvent.keyDown(tab, { key: 'ArrowLeft', altKey: true, shiftKey: true }); // 맨 앞이라 그대로
    expect(onReorder.mock.calls).toEqual([['a', 1]]);
  });

  it('끌어서 다른 탭 위에 놓으면 그 자리로 옮긴다', () => {
    const onReorder = vi.fn();
    render(<Tabs items={items} onReorder={onReorder} panels={false} />);
    const data = { effectAllowed: '', setData: vi.fn() };
    const a = screen.getByRole('tab', { name: 'a.ts' });
    const c = screen.getByRole('tab', { name: 'c.ts' });
    expect(a.getAttribute('draggable')).toBe('true');
    fireEvent.dragStart(a, { dataTransfer: data });
    fireEvent.dragOver(c, { dataTransfer: data });
    fireEvent.drop(c, { dataTransfer: data });
    expect(onReorder).toHaveBeenCalledWith('a', 2);
  });

  it('panels={false}면 패널 없이 탭 줄만 그리고, id로 만든 탭 id와 controls로 바깥 패널과 잇는다', () => {
    render(<Tabs id="ed" items={items} activeKey="b" panels={false} controls="ed-panel" listLabel="열린 편집기" />);
    expect(screen.queryAllByRole('tabpanel')).toHaveLength(0);
    expect(screen.getByRole('tablist', { name: '열린 편집기' })).toBeTruthy();
    const active = screen.getByRole('tab', { selected: true });
    expect(active.id).toBe('ed-tab-b');
    expect(active.getAttribute('aria-controls')).toBe('ed-panel');
    expect(screen.getByRole('tab', { name: 'a.ts' }).getAttribute('aria-controls')).toBeNull();
    expect(active.getAttribute('data-key')).toBe('b');
  });

  it('닫기 기능을 주지 않으면 기존 Tabs와 같다(× 없음, 끌기 없음)', () => {
    const { container } = render(<Tabs items={items.map((item) => ({ ...item, content: item.key }))} />);
    expect(container.querySelector('.nw-tabs__close')).toBeNull();
    expect(screen.getByRole('tab', { name: 'a.ts' }).getAttribute('draggable')).toBeNull();
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(3);
  });
});
