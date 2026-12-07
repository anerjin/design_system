import { describe, expect, it, vi } from 'vitest';
import { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { CodeInput } from '../src/react/CodeInput';

const boxes = () => screen.getAllByRole<HTMLInputElement>('textbox');

describe('CodeInput', () => {
  it('자리 수만큼 칸, 그룹 이름, 칸마다 이름. id·ref는 첫 칸에', () => {
    const ref = createRef<HTMLInputElement>();
    render(<CodeInput ref={ref} id="otp" length={4} aria-label="인증 코드" />);
    expect(screen.getByRole('group', { name: '인증 코드' })).toBeTruthy();
    expect(boxes()).toHaveLength(4);
    expect(boxes()[1].getAttribute('aria-label')).toBe('2번째 자리');
    expect(boxes()[0].id).toBe('otp');
    expect(ref.current).toBe(boxes()[0]);
    expect(boxes()[0].getAttribute('autocomplete')).toBe('one-time-code');
  });

  it('입력하면 다음 칸으로, 다 차면 onComplete', () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    render(<CodeInput length={3} aria-label="코드" onChange={onChange} onComplete={onComplete} />);
    fireEvent.change(boxes()[0], { target: { value: '1' } });
    expect(document.activeElement).toBe(boxes()[1]);
    fireEvent.change(boxes()[1], { target: { value: 'a' } }); // 숫자만 받는다
    expect(boxes()[1].value).toBe('');
    fireEvent.change(boxes()[1], { target: { value: '2' } });
    fireEvent.change(boxes()[2], { target: { value: '3' } });
    expect(onChange.mock.calls.map(([v]) => v)).toEqual(['1', '12', '123']);
    expect(onComplete).toHaveBeenCalledWith('123');
  });

  it('붙여넣기는 지금 칸부터 채우고 남는 글자는 버린다', () => {
    const onComplete = vi.fn();
    render(<CodeInput length={4} aria-label="코드" onComplete={onComplete} />);
    fireEvent.paste(boxes()[0], { clipboardData: { getData: () => '12-34 56' } });
    expect(boxes().map((box) => box.value)).toEqual(['1', '2', '3', '4']);
    expect(onComplete).toHaveBeenCalledWith('1234');
  });

  it('빈 칸에서 Backspace는 앞 칸을 지우고 그리로 간다. ←→로 옮긴다', () => {
    render(<CodeInput length={3} aria-label="코드" defaultValue="12" />);
    fireEvent.keyDown(boxes()[2], { key: 'Backspace' });
    expect(boxes()[1].value).toBe('');
    expect(document.activeElement).toBe(boxes()[1]);
    fireEvent.keyDown(boxes()[1], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(boxes()[0]);
    fireEvent.keyDown(boxes()[0], { key: 'End' });
    expect(document.activeElement).toBe(boxes()[2]);
  });

  it('제어: 부모가 값을 비우면 칸이 빈다. invalid는 클래스와 aria-invalid', () => {
    function Demo() {
      const [code, setCode] = useState('');
      return (
        <>
          <CodeInput length={2} aria-label="코드" value={code} onChange={setCode} invalid={code === '99'} />
          <button type="button" onClick={() => setCode('')}>
            비우기
          </button>
        </>
      );
    }
    const { container } = render(<Demo />);
    fireEvent.paste(boxes()[0], { clipboardData: { getData: () => '99' } });
    expect(container.querySelector('.nw-code-input--invalid')).toBeTruthy();
    expect(boxes()[0].getAttribute('aria-invalid')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '비우기' }));
    expect(boxes().map((box) => box.value)).toEqual(['', '']);
    expect(container.querySelector('.nw-code-input--invalid')).toBeNull();
  });

  it("type='alphanumeric'은 영문을 대문자로 받는다. name이면 숨은 값", () => {
    const { container } = render(<CodeInput length={3} type="alphanumeric" name="code" aria-label="코드" />);
    fireEvent.change(boxes()[0], { target: { value: 'k' } });
    expect(boxes()[0].value).toBe('K');
    expect(container.querySelector<HTMLInputElement>('input[type=hidden]')?.value).toBe('K');
  });

  it('mask면 칸이 password 입력이고, 쳐도 값은 그대로 모인다', () => {
    const onChange = vi.fn();
    const { container } = render(<CodeInput aria-label="비밀번호" length={4} mask onChange={onChange} />);
    const digits = Array.from(container.querySelectorAll<HTMLInputElement>('.nw-code-input__digit'));
    expect(digits.every((digit) => digit.type === 'password')).toBe(true);
    expect(digits[0].getAttribute('autocomplete')).toBe('off');
    fireEvent.change(digits[0], { target: { value: '7' } });
    expect(onChange).toHaveBeenLastCalledWith('7');
  });

  it('groupSize마다 읽지 않는 – 를 넣고, 칸 이동은 그대로', () => {
    const { container } = render(<CodeInput aria-label="코드" length={6} groupSize={3} />);
    const separators = container.querySelectorAll('.nw-code-input__separator');
    expect(separators).toHaveLength(1);
    expect(separators[0].getAttribute('aria-hidden')).toBe('true');
    expect(separators[0].previousElementSibling).toBe(boxes()[2]);
    fireEvent.change(boxes()[2], { target: { value: '5' } });
    expect(document.activeElement).toBe(boxes()[3]);
  });

  it("variant='underline'은 루트 클래스", () => {
    const { container } = render(<CodeInput aria-label="코드" variant="underline" />);
    expect(container.firstElementChild?.classList.contains('nw-code-input--underline')).toBe(true);
  });
});
