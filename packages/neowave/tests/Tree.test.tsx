import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Tree, type TreeNode } from '../src/react/Tree';

const items: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'src/app', label: 'App.tsx' },
      { id: 'src/lib', label: 'lib', children: [{ id: 'src/lib/cx', label: 'cx.ts' }] },
      { id: 'src/old', label: 'old.ts', disabled: true },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'docs/readme', label: 'README.md' }] },
  { id: 'pkg', label: 'package.json' },
];

const item = (name: string) => screen.getByRole('treeitem', { name: new RegExp(`^${name}`) });
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

describe('Tree', () => {
  it('treeitem마다 level·setsize·posinset이 있고, 한 번도 펼치지 않은 하위는 그리지 않는다', () => {
    render(<Tree aria-label="파일" items={items} defaultExpanded={['src']} />);
    const app = item('App.tsx');
    expect(app.getAttribute('aria-level')).toBe('2');
    expect(app.getAttribute('aria-setsize')).toBe('3');
    expect(app.getAttribute('aria-posinset')).toBe('1');
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('package.json').hasAttribute('aria-expanded')).toBe(false);
    expect(screen.queryByText('README.md')).toBeNull();
    // roving tabindex: Tab 정지점은 하나
    const stops = screen.getAllByRole('treeitem').filter((el) => el.tabIndex === 0);
    expect(stops).toHaveLength(1);
  });

  it('↑↓ Home End로 보이는 행 사이를 움직이고, 포커스가 tabindex를 따라간다', () => {
    render(<Tree aria-label="파일" items={items} defaultExpanded={['src']} />);
    item('src').focus();
    press('ArrowDown');
    expect(document.activeElement).toBe(item('App.tsx'));
    expect(item('App.tsx').tabIndex).toBe(0);
    expect(item('src').tabIndex).toBe(-1);
    press('End');
    expect(document.activeElement).toBe(item('package.json'));
    press('ArrowUp');
    expect(document.activeElement).toBe(item('docs'));
    press('Home');
    expect(document.activeElement).toBe(item('src'));
  });

  it('→는 펼치고 다시 누르면 첫 자식, ←는 자식에서 부모로, 부모에서 접는다', () => {
    const onExpandedChange = vi.fn();
    render(<Tree aria-label="파일" items={items} onExpandedChange={onExpandedChange} />);
    item('src').focus();
    press('ArrowRight');
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(onExpandedChange).toHaveBeenLastCalledWith(['src'], { ids: ['src'], expanded: true });
    press('ArrowRight');
    expect(document.activeElement).toBe(item('App.tsx'));
    press('ArrowLeft');
    expect(document.activeElement).toBe(item('src'));
    press('ArrowLeft');
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
    expect(onExpandedChange).toHaveBeenLastCalledWith([], { ids: ['src'], expanded: false });
  });

  it('제어 모드: 펼침은 onExpandedChange만 부르고 prop이 바뀌어야 열린다', () => {
    const onExpandedChange = vi.fn();
    render(<Tree aria-label="파일" items={items} expanded={[]} onExpandedChange={onExpandedChange} />);
    fireEvent.click(item('src').querySelector('.nw-tree__toggle')!);
    expect(onExpandedChange).toHaveBeenCalledWith(['src'], { ids: ['src'], expanded: true });
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
  });

  it('클릭·Enter·Space로 고르고, Enter·더블클릭은 onActivate도 부른다', () => {
    const onSelect = vi.fn();
    const onActivate = vi.fn();
    render(<Tree aria-label="파일" items={items} defaultExpanded={['src']} onSelect={onSelect} onActivate={onActivate} />);
    fireEvent.click(item('App.tsx'));
    expect(onSelect).toHaveBeenLastCalledWith('src/app', items[0].children![0], expect.anything());
    expect(item('App.tsx').getAttribute('aria-selected')).toBe('true');
    expect(onActivate).not.toHaveBeenCalled();

    item('package.json').focus();
    press(' ');
    expect(item('package.json').getAttribute('aria-selected')).toBe('true');
    expect(item('App.tsx').getAttribute('aria-selected')).toBe('false');
    press('Enter');
    expect(onActivate).toHaveBeenCalledTimes(1);
    fireEvent.doubleClick(item('App.tsx'));
    expect(onActivate).toHaveBeenCalledTimes(2);
  });

  it("selectable='leaves': 하위가 있는 노드는 누르면 펼치고 고르지 않는다", () => {
    const onSelect = vi.fn();
    render(<Tree aria-label="파일" items={items} selectable="leaves" onSelect={onSelect} />);
    fireEvent.click(item('src'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(item('src').hasAttribute('aria-selected')).toBe(false);
    item('src').focus();
    press('Enter');
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
    expect(item('package.json').getAttribute('aria-selected')).toBe('false');
  });

  it('비활성 노드는 지나갈 수 있지만 고를 수 없다', () => {
    const onSelect = vi.fn();
    render(<Tree aria-label="파일" items={items} defaultExpanded={['src']} onSelect={onSelect} />);
    const old = item('old.ts');
    expect(old.getAttribute('aria-disabled')).toBe('true');
    item('lib').focus();
    press('ArrowDown');
    expect(document.activeElement).toBe(old);
    press('Enter');
    fireEvent.click(old);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('글자 입력 이동: 한 글자는 다음 일치로 돌고, 이어 친 글자는 붙여 찾는다', () => {
    render(<Tree aria-label="파일" items={items} defaultExpanded={['src', 'docs']} />);
    vi.useFakeTimers({ toFake: ['Date'] });
    const type = (key: string, at: number) => {
      vi.setSystemTime(at);
      fireEvent.keyDown(document.activeElement!, { key });
    };
    try {
      item('src').focus();
      type('r', 1000);
      expect(document.activeElement).toBe(item('README.md'));
      type('p', 3000);
      expect(document.activeElement).toBe(item('package.json'));
      type('d', 5000);
      expect(document.activeElement).toBe(item('docs'));
      // "ol" 이어 치기: 'o'는 old.ts, 500ms 안에 'l'을 붙이면 그 자리(old.ts)에서 "ol"을 찾는다
      type('o', 7000);
      type('l', 7100);
      expect(document.activeElement).toBe(item('old.ts'));
      // 오래 쉬고 'l'만 치면 다음 l(lib)로 간다
      type('l', 9000);
      expect(document.activeElement).toBe(item('lib'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('빈 children 배열은 펼칠 수 있는 노드(빈 폴더)이고, leaves 모드에서 고르지 않는다', () => {
    const onSelect = vi.fn();
    render(
      <Tree
        aria-label="파일"
        selectable="leaves"
        onSelect={onSelect}
        items={[{ id: 'empty', label: 'empty', children: [], description: '비어 있음' }, { id: 'a', label: 'a.ts' }]}
      />,
    );
    const empty = item('empty');
    expect(empty.getAttribute('aria-expanded')).toBe('false');
    expect(empty.getAttribute('aria-description')).toBe('비어 있음');
    fireEvent.click(empty);
    expect(empty.getAttribute('aria-expanded')).toBe('true');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('*는 같은 수준의 형제를 모두 펼친다', () => {
    const onExpandedChange = vi.fn();
    render(<Tree aria-label="파일" items={items} onExpandedChange={onExpandedChange} />);
    item('src').focus();
    press('*');
    expect(onExpandedChange).toHaveBeenCalledWith(['src', 'docs'], { ids: ['src', 'docs'], expanded: true });
  });

  it('renderLabel·actions 슬롯을 그리고, 행 안 버튼을 눌러도 행이 골라지지 않는다', () => {
    const onSelect = vi.fn();
    const onAdd = vi.fn();
    render(
      <Tree
        aria-label="파일"
        items={items}
        onSelect={onSelect}
        renderLabel={(node, state) => (
          <>
            <span className="nw-tree__text">{node.label}</span>
            {state.level === 1 && <span data-testid={`dot-${node.id}`} />}
          </>
        )}
        actions={(node) => (
          <button type="button" tabIndex={-1} aria-label={`${node.label}에 추가`} onClick={() => onAdd(node.id)} />
        )}
      />,
    );
    expect(screen.getByTestId('dot-pkg')).toBeTruthy();
    // actions는 마우스 지름길이라 낭독기에는 숨긴다 — 행 이름에 버튼 이름이 섞이지 않는다
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('docs').getAttribute('aria-label')).toBe('docs');
    expect(screen.getByRole('treeitem', { name: 'docs' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'docs에 추가', hidden: true }));
    expect(onAdd).toHaveBeenCalledWith('docs');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('행 안 입력에서 친 키는 트리 이동으로 가로채지 않는다', () => {
    function Rename() {
      const [value, setValue] = useState('pkg');
      return (
        <Tree
          aria-label="파일"
          items={items}
          renderLabel={(node) =>
            node.id === 'pkg' ? <input aria-label="새 이름" value={value} onChange={(e) => setValue(e.target.value)} /> : node.label
          }
        />
      );
    }
    render(<Rename />);
    const input = screen.getByRole('textbox', { name: '새 이름' });
    input.focus();
    fireEvent.keyDown(input, { key: 'Home' });
    fireEvent.keyDown(input, { key: 'd' });
    expect(document.activeElement).toBe(input);
  });

  it('바깥에서 data-node-id로 행에 포커스를 주면 그 행이 Tab 정지점이 된다', () => {
    const { container } = render(<Tree aria-label="파일" items={items} />);
    const docs = container.querySelector<HTMLElement>('[data-node-id="docs"]')!;
    act(() => docs.focus());
    expect(docs.tabIndex).toBe(0);
    expect(item('src').tabIndex).toBe(-1);
  });
});
