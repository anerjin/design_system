import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Suggestions, suggestionId, suggestionsKeyDown, type SuggestionItem } from '../src/react/Suggestions';

const ITEMS: SuggestionItem[] = [
  { key: 'kim', label: '김하늘', description: '디자이너' },
  { key: 'lee', label: '이도윤', description: '개발자', disabled: true },
  { key: 'park', label: '박서준', description: '기획자' },
];

/** 필드 + 목록: 쓰는 쪽이 하는 연결을 그대로 */
function Field({ items = ITEMS, onPick, onClose }: { items?: SuggestionItem[]; onPick?: (key: string) => void; onClose?: () => void }) {
  const [open, setOpen] = useState(true);
  const [index, setIndex] = useState(0);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  return (
    <div>
      <textarea
        aria-label="메시지"
        aria-autocomplete="list"
        aria-controls={open ? 'mentions' : undefined}
        aria-activedescendant={open && items[index] ? suggestionId('mentions', items[index].key) : undefined}
        onKeyDown={(event) => {
          if (!open) return;
          suggestionsKeyDown(event, {
            items,
            activeIndex: index,
            onActiveIndexChange: setIndex,
            onSelect: (item) => onPick?.(item.key),
            onClose: close,
          });
        }}
      />
      {open && (
        <Suggestions
          id="mentions"
          label="멘션할 사람"
          heading="이 채널의 멤버"
          items={items}
          activeIndex={index}
          onActiveIndexChange={setIndex}
          onSelect={(item) => onPick?.(item.key)}
        />
      )}
    </div>
  );
}

describe('Suggestions', () => {
  it('listbox와 option을 그리고, 필드의 aria-activedescendant가 활성 항목을 가리킨다', () => {
    render(<Field />);
    const list = screen.getByRole('listbox', { name: '멘션할 사람' });
    expect(list.id).toBe('mentions');
    const options = screen.getAllByRole('option');
    expect(options.map((o) => o.id)).toEqual(['mentions-kim', 'mentions-lee', 'mentions-park']);
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(options[1].getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('textbox').getAttribute('aria-activedescendant')).toBe('mentions-kim');
    expect(screen.getByText('디자이너').className).toBe('nw-suggestions__description');
    expect(screen.getByText('이 채널의 멤버').getAttribute('aria-hidden')).toBe('true');
  });

  it('↓/↑는 고를 수 없는 항목을 건너뛰며 돌고, Enter가 고른다', () => {
    const onPick = vi.fn();
    render(<Field onPick={onPick} />);
    const field = screen.getByRole('textbox');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(field.getAttribute('aria-activedescendant')).toBe('mentions-park');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(field.getAttribute('aria-activedescendant')).toBe('mentions-kim');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.getAttribute('aria-activedescendant')).toBe('mentions-park');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onPick).toHaveBeenCalledWith('park');
    fireEvent.keyDown(field, { key: 'Tab' });
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it('Escape는 목록만 닫고 전파를 멈춘다', () => {
    const outer = vi.fn();
    const onClose = vi.fn();
    render(
      <div onKeyDown={outer}>
        <Field onClose={onClose} />
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('한글 조합 중에는 키를 가로채지 않는다', () => {
    const onPick = vi.fn();
    render(<Field onPick={onPick} />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', isComposing: true });
    expect(onPick).not.toHaveBeenCalled();
  });

  it('항목이 없으면 빈 문구를 보이고, Enter는 목록을 닫은 뒤 필드에 맡긴다', () => {
    const onClose = vi.fn();
    render(<Field items={[]} onClose={onClose} />);
    expect(screen.getByRole('status').textContent).toBe('일치하는 항목이 없습니다');
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    screen.getByRole('textbox').dispatchEvent(event);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(false);
  });

  it('포인터가 지나가면 활성 항목이 바뀌고, 누르면 고른다 — 필드는 포커스를 잃지 않는다', () => {
    const onPick = vi.fn();
    render(<Field onPick={onPick} />);
    const options = screen.getAllByRole('option');
    fireEvent.pointerMove(options[1]);
    expect(options[1].getAttribute('aria-selected')).toBe('false');
    fireEvent.pointerMove(options[2]);
    expect(options[2].getAttribute('aria-selected')).toBe('true');
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    options[2].dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    fireEvent.click(options[1]);
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(options[2]);
    expect(onPick).toHaveBeenCalledWith('park');
  });

  it('활성 항목이 어긋나 있으면 Enter는 고르지도 필드에 넘기지도 않고 첫 항목으로 옮긴다', () => {
    const onSelect = vi.fn();
    const onActiveIndexChange = vi.fn();
    const onClose = vi.fn();
    const items = [ITEMS[1], ITEMS[2]];
    let prevented = false;
    let handled = false;
    render(
      <textarea
        aria-label="메시지"
        onKeyDown={(event) => {
          handled = suggestionsKeyDown(event, { items, activeIndex: 5, onActiveIndexChange, onSelect, onClose });
          prevented = event.defaultPrevented;
        }}
      />,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(handled).toBe(true);
    expect(prevented).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(onActiveIndexChange).toHaveBeenCalledWith(1);
  });

  it('placement가 클래스를 정한다', () => {
    const { container } = render(
      <Suggestions id="s" label="블록" items={ITEMS} activeIndex={0} onSelect={() => {}} placement="top" />,
    );
    expect(container.firstElementChild?.className).toBe('nw-suggestions nw-suggestions--top');
  });

  it('meta는 줄 끝에, iconStyle은 루트 클래스', () => {
    const { container } = render(
      <Suggestions id="s" label="블록" iconStyle="tile" items={[{ key: 'h1', label: '제목 1', meta: '#' }]} activeIndex={0} onSelect={() => {}} />,
    );
    expect(container.querySelector('.nw-suggestions')?.classList.contains('nw-suggestions--icon-tile')).toBe(true);
    expect(screen.getByRole('option').querySelector('.nw-suggestions__meta')?.textContent).toBe('#');
  });

  it('loading이면 빈 문구 대신 진행 줄(status), 결과가 있어도 목록 아래에 보인다', () => {
    const { rerender } = render(<Suggestions id="s" label="사람" items={[]} activeIndex={-1} onSelect={() => {}} loading empty="없어요" />);
    expect(screen.getByRole('status', { name: '찾는 중…' })).toBeTruthy();
    expect(screen.queryByText('없어요')).toBeNull();
    rerender(<Suggestions id="s" label="사람" items={[{ key: 'a', label: '김하늘' }]} activeIndex={0} onSelect={() => {}} loading loadingLabel="더 찾는 중" />);
    expect(screen.getByRole('option', { name: '김하늘' })).toBeTruthy();
    expect(screen.getByRole('status', { name: '더 찾는 중' })).toBeTruthy();
  });
});
