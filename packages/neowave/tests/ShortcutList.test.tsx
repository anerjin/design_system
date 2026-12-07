import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ShortcutList } from '../src/react/ShortcutList';

describe('ShortcutList', () => {
  it('하는 일과 키를 dt/dd로 짝짓고, 대안은 또는으로, 조합은 +로 잇는다', () => {
    const { container } = render(
      <ShortcutList
        items={[
          { label: '5초 이동', keys: ['←', '→'] },
          { label: '명령 팔레트', keys: [['Ctrl', 'K']] },
        ]}
      />,
    );
    const terms = [...container.querySelectorAll('dt')].map((node) => node.textContent);
    const details = [...container.querySelectorAll('dd')].map((node) => node.textContent);
    expect(terms).toEqual(['5초 이동', '명령 팔레트']);
    expect(details).toEqual(['←또는→', 'Ctrl+K']);
    expect(container.querySelectorAll('kbd')).toHaveLength(4);
  });

  it('묶음마다 제목을 단다(groupTitleAs)', () => {
    render(
      <ShortcutList
        groupTitleAs="h4"
        groups={[
          { title: '일반', items: [{ label: '도움말', keys: ['?'] }] },
          { title: '편집', items: [{ label: '되돌리기', keys: [['Ctrl', 'Z']] }] },
        ]}
      />,
    );
    expect(screen.getAllByRole('heading', { level: 4 }).map((node) => node.textContent)).toEqual(['일반', '편집']);
  });

  it('sm은 Kbd도 작게, orLabel을 바꿀 수 있다', () => {
    const { container } = render(<ShortcutList size="sm" orLabel="/" items={[{ label: '이동', keys: ['J', 'L'] }]} />);
    expect(container.firstElementChild?.className).toContain('nw-shortcut-list--sm');
    expect(container.querySelector('kbd')?.className).toContain('nw-kbd--xs');
    expect(container.querySelector('dd')?.textContent).toBe('J/L');
  });

  it('항목의 between이 orLabel보다 앞선다(차례로 누름 · 키마다 다른 동작)', () => {
    const { container } = render(
      <ShortcutList
        items={[
          { label: '나가기', keys: ['Esc', 'Tab'], between: '다음' },
          { label: '이동', keys: ['J', 'L'] },
        ]}
      />,
    );
    expect([...container.querySelectorAll('dd')].map((node) => node.textContent)).toEqual(['Esc다음Tab', 'J또는L']);
  });

  it('query — 이름 · 키 이름 · keywords로 거르고 이름을 강조, 빈 묶음은 숨기고 없으면 empty', () => {
    const groups = [
      {
        title: '일반',
        items: [
          { label: '명령 팔레트', keys: [['Ctrl', 'K']] },
          { label: '도움말', keys: ['?'], keywords: 'help' },
        ],
      },
      { title: '재생', items: [{ label: '5초 이동', keys: ['←', '→'] }] },
    ];
    const { container, rerender } = render(<ShortcutList groups={groups} query="팔레트" />);
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['일반']);
    expect(container.querySelector('mark')?.textContent).toBe('팔레트');
    rerender(<ShortcutList groups={groups} query="ctrl" />);
    expect(container.querySelectorAll('dt')).toHaveLength(1);
    rerender(<ShortcutList groups={groups} query="HELP" />);
    expect(container.querySelector('dt')?.textContent).toBe('도움말');
    rerender(<ShortcutList groups={groups} query="없는 말" empty="없어요" />);
    expect(screen.getByRole('status').textContent).toBe('없어요');
    expect(screen.queryAllByRole('heading')).toHaveLength(0);
  });

  it("variant='boxed'는 루트 클래스", () => {
    const { container } = render(<ShortcutList variant="boxed" items={[{ label: '저장', keys: [['Ctrl', 'S']] }]} />);
    expect(container.firstElementChild?.classList.contains('nw-shortcut-list--boxed')).toBe(true);
  });
});
