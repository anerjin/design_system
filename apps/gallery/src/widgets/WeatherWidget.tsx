import './wg-weather.css';
import { useState, type CSSProperties } from 'react';
import { Icon, SlidingNumber, Sparkline } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { josa } from '../shared/josa';
import { WidgetHead, useWidgetNow } from './widget-parts';

export type WeatherCondition = 'clear' | 'partly-cloudy' | 'rain' | 'snow' | 'storm';

export interface WeatherReading {
  condition: WeatherCondition;
  /** 지금부터 8시간의 기온(°C) — 첫 값이 지금 */
  temps: number[];
  /** 오늘 최고 · 최저(°C) */
  high: number;
  low: number;
}

export interface WeatherWidgetProps {
  /** 지역 이름 */
  place?: string;
  /** 누를 때마다 차례로 바뀌는 날씨 */
  readings?: WeatherReading[];
  /** 처음 보일 날씨의 순서 */
  initialIndex?: number;
}

const LABEL: Record<WeatherCondition, string> = {
  clear: '맑음',
  'partly-cloudy': '구름 조금',
  rain: '비',
  snow: '눈',
  storm: '뇌우',
};

const READINGS: WeatherReading[] = [
  { condition: 'clear', temps: [26, 27, 28, 28, 27, 25, 23, 22], high: 28, low: 19 },
  { condition: 'partly-cloudy', temps: [24, 24, 25, 24, 23, 22, 20, 19], high: 25, low: 17 },
  { condition: 'rain', temps: [17, 16, 16, 15, 15, 14, 14, 13], high: 18, low: 12 },
  { condition: 'snow', temps: [-1, -2, -2, -3, -4, -4, -5, -6], high: 1, low: -6 },
  { condition: 'storm', temps: [27, 26, 24, 23, 22, 22, 21, 21], high: 29, low: 20 },
];

const DROPS = [0, 1, 2];
const FLAKES = [0, 1, 2, 3];

/** "24°" · "−3°" — 영하는 진짜 빼기 기호로 */
const degrees = (value: number) => `${value < 0 ? '−' : ''}${Math.abs(value)}°`;
/** 화면 읽기용 — "24도" · "영하 3도" */
const spokenDegrees = (value: number) => (value < 0 ? `영하 ${-value}도` : `${value}도`);

/** 날씨 그림 — lucide 아이콘을 겹쳐 CSS로 움직인다(햇살이 돌고 구름이 떠가고 비 · 눈이 내리고 번개가 친다) */
function WeatherGlyph({ condition }: { condition: WeatherCondition }) {
  const sunny = condition === 'clear' || condition === 'partly-cloudy';
  const wet = condition === 'rain' || condition === 'storm';
  return (
    <span className="wg-weather-glyph" data-condition={condition} aria-hidden="true">
      {sunny && (
        <span className="wg-weather-sun">
          <Icon name="sun" />
        </span>
      )}
      {condition !== 'clear' && (
        <span className="wg-weather-cloud">
          <Icon name="cloud" />
        </span>
      )}
      {wet &&
        DROPS.map((index) => <i key={index} className="wg-weather-drop" style={{ '--i': index } as CSSProperties} />)}
      {condition === 'snow' &&
        FLAKES.map((index) => <i key={index} className="wg-weather-flake" style={{ '--i': index } as CSSProperties} />)}
      {condition === 'storm' && (
        <span className="wg-weather-bolt">
          <Icon name="zap" />
        </span>
      )}
    </span>
  );
}

/**
 * 날씨 — 움직이는 날씨 그림, 굴러가는 기온, 앞으로 8시간 기온 선(Sparkline, 지금이 primary 점)과 시간별 기온.
 * 타일을 누르면 맑음 → 구름 조금 → 비 → 눈 → 뇌우 차례로 바뀐다(날씨마다 기온이 다르다).
 */
export function WeatherWidget({ place = '서울', readings = READINGS, initialIndex = 1 }: WeatherWidgetProps) {
  const [index, setIndex] = useState(initialIndex);
  const [announcement, announce] = useAnnouncer();
  const now = useWidgetNow(60_000);
  const hour = new Date(now).getHours();
  const reading = readings[index % readings.length];
  const temp = reading.temps[0];
  const label = LABEL[reading.condition];
  const lowest = Math.min(...reading.temps);
  const highest = Math.max(...reading.temps);
  const last = reading.temps.length - 1;

  const next = () => {
    const following = readings[(index + 1) % readings.length];
    setIndex((index + 1) % readings.length);
    announce(`날씨를 ${josa(LABEL[following.condition], '으로/로')} 바꿨습니다. 지금 ${spokenDegrees(following.temps[0])}.`);
  };

  return (
    <div className="wg-weather">
      <p className="nw-sr-only">
        {place} {label}, 지금 {spokenDegrees(temp)}. 최고 {spokenDegrees(reading.high)}, 최저 {spokenDegrees(reading.low)}.
      </p>
      <button type="button" className="widget-press wg-weather-press" aria-label="날씨 바꾸기" onClick={next}>
        <WidgetHead
          label={place}
          icon="map-pin"
          action={
            <span className="widget-muted wg-weather-range">
              최고 {degrees(reading.high)} · 최저 {degrees(reading.low)}
            </span>
          }
        />
        <span className="wg-weather-now">
          <WeatherGlyph key={reading.condition} condition={reading.condition} />
          <span className="wg-weather-reading">
            <span className="widget-figure widget-figure--lg wg-weather-temp">
              <SlidingNumber value={temp} />°
            </span>
            <span key={reading.condition} className="wg-weather-condition">
              {label}
            </span>
          </span>
        </span>
        <span className="wg-weather-forecast" style={{ '--wg-weather-last': last } as CSSProperties}>
          <Sparkline
            values={reading.temps}
            highlight={0}
            color="primary"
            min={lowest - 3}
            max={highest + 3}
            height="clamp(2.25rem, 24cqb, 4rem)"
            label={`앞으로 ${reading.temps.length}시간 기온, 지금 ${spokenDegrees(temp)}에서 ${spokenDegrees(reading.temps[last])}까지`}
          />
          <span key={reading.condition} className="wg-weather-hours" aria-hidden="true">
            {reading.temps.map((value, step) => (
              <span key={step} className="wg-weather-hour" style={{ '--i': step } as CSSProperties} data-now={step === 0 ? '' : undefined}>
                <span className="wg-weather-hour-temp">{degrees(value)}</span>
                <span className="wg-weather-hour-time">
                  {step === 0 ? (
                    '지금'
                  ) : (
                    <>
                      {(hour + step) % 24}
                      <span className="wg-weather-hour-unit">시</span>
                    </>
                  )}
                </span>
              </span>
            ))}
          </span>
        </span>
      </button>
      <LiveRegion message={announcement} />
    </div>
  );
}
