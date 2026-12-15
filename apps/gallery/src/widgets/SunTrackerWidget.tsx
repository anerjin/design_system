import './wg-sun-tracker.css';
import { useRef, useState, type CSSProperties } from 'react';
import { Badge, Button } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { clock } from '../shared/time';
import { WidgetDial, WidgetHead, useWidgetNow } from './widget-parts';

export interface SunTrackerWidgetProps {
  /** 위도(도, 북위 +) @default 서울 37.57 */
  latitude?: number;
  /** 경도(도, 동경 +) @default 서울 126.98 */
  longitude?: number;
  /** 시간을 옮길 수 있는 한계(± 시간) */
  maxOffset?: number;
}

const RAD = Math.PI / 180;
const HOUR = 3_600_000;

/**
 * 해의 방위각(북 0° · 시계 방향)과 고도 — 근사식(오차 1° 안팎). J2000부터 날 수로 황경 → 적경 · 적위,
 * 그리니치 항성시로 시간각, 그 자리의 위도로 고도 · 방위를 구한다. hourAngle < 0이면 남중 전(오전).
 */
function sunPosition(at: number, latitude: number, longitude: number) {
  const days = at / 86_400_000 + 2440587.5 - 2451545;
  const meanLongitude = (280.46 + 0.9856474 * days) % 360;
  const anomaly = ((357.528 + 0.9856003 * days) % 360) * RAD;
  const ecliptic = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const obliquity = (23.439 - 0.0000004 * days) * RAD;
  const ascension = Math.atan2(Math.cos(obliquity) * Math.sin(ecliptic), Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(ecliptic));
  const sidereal = (280.46061837 + 360.98564736629 * days) % 360;
  const hourAngle = (sidereal + longitude) * RAD - ascension;
  const phi = latitude * RAD;
  const elevation = Math.asin(
    Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle),
  );
  const azimuth = Math.atan2(
    -Math.sin(hourAngle),
    Math.tan(declination) * Math.cos(phi) - Math.sin(phi) * Math.cos(hourAngle),
  );
  return {
    azimuth: (((azimuth / RAD) % 360) + 360) % 360,
    elevation: elevation / RAD,
    morning: ((((hourAngle / RAD) % 360) + 540) % 360) - 180 < 0,
  };
}

const signedHours = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}시간`;

/**
 * 태양 위치 — 방위 눈금판(36눈금 · N E S W) 둘레를 해(primary 점 + 빛무리)가 방위각을 따라 돈다. 가운데 방위각 · 고도 · 시각.
 * −1시간 · +1시간으로 시간을 옮겨 보고 '지금'으로 돌아온다. 해가 지평선 아래면 점이 흐려지고 "해가 진 뒤"(오전이면 "해 뜨기 전").
 * 각도는 이어 쌓는다 — 359° → 1°에서 점이 거꾸로 한 바퀴 돌지 않는다.
 */
export function SunTrackerWidget({ latitude = 37.57, longitude = 126.98, maxOffset = 12 }: SunTrackerWidgetProps) {
  const [offset, setOffset] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const now = useWidgetNow(10_000);
  const at = now + offset * HOUR;
  const sun = sunPosition(at, latitude, longitude);
  const below = sun.elevation < 0;
  const azimuth = Math.round(sun.azimuth) % 360;
  const elevation = Math.round(sun.elevation);
  const status = below ? (sun.morning ? '해 뜨기 전' : '해가 진 뒤') : `고도 ${elevation}°`;

  // 방위를 이어 쌓는다(가까운 쪽으로) — 렌더마다 같은 값이면 그대로라 두 번 그려도 같다
  const turn = useRef<number | null>(null);
  const previous = turn.current;
  const angle = previous === null ? sun.azimuth : previous + ((((sun.azimuth - previous) % 360) + 540) % 360) - 180;
  turn.current = angle;

  const shift = (next: number) => {
    const clamped = Math.max(-maxOffset, Math.min(maxOffset, next));
    if (clamped !== next) {
      announce(`앞뒤 ${maxOffset}시간까지만 옮길 수 있습니다.`);
      return;
    }
    setOffset(clamped);
    const time = now + clamped * HOUR;
    const position = sunPosition(time, latitude, longitude);
    const where =
      position.elevation < 0
        ? position.morning
          ? '해 뜨기 전'
          : '해가 진 뒤'
        : `방위 ${Math.round(position.azimuth) % 360}°, 고도 ${Math.round(position.elevation)}°`;
    announce(`${clamped === 0 ? '지금' : signedHours(clamped)}, ${clock(time)}. ${where}.`);
  };

  return (
    <div className="wg-sun-tracker">
      <WidgetHead
        label="태양 위치"
        icon="sun"
        action={
          offset === 0 ? (
            <Badge size="sm" variant="soft" color="primary">
              실시간
            </Badge>
          ) : (
            <Badge key="shifted" size="sm" variant="outline" className="wg-sun-tracker-shift">
              {signedHours(offset)}
            </Badge>
          )
        }
      />
      <WidgetDial ticks={36} major={9} className="wg-sun-tracker-dial" cardinals>
        <div
          className="widget-dial-hand wg-sun-tracker-orbit"
          data-below={below ? '' : undefined}
          style={{ '--angle': angle } as CSSProperties}
        />
        <span className="wg-sun-tracker-readout">
          <span className="widget-figure widget-figure--sm">{azimuth}°</span>
          <span className="widget-muted wg-sun-tracker-status">{status}</span>
          <span className="widget-muted wg-sun-tracker-time">{clock(at)}</span>
        </span>
      </WidgetDial>
      <div className="wg-sun-tracker-actions">
        <Button size="sm" variant="surface" aria-label="1시간 전" onClick={() => shift(offset - 1)}>
          −1시간
        </Button>
        <Button size="sm" variant="ghost" onClick={() => shift(0)}>
          지금
        </Button>
        <Button size="sm" variant="surface" aria-label="1시간 뒤" onClick={() => shift(offset + 1)}>
          +1시간
        </Button>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
