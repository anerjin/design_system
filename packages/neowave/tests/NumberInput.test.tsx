import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NumberInput } from '../src/react/NumberInput';

const field = () => screen.getByRole<HTMLInputElement>('spinbutton');
const minus = () => screen.getByRole<HTMLButtonElement>('button', { name: '값 줄이기' });
const plus = () => screen.getByRole<HTMLButtonElement>('button', { name: '값 늘리기' });

describe('NumberInput', () => {
  it('spinbutton 역할과 범위 ARIA, 버튼이 필드를 가리킨다', () => {
    render(<NumberInput aria-label="수량" defaultValue={3} min={1} max={9} />);
    const input = field();
    expect(input.getAttribute('aria-valuenow')).toBe('3');
    expect(input.getAttribute('aria-valuemin')).toBe('1');
    expect(input.getAttribute('aria-valuemax')).toBe('9');
    expect(plus().getAttribute('aria-controls')).toBe(input.id);
    expect(plus().tabIndex).toBe(-1);
  });

  it('비제어: − / + 버튼이 값을 바꾸고 onChange를 부른다', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="수량" defaultValue={2} onChange={onChange} />);
    fireEvent.click(plus());
    expect(field().value).toBe('3');
    fireEvent.click(minus());
    fireEvent.click(minus());
    expect(field().value).toBe('1');
    expect(onChange.mock.calls.map(([v]) => v)).toEqual([3, 2, 1]);
  });

  it('버튼을 눌러도 필드가 포커스를 지키고, 버튼으로 바꾼 값은 live 영역이 알린다', () => {
    render(<NumberInput aria-label="수량" defaultValue={1} max={2} />);
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    plus().dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    fireEvent.click(plus());
    expect(field().value).toBe('2');
    expect(document.querySelector('.nw-number-input [aria-live="polite"]')?.textContent).toBe('2');
    expect((plus() as HTMLButtonElement).disabled).toBe(true);
  });

  it('제어: value를 따르고 바깥 상태가 바뀌어야 보이는 값이 바뀐다', () => {
    const onChange = vi.fn();
    const { rerender } = render(<NumberInput aria-label="수량" value={5} onChange={onChange} />);
    fireEvent.click(plus());
    expect(onChange).toHaveBeenCalledWith(6);
    expect(field().value).toBe('5');
    rerender(<NumberInput aria-label="수량" value={6} onChange={onChange} />);
    expect(field().value).toBe('6');
  });

  it('↑↓는 step, PageUp·PageDown은 10배, Home·End는 끝으로 가고 기본 동작을 막는다', () => {
    render(<NumberInput aria-label="수량" defaultValue={10} min={0} max={50} step={2} />);
    const input = field();
    const up = fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(up).toBe(false); // preventDefault
    expect(input.value).toBe('12');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('8');
    fireEvent.keyDown(input, { key: 'PageUp' });
    expect(input.value).toBe('28');
    fireEvent.keyDown(input, { key: 'End' });
    expect(input.value).toBe('50');
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input.value).toBe('0');
  });

  it('범위를 넘지 않는다: 끝에서 버튼이 비활성되고 키도 onChange를 부르지 않는다', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="수량" defaultValue={9} min={1} max={9} onChange={onChange} />);
    expect(plus().disabled).toBe(true);
    fireEvent.keyDown(field(), { key: 'ArrowUp' });
    fireEvent.keyDown(field(), { key: 'PageUp' });
    expect(field().value).toBe('9');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(field(), { key: 'Home' });
    expect(field().value).toBe('1');
    expect(minus().disabled).toBe(true);
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(field().value).toBe('1');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('직접 입력은 포커스를 잃을 때 범위 안으로 맞추고, 숫자가 아니면 되돌린다', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="수량" defaultValue={3} min={1} max={9} onChange={onChange} />);
    const input = field();
    fireEvent.change(input, { target: { value: '42' } });
    expect(input.value).toBe('42');
    fireEvent.blur(input);
    expect(input.value).toBe('9');
    expect(onChange).toHaveBeenLastCalledWith(9);

    fireEvent.change(input, { target: { value: '가' } }); // 숫자가 아닌 글자는 받지 않는다
    expect(input.value).toBe('9');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(input.value).toBe('9');
  });

  it('Enter로 확정하고 이어서 ↑는 입력한 값에서 센다', () => {
    render(<NumberInput aria-label="수량" defaultValue={1} />);
    const input = field();
    fireEvent.change(input, { target: { value: '7' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('7');
    fireEvent.change(input, { target: { value: '20' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('21');
  });

  it('소수 step에서 부동소수 오차 없이 더한다', () => {
    render(<NumberInput aria-label="할인율" defaultValue={0.1} min={0} max={1} step={0.1} />);
    fireEvent.click(plus());
    fireEvent.click(plus());
    expect(field().value).toBe('0.3');
  });

  it('비활성이면 버튼·키 모두 동작하지 않는다', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="수량" defaultValue={2} disabled onChange={onChange} />);
    expect(field().disabled).toBe(true);
    expect(minus().disabled).toBe(true);
    expect(plus().disabled).toBe(true);
    fireEvent.keyDown(field(), { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('한글 조합 중에는 화살표를 가로채지 않는다', () => {
    render(<NumberInput aria-label="수량" defaultValue={1} />);
    const notPrevented = fireEvent.keyDown(field(), { key: 'ArrowUp', keyCode: 229 });
    expect(notPrevented).toBe(true);
    expect(field().value).toBe('1');
  });

  it('크기 수정자, className은 루트에, ref는 input에', () => {
    let node: HTMLInputElement | null = null;
    const { container } = render(
      <NumberInput
        aria-label="수량"
        size="lg"
        className="custom"
        ref={(el) => {
          node = el;
        }}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('nw-number-input--lg');
    expect(root.className).toContain('custom');
    expect(node).toBe(field());
  });

  it('제어 컴포넌트로 상태와 함께 쓴다', () => {
    function Demo() {
      const [n, setN] = useState(0);
      return (
        <>
          <NumberInput aria-label="수량" value={n} onChange={setN} max={2} />
          <output>{n}</output>
        </>
      );
    }
    render(<Demo />);
    fireEvent.click(plus());
    fireEvent.click(plus());
    fireEvent.click(plus());
    expect(screen.getByRole('status').textContent).toBe('2');
    expect(plus().disabled).toBe(true);
  });
});

describe('NumberInput — grouping(천 단위 쉼표)', () => {
  it('쉼표를 넣어 보여 주고, 쉼표를 친 값도 숫자로 확정한다', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="단가" grouping step={10000} defaultValue={1800000} onChange={onChange} />);
    const field = screen.getByRole<HTMLInputElement>('spinbutton', { name: '단가' });
    expect(field.value).toBe('1,800,000');
    expect(field.getAttribute('aria-valuenow')).toBe('1800000');
    fireEvent.change(field, { target: { value: '2,500,000' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenLastCalledWith(2500000);
    expect(field.value).toBe('2,500,000');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(2510000);
  });

  it('grouping이 없으면 그대로(쉼표 없이) 보인다', () => {
    render(<NumberInput aria-label="수량" defaultValue={12000} />);
    expect(screen.getByRole<HTMLInputElement>('spinbutton', { name: '수량' }).value).toBe('12000');
  });

  it("controls='end'는 오른쪽 끝에 늘리기 · 줄이기, 'none'은 버튼 없이 ↑↓만", () => {
    const { container, rerender } = render(<NumberInput aria-label="크기" controls="end" defaultValue={3} />);
    const buttons = Array.from(container.querySelectorAll('.nw-number-input__steps > button')).map((b) => b.getAttribute('aria-label'));
    expect(buttons).toEqual(['값 늘리기', '값 줄이기']);
    fireEvent.click(plus());
    expect(field().value).toBe('4');
    rerender(<NumberInput aria-label="크기" controls="none" defaultValue={3} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    fireEvent.keyDown(field(), { key: 'ArrowUp' });
    expect(field().value).toBe('5');
  });

  it('글자 단위는 보이는 칸 밖에 두고 aria-valuetext에 붙인다', () => {
    render(<NumberInput aria-label="금액" grouping suffix="원" defaultValue={12000} />);
    expect(field().value).toBe('12,000');
    expect(field().getAttribute('aria-valuetext')).toBe('12,000원');
    fireEvent.click(plus());
    expect(screen.getByText('12,001원', { selector: '[aria-live]' })).toBeTruthy();
  });

  it('block은 루트 클래스', () => {
    const { container } = render(<NumberInput aria-label="수" block />);
    expect(container.firstElementChild?.classList.contains('nw-number-input--block')).toBe(true);
  });
});
