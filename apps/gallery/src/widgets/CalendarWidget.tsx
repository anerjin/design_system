import './wg-calendar.css';
import { useState, type CSSProperties } from 'react';
import { Button, Calendar } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { josa } from '../shared/josa';
import { dayText, startOfDay } from '../shared/time';
import { WidgetHead, useWidgetNow } from './widget-parts';

export interface CalendarWidgetProps {
  /** 주의 첫날 — 0 일요일 · 1 월요일 */
  weekStartsOn?: 0 | 1;
}

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** 그 달이 차지하는 주 수(4~6) — 칸 높이를 타일에 맞추는 데 쓴다 */
function weeksIn(month: Date, weekStartsOn: 0 | 1) {
  const lead = (month.getDay() - weekStartsOn + 7) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return Math.ceil((lead + days) / 7);
}

/**
 * 달력 — core Calendar(sm) 한 달. 오늘이 처음부터 골라져 있어 꽉 찬 원으로 보이고, 다른 날을 고르면 오늘은 고리로 남는다.
 * 화살표로 달을 넘기고 '오늘'로 돌아온다. 칸 높이는 그 달의 주 수와 타일 높이로 정한다(6주 달도 타일 안에).
 */
export function CalendarWidget({ weekStartsOn = 0 }: CalendarWidgetProps) {
  const now = useWidgetNow(60_000);
  const today = startOfDay(now);
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => monthStart(today));
  const [announcement, announce] = useAnnouncer();

  const goToday = () => {
    setSelected(today);
    setMonth(monthStart(today));
    announce(`오늘, ${josa(dayText(today), '으로/로')} 돌아왔습니다.`);
  };

  return (
    <div className="wg-calendar">
      <WidgetHead
        label={
          <span key={selected.getTime()} className="wg-calendar-picked">
            {sameDay(selected, today) ? `오늘 · ${dayText(selected)}` : dayText(selected)}
          </span>
        }
        icon="calendar"
        action={
          <Button size="xs" variant="surface" onClick={goToday}>
            오늘
          </Button>
        }
      />
      <Calendar
        className="wg-calendar-month"
        size="sm"
        weekStartsOn={weekStartsOn}
        value={selected}
        onChange={setSelected}
        month={month}
        onMonthChange={setMonth}
        style={{ '--wg-calendar-weeks': weeksIn(month, weekStartsOn) } as CSSProperties}
      />
      <LiveRegion message={announcement} />
    </div>
  );
}
