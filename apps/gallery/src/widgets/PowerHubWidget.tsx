import './wg-power-hub.css';
import { useState } from 'react';
import { Button, Icon, Legend, Progress } from '@neowave/core';
import { durationText } from '../shared/time';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface PowerConsumer {
  key: string;
  label: string;
  /** 평소 소모 비율(%) — 값은 이 둘레를 오르내린다 */
  share: number;
  /** 종류 색 — 분류색 `var(--nw-cat-N)`, 앱마다 고정 */
  color: string;
}

export interface PowerHubWidgetProps {
  /** 처음 잔량(%) */
  initialLevel?: number;
  /** 처음에 전원이 연결돼 있는지 */
  initialPlugged?: boolean;
  /** 이 값 이하면 칸이 빨갛게(%) */
  lowLevel?: number;
  /** 많이 쓰는 앱 */
  consumers?: readonly PowerConsumer[];
}

const CONSUMERS: PowerConsumer[] = [
  { key: 'terminal', label: '터미널', share: 38, color: 'var(--nw-cat-1)' },
  { key: 'safari', label: '사파리', share: 28, color: 'var(--nw-cat-2)' },
  { key: 'figma', label: '피그마', share: 22, color: 'var(--nw-cat-3)' },
  { key: 'system', label: '시스템', share: 12, color: 'var(--nw-cat-4)' },
];
/** 값이 흔들리는 간격(ms) · 몇 번에 한 번 잔량이 1% 바뀌는지 */
const TICK_MS = 2000;
const LEVEL_EVERY = 3;
/** 1%를 쓰는 데 · 채우는 데 드는 분 */
const DRAIN_MIN = 6.22;
const CHARGE_MIN = 4.4;

/** 평소 비율로 끌려오며 흔들리고, 합이 100이 되게 맞춘다 */
function drift(shares: readonly number[], base: readonly PowerConsumer[]) {
  const moved = shares.map((share, index) => Math.max(2, share + (base[index].share - share) * 0.3 + (Math.random() - 0.5) * 6));
  const sum = moved.reduce((acc, value) => acc + value, 0);
  return moved.map((value) => (value / sum) * 100);
}

/**
 * 전력 사용 — 큰 잔량과 8칸 배터리 띠(충전 중 success · 부족 error · 평소 primary), 남은 시간,
 * 많이 쓰는 앱 넷의 소모 비율(2초마다 흔들리고 큰 순서로). 오른쪽 위 '전원 연결'로 충전을 켜고 끈다.
 */
export function PowerHubWidget({
  initialLevel = 84,
  initialPlugged = false,
  lowLevel = 20,
  consumers = CONSUMERS,
}: PowerHubWidgetProps) {
  const [level, setLevel] = useState(() => Math.min(100, Math.max(1, Math.round(initialLevel))));
  const [plugged, setPlugged] = useState(initialPlugged);
  const [shares, setShares] = useState(() => consumers.map((consumer) => consumer.share));
  const [ticks, setTicks] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const low = !plugged && level <= lowLevel;

  useWidgetInterval(() => {
    setShares((list) => drift(list, consumers));
    setTicks((count) => count + 1);
    if ((ticks + 1) % LEVEL_EVERY !== 0) return;
    if (plugged && level < 100) {
      setLevel(level + 1);
      if (level + 1 === 100) announce('충전을 마쳤습니다.');
    } else if (!plugged && level > 1) {
      setLevel(level - 1);
      if (level - 1 === lowLevel) announce(`배터리가 부족합니다. ${level - 1}% 남았습니다.`);
    }
  }, TICK_MS);

  const remaining = plugged
    ? level >= 100
      ? '완충됨 · 전원 연결'
      : `충전 중 · ${durationText((100 - level) * CHARGE_MIN * 60)} 후 완충`
    : `${durationText(level * DRAIN_MIN * 60)} 남음`;
  const ranked = consumers
    .map((consumer, index) => ({ consumer, share: shares[index] }))
    .sort((a, b) => b.share - a.share);

  const togglePlug = () => {
    const next = !plugged;
    setPlugged(next);
    announce(next ? `전원을 연결했습니다. ${level}%, 충전 중입니다.` : `전원을 뺐습니다. 배터리로 ${durationText(level * DRAIN_MIN * 60)} 쓸 수 있습니다.`);
  };

  return (
    <div className="wg-power-hub">
      <WidgetHead
        label="전력"
        icon="gauge"
        action={
          <Button
            size="xs"
            variant="soft"
            color="success"
            pressed={plugged}
            leftIcon={<Icon name="zap" size={12} />}
            className="wg-power-hub-plug"
            onClick={togglePlug}
          >
            전원 연결
          </Button>
        }
      />
      <div className="wg-power-hub-level">
        <p className="wg-power-hub-figure">
          <span className="widget-figure">{level}</span>
          <span className="widget-unit">%</span>
        </p>
        <Progress
          className="wg-power-hub-cells"
          value={level}
          segments={8}
          size="xl"
          color={plugged ? 'success' : low ? 'error' : 'primary'}
          aria-label={`배터리 ${level}%`}
        />
      </div>
      <span className="widget-muted wg-power-hub-remaining" data-state={plugged ? 'charging' : low ? 'low' : undefined}>
        {remaining}
      </span>
      <div className="wg-power-hub-apps">
        <div className="wg-power-hub-apps-head" aria-hidden="true">
          <span className="widget-label">많이 쓰는 앱</span>
          <span className="widget-label">소모</span>
        </div>
        <Legend
          className="wg-power-hub-legend"
          direction="vertical"
          valueAlign="end"
          aria-label="많이 쓰는 앱의 전력 소모"
          items={ranked.map(({ consumer, share }) => ({
            key: consumer.key,
            label: consumer.label,
            color: consumer.color,
            value: `${Math.round(share)}%`,
          }))}
        />
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
