import './wg-activity-rings.css';
import { useState } from 'react';
import { Button, CountingNumber, Icon, RadialProgress, Status } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead } from './widget-parts';

export interface ActivityRing {
  id: string;
  /** 움직이기 · 운동 · 일어서기 */
  label: string;
  /** 값 뒤에 붙는 단위(" kcal" · "분" · "시간") */
  unit: string;
  goal: number;
  /** 처음 값 */
  value: number;
  /** "운동" 한 번에 더하는 양 */
  step: number;
  /** 분류색 — 종류마다 고정 */
  fill: string;
}

export interface ActivityRingsWidgetProps {
  /** 바깥 링부터 */
  rings?: ActivityRing[];
}

const RINGS: ActivityRing[] = [
  { id: 'move', label: '움직이기', unit: ' kcal', goal: 650, value: 480, step: 45, fill: 'var(--nw-cat-1)' },
  { id: 'exercise', label: '운동', unit: '분', goal: 30, value: 24, step: 5, fill: 'var(--nw-cat-2)' },
  { id: 'stand', label: '일어서기', unit: '시간', goal: 12, value: 9, step: 1, fill: 'var(--nw-cat-3)' },
];

/** 링 지름 — 바깥부터 100% · 74% · 48%(두께가 같아 링 사이가 고르게 빈다) */
const RING_SIZE = [
  'var(--wg-activity-rings-box)',
  'calc(var(--wg-activity-rings-box) * 0.74)',
  'calc(var(--wg-activity-rings-box) * 0.48)',
];

/**
 * 활동 링 — 움직이기 · 운동 · 일어서기 세 RadialProgress를 겹쳐 놓고(분류색), 옆에 값 / 목표 범례.
 * "운동"을 누르면 세 값이 함께 늘어 링이 차고, 닫힌 링을 알린다. 셋 다 닫히면 처음부터 다시 할 수 있다.
 */
export function ActivityRingsWidget({ rings = RINGS }: ActivityRingsWidgetProps) {
  const [values, setValues] = useState(() => rings.map((ring) => ring.value));
  const [announcement, announce] = useAnnouncer();
  const closed = rings.map((ring, index) => values[index] >= ring.goal);
  const allClosed = closed.every(Boolean);

  const workout = () => {
    const next = values.map((value, index) => value + rings[index].step);
    setValues(next);
    const newlyClosed = rings.filter((ring, index) => values[index] < ring.goal && next[index] >= ring.goal);
    const done = rings.every((ring, index) => next[index] >= ring.goal);
    if (done && newlyClosed.length) announce('세 링을 모두 채웠습니다.');
    else if (newlyClosed.length) announce(`${newlyClosed.map((ring) => ring.label).join(' · ')} 링을 채웠습니다.`);
    else announce('운동을 더했습니다.');
  };
  const restart = () => {
    setValues(rings.map((ring) => ring.value));
    announce('처음부터 다시 셉니다.');
  };

  return (
    <div className="wg-activity-rings">
      <WidgetHead
        label="활동"
        icon="activity"
        action={
          allClosed ? (
            <Button size="xs" variant="surface" leftIcon={<Icon name="rotate-ccw" size={12} />} onClick={restart}>
              처음부터
            </Button>
          ) : (
            <Button size="xs" color="primary" leftIcon={<Icon name="plus" size={12} />} onClick={workout}>
              운동
            </Button>
          )
        }
      />
      <div className="wg-activity-rings-body">
        <div className="wg-activity-rings-rings">
          {rings.map((ring, index) => (
            <RadialProgress
              key={ring.id}
              className="wg-activity-rings-ring"
              value={(values[index] / ring.goal) * 100}
              fill={ring.fill}
              size={RING_SIZE[index] ?? RING_SIZE[RING_SIZE.length - 1]}
              thickness="var(--wg-activity-rings-stroke)"
              showValue={false}
              aria-label={`${ring.label} ${values[index]}/${ring.goal}${ring.unit}`}
              aria-valuetext={`${Math.round(Math.min(100, (values[index] / ring.goal) * 100))}%`}
            />
          ))}
        </div>
        {/* 링(progressbar)이 같은 값을 읽어 주므로 범례는 보이기만 한다 */}
        <ul className="wg-activity-rings-legend" aria-hidden="true">
          {rings.map((ring, index) => (
            <li key={ring.id} className="wg-activity-rings-item">
              <Status fill={ring.fill} size="sm" />
              <span className="wg-activity-rings-name">
                {ring.label}
                {closed[index] && <Icon name="check" size={12} className="wg-activity-rings-check" />}
              </span>
              <span className="wg-activity-rings-value">
                <CountingNumber className="wg-activity-rings-current" value={values[index]} duration={800} />/{ring.goal}
                {ring.unit}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
