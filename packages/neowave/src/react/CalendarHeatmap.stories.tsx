import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarHeatmap, dateKey, type CalendarHeatmapDay } from './CalendarHeatmap';

/** 되풀이해도 같은 가짜 활동 — 평일에 많고 주말에 적다 */
function demoYear(year: number, seed = 7): CalendarHeatmapDay[] {
  let state = seed;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const days: CalendarHeatmapDay[] = [];
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const r = random();
    const value = r < (weekend ? 0.65 : 0.2) ? 0 : Math.round(random() * (weekend ? 3 : 9)) + 1;
    days.push({ date: dateKey(d), value });
  }
  return days;
}

const YEAR = demoYear(2026);

const meta: Meta<typeof CalendarHeatmap> = {
  title: 'Data Display/CalendarHeatmap',
  component: CalendarHeatmap,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '하루 단위 값을 주(열) × 요일(행) 칸으로 칠한 달력형 히트맵(잔디). 기본은 초록, 값이 많을수록 진해진다. layout="month"는 한 달을 보통 달력처럼(칸 안에 날짜) — 습관 · 출석 달력. 칸에 올리거나 키보드로 옮기면 날짜와 값이 말풍선으로 나온다. ←→ 한 주 · ↑↓ 하루(month는 ←→ 하루 · ↑↓ 한 주) · PageUp/PageDown 한 달 · Home/End 처음·끝, onSelect를 주면 Enter·Space로 고른다.',
      cssClass: 'nw-calendar-heatmap',
      props: [
        { name: 'data', type: 'readonly { date: string; value: number }[]', description: '날짜(YYYY-MM-DD)별 값' },
        { name: 'start / end', type: 'string | Date', description: '기간. 기본은 오늘까지 52주(month는 이번 달)' },
        { name: 'layout', type: "'year' | 'month'", defaultValue: 'year', description: 'month = 요일 열 × 주 행 달력, 칸 안에 날짜 숫자' },
        { name: 'shape', type: "'square' | 'circle'", defaultValue: 'square', description: '칸 모양' },
        { name: 'weekStart', type: '0 | 1', defaultValue: '0', description: '0 일요일, 1 월요일' },
        { name: 'thresholds', type: '[n, n, n, n]', description: '1~4단계 하한. 없으면 최댓값을 4등분' },
        { name: 'color', type: "'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'error'", defaultValue: 'success', description: '단계 색. 기본은 초록 잔디, neutral은 회색' },
        { name: 'size', type: "'sm' | 'md' | 'lg'", defaultValue: 'md', description: 'year 10 · 12 · 16px, month 24 · 32 · 40px' },
        { name: 'formatValue / formatDate', type: 'function', description: '말풍선·스크린리더 글자' },
        { name: 'selected / onSelect', type: 'string', description: '고른 날. onSelect가 있으면 칸이 고를 수 있는 칸이 된다' },
        { name: 'legend / legendLabels / footer', type: 'boolean · [string, string] · ReactNode', description: '아래 줄: 합계 문장과 단계 범례' },
      ],
    },
  },
  tags: ['autodocs'],
  args: { data: YEAR, start: '2026-01-01', end: '2026-12-31' },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 한 해 — 칸에 올리면 날짜와 건수가 나온다. 좁으면 가로로 스크롤한다. */
export const Default: Story = {
  render: (args) => {
    const total = args.data.reduce((sum, day) => sum + day.value, 0);
    return <CalendarHeatmap {...args} footer={`2026년 활동 ${total.toLocaleString('ko-KR')}건`} />;
  },
};

/** 고르기 — 누르거나 Enter로 그날을 고른다. */
export const Selectable: Story = {
  render: function SelectableStory(args) {
    const [day, setDay] = useState<{ date: string; value: number } | null>(null);
    return (
      <div className="ex-stack">
        <CalendarHeatmap {...args} selected={day?.date} onSelect={(date, value) => setDay({ date, value })} />
        <p className="ex-caption">{day ? `${day.date} · ${day.value}건` : '날짜를 골라 보세요.'}</p>
      </div>
    );
  },
};

/** 작은 칸 · 월요일 시작 · 최근 16주 · 분 단위 값. 단계 경계를 직접 준다. */
export const Compact: Story = {
  render: (args) => (
    <div style={{ maxWidth: 320 }}>
      <CalendarHeatmap
        {...args}
        size="sm"
        weekStart={1}
        start="2026-09-08"
        end="2026-12-28"
        thresholds={[1, 15, 30, 60]}
        data={args.data.map((day) => ({ ...day, value: day.value * 9 }))}
        formatValue={(value) => (value ? `${value}분 학습` : '학습 안 함')}
        legendLabels={['0분', '60분+']}
      />
    </div>
  ),
};

/** 한 달 — 습관 · 출석 달력. 요일 열 × 주 행, 칸 안에 날짜. ←→ 하루 · ↑↓ 한 주로 옮기고 Enter로 고른다 */
export const Month: Story = {
  render: function MonthStory(args) {
    const [day, setDay] = useState<string | undefined>('2026-12-07');
    const december = args.data.filter((d) => d.date.startsWith('2026-12')).map((d) => ({ ...d, value: Math.min(d.value, 4) }));
    const done = december.filter((d) => d.value > 0).length;
    return (
      <div className="ex-stack" style={{ maxWidth: 320 }}>
        <CalendarHeatmap
          {...args}
          layout="month"
          start="2026-12-01"
          end="2026-12-31"
          data={december}
          thresholds={[1, 2, 3, 4]}
          label="12월 운동 기록"
          formatValue={(value) => (value ? `${value}세트` : '쉰 날')}
          legendLabels={['쉼', '4세트']}
          footer={`12월 ${done}일 운동`}
          selected={day}
          onSelect={(date) => setDay(date)}
        />
        <p className="ex-caption">{day ? `${day} 기록 보기` : '날짜를 골라 보세요.'}</p>
      </div>
    );
  },
};

/** 둥근 칸 · 큰 칸 — 최근 12주를 카드 안에 크게. 색은 primary(브랜드) */
export const Circles: Story = {
  render: (args) => (
    <div style={{ maxWidth: 360 }}>
      <CalendarHeatmap {...args} shape="circle" size="lg" color="primary" weekStart={1} start="2026-10-06" end="2026-12-28" label="최근 12주 출석" />
    </div>
  ),
};
