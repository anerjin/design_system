import './wg-screen-time.css';
import { useState } from 'react';
import { Sparkline } from '@neowave/core';
import { durationText } from '../shared/time';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetNow } from './widget-parts';

export interface ScreenTimeWeek {
  /** 머리줄 오른쪽 이름(이번 주 · 지난주 …) */
  label: string;
  /** 7일의 사용 시간(분), 오래된 날 → 마지막 날 */
  minutes: readonly number[];
}

export interface ScreenTimeWidgetProps {
  /** 누를 때마다 차례로 보여 줄 주. 첫 주의 마지막 날이 오늘이다 */
  weeks?: readonly ScreenTimeWeek[];
}

const WEEKS: ScreenTimeWeek[] = [
  { label: '이번 주', minutes: [208, 236, 190, 274, 318, 226, 252] },
  { label: '지난주', minutes: [264, 198, 242, 296, 342, 380, 214] },
  { label: '2주 전', minutes: [182, 224, 268, 205, 251, 306, 330] },
];

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const DAY = 86_400_000;

/** 한 주의 큰 숫자(분) — 이번 주는 오늘, 지난 주는 일 평균 */
function figureOf(week: ScreenTimeWeek, current: boolean) {
  const total = week.minutes.reduce((sum, value) => sum + value, 0);
  const average = week.minutes.length ? total / week.minutes.length : 0;
  const today = week.minutes[week.minutes.length - 1] ?? 0;
  return { total, average, shown: Math.round(current ? today : average) };
}

/**
 * 스크린 타임 — 최근 7일 요일별 사용 시간 막대(오늘 강조)와 오늘 사용 시간.
 * 타일을 누르면 지난주 · 2주 전으로 넘어가며 막대가 새 높이로 자라고, 지난 주는 일 평균을 보여 준다.
 * 세 주가 같은 눈금(가장 긴 날)을 써서 주끼리 막대 높이를 견줄 수 있다. 요일은 오늘로 끝나게 돈다.
 */
export function ScreenTimeWidget({ weeks = WEEKS }: ScreenTimeWidgetProps) {
  const [index, setIndex] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const now = useWidgetNow(60_000);
  const at = index % weeks.length;
  const week = weeks[at];
  const current = at === 0;
  const days = week.minutes.length;
  const { total, average, shown } = figureOf(week, current);
  const peak = Math.max(1, ...weeks.flatMap((item) => item.minutes));
  const labels = week.minutes.map((_, day) => WEEKDAY[new Date(now - (days - 1 - day) * DAY).getDay()]);
  const summary = (item: ScreenTimeWeek, isCurrent: boolean) => {
    const figure = figureOf(item, isCurrent);
    return `${item.label}, ${isCurrent ? '오늘' : '일 평균'} ${durationText(figure.shown * 60)}`;
  };

  const next = () => {
    const to = (at + 1) % weeks.length;
    setIndex(to);
    announce(summary(weeks[to], to === 0));
  };

  return (
    <div className="wg-screen-time">
      <span className="nw-sr-only">
        {summary(week, current)}, 합계 {durationText(total * 60)}
      </span>
      <button type="button" className="widget-press wg-screen-time-press" aria-label="다른 주 보기" onClick={next}>
        <WidgetHead
          label="스크린 타임"
          icon="smartphone"
          action={
            <span key={week.label} className="widget-muted wg-screen-time-week">
              {week.label}
            </span>
          }
        />
        {/* key: 주가 바뀌면 숫자가 새로 떠오른다 */}
        <span key={week.label} className="wg-screen-time-figure">
          {shown >= 60 && (
            <>
              <span className="widget-figure">{Math.floor(shown / 60)}</span>
              <span className="widget-unit wg-screen-time-hours">시간</span>
            </>
          )}
          <span className="widget-figure">{shown % 60}</span>
          <span className="widget-unit">분</span>
        </span>
        <span className="widget-muted wg-screen-time-note">
          {current ? `오늘 · 일 평균 ${durationText(average * 60)}` : `일 평균 · 합계 ${durationText(total * 60)}`}
        </span>
        <Sparkline
          className="wg-screen-time-chart"
          variant="bar"
          values={week.minutes}
          min={0}
          max={peak}
          highlight={current ? days - 1 : undefined}
          labels={labels}
          height="calc(100% - 1.125rem)"
          label={`${week.label} 요일별 사용 시간`}
        />
      </button>
      <LiveRegion message={announcement} />
    </div>
  );
}
