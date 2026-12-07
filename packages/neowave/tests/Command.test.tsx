import { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Command, CommandDialog, CommandTrigger, type CommandGroup } from '../src/react/Command';

// jsdom에는 showModal/close가 없다. 열림 속성과 close 이벤트만 흉내 낸다.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

const GROUPS: CommandGroup[] = [
  {
    id: 'pages',
    heading: '페이지',
    items: [
      { id: 'home', label: '대시보드', description: '홈 › 대시보드', keywords: 'dashboard home', shortcut: ['G', 'D'] },
      { id: 'billing', label: '결제 내역', keywords: ['billing', 'invoice'] },
    ],
  },
  {
    id: 'actions',
    heading: '작업',
    items: [
      { id: 'locked', label: '잠긴 작업', disabled: true },
      { id: 'invite', label: '팀원 초대' },
    ],
  },
];

const input = () => screen.getByRole('combobox');
const selectedLabel = () => screen.getAllByRole('option').find((o) => o.getAttribute('aria-selected') === 'true')?.textContent;
const key = (k: string) => fireEvent.keyDown(input(), { key: k });

describe('Command', () => {
  it('입력은 combobox, 목록은 listbox이고 그룹 제목이 그룹의 이름이다', () => {
    render(<Command groups={GROUPS} placeholder="명령 검색" />);
    const box = input();
    const list = screen.getByRole('listbox');
    expect(box.getAttribute('aria-controls')).toBe(list.id);
    expect(screen.getByRole('group', { name: '페이지' })).toBeTruthy();
    expect(screen.getByRole('group', { name: '작업' })).toBeTruthy();
    // 첫 항목이 하이라이트되고 activedescendant가 가리킨다
    const first = screen.getByRole('option', { name: /대시보드/ });
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(box.getAttribute('aria-activedescendant')).toBe(first.id);
    // 단축키는 Kbd로
    expect(first.querySelectorAll('kbd').length).toBe(2);
  });

  it('↑↓는 고를 수 없는 항목을 건너뛰고 끝에서 처음으로 돌아간다. Home·End는 처음·끝으로', () => {
    render(<Command groups={GROUPS} />);
    key('ArrowDown');
    expect(selectedLabel()).toContain('결제 내역');
    key('ArrowDown');
    expect(selectedLabel()).toContain('팀원 초대'); // 잠긴 작업은 건너뜀
    key('ArrowDown');
    expect(selectedLabel()).toContain('대시보드'); // 처음으로
    key('ArrowUp');
    expect(selectedLabel()).toContain('팀원 초대'); // 끝으로
    key('Home');
    expect(selectedLabel()).toContain('대시보드');
    key('End');
    expect(selectedLabel()).toContain('팀원 초대');
  });

  it('Enter와 클릭은 onSelect(id)를 부르고, 고를 수 없는 항목은 부르지 않는다', () => {
    const onSelect = vi.fn();
    render(<Command groups={GROUPS} onSelect={onSelect} />);
    key('ArrowDown');
    key('Enter');
    expect(onSelect).toHaveBeenLastCalledWith('billing', expect.objectContaining({ id: 'billing' }));
    fireEvent.click(screen.getByRole('option', { name: '팀원 초대' }));
    expect(onSelect).toHaveBeenLastCalledWith('invite', expect.objectContaining({ id: 'invite' }));
    fireEvent.click(screen.getByRole('option', { name: '잠긴 작업' }));
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('option', { name: '잠긴 작업' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('한글 조합 중의 Enter·화살표는 받지 않는다', () => {
    const onSelect = vi.fn();
    render(<Command groups={GROUPS} onSelect={onSelect} />);
    fireEvent.keyDown(input(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input(), { key: 'ArrowDown', keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(selectedLabel()).toContain('대시보드');
  });

  it('내장 거르기: 이름·설명·keywords에서 부분 일치로 찾고 이름의 맞은 글자를 mark로 강조한다', () => {
    const onQueryChange = vi.fn();
    render(<Command groups={GROUPS} onQueryChange={onQueryChange} />);
    fireEvent.change(input(), { target: { value: '결제' } });
    expect(onQueryChange).toHaveBeenLastCalledWith('결제');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['결제 내역']);
    expect(screen.getByRole('option').querySelector('mark')?.textContent).toBe('결제');
    // 빈 그룹은 그리지 않는다
    expect(screen.queryByRole('group', { name: '작업' })).toBeNull();
    // keywords (배열)
    fireEvent.change(input(), { target: { value: 'INVOICE' } });
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['결제 내역']);
    // 이름에 없으면 강조하지 않는다
    expect(screen.getByRole('option').querySelector('mark')).toBeNull();
  });

  it('검색어가 바뀌면 하이라이트는 첫 항목으로 돌아간다', () => {
    render(<Command groups={GROUPS} />);
    key('End');
    fireEvent.change(input(), { target: { value: '대' } });
    expect(selectedLabel()).toContain('대시보드');
  });

  it('맞는 항목이 없으면 빈 상태를 보여 주고, empty 함수는 검색어를 받는다', () => {
    render(<Command groups={GROUPS} empty={(q) => `‘${q}’ 없음`} />);
    fireEvent.change(input(), { target: { value: '없는말' } });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('‘없는말’ 없음');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().getAttribute('aria-activedescendant')).toBeNull();
  });

  it('filter={false}면 groups를 그대로 그리고, 검색어는 제어된다', () => {
    function Controlled() {
      const [query, setQuery] = useState('');
      const items = [{ id: 'a', label: 'alpha', content: <b>a</b> }, { id: 'b', label: 'beta' }].filter((item) =>
        item.label.startsWith(query),
      );
      return <Command filter={false} query={query} onQueryChange={setQuery} groups={[{ id: 'g', items }]} />;
    }
    render(<Controlled />);
    // 제목 없는 그룹은 이름 없이 묶는다
    expect(screen.getByRole('group').getAttribute('aria-labelledby')).toBeNull();
    // content가 이름 자리를 대신 그린다
    expect(screen.getAllByRole('option')[0].querySelector('b')?.textContent).toBe('a');
    fireEvent.change(input(), { target: { value: 'be' } });
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['beta']);
    // 내장 강조 없음
    expect(screen.getByRole('option').querySelector('mark')).toBeNull();
  });

  it('onInputKeyDown이 preventDefault하면 내장 키 처리를 건너뛴다', () => {
    const onSelect = vi.fn();
    render(
      <Command
        groups={GROUPS}
        onSelect={onSelect}
        onInputKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
      />,
    );
    key('Enter');
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('CommandDialog', () => {
  function Harness({ onSelect }: { onSelect: (id: string) => void }) {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          열기
        </button>
        <CommandDialog open={open} onClose={() => setOpen(false)} groups={GROUPS} onSelect={onSelect} label="명령 찾기" />
      </>
    );
  }

  it('Modal 안에 그리고, 고르면 닫은 뒤 onSelect를 부르며, 다시 열면 검색어가 비어 있다', () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const dialog = screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement;
    expect(dialog.getAttribute('aria-label')).toBe('명령 찾기');
    expect(dialog.hasAttribute('open')).toBe(true);
    fireEvent.change(input(), { target: { value: '초대' } });
    key('Enter');
    expect(onSelect).toHaveBeenCalledWith('invite', expect.objectContaining({ id: 'invite' }));
    expect(dialog.hasAttribute('open')).toBe(false);
    // 기본 키 안내
    expect(dialog.querySelector('.nw-command__footer')?.textContent).toContain('이동');

    fireEvent.click(screen.getByRole('button', { name: '열기' }));
    expect(dialog.hasAttribute('open')).toBe(true);
    expect((screen.getByRole('combobox', { hidden: true }) as HTMLInputElement).value).toBe('');
  });
});

describe('Command — detail · loading · CommandTrigger', () => {
  it('detail은 이름과 같은 줄, 글이면 거르기에도 쓴다', () => {
    render(
      <Command
        defaultQuery="styles"
        groups={[
          {
            id: 'f',
            items: [
              { id: 'a', label: 'button.css', detail: 'src/styles' },
              { id: 'b', label: 'Button.tsx', detail: 'src/react' },
            ],
          },
        ]}
      />,
    );
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0].querySelector('.nw-command__label > .nw-command__detail')?.textContent).toBe('src/styles');
  });

  it('loading이면 aria-busy, 결과가 없으면 찾는 중 안내', () => {
    const { container } = render(<Command loading groups={[{ id: 'g', items: [] }]} />);
    expect(container.firstElementChild?.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('찾는 중…');
  });

  it('CommandTrigger — 이름은 안내 글, 단축키는 aria-keyshortcuts', () => {
    const onClick = vi.fn();
    render(<CommandTrigger shortcut={['Ctrl', 'Shift', 'P']} onClick={onClick}>명령 찾기</CommandTrigger>);
    const trigger = screen.getByRole('button', { name: '명령 찾기' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-keyshortcuts')).toBe('Control+Shift+P');
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

