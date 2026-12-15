import './wg-digital-clock.css';
import { useState } from 'react';
import { DotMatrix, SlidingNumber } from '@neowave/core';
import { clock, dayText } from '../shared/time';
import { useWidgetNow } from './widget-parts';

export interface DigitalClockWidgetProps {
  /** 처음 12시간제로 보일지 */
  initialHour12?: boolean;
  /** 초 띠의 점 수 — 60을 나누는 수(30이면 2초에 한 점) */
  dots?: 10 | 12 | 15 | 20 | 30 | 60;
}

const TWO_DIGITS: Intl.NumberFormatOptions = { minimumIntegerDigits: 2 };

/**
 * 디지털 시계 — 굴러가는 시 · 분 숫자(SlidingNumber), 매초 깜박이는 콜론, 아래 점 띠(DotMatrix)가 이번 분의 초를 센다.
 * 타일을 누르면 12 ↔ 24시간제(12시간제면 오전 · 오후를 붙인다).
 */
export function DigitalClockWidget({ initialHour12 = false, dots = 30 }: DigitalClockWidgetProps) {
  const [hour12, setHour12] = useState(initialHour12);
  const now = useWidgetNow(1000);
  const date = new Date(now);
  const hours = date.getHours();
  const seconds = date.getSeconds();
  const shown = hour12 ? hours % 12 || 12 : hours;
  const perDot = 60 / dots;
  const lit = Math.floor(seconds / perDot);
  const values = Array.from({ length: dots }, (_, index) => (index < lit ? 1 : 0));
  return (
    <div className="wg-digital-clock">
      <span className="nw-sr-only">지금 {clock(now, { hour12 })}</span>
      <button
        type="button"
        className="widget-press wg-digital-clock-press"
        aria-pressed={hour12}
        aria-label="12시간제"
        onClick={() => setHour12(!hour12)}
      >
        <span className="widget-figure widget-figure--lg wg-digital-clock-time">
          {hour12 && (
            <span key="meridiem" className="wg-digital-clock-meridiem">
              {hours < 12 ? '오전' : '오후'}
            </span>
          )}
          <SlidingNumber value={shown} format={hour12 ? undefined : TWO_DIGITS} />
          <span className="wg-digital-clock-colon">:</span>
          <SlidingNumber value={date.getMinutes()} format={TWO_DIGITS} />
        </span>
        <DotMatrix className="wg-digital-clock-seconds" cols={dots} size="fluid" values={values} marks={[lit]} aria-hidden="true" />
        <span className="widget-label wg-digital-clock-date">
          {dayText(now)} · {hour12 ? '12시간' : '24시간'}
        </span>
      </button>
    </div>
  );
}
