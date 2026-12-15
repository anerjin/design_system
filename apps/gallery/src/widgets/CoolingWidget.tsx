import './wg-cooling.css';
import { useState, type CSSProperties } from 'react';
import { Badge, Button, CountingNumber, Icon, IconTile, Join } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface CoolingMode {
  id: string;
  label: string;
  /** 팬 속도(RPM) */
  rpm: number;
  /** 이 모드에서 칩 온도가 다가가는 값(°C) */
  target: number;
  /** 아이콘 한 바퀴 시간(s) — 화면의 팬이 도는 빠르기 */
  spin: number;
}

export interface CoolingWidgetProps {
  modes?: readonly CoolingMode[];
  /** 처음 모드의 id */
  initialMode?: string;
  /** 처음 칩 온도(°C) */
  initialTemperature?: number;
}

const MODES: CoolingMode[] = [
  { id: 'quiet', label: '조용히', rpm: 2_200, target: 36, spin: 1.6 },
  { id: 'normal', label: '보통', rpm: 4_800, target: 24.5, spin: 0.8 },
  { id: 'max', label: '최대', rpm: 7_600, target: 18, spin: 0.35 },
];
const TICK_MS = 1000;
/** 목표와 이만큼 가까우면 '안정' */
const STEADY = 0.3;

const celsius = (value: number) => formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * 냉각 팬 — 도는 팬(모드에 따라 빠르기가 바뀐다), 칩 온도와 팬 속도, 조용히 · 보통 · 최대.
 * 모드를 고르면 목표 RPM이 세어지며 바뀌고, 칩 온도는 1초마다 목표 온도로 조금씩 다가간다(냉각 중 · 온도 오름 · 안정).
 */
export function CoolingWidget({ modes = MODES, initialMode = 'normal', initialTemperature = 24.5 }: CoolingWidgetProps) {
  const [modeId, setModeId] = useState(initialMode);
  const [temperature, setTemperature] = useState(initialTemperature);
  const [announcement, announce] = useAnnouncer();
  const mode = modes.find((item) => item.id === modeId) ?? modes[0];
  const gap = temperature - mode.target;
  const trend = Math.abs(gap) <= STEADY ? 'steady' : gap > 0 ? 'cooling' : 'warming';

  useWidgetInterval(() => {
    // 목표로 22%씩 다가가고, 다 오면 0.1° 안에서 살짝 흔들린다
    const next = temperature + (mode.target - temperature) * 0.22 + (Math.random() - 0.5) * 0.12;
    setTemperature(Math.round(next * 10) / 10);
  }, TICK_MS);

  const choose = (next: CoolingMode) => {
    if (next.id === mode.id) return;
    setModeId(next.id);
    announce(`팬을 ${next.label} 모드로 바꿨습니다. ${formatNumber(next.rpm)} RPM, 목표 ${celsius(next.target)}도.`);
  };

  return (
    <div className="wg-cooling" style={{ '--_spin': `${mode.spin}s` } as CSSProperties}>
      <WidgetHead
        label="냉각 팬"
        icon="snowflake"
        action={
          <Badge
            size="sm"
            variant="soft"
            color={trend === 'steady' ? 'success' : trend === 'cooling' ? 'info' : 'warning'}
            className="wg-cooling-trend"
          >
            {trend === 'steady' ? '안정' : trend === 'cooling' ? '냉각 중' : '온도 오름'}
          </Badge>
        }
      />
      <div className="wg-cooling-main">
        <IconTile shape="circle" size="xl" tone="ink" className="wg-cooling-fan">
          <Icon name="fan" className="wg-cooling-blades" />
        </IconTile>
        <div className="wg-cooling-readout">
          <span className="widget-label">칩 온도</span>
          <p className="wg-cooling-temperature">
            <span className="widget-figure">{celsius(temperature)}</span>
            <span className="widget-unit">°C</span>
          </p>
          <CountingNumber className="wg-cooling-rpm" value={mode.rpm} locale="ko-KR" duration={900} suffix="RPM" />
        </div>
      </div>
      <Join segmented fill aria-label="팬 모드" className="wg-cooling-modes">
        {modes.map((item) => (
          <Button key={item.id} size="sm" aria-pressed={item.id === mode.id} onClick={() => choose(item)}>
            {item.label}
          </Button>
        ))}
      </Join>
      <LiveRegion message={announcement} />
    </div>
  );
}
