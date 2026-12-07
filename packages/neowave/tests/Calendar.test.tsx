import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Calendar } from '../src/react/Calendar';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const cellOf = (container: HTMLElement, iso: string) => container.querySelector(`[data-date="${iso}"]`) as HTMLButtonElement;

describe('Calendar', () => {
  it('그 달을 grid로 그리고 오늘·고른 날을 ARIA로 표시한다', () => {
    const { container } = render(<Calendar defaultMonth={d(2026, 12, 1)} value={d(2026, 12, 5)} />);
    expect(screen.getByRole('grid', { name: '2026년 12월' })).toBeTruthy();
    expect(cellOf(container, '2026-12-05').parentElement!.getAttribute('aria-selected')).toBe('true');
    expect(cellOf(container, '2026-12-05').tabIndex).toBe(0);
    expect(cellOf(container, '2026-12-06').tabIndex).toBe(-1);
  });

  it('single: 누르면 onChange, 막힌 날은 무시', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Calendar defaultMonth={d(2026, 12, 1)} onChange={onChange} isDateDisabled={(date) => date.getDate() === 10} />,
    );
    fireEvent.click(cellOf(container, '2026-12-09'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].getDate()).toBe(9);
    expect(cellOf(container, '2026-12-10').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(cellOf(container, '2026-12-10'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('range: 시작 → 끝, 띠를 칠하고 막힌 날을 넘지 못한다', () => {
    const onRangeChange = vi.fn();
    const { container } = render(
      <Calendar mode="range" defaultMonth={d(2026, 12, 1)} onRangeChange={onRangeChange} isDateDisabled={(date) => date.getDate() === 15} />,
    );
    fireEvent.click(cellOf(container, '2026-12-08'));
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: d(2026, 12, 8), end: null });
    fireEvent.click(cellOf(container, '2026-12-11'));
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: d(2026, 12, 8), end: d(2026, 12, 11) });
    expect(cellOf(container, '2026-12-09').parentElement!.getAttribute('data-range')).toBe('middle');
    expect(cellOf(container, '2026-12-08').parentElement!.getAttribute('data-range')).toBe('start');
    // 새 시작 → 막힌 15일을 넘는 끝은 끝이 아니라 새 시작이 된다
    fireEvent.click(cellOf(container, '2026-12-12'));
    fireEvent.click(cellOf(container, '2026-12-18'));
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: d(2026, 12, 18), end: null });
  });

  it('range + endOnDisabled: 막힌 날을 끝(체크아웃)으로 고를 수 있다', () => {
    const onRangeChange = vi.fn();
    const { container } = render(
      <Calendar mode="range" endOnDisabled defaultMonth={d(2026, 12, 1)} onRangeChange={onRangeChange} isDateDisabled={(date) => date.getDate() === 15} />,
    );
    fireEvent.click(cellOf(container, '2026-12-12'));
    expect(cellOf(container, '2026-12-15').getAttribute('aria-disabled')).toBeNull();
    fireEvent.click(cellOf(container, '2026-12-15'));
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: d(2026, 12, 12), end: d(2026, 12, 15) });
  });

  it('키보드: 화살표로 날을 옮기고 달 밖으로 가면 달이 넘어간다', () => {
    const onMonthChange = vi.fn();
    const { container } = render(<Calendar defaultMonth={d(2026, 12, 1)} value={d(2026, 12, 31)} onMonthChange={onMonthChange} />);
    const last = cellOf(container, '2026-12-31');
    last.focus();
    fireEvent.keyDown(last, { key: 'ArrowRight' });
    expect(onMonthChange).toHaveBeenCalledWith(d(2027, 1, 1));
    expect(screen.getByRole('grid', { name: '2027년 1월' })).toBeTruthy();
    expect(document.activeElement).toBe(cellOf(container, '2027-01-01'));
    fireEvent.keyDown(document.activeElement!, { key: 'PageUp' });
    expect(document.activeElement).toBe(cellOf(container, '2026-12-01'));
  });

  it('보이는 달을 제어하면 그 달을 그린다', () => {
    const { rerender } = render(<Calendar month={d(2026, 12, 1)} />);
    expect(screen.getByRole('grid', { name: '2026년 12월' })).toBeTruthy();
    rerender(<Calendar month={d(2027, 2, 14)} />);
    expect(screen.getByRole('grid', { name: '2027년 2월' })).toBeTruthy();
  });

  it('두 달, renderDay, highlight', () => {
    const { container } = render(
      <Calendar
        months={2}
        defaultMonth={d(2026, 12, 1)}
        renderDay={(date) => (date.getDate() === 3 ? '₩9' : null)}
        highlight={{ start: d(2026, 12, 6), end: d(2026, 12, 12) }}
      />,
    );
    expect(screen.getAllByRole('grid')).toHaveLength(2);
    expect(cellOf(container, '2026-12-03').textContent).toContain('₩9');
    expect(cellOf(container, '2026-12-06').parentElement!.getAttribute('data-highlight')).toBe('start');
    expect(cellOf(container, '2026-12-09').parentElement!.getAttribute('data-highlight')).toBe('middle');
  });

  it('minDate 이전 달 버튼은 꺼진다', () => {
    render(<Calendar defaultMonth={d(2026, 12, 1)} minDate={d(2026, 12, 5)} />);
    expect((screen.getByRole('button', { name: '이전 달' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('multiple: 누를 때마다 켜고 끄고(날짜순), maxSelections가 차면 더 켜지 않는다', () => {
    const onValuesChange = vi.fn();
    const { container } = render(
      <Calendar mode="multiple" defaultMonth={d(2026, 12, 1)} maxSelections={2} onValuesChange={onValuesChange} />,
    );
    expect(screen.getByRole('grid').getAttribute('aria-multiselectable')).toBe('true');
    fireEvent.click(cellOf(container, '2026-12-10'));
    fireEvent.click(cellOf(container, '2026-12-03'));
    expect(onValuesChange).toHaveBeenLastCalledWith([d(2026, 12, 3), d(2026, 12, 10)]);
    expect(cellOf(container, '2026-12-03').parentElement!.getAttribute('aria-selected')).toBe('true');
    fireEvent.click(cellOf(container, '2026-12-20'));
    expect(onValuesChange).toHaveBeenCalledTimes(2);
    fireEvent.click(cellOf(container, '2026-12-10'));
    expect(onValuesChange).toHaveBeenLastCalledWith([d(2026, 12, 3)]);
    expect(cellOf(container, '2026-12-10').parentElement!.getAttribute('aria-selected')).toBe('false');
  });

  it('weekStartsOn=1: 요일 줄이 월요일부터, Home/End는 월–일', () => {
    const { container } = render(<Calendar weekStartsOn={1} defaultMonth={d(2026, 12, 1)} value={d(2026, 12, 10)} />);
    const headers = screen.getAllByRole('columnheader');
    expect(headers[0].getAttribute('aria-label')).toBe('월요일');
    expect(headers[6].getAttribute('aria-label')).toBe('일요일');
    // 2026-12-01은 화요일 — 월요일 칸 하나만 비어 있다
    const firstRow = container.querySelectorAll('.nw-calendar__row')[1];
    expect(firstRow.children[0].querySelector('button')).toBeNull();
    expect(firstRow.children[1].querySelector('button')?.getAttribute('data-date')).toBe('2026-12-01');
    const day = cellOf(container, '2026-12-10'); // 목요일
    day.focus();
    fireEvent.keyDown(day, { key: 'Home' });
    expect(document.activeElement).toBe(cellOf(container, '2026-12-07'));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(cellOf(container, '2026-12-13'));
  });
});
