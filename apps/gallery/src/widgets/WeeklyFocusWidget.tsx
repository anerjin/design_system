import './wg-weekly-focus.css';
import { useRef, useState } from 'react';
import { Button, DotMatrix, Icon } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetNow } from './widget-parts';

export interface WeeklyFocusWidgetProps {
  /** 시간대(행) × 요일(열, 월요일부터)마다 몰입한 시간 0 ~ 3 */
  initialHours?: number[][];
}

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const BANDS = ['오전', '점심', '오후', '저녁', '밤'];
/** 한 칸(시간대 하나)에 칠할 수 있는 최대 시간 — 점 밝기 0 · ⅓ · ⅔ · 1 */
const MAX_HOURS = 3;

const DEMO: number[][] = [
  [2, 3, 1, 3, 2, 0, 0],
  [0, 1, 0, 1, 0, 0, 1],
  [3, 2, 3, 2, 1, 1, 0],
  [1, 0, 2, 1, 0, 2, 1],
  [0, 1, 0, 0, 0, 1, 2],
];

/**
 * 주간 집중 — 요일 × 시간대 몰입 시간을 점 밝기로 칠한 판(DotMatrix editable). 칸을 누르거나 끌면 1시간씩 오르고
 * 3시간 다음은 비운다. 오른쪽(좁으면 아래)에 이번 주 합계 · 가장 깊이 몰입한 날 · 지우기.
 */
export function WeeklyFocusWidget({ initialHours = DEMO }: WeeklyFocusWidgetProps) {
  const [hours, setHours] = useState(() => initialHours.flat());
  const [announcement, announce] = useAnnouncer();
  const boardRef = useRef<HTMLDivElement>(null);
  const now = useWidgetNow(60_000);
  const today = (new Date(now).getDay() + 6) % 7;
  const values = hours.map((h) => h / MAX_HOURS);
  const total = hours.reduce((sum, h) => sum + h, 0);
  const perDay = DAYS.map((_, day) => BANDS.reduce((sum, _band, band) => sum + hours[band * DAYS.length + day], 0));
  const best = perDay.indexOf(Math.max(...perDay));

  // DotMatrix는 칸을 켜고 끈다 — 바뀐 칸을 찾아 그 칸만 한 단계 올린다(3시간 다음은 0)
  const paint = (next: number[]) => {
    const index = next.findIndex((value, i) => Math.abs(value - values[i]) > 0.01);
    if (index < 0) return;
    const level = (hours[index] + 1) % (MAX_HOURS + 1);
    const updated = hours.map((h, i) => (i === index ? level : h));
    setHours(updated);
    const sum = updated.reduce((acc, h) => acc + h, 0);
    announce(`${cellName(index)} ${level}시간 · 이번 주 ${sum}시간`);
  };
  const clear = () => {
    setHours(hours.map(() => 0));
    announce('이번 주 기록을 지웠습니다.');
    // 누른 버튼이 막히므로 판의 첫 칸으로
    boardRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  };

  return (
    <div className="wg-weekly-focus">
      <WidgetHead className="wg-weekly-focus-head" label="주간 집중" icon="brain" />
      <div className="wg-weekly-focus-board">
        <div className="wg-weekly-focus-bands" aria-hidden="true">
          {BANDS.map((band) => (
            <span key={band}>{band}</span>
          ))}
        </div>
        <DotMatrix
          ref={boardRef}
          className="wg-weekly-focus-matrix"
          cols={DAYS.length}
          size="fluid"
          values={values}
          editable
          onValuesChange={paint}
          label="요일 × 시간대 몰입 시간. 칸을 누를 때마다 1시간씩 칠합니다"
          cellLabel={(index) => `${cellName(index)} ${hours[index]}시간`}
        />
        <div className="wg-weekly-focus-days" aria-hidden="true">
          {DAYS.map((day, index) => (
            <span key={day} data-today={index === today ? '' : undefined}>
              {day}
            </span>
          ))}
        </div>
      </div>
      <p className="wg-weekly-focus-total">
        <span className="nw-sr-only">이번 주 </span>
        <span key={total} className="widget-figure wg-weekly-focus-figure">
          {total}
        </span>
        <span className="widget-unit">시간</span>
      </p>
      <p className="widget-muted wg-weekly-focus-best">
        {total > 0 ? (
          <>
            최고 <strong>{DAYS[best]}요일</strong> {perDay[best]}시간
          </>
        ) : (
          '칸을 눌러 기록합니다'
        )}
      </p>
      <Button
        className="wg-weekly-focus-clear"
        size="xs"
        variant="surface"
        leftIcon={<Icon name="eraser" size={12} />}
        disabled={total === 0}
        onClick={clear}
      >
        지우기
      </Button>
      <LiveRegion message={announcement} />
    </div>
  );
}

function cellName(index: number) {
  return `${DAYS[index % DAYS.length]}요일 ${BANDS[Math.floor(index / DAYS.length)]}`;
}
