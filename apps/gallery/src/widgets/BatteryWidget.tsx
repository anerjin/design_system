import './wg-battery.css';
import { useState } from 'react';
import { Badge, Icon, RadialProgress, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { useWidgetInterval } from './widget-parts';

export interface BatteryWidgetProps {
  /** 처음 잔량(%) */
  initialLevel?: number;
  /** 처음에 충전 중인지 */
  initialCharging?: boolean;
  /** 이 값 이하면 배터리 부족(%) */
  lowLevel?: number;
}

/** 충전 중 1%가 오르는 간격 · 배터리로 쓸 때 1%가 내려가는 간격(ms) */
const CHARGE_MS = 1500;
const DRAIN_MS = 4000;

type BatteryState = 'full' | 'charging' | 'low' | 'battery';

const BADGE: Record<BatteryState, { text: string; color: 'success' | 'error' | 'neutral' }> = {
  full: { text: '완충', color: 'success' },
  charging: { text: '충전 중', color: 'success' },
  low: { text: '배터리 부족', color: 'error' },
  battery: { text: '배터리 사용', color: 'neutral' },
};

/**
 * 배터리 — 잔량 링(충전 중 success · 부족 error · 평소 primary) 가운데 번개와 잔량, 아래 상태 배지.
 * 타일을 누르면 충전을 켜고 끈다. 충전 중이면 1.5초마다 1%씩 100까지, 아니면 4초마다 1%씩 내려간다.
 */
export function BatteryWidget({ initialLevel = 78, initialCharging = true, lowLevel = 20 }: BatteryWidgetProps) {
  const [level, setLevel] = useState(() => Math.min(100, Math.max(1, Math.round(initialLevel))));
  const [charging, setCharging] = useState(initialCharging);
  const [announcement, announce] = useAnnouncer();
  const full = level >= 100;
  const state: BatteryState = charging ? (full ? 'full' : 'charging') : level <= lowLevel ? 'low' : 'battery';
  const icon: IconName = charging ? 'zap' : state === 'low' ? 'battery-low' : level >= 80 ? 'battery-full' : 'battery-medium';

  useWidgetInterval(
    () => {
      if (charging) {
        const next = Math.min(100, level + 1);
        setLevel(next);
        if (next === 100) announce('충전을 마쳤습니다. 100%');
      } else {
        const next = Math.max(1, level - 1);
        setLevel(next);
        if (next === lowLevel) announce(`배터리가 부족합니다. ${next}% 남았습니다.`);
      }
    },
    charging ? (full ? null : CHARGE_MS) : level > 1 ? DRAIN_MS : null,
  );

  const toggle = () => {
    const next = !charging;
    setCharging(next);
    announce(next ? `충전을 시작했습니다. ${level}%` : `충전을 멈췄습니다. ${level}%`);
  };

  const badge = BADGE[state];
  return (
    <div className="wg-battery">
      <span className="nw-sr-only">
        배터리 {level}%, {badge.text}
      </span>
      <button type="button" className="widget-press wg-battery-press" aria-pressed={charging} aria-label="충전" onClick={toggle}>
        <RadialProgress
          className="wg-battery-ring"
          value={level}
          color={charging ? 'success' : state === 'low' ? 'error' : 'primary'}
          size="min(100cqi, calc(100cqb - 2.75rem))"
          thickness="calc(var(--size) / 12)"
          showValue={false}
          aria-hidden="true"
        >
          <span className="wg-battery-center">
            {/* key: 아이콘이 바뀔 때 새로 그려 튀게 한다 */}
            <Icon key={icon} name={icon} className="wg-battery-icon" data-state={state} />
            <span className="wg-battery-level">
              <span className="widget-figure widget-figure--lg">{level}</span>
              <span className="widget-unit">%</span>
            </span>
          </span>
        </RadialProgress>
        <Badge size="sm" variant="soft" color={badge.color} className="wg-battery-badge">
          {badge.text}
        </Badge>
      </button>
      <LiveRegion message={announcement} />
    </div>
  );
}
