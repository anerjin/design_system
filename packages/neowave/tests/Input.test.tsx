import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Input, Textarea } from '../src/react/Input';

function Search({ onClear }: { onClear?: () => void }) {
  const [query, setQuery] = useState('');
  return (
    <Input
      type="search"
      aria-label="검색"
      clearable
      onClear={onClear}
      value={query}
      onChange={(event) => setQuery(event.target.value)}
    />
  );
}

describe('Input clearable', () => {
  it('값이 있을 때만 지우기 버튼. 누르면 비우고 onClear, 포커스는 필드로', () => {
    const onClear = vi.fn();
    const { container } = render(<Search onClear={onClear} />);
    const field = screen.getByRole<HTMLInputElement>('searchbox', { name: '검색' });
    expect(container.querySelector('label.nw-input.nw-input--clearable')).not.toBeNull();
    expect(screen.queryByRole('button', { name: '검색어 지우기' })).toBeNull();

    fireEvent.change(field, { target: { value: '디자인' } });
    const clear = screen.getByRole('button', { name: '검색어 지우기' });
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    clear.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    fireEvent.click(clear);

    expect(field.value).toBe('');
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole('button', { name: '검색어 지우기' })).toBeNull();
  });

  it('비제어도 지운다: onChange가 빈 값으로 불린다', () => {
    const onChange = vi.fn();
    render(<Input aria-label="거르기" clearable clearLabel="거르기 지우기" defaultValue="태그" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '거르기 지우기' }));
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ target: expect.objectContaining({ value: '' }) }));
  });

  it('비활성·읽기 전용이면 지우기 버튼이 없다', () => {
    const { rerender } = render(<Input aria-label="x" clearable defaultValue="값" disabled />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<Input aria-label="x" clearable defaultValue="값" readOnly />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ref는 안쪽 input, className은 껍데기에', () => {
    const ref = { current: null as HTMLInputElement | null };
    const { container } = render(<Input ref={ref} aria-label="x" clearable className="mine" />);
    expect(ref.current).toBe(screen.getByRole('textbox'));
    expect(container.firstElementChild?.classList.contains('mine')).toBe(true);
  });
});

describe('Input revealable', () => {
  it('type=password에 보기 토글: aria-pressed와 type이 함께 바뀌고 이름은 그대로', () => {
    const { container } = render(<Input id="pw" type="password" aria-label="비밀번호" revealable defaultValue="secret" />);
    const field = container.querySelector('input')!;
    const toggle = screen.getByRole('button', { name: '비밀번호 표시' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('pw');
    fireEvent.click(toggle);
    expect(field.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '비밀번호 표시' })).toBe(toggle);
    fireEvent.click(toggle);
    expect(field.type).toBe('password');
  });

  it('password가 아니면 토글을 그리지 않고 예전처럼 맨 input', () => {
    const { container } = render(<Input aria-label="이름" revealable />);
    expect(container.firstElementChild?.tagName).toBe('INPUT');
  });
});

describe('Input showCount', () => {
  it('maxLength와 함께 필드 안에 "n / 최대", aria-describedby로 잇고, 남은 글자가 적으면 경고', () => {
    function Title() {
      const [value, setValue] = useState('안녕');
      return <Input aria-label="제목" aria-describedby="help" maxLength={10} showCount value={value} onChange={(e) => setValue(e.target.value)} className="shell" />;
    }
    render(<Title />);
    const field = screen.getByRole('textbox', { name: '제목' });
    const ids = (field.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids[0]).toBe('help');
    const count = document.getElementById(ids[1])!;
    expect(count.textContent).toBe('2 / 10');
    expect(count.hasAttribute('data-warn')).toBe(false);
    expect(field.closest('label')?.classList.contains('shell')).toBe(true);
    fireEvent.change(field, { target: { value: '123456789' } });
    expect(count.textContent).toBe('9 / 10');
    expect(count.hasAttribute('data-warn')).toBe(true);
  });

  it('비제어도 센다. maxLength가 없으면 예전처럼 맨 input', () => {
    render(<Input aria-label="닉네임" maxLength={12} showCount defaultValue="네오" />);
    const field = screen.getByRole('textbox', { name: '닉네임' });
    fireEvent.change(field, { target: { value: '네오웨이브' } });
    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe('5 / 12');
    render(<Input aria-label="이름" showCount />);
    const bare = screen.getByRole('textbox', { name: '이름' });
    expect(bare.classList.contains('nw-input')).toBe(true);
    expect(bare.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('Textarea showCount', () => {
  it('maxLength와 함께 "n / 최대"를 보이고 aria-describedby로 잇는다. 남은 글자가 적으면 경고', () => {
    function Note() {
      const [text, setText] = useState('');
      return <Textarea aria-label="의견" maxLength={20} showCount className="mine" value={text} onChange={(e) => setText(e.target.value)} />;
    }
    const { container } = render(<Note />);
    const field = screen.getByRole<HTMLTextAreaElement>('textbox');
    expect(container.firstElementChild?.className).toBe('nw-textarea-field mine');
    const count = document.getElementById(field.getAttribute('aria-describedby') ?? '')!;
    expect(count.textContent).toBe('0 / 20');
    expect(count.hasAttribute('data-warn')).toBe(false);
    fireEvent.change(field, { target: { value: '열여덟 글자를 채우는 긴 의견입니다!' } });
    expect(count.textContent).toBe(`${field.value.length} / 20`);
    expect(count.hasAttribute('data-warn')).toBe(true);
  });

  it('비제어도 세고, 천 단위 쉼표를 붙인다. 소비자 aria-describedby를 지킨다', () => {
    render(<Textarea aria-label="소개" aria-describedby="help" maxLength={5000} showCount defaultValue="안녕" />);
    const field = screen.getByRole<HTMLTextAreaElement>('textbox');
    const ids = (field.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids[0]).toBe('help');
    expect(document.getElementById(ids[1])?.textContent).toBe('2 / 5,000');
    fireEvent.change(field, { target: { value: '안녕하세요' } });
    expect(document.getElementById(ids[1])?.textContent).toBe('5 / 5,000');
  });

  it('maxLength가 없으면 예전처럼 맨 textarea', () => {
    const { container } = render(<Textarea aria-label="메모" showCount className="mine" />);
    expect(container.firstElementChild?.tagName).toBe('TEXTAREA');
    expect(container.firstElementChild?.classList.contains('mine')).toBe(true);
  });

  it('block이면 껍데기 · 필드 · 글자 수 껍데기에 꽉 채움 클래스', () => {
    const { container } = render(
      <>
        <Input aria-label="찾기" block clearable />
        <Input aria-label="이름" block />
        <Textarea aria-label="메모" block maxLength={10} showCount />
      </>,
    );
    expect(container.querySelector('label.nw-input')?.classList.contains('nw-input--block')).toBe(true);
    expect(screen.getByLabelText('이름').classList.contains('nw-input--block')).toBe(true);
    expect(container.querySelector('.nw-textarea-field')?.classList.contains('nw-textarea-field--block')).toBe(true);
  });
});
