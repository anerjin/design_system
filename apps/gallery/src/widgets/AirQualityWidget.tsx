import './wg-air-quality.css';
import { useState } from 'react';
import { Badge, DotMatrix, SlidingNumber, Status, type Color } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { prefersReducedMotion } from '../shared/motion';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export type AirLevel = 'good' | 'moderate' | 'bad' | 'very-bad';

export interface AirReading {
  /** 통합대기환경지수 */
  aqi: number;
  /** 미세먼지 PM10(㎍/㎥) */
  pm10: number;
  /** 초미세먼지 PM2.5(㎍/㎥) */
  pm25: number;
}

export interface AirQualityWidgetProps {
  /** 측정소 · 지역 이름 */
  place?: string;
  /** 누를 때마다 차례로 바뀌는 측정값 */
  readings?: AirReading[];
}

const READINGS: AirReading[] = [
  { aqi: 32, pm10: 22, pm25: 11 },
  { aqi: 74, pm10: 58, pm25: 27 },
  { aqi: 142, pm10: 112, pm25: 54 },
  { aqi: 268, pm10: 186, pm25: 98 },
];

/** 상태 — 이름 · 색(상태색) · 먼지 점 밀도 */
const LEVEL: Record<AirLevel, { label: string; color: Color; haze: number }> = {
  good: { label: '좋음', color: 'success', haze: 0.12 },
  moderate: { label: '보통', color: 'info', haze: 0.3 },
  bad: { label: '나쁨', color: 'warning', haze: 0.52 },
  'very-bad': { label: '매우 나쁨', color: 'error', haze: 0.74 },
};

/** 한국 환경부 기준(통합지수 · PM10 · PM2.5)의 경계 — 이 값 이하면 그 단계 */
const BOUNDS: Record<'aqi' | 'pm10' | 'pm25', [number, number, number]> = {
  aqi: [50, 100, 250],
  pm10: [30, 80, 150],
  pm25: [15, 35, 75],
};
const ORDER: AirLevel[] = ['good', 'moderate', 'bad', 'very-bad'];
const levelOf = (kind: keyof typeof BOUNDS, value: number): AirLevel => {
  const index = BOUNDS[kind].findIndex((bound) => value <= bound);
  return ORDER[index === -1 ? 3 : index];
};

const COLS = 12;
const ROWS = 12;

/** 먼지 점 — 밀도만큼 켜고 밝기는 제각각. `previous`가 있으면 한 칸 왼쪽으로 흘리고 일부만 새로 뽑는다 */
function haze(density: number, previous?: number[]) {
  return Array.from({ length: COLS * ROWS }, (_, index) => {
    const col = index % COLS;
    if (previous && col < COLS - 1 && Math.random() > 0.25) return previous[index + 1];
    return Math.random() < density ? 0.25 + Math.random() * 0.75 : 0;
  });
}

/**
 * 대기 질 — 뒤에서 떠다니는 먼지 점(DotMatrix, 지수가 높을수록 짙다) 위로 통합대기환경지수, 상태 배지,
 * 미세먼지 · 초미세먼지(항목마다 상태 점). 타일을 누르면 다음 측정값으로 바뀐다.
 */
export function AirQualityWidget({ place = '서울 중구', readings = READINGS }: AirQualityWidgetProps) {
  const [index, setIndex] = useState(0);
  const reading = readings[index % readings.length];
  const level = LEVEL[levelOf('aqi', reading.aqi)];
  const [dots, setDots] = useState(() => haze(level.haze));
  const [announcement, announce] = useAnnouncer();

  // 먼지가 천천히 흘러간다 — 움직임을 줄이면 멈춘 점으로 둔다
  useWidgetInterval(() => setDots((list) => haze(level.haze, list)), prefersReducedMotion() ? null : 1500);

  const next = () => {
    const following = readings[(index + 1) % readings.length];
    const nextLevel = LEVEL[levelOf('aqi', following.aqi)];
    setIndex(index + 1);
    setDots(haze(nextLevel.haze));
    announce(
      `대기 질 ${nextLevel.label}, 지수 ${following.aqi}. 미세먼지 ${following.pm10}, 초미세먼지 ${following.pm25} 마이크로그램.`,
    );
  };

  const pollutants = [
    { key: 'pm10', name: '미세먼지', value: reading.pm10, level: LEVEL[levelOf('pm10', reading.pm10)] },
    { key: 'pm25', name: '초미세먼지', value: reading.pm25, level: LEVEL[levelOf('pm25', reading.pm25)] },
  ] as const;

  return (
    <div className="wg-air-quality">
      <DotMatrix className="wg-air-quality-haze" cols={COLS} size="fluid" values={dots} aria-hidden="true" />
      <p className="nw-sr-only">
        {place} 대기 질 {level.label}, 통합지수 {reading.aqi}. 미세먼지 {reading.pm10}, 초미세먼지 {reading.pm25} 마이크로그램 퍼 세제곱미터.
      </p>
      <button type="button" className="widget-press wg-air-quality-press" aria-label="다음 측정값 보기" onClick={next}>
        <WidgetHead
          label={place}
          icon="wind"
          action={
            <Badge key={level.label} size="sm" variant="soft" color={level.color} className="wg-air-quality-badge">
              {level.label}
            </Badge>
          }
        />
        <span className="wg-air-quality-index">
          <span className="widget-figure widget-figure--lg">
            <SlidingNumber value={reading.aqi} />
          </span>
          <span className="widget-label">대기 질 지수</span>
        </span>
        <span className="wg-air-quality-list">
          {pollutants.map((item) => (
            <span key={item.key} className="wg-air-quality-row">
              <Status color={item.level.color} aria-hidden="true" />
              <span className="wg-air-quality-name">{item.name}</span>
              <span className="wg-air-quality-value">
                {item.value}
                <span className="widget-unit">㎍/㎥</span>
              </span>
            </span>
          ))}
        </span>
      </button>
      <LiveRegion message={announcement} />
    </div>
  );
}
