import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ColorPicker } from '../src/react/ColorPicker';

const field = () => screen.getByRole<HTMLInputElement>('textbox');
const trigger = () => screen.getByRole<HTMLButtonElement>('button', { name: '색 고르기' });

describe('ColorPicker', () => {
  it('6자리 hex는 바로, 3자리는 칸을 떠날 때 소문자 6자리로 반영한다', () => {
    const onChange = vi.fn();
    render(<ColorPicker aria-label="색" defaultValue="#000000" onChange={onChange} />);

    fireEvent.change(field(), { target: { value: '#AABBCC' } });
    expect(onChange).toHaveBeenLastCalledWith('#aabbcc');

    fireEvent.change(field(), { target: { value: '#f0a' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.blur(field());
    expect(onChange).toHaveBeenLastCalledWith('#ff00aa');
    expect(field().value).toBe('#ff00aa');
  });

  it('색이 아닌 글자는 칸을 떠나면 원래 값으로 돌아간다', () => {
    const onChange = vi.fn();
    render(<ColorPicker aria-label="색" defaultValue="#123456" onChange={onChange} />);

    fireEvent.change(field(), { target: { value: '#zz' } });
    fireEvent.blur(field());

    expect(onChange).not.toHaveBeenCalled();
    expect(field().value).toBe('#123456');
  });

  it('색 버튼이 팝업을 열고, Escape는 닫고 버튼으로 돌아간다', () => {
    render(<ColorPicker aria-label="색" />);

    fireEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: '색 고르기' })).toBeTruthy();

    fireEvent.keyDown(screen.getByRole('slider', { name: '채도와 밝기' }), { key: 'Escape' });
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('면은 방향키로 채도·밝기를, 색상 막대는 색상을 바꾼다', () => {
    const onChange = vi.fn();
    render(<ColorPicker aria-label="색" defaultValue="#ff0000" onChange={onChange} />);
    fireEvent.click(trigger());

    const area = screen.getByRole('slider', { name: '채도와 밝기' });
    expect(area.getAttribute('aria-valuetext')).toBe('채도 100%, 밝기 100%');
    fireEvent.keyDown(area, { key: 'ArrowDown', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith('#e60000');
    expect(area.getAttribute('aria-valuetext')).toBe('채도 100%, 밝기 90%');

    fireEvent.change(screen.getByRole('slider', { name: '색상' }), { target: { value: '120' } });
    expect(onChange).toHaveBeenLastCalledWith('#00e600');
  });

  it('검정으로 끌어 내려도 색상은 그대로 남는다', () => {
    render(<ColorPicker aria-label="색" defaultValue="#00ff00" />);
    fireEvent.click(trigger());
    const area = screen.getByRole('slider', { name: '채도와 밝기' });

    fireEvent.keyDown(area, { key: 'PageDown' });
    for (let i = 0; i < 10; i += 1) fireEvent.keyDown(area, { key: 'PageDown' });
    expect(field().value).toBe('#000000');
    expect((screen.getByRole('slider', { name: '색상' }) as HTMLInputElement).value).toBe('120');

    fireEvent.keyDown(area, { key: 'PageUp' });
    expect(field().value).toBe('#001a00');
  });

  it('추천 색을 고르면 그 hex로 바뀌고, 제어형이면 value를 따른다', () => {
    const onChange = vi.fn();
    const { rerender } = render(<ColorPicker aria-label="색" value="#3b82f6" onChange={onChange} presets={['#ef4444', { color: '#22C55E', label: '초록' }]} />);
    fireEvent.click(trigger());

    fireEvent.click(screen.getByRole('radio', { name: '초록' }));
    expect(onChange).toHaveBeenLastCalledWith('#22c55e');
    // 부모가 값을 바꾸지 않았으니 칸은 그대로다
    expect(field().value).toBe('#3b82f6');

    rerender(<ColorPicker aria-label="색" value="#ef4444" onChange={onChange} presets={['#ef4444']} />);
    expect(field().value).toBe('#ef4444');
    expect((screen.getByRole('radio', { name: '#ef4444' }) as HTMLInputElement).checked).toBe(true);
  });

  it('name을 주면 숨은 input으로 hex가 폼에 나간다', () => {
    const { container } = render(<ColorPicker aria-label="색" name="brand" defaultValue="#abc" />);
    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"][name="brand"]');
    expect(hidden?.value).toBe('#aabbcc');
    expect(field().hasAttribute('name')).toBe(false);
  });

  it('swatch는 색 버튼만 — 16진수 칸은 판이 열렸을 때 판 안에 있다', () => {
    const onChange = vi.fn();
    render(<ColorPicker variant="swatch" aria-label="글자 색" defaultValue="#112233" onChange={onChange} />);

    expect(screen.queryByRole('textbox')).toBeNull();
    const button = screen.getByRole('button', { name: '글자 색' });
    expect(button.getAttribute('title')).toBe('색 고르기 #112233');

    fireEvent.click(button);
    const hex = screen.getByRole<HTMLInputElement>('textbox', { name: '16진수 색 값' });
    expect(screen.getByRole('dialog').contains(hex)).toBe(true);
    fireEvent.change(hex, { target: { value: '#abcdef' } });
    expect(onChange).toHaveBeenLastCalledWith('#abcdef');
  });

  it('inline은 판이 늘 펼쳐져 있고, 잠기면 면 · 막대도 함께 잠긴다', () => {
    const onChange = vi.fn();
    const { rerender } = render(<ColorPicker variant="inline" aria-label="브랜드 색" defaultValue="#ff0000" onChange={onChange} />);

    expect(screen.getByRole('group', { name: '색 고르기' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: '색 고르기' })).toBeNull();
    fireEvent.keyDown(screen.getByRole('slider', { name: '채도와 밝기' }), { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('#ffffff');

    onChange.mockClear();
    rerender(<ColorPicker variant="inline" aria-label="브랜드 색" defaultValue="#ff0000" onChange={onChange} disabled />);
    const thumb = screen.getByRole('slider', { name: '채도와 밝기' });
    expect(thumb.getAttribute('tabindex')).toBe('-1');
    fireEvent.keyDown(thumb, { key: 'End' });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole<HTMLInputElement>('slider', { name: '색상' }).disabled).toBe(true);
  });
});
