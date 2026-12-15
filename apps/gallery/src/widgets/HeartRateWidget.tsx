import './wg-heart-rate.css';
import { useMemo, useState, type CSSProperties } from 'react';
import { Button, CountingNumber, Icon, Join, Sparkline } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export type HeartRateActivity = 'rest' | 'walk' | 'run';

export interface HeartRateWidgetProps {
  /** 처음 고른 활동 */
  initialActivity?: HeartRateActivity;
  /** 활동마다의 심박(bpm) */
  rates?: Record<HeartRateActivity, number>;
}

const ACTIVITIES: { id: HeartRateActivity; label: string }[] = [
  { id: 'rest', label: '휴식' },
  { id: 'walk', label: '걷기' },
  { id: 'run', label: '달리기' },
];
const RATES: Record<HeartRateActivity, number> = { rest: 63, walk: 98, run: 142 };

/** 심전도 표본 수(초당) */
const SAMPLE_RATE = 50;
/** 보이는 창의 길이(초) — 종이가 늘 같은 빠르기로 흐르고, 심박이 빠르면 박동이 촘촘해진다 */
const WINDOW = 3;

/** 박동 하나(R파가 0.16초) — 가우스 봉우리 [중심(초), 폭(초), 높이]. T파는 심박이 빠를수록 당겨진다(QT 단축) */
function beat(t: number, period: number) {
  const waves = [
    [0.06, 0.025, 0.12], // P
    [0.14, 0.008, -0.12], // Q
    [0.16, 0.009, 1], // R
    [0.18, 0.01, -0.28], // S
    [0.16 + 0.2 * Math.sqrt(period), 0.035, 0.26], // T
  ];
  return waves.reduce((sum, [center, width, height]) => sum + height * Math.exp(-(((t - center) / width) ** 2)), 0);
}

/**
 * 창 두 개 분량의 심전도 + 끝점 하나. 반(창 하나)만큼 왼쪽으로 흐르면 처음과 같은 모양이 되어 이음매 없이 돈다.
 * 창 하나에는 박동이 정수 개 — 그만큼 흐르는 시간이 seconds다.
 */
function trace(bpm: number) {
  const period = 60 / bpm;
  const perBeat = Math.round(SAMPLE_RATE * period);
  const beats = Math.max(1, Math.round(WINDOW / period));
  const one = Array.from({ length: perBeat }, (_, index) => beat(index / SAMPLE_RATE, period));
  const half = Array.from({ length: beats }, () => one).flat();
  return { values: [...half, ...half, half[0]], seconds: beats * period };
}

/**
 * 심박수 — 박동에 맞춰 뛰는 하트, 심박에 맞춰 흐르는 심전도(Sparkline 두 배 폭을 CSS로 미는 것이라 다시 그리지 않는다),
 * 휴식 · 걷기 · 달리기. 숫자는 고른 심박 둘레에서 조금씩 오르내린다.
 */
export function HeartRateWidget({ initialActivity = 'rest', rates = RATES }: HeartRateWidgetProps) {
  const [activity, setActivity] = useState(initialActivity);
  const target = rates[activity];
  const [bpm, setBpm] = useState(target);
  const [announcement, announce] = useAnnouncer();
  const ecg = useMemo(() => trace(target), [target]);

  // 실제 심박처럼 고른 값 둘레를 1~2씩 오르내린다(박동 · 심전도는 고른 값 그대로)
  useWidgetInterval(() => setBpm(target + Math.round((Math.random() - 0.5) * 4)), 2400);

  const choose = (next: HeartRateActivity, label: string) => {
    if (next === activity) return;
    setActivity(next);
    setBpm(rates[next]);
    announce(`${label} · 분당 ${rates[next]}회`);
  };

  return (
    <div
      className="wg-heart-rate"
      style={{ '--wg-heart-rate-beat': `${60 / target}s`, '--wg-heart-rate-scroll': `${ecg.seconds}s` } as CSSProperties}
    >
      <WidgetHead label="심박수" action={<Icon name="heart" size={16} fill="currentColor" className="wg-heart-rate-heart" />} />
      <p className="wg-heart-rate-value">
        <CountingNumber className="widget-figure" value={bpm} duration={700} />
        <span className="widget-unit">bpm</span>
      </p>
      <div className="wg-heart-rate-ecg">
        {/* key: 활동을 바꾸면 새 파형을 왼쪽부터 다시 긋는다 */}
        <div key={activity} className="wg-heart-rate-track">
          <Sparkline
            values={ecg.values}
            min={-0.45}
            max={1.1}
            marker={false}
            color="primary"
            height="100%"
            label={`심전도, 분당 ${target}회`}
          />
        </div>
      </div>
      <Join segmented fill aria-label="활동">
        {ACTIVITIES.map(({ id, label }) => (
          <Button key={id} size="sm" className="wg-heart-rate-activity" aria-pressed={activity === id} onClick={() => choose(id, label)}>
            {label}
          </Button>
        ))}
      </Join>
      <LiveRegion message={announcement} />
    </div>
  );
}
