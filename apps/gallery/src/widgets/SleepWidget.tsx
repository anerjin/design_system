import './wg-sleep.css';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Button, DotMatrix, Icon } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { durationText } from '../shared/time';
import { WidgetHead } from './widget-parts';

export type SleepStage = 'awake' | 'rem' | 'light' | 'deep';

export interface SleepNight {
  /** 어젯밤 · 그저께 … */
  label: string;
  /** 잠든 시각 "23:40" */
  start: string;
  /** 깬 시각 "07:04" */
  end: string;
  /** 같은 길이로 나눈 시간 칸마다의 단계 — 깸 A · 렘 R · 얕은 잠 L · 깊은 잠 D */
  slots: string;
}

export interface SleepWidgetProps {
  /** 최근 밤부터 */
  nights?: SleepNight[];
}

/** 단계마다 분류색 — 번호는 고정(어느 밤이든 같은 색) */
const STAGES: { id: SleepStage; code: string; label: string; fill: string }[] = [
  { id: 'awake', code: 'A', label: '깸', fill: 'var(--nw-cat-2)' },
  { id: 'rem', code: 'R', label: '렘', fill: 'var(--nw-cat-4)' },
  { id: 'light', code: 'L', label: '얕은 잠', fill: 'var(--nw-cat-3)' },
  { id: 'deep', code: 'D', label: '깊은 잠', fill: 'var(--nw-cat-1)' },
];

const NIGHTS: SleepNight[] = [
  { label: '어젯밤', start: '23:40', end: '07:04', slots: 'ALDDLRLDLRLLRLRA' },
  { label: '그저께', start: '00:15', end: '07:06', slots: 'ALLDDLRALDLRLRRA' },
  { label: '3일 전', start: '23:05', end: '06:58', slots: 'LLDDDLRLDDLRLRRA' },
];

const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
/** 잠든 시각부터 깬 시각까지(자정을 넘긴다) */
const spanMinutes = ({ start, end }: SleepNight) => (minutesOf(end) - minutesOf(start) + 1440) % 1440;

/**
 * 수면 — 깸 · 렘 · 얕은 잠 · 깊은 잠 네 줄의 점 행렬(DotMatrix, 단계마다 분류색)로 그린 하룻밤.
 * 화살표로 어젯밤 · 그저께 … 를 넘긴다. 한쪽 끝에 닿아 누른 버튼이 막히면 반대쪽 버튼으로 포커스를 옮긴다.
 */
export function SleepWidget({ nights = NIGHTS }: SleepWidgetProps) {
  const [index, setIndex] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const olderRef = useRef<HTMLElement>(null);
  const newerRef = useRef<HTMLElement>(null);
  const refocus = useRef<'older' | 'newer' | null>(null);
  const night = nights[index];
  const total = spanMinutes(night);
  const slot = total / night.slots.length;
  const stageMinutes = (code: string) => Math.round(night.slots.split('').filter((c) => c === code).length * slot);

  useEffect(() => {
    const target = refocus.current;
    refocus.current = null;
    if (target) (target === 'older' ? olderRef : newerRef).current?.focus();
  }, [index]);

  const move = (delta: 1 | -1) => {
    const next = index + delta;
    const shown = nights[next];
    setIndex(next);
    if (next === nights.length - 1) refocus.current = 'newer';
    else if (next === 0) refocus.current = 'older';
    announce(`${shown.label} 수면 ${durationText(spanMinutes(shown) * 60)}`);
  };

  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return (
    <div className="wg-sleep">
      <WidgetHead
        label="수면"
        icon="moon"
        action={
          <span className="wg-sleep-nav">
            <Button
              ref={olderRef}
              variant="ghost"
              shape="circle"
              size="xs"
              aria-label="이전 밤"
              disabled={index === nights.length - 1}
              onClick={() => move(1)}
            >
              <Icon name="chevron-left" size={14} />
            </Button>
            <Button ref={newerRef} variant="ghost" shape="circle" size="xs" aria-label="다음 밤" disabled={index === 0} onClick={() => move(-1)}>
              <Icon name="chevron-right" size={14} />
            </Button>
          </span>
        }
      />
      <p key={index} className="wg-sleep-total">
        <span className="widget-figure">{hours}</span>
        <span className="widget-unit">시간</span>
        <span className="widget-figure wg-sleep-minutes">{minutes}</span>
        <span className="widget-unit">분</span>
        <span className="widget-muted wg-sleep-night">{night.label}</span>
      </p>
      <div className="wg-sleep-chart" role="group" aria-label={`${night.label} 수면 단계, ${night.start}부터 ${night.end}까지`}>
        {STAGES.map((stage) => (
          <Fragment key={stage.id}>
            <span className="wg-sleep-stage" aria-hidden="true">
              {stage.label}
            </span>
            <DotMatrix
              cols={night.slots.length}
              size="fluid"
              values={night.slots.split('').map((code) => (code === stage.code ? 1 : 0))}
              fill={stage.fill}
              label={`${stage.label} ${durationText(stageMinutes(stage.code) * 60)}`}
            />
          </Fragment>
        ))}
        <span className="wg-sleep-times" aria-hidden="true">
          <span>{night.start}</span>
          <span>{night.end}</span>
        </span>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
