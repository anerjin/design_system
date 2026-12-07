import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CalendarHeatmap } from '../src/react/CalendarHeatmap';

const DATA = [
  { date: '2026-03-02', value: 2 },
  { date: '2026-03-04', value: 8 },
  { date: '2026-03-10', value: 4 },
];

const cell = (name: RegExp) => screen.getByRole('gridcell', { name });

describe('CalendarHeatmap', () => {
  it('기간의 날마다 칸을 만들고 값을 4단계로 나눈다', () => {
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-03-31" />);
    expect(screen.getByRole('grid', { name: '활동 기록' })).toBeTruthy();
    expect(document.querySelectorAll('[data-date]')).toHaveLength(31);
    expect(cell(/2026년 3월 4일 수요일, 8건/).getAttribute('data-level')).toBe('4');
    expect(cell(/3월 10일 화요일, 4건/).getAttribute('data-level')).toBe('2');
    expect(cell(/3월 2일 월요일, 2건/).getAttribute('data-level')).toBe('1');
    expect(cell(/3월 3일 화요일, 기록 없음/).getAttribute('data-level')).toBe('0');
  });

  it('thresholds를 주면 그 경계로 나눈다', () => {
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-03-31" thresholds={[1, 3, 5, 10]} />);
    expect(cell(/3월 4일/).getAttribute('data-level')).toBe('3');
    expect(cell(/3월 2일/).getAttribute('data-level')).toBe('1');
  });

  it('한 탭 정지 — 처음에는 끝날, 화살표·PageDown·Home/End로 옮긴다', () => {
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-04-30" />);
    const focusable = document.querySelectorAll('[role="gridcell"][tabindex="0"]');
    expect(focusable).toHaveLength(1);
    expect(focusable[0].getAttribute('data-date')).toBe('2026-04-30');

    const start = cell(/3월 4일/);
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-11');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-10');
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-04-10');
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-04-30'); // 끝날에서 멈춘다
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-01');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-01');
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1);
  });

  it('onSelect — 누름과 Enter로 고르고 aria-selected를 단다', () => {
    const onSelect = vi.fn();
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-03-31" selected="2026-03-10" onSelect={onSelect} />);
    expect(cell(/3월 10일/).getAttribute('aria-selected')).toBe('true');
    expect(cell(/3월 10일/).getAttribute('tabindex')).toBe('0');
    fireEvent.click(cell(/3월 4일/));
    expect(onSelect).toHaveBeenLastCalledWith('2026-03-04', 8);
    fireEvent.keyDown(cell(/3월 2일/), { key: 'Enter' });
    expect(onSelect).toHaveBeenLastCalledWith('2026-03-02', 2);
  });

  it('onSelect가 없으면 읽기 전용 격자', () => {
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-03-31" />);
    expect(screen.getByRole('grid').getAttribute('aria-readonly')).toBe('true');
    expect(cell(/3월 4일/).hasAttribute('aria-selected')).toBe(false);
  });

  it('올린 칸의 말풍선에 값과 날짜', () => {
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-03-31" formatValue={(v) => `${v}회`} />);
    fireEvent.pointerEnter(cell(/3월 4일/));
    expect(document.querySelector('.nw-calendar-heatmap__tip')?.textContent).toBe('8회 2026년 3월 4일 수요일');
  });

  it('월요일 시작이면 첫 줄이 월요일', () => {
    render(<CalendarHeatmap data={DATA} start="2026-03-01" end="2026-03-31" weekStart={1} />);
    expect(screen.getAllByRole('rowheader')[0].textContent).toBe('월');
  });

  it('month — 요일 열 × 주 행, 칸 안 날짜 숫자, ←→ 하루 · ↑↓ 한 주', () => {
    const { container } = render(<CalendarHeatmap layout="month" shape="circle" size="lg" data={DATA} start="2026-03-01" end="2026-03-31" />);
    const root = container.querySelector('.nw-calendar-heatmap')!;
    expect(root.className).toContain('nw-calendar-heatmap--month');
    expect(root.className).toContain('nw-calendar-heatmap--circle');
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['일', '월', '화', '수', '목', '금', '토']);
    expect(screen.queryAllByRole('rowheader')).toHaveLength(0);
    // 2026-03-01은 일요일 — 첫 주 첫 칸
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0].querySelector('[data-date]')?.getAttribute('data-date')).toBe('2026-03-01');
    expect(cell(/3월 4일/).textContent).toBe('4');

    const start = cell(/3월 4일/);
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-05');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-03-12');
  });

  it('month — start를 주지 않으면 끝날이 든 달의 1일부터', () => {
    render(<CalendarHeatmap layout="month" data={DATA} end="2026-02-10" />);
    const days = Array.from(document.querySelectorAll('[data-date]')).map((el) => el.getAttribute('data-date'));
    expect(days[0]).toBe('2026-02-01');
    expect(days).toHaveLength(10);
  });
});
