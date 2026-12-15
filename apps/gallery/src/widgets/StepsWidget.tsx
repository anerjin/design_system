import './wg-steps.css';
import { useState } from 'react';
import { Badge, Button, CountingNumber, Icon, RadialProgress } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';

export interface StepsWidgetProps {
  /** 처음 걸음 수 */
  initialSteps?: number;
  /** 하루 목표(보) */
  goal?: number;
}

/** "걷기" 한 번에 더하는 걸음 — 400 ~ 1,500보 */
const walk = () => 400 + Math.floor(Math.random() * 1101);

/**
 * 걸음 수 — 목표까지 차는 링(RadialProgress) 안에 세어 올라가는 걸음 수. 걷기를 누르면 걸음이 더해지고,
 * 목표에 닿으면 링이 success 색으로 바뀌며 "목표 달성" 배지가 뜬다. 처음부터는 0으로 되돌린다.
 */
export function StepsWidget({ initialSteps = 7234, goal = 10_000 }: StepsWidgetProps) {
  const [steps, setSteps] = useState(initialSteps);
  const [announcement, announce] = useAnnouncer();
  const reached = steps >= goal;
  const percent = Math.min(100, (steps / goal) * 100);

  const add = () => {
    const added = walk();
    const next = steps + added;
    setSteps(next);
    announce(
      next >= goal && steps < goal
        ? `목표 ${formatNumber(goal)}보를 달성했습니다. 오늘 ${formatNumber(next)}보.`
        : `${formatNumber(added)}보를 걸었습니다. 오늘 ${formatNumber(next)}보.`,
    );
  };
  const reset = () => {
    setSteps(0);
    announce('걸음 수를 처음부터 셉니다.');
  };

  return (
    <div className="wg-steps">
      <RadialProgress
        className="wg-steps-ring"
        value={percent}
        color={reached ? 'success' : 'primary'}
        size="var(--wg-steps-ring)"
        thickness="calc(var(--wg-steps-ring) * 0.075)"
        aria-label={`오늘 걸음 ${formatNumber(steps)}보, 목표 ${formatNumber(goal)}보`}
        aria-valuetext={`${Math.round(percent)}%`}
      >
        <span className="wg-steps-readout">
          <span className="widget-label">걸음</span>
          <CountingNumber className="widget-figure widget-figure--sm" value={steps} locale="ko-KR" duration={900} />
          {reached ? (
            <Badge size="sm" variant="soft" color="success" className="wg-steps-badge">
              목표 달성
            </Badge>
          ) : (
            <span className="widget-muted wg-steps-goal">/ {formatNumber(goal)}</span>
          )}
        </span>
      </RadialProgress>
      <div className="wg-steps-actions">
        <Button size="sm" color="primary" leftIcon={<Icon name="plus" size={14} />} onClick={add}>
          걷기
        </Button>
        <Button size="sm" variant="surface" disabled={steps === 0} onClick={reset}>
          처음부터
        </Button>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
