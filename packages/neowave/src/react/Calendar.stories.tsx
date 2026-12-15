import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Calendar, type CalendarRange } from './Calendar';

const today = new Date();
const at = (days: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
/** 예약이 찬 날(데모) */
const BOOKED = [4, 5, 6, 13, 21, 22].map(at);
const isBooked = (date: Date) => BOOKED.some((d) => sameDay(d, date));
/** 날마다 다른 1박 가격(주말이 비싸다) */
const nightly = (date: Date) => (date.getDay() === 5 || date.getDay() === 6 ? 168 : 129) + (date.getDate() % 3) * 6;

const meta: Meta<typeof Calendar> = {
  title: 'Data Input/Calendar',
  component: Calendar,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '펼쳐 둔 달력으로 하루 · 기간 · 여러 날을 고른다. 주는 일요일 또는 월요일부터. 두 달 나란히, 고를 수 없는 날, 숫자 아래 작은 줄(가격·일정 점), 칠해 두는 기간. 키보드: ←→↑↓ 날·주, Home/End 주의 처음·끝, PageUp/PageDown 달(Shift는 해).',
      cssClass: 'nw-calendar',
      props: [
        { name: 'mode', type: "'single' | 'range' | 'multiple'", defaultValue: 'single', description: 'multiple은 누를 때마다 그 날을 켜고 끈다' },
        { name: 'value / onChange', type: 'Date | null / (date: Date) => void', description: 'single' },
        { name: 'range / onRangeChange', type: 'CalendarRange / (range) => void', description: 'range — 시작만 고른 동안 end는 null' },
        { name: 'values / onValuesChange', type: 'Date[] / (dates: Date[]) => void', description: 'multiple — 날짜순 목록' },
        { name: 'maxSelections', type: 'number', description: 'multiple — 다 차면 고른 날만 끌 수 있다' },
        { name: 'weekStartsOn', type: '0 | 1', defaultValue: '0', description: '주의 첫날 — 일요일 · 월요일(요일 줄 · Home/End)' },
        { name: 'month / onMonthChange', type: 'Date / (month: Date) => void', description: '보이는 달 제어' },
        { name: 'months', type: '1 | 2', defaultValue: '1' },
        { name: 'minDate / maxDate', type: 'Date' },
        { name: 'isDateDisabled', type: '(date: Date) => boolean', description: '기간이 그 날을 넘지 못한다' },
        { name: 'minRange', type: 'number', defaultValue: '1', description: '시작–끝 최소 간격(박 수)' },
        { name: 'endOnDisabled', type: 'boolean', defaultValue: 'false', description: '끝 날은 막힌 날이어도 된다(체크아웃)' },
        { name: 'renderDay', type: '(date: Date) => ReactNode', description: '숫자 아래 작은 줄' },
        { name: 'highlight', type: 'CalendarRange', description: '칠해 두기만 하는 기간' },
        { name: 'rangeLabels', type: '{ start; end }', defaultValue: "{ start: '시작일', end: '종료일' }" },
        { name: 'size', type: "'sm' | 'md'", defaultValue: 'md', description: '날 칸 크기만 바꾸려면 조상에 CSS --nw-calendar-cell' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 하루 고르기 — 지난날은 고를 수 없다 */
export const Default: Story = {
  render: () => {
    const [date, setDate] = useState<Date | null>(at(2));
    return (
      <div className="ex-stack" style={{ maxWidth: 340 }}>
        <Calendar value={date} onChange={setDate} minDate={today} />
        <p className="ex-caption">고른 날: {date ? date.toLocaleDateString('ko-KR') : '없음'}</p>
      </div>
    );
  },
};

/** 기간 고르기 — 두 달, 예약된 날(줄)은 넘을 수 없고 체크아웃은 예약된 날이어도 된다, 날마다 가격 */
export const Range: Story = {
  render: () => {
    const [range, setRange] = useState<CalendarRange>({ start: at(8), end: at(11) });
    const nights = range.start && range.end ? Math.round((range.end.getTime() - range.start.getTime()) / 86400000) : 0;
    return (
      <div className="ex-stack" style={{ maxWidth: 720 }}>
        <Calendar
          mode="range"
          months={2}
          range={range}
          onRangeChange={setRange}
          minDate={today}
          isDateDisabled={isBooked}
          endOnDisabled
          rangeLabels={{ start: '체크인', end: '체크아웃' }}
          renderDay={(date) => (isBooked(date) || date < at(0) ? null : `${nightly(date)}`)}
        />
        <p className="ex-caption">
          {range.start ? range.start.toLocaleDateString('ko-KR') : '체크인'} → {range.end ? range.end.toLocaleDateString('ko-KR') : '체크아웃을 고르세요'}
          {nights > 0 && ` · ${nights}박`} (숫자 아래는 1박 가격, 천 원)
        </p>
      </div>
    );
  },
};

/** 작은 달력 — 일정 있는 날 점, 지금 주 칠하기, 보이는 달 제어(바깥 버튼으로 넘겨도 따라온다) */
export const Mini: Story = {
  render: () => {
    const [date, setDate] = useState<Date>(today);
    const [month, setMonth] = useState<Date>(today);
    const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    const hasEvent = (d: Date) => d.getDate() % 4 === 1;
    return (
      <div className="ex-stack" style={{ maxWidth: 260 }}>
        <Calendar
          size="sm"
          value={date}
          onChange={setDate}
          month={month}
          onMonthChange={setMonth}
          highlight={{ start: weekStart, end: weekEnd }}
          renderDay={(d) => (hasEvent(d) ? <span aria-label="일정 있음">•</span> : null)}
        />
        <div className="ex-row">
          <Button size="sm" variant="outline" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
            바깥에서 다음 달
          </Button>
        </div>
      </div>
    );
  },
};

/** `mode="multiple"` — 근무 신청처럼 여러 날을 하나씩 켜고 끈다. 다섯 날까지(`maxSelections`), 주말은 고를 수 없다 */
export const Multiple: Story = {
  render: () => {
    const [dates, setDates] = useState<Date[]>([at(3), at(4)]);
    const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;
    return (
      <div className="ex-stack" style={{ maxWidth: 340 }}>
        <Calendar mode="multiple" values={dates} onValuesChange={setDates} maxSelections={5} minDate={today} isDateDisabled={weekend} />
        <p className="ex-caption" aria-live="polite">
          {dates.length} / 5일 고름{dates.length === 5 ? ' — 더 고르려면 고른 날을 하나 끄세요' : ''}
        </p>
        <div className="ex-row">
          <Button size="xs" variant="ghost" disabled={!dates.length} onClick={() => setDates([])}>
            모두 지우기
          </Button>
        </div>
      </div>
    );
  },
};

/** `weekStartsOn={1}` — 월요일부터. 업무 · 운동 기록처럼 주가 월요일에 시작하는 곳(Home/End도 월–일) */
export const MondayStart: Story = {
  render: () => {
    const [date, setDate] = useState<Date | null>(today);
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    return (
      <div className="ex-stack" style={{ maxWidth: 340 }}>
        <Calendar weekStartsOn={1} value={date} onChange={setDate} highlight={{ start: monday, end: sunday }} />
        <p className="ex-caption">이번 주(월–일)를 칠해 두었습니다.</p>
      </div>
    );
  },
};
