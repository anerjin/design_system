import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Composer } from '../src/react/Composer';

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox');
const sendButton = () => screen.getByRole<HTMLButtonElement>('button', { name: '보내기' });

function Controlled({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <Composer
      aria-label="메시지"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onSubmit={(text) => {
        onSubmit(text);
        setDraft('');
      }}
    />
  );
}

describe('Composer', () => {
  it('ref·aria-*·className이 제자리에: 필드에 이름과 키 안내, 상자에 클래스', () => {
    const ref = { current: null as HTMLTextAreaElement | null };
    const { container } = render(<Composer ref={ref} aria-label="메시지" className="mine" />);
    expect(ref.current).toBe(field());
    expect(container.firstElementChild?.className).toBe('nw-composer mine');
    const hint = document.getElementById(field().getAttribute('aria-describedby') ?? '');
    expect(hint?.textContent).toContain('Shift+Enter');
  });

  it('Enter로 보내고 Shift+Enter·빈 글은 보내지 않는다', () => {
    const onSubmit = vi.fn();
    render(<Controlled onSubmit={onSubmit} />);
    expect(sendButton().disabled).toBe(true);
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(field(), { target: { value: '  안녕하세요  ' } });
    expect(sendButton().disabled).toBe(false);
    const shift = fireEvent.keyDown(field(), { key: 'Enter', shiftKey: true });
    expect(shift).toBe(true); // 줄바꿈은 필드에 맡긴다
    expect(onSubmit).not.toHaveBeenCalled();

    const enter = fireEvent.keyDown(field(), { key: 'Enter' });
    expect(enter).toBe(false);
    expect(onSubmit).toHaveBeenCalledWith('안녕하세요');
    expect(field().value).toBe('');
  });

  it('한글 조합 중 Enter는 보내지 않는다', () => {
    const onSubmit = vi.fn();
    render(<Composer aria-label="메시지" defaultValue="안녕" onSubmit={onSubmit} />);
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(field(), { key: 'Enter', keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('비제어: 버튼으로 보내면 비우고, 포커스는 필드에 남는다', () => {
    const onSubmit = vi.fn();
    render(<Composer aria-label="메시지" defaultValue="첫 메시지" onSubmit={onSubmit} />);
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    sendButton().dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    fireEvent.click(sendButton());
    expect(onSubmit).toHaveBeenCalledWith('첫 메시지');
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
  });

  it('canSubmit으로 글 없이도 보낸다(첨부만 있을 때)', () => {
    const onSubmit = vi.fn();
    render(<Composer aria-label="메시지" canSubmit onSubmit={onSubmit} />);
    fireEvent.click(sendButton());
    expect(onSubmit).toHaveBeenCalledWith('');
  });

  it('소비자 onKeyDown이 막은 Enter는 처리하지 않는다', () => {
    const onSubmit = vi.fn();
    render(
      <Composer
        aria-label="메시지"
        defaultValue="@민"
        onSubmit={onSubmit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
      />,
    );
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('busy + onStop: 버튼이 중지가 되고 Esc로도 멈춘다. Enter는 보내지 않는다', () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    render(<Composer aria-label="질문" defaultValue="다음 질문" busy onStop={onStop} onSubmit={onSubmit} />);
    const stop = screen.getByRole<HTMLButtonElement>('button', { name: '중지' });
    expect(stop.disabled).toBe(false);
    expect(stop.hasAttribute('data-stop')).toBe(true);
    fireEvent.click(stop);
    expect(onStop).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    const esc = fireEvent.keyDown(field(), { key: 'Escape' });
    expect(esc).toBe(false);
    expect(onStop).toHaveBeenCalledTimes(2);
  });

  it('busy만 있으면 보내기가 막힌다. 비활성이면 필드와 버튼이 모두 꺼진다', () => {
    const { rerender } = render(<Composer aria-label="메시지" defaultValue="보내는 중" busy />);
    expect(sendButton().disabled).toBe(true);
    rerender(<Composer aria-label="메시지" defaultValue="보내는 중" disabled />);
    expect(field().disabled).toBe(true);
    expect(sendButton().disabled).toBe(true);
  });

  it("submitKey='mod-enter': Enter는 줄바꿈, Ctrl·⌘+Enter로 보낸다. 안내도 바뀐다", () => {
    const onSubmit = vi.fn();
    render(<Composer aria-label="댓글" defaultValue="긴 댓글" submitKey="mod-enter" onSubmit={onSubmit} />);
    expect(fireEvent.keyDown(field(), { key: 'Enter' })).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true, isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true })).toBe(false);
    expect(onSubmit).toHaveBeenCalledWith('긴 댓글');
    fireEvent.change(field(), { target: { value: '두 번째' } });
    fireEvent.keyDown(field(), { key: 'Enter', metaKey: true });
    expect(onSubmit).toHaveBeenLastCalledWith('두 번째');
    const hint = document.getElementById(field().getAttribute('aria-describedby') ?? '');
    expect(hint?.textContent).toContain('Ctrl+Enter');
    expect(sendButton().title).toBe('보내기 (Ctrl+Enter)');
  });

  it("submitKey='mod-enter' + showSubmitLabel: 글자 버튼에도 키 툴팁, 이름은 그대로", () => {
    render(<Composer aria-label="댓글" submitKey="mod-enter" showSubmitLabel submitLabel="게시" />);
    const button = screen.getByRole<HTMLButtonElement>('button', { name: '게시' });
    expect(button.title).toBe('게시 (Ctrl+Enter)');
    expect(button.textContent).toBe('게시');
  });

  it('기본 submitKey에서는 Ctrl+Enter로 보내지 않는다', () => {
    const onSubmit = vi.fn();
    render(<Composer aria-label="메시지" defaultValue="안녕" onSubmit={onSubmit} />);
    fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('showSubmitLabel: 버튼 이름이 글자로 보이고, busy + onStop이면 중지 이름으로 바뀐다', () => {
    const { rerender } = render(<Composer aria-label="댓글" showSubmitLabel submitLabel="게시" />);
    const button = screen.getByRole<HTMLButtonElement>('button', { name: '게시' });
    expect(button.textContent).toBe('게시');
    expect(button.hasAttribute('aria-label')).toBe(false);
    rerender(<Composer aria-label="댓글" showSubmitLabel submitLabel="게시" busy onStop={() => {}} />);
    expect(screen.getByRole('button', { name: '중지' }).textContent).toBe('중지');
  });

  it("layout='inline': 수정자 클래스, 첨부는 글 칸 앞에", () => {
    const { container } = render(
      <Composer aria-label="댓글" layout="inline" attachments={<ul aria-label="첨부 대기 파일" />} />,
    );
    const root = container.firstElementChild!;
    expect(root.classList.contains('nw-composer--inline')).toBe(true);
    const list = screen.getByRole('list', { name: '첨부 대기 파일' });
    expect(list.compareDocumentPosition(field()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('tools와 attachments를 그린다', () => {
    render(
      <Composer
        aria-label="메시지"
        tools={<button type="button">파일 첨부</button>}
        attachments={<ul aria-label="첨부 대기 파일" />}
      />,
    );
    expect(screen.getByRole('button', { name: '파일 첨부' }).closest('.nw-composer__tools')).not.toBeNull();
    expect(screen.getByRole('list', { name: '첨부 대기 파일' })).toBeTruthy();
  });
});

describe('Composer — showHint', () => {
  it('보내기 옆 키 안내는 화면 낭독기에서 숨기고, mod-enter면 Ctrl+Enter', () => {
    const { container, rerender } = render(<Composer aria-label="메시지" showHint />);
    const keys = container.querySelector('.nw-composer__keys')!;
    expect(keys.getAttribute('aria-hidden')).toBe('true');
    expect(keys.textContent).toContain('보내기');
    expect(keys.nextElementSibling?.className).toContain('nw-composer__submit');
    rerender(<Composer aria-label="메시지" showHint submitKey="mod-enter" />);
    expect(container.querySelector('.nw-composer__keys')?.textContent).toContain('Ctrl');
  });

  it('기본은 보이는 키 안내가 없다', () => {
    const { container } = render(<Composer aria-label="메시지" />);
    expect(container.querySelector('.nw-composer__keys')).toBeNull();
  });

  it('submitMenu: 보낼 글이 있을 때만 ▾ 메뉴를 쓸 수 있고 항목이 불린다', () => {
    const onClick = vi.fn();
    render(<Composer aria-label="답장" showSubmitLabel submitMenu={[{ key: 'solve', label: '보내고 해결', onClick }]} />);
    const more = screen.getByRole<HTMLButtonElement>('button', { name: '다르게 보내기' });
    expect(more.disabled).toBe(true);
    fireEvent.change(field(), { target: { value: '확인했어요' } });
    expect(more.disabled).toBe(false);
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    fireEvent.click(screen.getByRole('button', { name: '보내고 해결', hidden: true }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
