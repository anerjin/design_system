import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TagInput } from '../src/react/TagInput';

const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: '태그 추가' });
const tags = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

describe('TagInput', () => {
  it('Enter와 쉼표로 더하고 같은 태그는 한 번만 넣는다', () => {
    const onChange = vi.fn();
    render(<TagInput aria-label="태그 추가" defaultValue={['결제']} onChange={onChange} />);
    fireEvent.change(field(), { target: { value: ' 환불 ' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['결제', '환불']);
    expect(field().value).toBe('');

    fireEvent.change(field(), { target: { value: '급함, 결제, 나머지' } });
    expect(tags()).toEqual(['결제', '환불', '급함']);
    expect(field().value).toBe(' 나머지');
  });

  it('한글 조합 중 Enter는 넣지 않고, 떠나면 쓰던 글도 태그가 된다', () => {
    render(<TagInput aria-label="태그 추가" />);
    fireEvent.change(field(), { target: { value: '배송' } });
    fireEvent.keyDown(field(), { key: 'Enter', keyCode: 229 });
    expect(tags()).toEqual([]);
    fireEvent.blur(field());
    expect(tags()).toEqual(['배송']);
  });

  it('빈 칸의 Backspace와 ✕로 빼고 포커스는 글 칸에 남는다', () => {
    render(<TagInput aria-label="태그 추가" defaultValue={['가', '나', '다']} />);
    fireEvent.keyDown(field(), { key: 'Backspace' });
    expect(tags()).toEqual(['가', '나']);
    fireEvent.click(screen.getByRole('button', { name: '가 빼기' }));
    expect(tags()).toEqual(['나']);
    expect(document.activeElement).toBe(field());
  });

  it('readOnly는 입력칸과 빼기 버튼이 없다', () => {
    render(<TagInput readOnly defaultValue={['보기']} tagPrefix="#" />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(tags()).toEqual(['#보기']);
  });
});
