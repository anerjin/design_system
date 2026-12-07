import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Fab } from '../src/react/Fab';

describe('Fab', () => {
  it('actions가 없으면 진짜 버튼 하나 — onClick · aria-haspopup이 그 버튼에 붙는다', () => {
    const onClick = vi.fn();
    const { container } = render(<Fab icon={<svg />} label="할 일 추가" aria-haspopup="dialog" onClick={onClick} />);
    const button = screen.getByRole('button', { name: '할 일 추가' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(container.firstElementChild?.hasAttribute('aria-haspopup')).toBe(false);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('text가 버튼 이름이 되고, collapsed는 접어도 이름을 남긴다', () => {
    const { container } = render(<Fab icon={<svg />} label="쓰기" text="새 글" collapsed />);
    expect(screen.getByRole('button', { name: '새 글' })).toBeTruthy();
    expect(container.firstElementChild?.className).toBe('nw-fab nw-fab--single nw-fab--collapsed');
  });

  it('actions가 있으면 예전처럼 펼치는 트리거(div role=button)', () => {
    render(<Fab icon={<svg />} label="빠른 작업" actions={[{ id: 'a', icon: <svg />, label: '메모' }]} />);
    expect(screen.getByRole('button', { name: '빠른 작업' }).tagName).toBe('DIV');
  });
});
