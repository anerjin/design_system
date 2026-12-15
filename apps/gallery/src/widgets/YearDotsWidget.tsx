import './wg-year-dots.css';
import { CountdownTimer, DotMatrix } from '@neowave/core';
import { WidgetHead, useWidgetNow } from './widget-parts';

const WEEKS = 52;
const DAY = 86_400_000;

/**
 * 올해의 점 — 52주를 13 × 4 점으로(지난 주는 켜고 이번 주는 primary), 아래에 새해까지 남은 시간.
 * 해가 바뀌면 다음 해로 넘어간다(지금 시각을 매초 다시 읽는다).
 */
export function YearDotsWidget() {
  const now = useWidgetNow(1000);
  const year = new Date(now).getFullYear();
  const start = new Date(year, 0, 1).getTime();
  const next = new Date(year + 1, 0, 1);
  const passed = (now - start) / (next.getTime() - start);
  const week = Math.min(Math.floor((now - start) / DAY / 7), WEEKS - 1);
  const values = Array.from({ length: WEEKS }, (_, index) => (index < week ? 1 : 0));
  return (
    <div className="wg-year-dots">
      <WidgetHead
        label={<span className="widget-figure widget-figure--sm wg-year-dots-year">{year}</span>}
        action={<span className="widget-label">{(passed * 100).toFixed(1)}% 지남</span>}
      />
      <DotMatrix
        cols={13}
        size="fluid"
        values={values}
        marks={[week]}
        label={`${year}년 52주 중 ${week + 1}번째 주`}
      />
      <CountdownTimer target={next} className="wg-year-dots-countdown" aria-label={`${year + 1}년까지 남은 시간`} />
    </div>
  );
}
