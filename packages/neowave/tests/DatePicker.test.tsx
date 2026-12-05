import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePicker } from '../src/react/DatePicker';

function input() {
  return screen.getByRole<HTMLInputElement>('textbox');
}

function openCalendar() {
  fireEvent.click(input());
}

function day(n: number) {
  return screen.getByRole<HTMLButtonElement>('button', { name: String(n) });
}

function isLocalMidnight(date: Date) {
  return (
    date.getHours() === 0 &&
    date.getMinutes() === 0 &&
    date.getSeconds() === 0 &&
    date.getMilliseconds() === 0
  );
}

describe('DatePicker — 넘치는 날짜 (audit #2)', () => {
  it.each(['2025-02-30', '2024-13-01', '2025-04-31', '2025-00-10', '2023-02-29'])(
    '%s 는 다른 날짜로 넘기지 않고 무효로 본다',
    (text) => {
      const onChange = vi.fn();
      render(<DatePicker onChange={onChange} />);

      fireEvent.change(input(), { target: { value: text } });

      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it('다른 형식에서도 넘치는 날짜를 막는다', () => {
    const onChange = vi.fn();
    render(<DatePicker format="dd/MM/yyyy" onChange={onChange} />);

    fireEvent.change(input(), { target: { value: '31/06/2025' } });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(input(), { target: { value: '30/06/2025' } });
    expect(onChange).toHaveBeenLastCalledWith(new Date(2025, 5, 30));
  });

  it('윤년의 2월 29일은 받는다', () => {
    const onChange = vi.fn();
    render(<DatePicker onChange={onChange} />);

    fireEvent.change(input(), { target: { value: '2024-02-29' } });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(new Date(2024, 1, 29));
  });
});

describe('DatePicker — 지우기와 제어형 표시 (audit #3)', () => {
  it('입력을 비우면 onChange(null)을 부른다', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker onChange={onChange} />);

    fireEvent.change(input(), { target: { value: '2025-03-05' } });
    expect(onChange).toHaveBeenLastCalledWith(new Date(2025, 2, 5));

    await user.clear(input());
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('제어형에서 입력을 비우면 부모 상태도 null이 된다', async () => {
    const user = userEvent.setup();
    const seen: Array<Date | null> = [];

    function Form() {
      const [date, setDate] = useState<Date | null>(new Date(2025, 2, 5));
      seen.push(date);
      return <DatePicker value={date} onChange={setDate} />;
    }

    render(<Form />);
    expect(input().value).toBe('2025-03-05');

    await user.clear(input());
    expect(seen[seen.length - 1]).toBeNull();
    expect(input().value).toBe('');
  });

  it('제어형에서 부모가 값을 받지 않으면 화면은 value를 따른다', () => {
    const onChange = vi.fn(); // 부모가 value를 바꾸지 않는다
    render(<DatePicker value={new Date(2025, 2, 10)} onChange={onChange} />);

    openCalendar();
    fireEvent.click(day(15));

    expect(onChange).toHaveBeenCalledWith(new Date(2025, 2, 15));
    expect(input().value).toBe('2025-03-10');

    openCalendar();
    expect(day(10).getAttribute('aria-selected')).toBe('true');
    expect(day(15).getAttribute('aria-selected')).toBe('false');
  });

  it('제어형에서 부모가 값을 받으면 고른 날짜가 보인다', () => {
    function Form() {
      const [date, setDate] = useState<Date | null>(new Date(2025, 2, 10));
      return <DatePicker value={date} onChange={setDate} />;
    }

    render(<Form />);
    openCalendar();
    fireEvent.click(day(15));

    expect(input().value).toBe('2025-03-15');
  });
});

describe('DatePicker — 날짜만 비교하고 내보내기 (audit #8)', () => {
  // 2025-06-15 14:30:45.123 (지역 시각)
  const NOW = new Date(2025, 5, 15, 14, 30, 45, 123);

  it('minDate={new Date()}여도 오늘 칸은 고를 수 있다', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    render(<DatePicker minDate={new Date()} />);
    openCalendar();

    expect(day(15).disabled).toBe(false);
    expect(day(14).disabled).toBe(true);
  });

  it('maxDate={new Date()}면 시간이 흐른 뒤에도 "오늘" 버튼이 동작한다', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    const onChange = vi.fn();
    render(<DatePicker maxDate={new Date()} onChange={onChange} />);
    openCalendar();
    expect(day(15).disabled).toBe(false);
    expect(day(16).disabled).toBe(true);

    vi.setSystemTime(new Date(NOW.getTime() + 60_000)); // 1분 뒤
    fireEvent.click(screen.getByRole('button', { name: '오늘' }));

    expect(onChange).toHaveBeenCalledWith(new Date(2025, 5, 15));
  });

  it('"오늘" 버튼은 시각 없는 날짜(지역 자정)를 보낸다', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    const onChange = vi.fn();
    render(<DatePicker minDate={new Date()} onChange={onChange} />);
    openCalendar();
    fireEvent.click(screen.getByRole('button', { name: '오늘' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    const emitted = onChange.mock.calls[0][0] as Date;
    expect(emitted).toEqual(new Date(2025, 5, 15));
    expect(isLocalMidnight(emitted)).toBe(true);
  });

  it('달력에서 고른 날짜와 입력한 날짜도 지역 자정이다', () => {
    const onChange = vi.fn();
    render(<DatePicker onChange={onChange} />);

    fireEvent.change(input(), { target: { value: '2025-03-05' } });
    openCalendar();
    fireEvent.click(day(20));

    expect(onChange.mock.calls.map(([d]) => isLocalMidnight(d as Date))).toEqual([true, true]);
  });
});

describe('DatePicker — 라벨과 설명은 안쪽 입력칸에', () => {
  it('id·aria-label·aria-describedby가 입력칸에 붙고, 오류 문장도 설명으로 이어진다', () => {
    render(
      <>
        <label htmlFor="due">마감일</label>
        <DatePicker id="due" aria-describedby="due-hint" error errorMessage="날짜를 골라 주세요" />
        <p id="due-hint">발행일 뒤여야 해요</p>
      </>,
    );
    const field = screen.getByLabelText('마감일');
    expect(field).toBe(input());
    const ids = field.getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(ids[0]).toBe('due-hint');
    expect(document.getElementById(ids[1])?.textContent).toBe('날짜를 골라 주세요');
  });

  it('보이는 라벨이 없으면 aria-label이 이름이 된다', () => {
    render(<DatePicker aria-label="발행일" />);
    expect(screen.getByRole('textbox', { name: '발행일' })).toBe(input());
  });
});
