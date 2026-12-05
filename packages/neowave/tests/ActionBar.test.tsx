import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ActionBar } from '../src/react/ActionBar';

describe('ActionBar', () => {
  it('열리면 is-open이고 요약 글(개수 + label)이 toolbar 이름이다', () => {
    const { container, rerender } = render(<ActionBar open={false} count={0} label="명 선택됨" />);
    const root = container.firstElementChild!;
    expect(root.className).toBe('nw-action-bar nw-action-bar--sticky-bottom');

    rerender(<ActionBar open count={3} label="명 선택됨" position="inline" />);
    expect(root.className).toBe('nw-action-bar nw-action-bar--inline is-open');
    expect(screen.getByRole('toolbar').getAttribute('aria-labelledby')).toBe(
      container.querySelector('.nw-action-bar__summary')!.id,
    );
    expect(container.querySelector('.nw-action-bar__summary')!.textContent).toContain('명 선택됨');
  });

  it('aria-label을 주면 그것이 이름이다', () => {
    render(<ActionBar open count={1} label="개" aria-label="선택한 파일 작업" />);
    const bar = screen.getByRole('toolbar', { name: '선택한 파일 작업' });
    expect(bar.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('닫히는 동안에는 마지막 개수를 보인다', () => {
    const { container, rerender } = render(<ActionBar open count={4} label="명" />);
    rerender(<ActionBar open={false} count={0} label="명" />);
    expect(container.querySelector('.nw-action-bar__count .nw-sr-only')?.textContent).toBe('4');
  });

  it('✕ 버튼과 Escape가 onClear를 부른다', () => {
    const onClear = vi.fn();
    render(<ActionBar open count={2} label="명" onClear={onClear} clearLabel="선택 지우기" />);
    fireEvent.click(screen.getByRole('button', { name: '선택 지우기' }));
    fireEvent.keyDown(screen.getByRole('toolbar'), { key: 'Escape' });
    expect(onClear).toHaveBeenCalledTimes(2);
  });

  it('saved면 개수·label·버튼 대신 savedLabel이 막대 이름이고 aria-live로 알린다', () => {
    const actions = <button type="button">저장</button>;
    const { container, rerender } = render(<ActionBar open count={2} label="개 변경됨" actions={actions} />);
    const live = container.querySelector('[aria-live="polite"]')!;
    expect(live.textContent).toBe('');

    rerender(<ActionBar open count={2} label="개 변경됨" actions={actions} saved />);
    expect(container.querySelector('.nw-action-bar__count')).toBeNull();
    expect(container.querySelector('.nw-action-bar__saved-icon')).not.toBeNull();
    expect(screen.queryByRole('button', { name: '저장' })).toBeNull();
    expect(screen.getByRole('toolbar', { name: '저장했습니다' })).toBeTruthy();
    expect(live.textContent).toBe('저장했습니다');

    rerender(<ActionBar open count={0} label="개 변경됨" saved savedLabel="변경 사항을 저장했습니다" />);
    expect(screen.getByRole('toolbar', { name: '변경 사항을 저장했습니다' })).toBeTruthy();

    // 저장 뒤 닫히는 동안에도 저장 완료 모습을 지킨다(0개로 바뀌지 않는다)
    rerender(<ActionBar open={false} count={0} label="개 변경됨" />);
    expect(container.querySelector('.nw-action-bar__saved')).not.toBeNull();
    expect(container.querySelector('.nw-action-bar__count')).toBeNull();
    expect(live.textContent).toBe('');
  });

  it('←→·Home·End로 버튼 사이를 오간다(입력 칸 안에서는 가로채지 않는다)', () => {
    render(
      <ActionBar
        open
        count={1}
        label="개"
        onClear={() => {}}
        actions={
          <>
            <button type="button">이동</button>
            <input aria-label="이름" />
            <button type="button">삭제</button>
          </>
        }
      />,
    );
    const move = screen.getByRole('button', { name: '이동' });
    move.focus();
    fireEvent.keyDown(move, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '삭제' }));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '선택 해제' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(move);

    const field = screen.getByRole('textbox', { name: '이름' });
    field.focus();
    fireEvent.keyDown(field, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(field);
  });
});
