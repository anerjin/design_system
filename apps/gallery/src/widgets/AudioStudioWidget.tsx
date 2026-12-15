import './wg-audio-studio.css';
import { useState } from 'react';
import { Button, Icon, Join, Sparkline, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { prefersReducedMotion } from '../shared/motion';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export type AudioStudioMode = 'off' | 'ambient' | 'anc';

export interface AudioStudioWidgetProps {
  /** 처음 소음 제어 모드 */
  initialMode?: AudioStudioMode;
  /** 처음에 재생 중인지 */
  initialPlaying?: boolean;
}

const BANDS = 12;

const MODES: { id: AudioStudioMode; label: string; icon: IconName; hint: string; spoken: string }[] = [
  { id: 'off', label: '끔', icon: 'power', hint: '소리를 그대로 듣습니다', spoken: '소음 제어를 껐습니다.' },
  { id: 'ambient', label: '주변음', icon: 'ear', hint: '주변 소리를 함께 듣습니다', spoken: '주변음 허용을 켰습니다.' },
  { id: 'anc', label: '소음 차단', icon: 'headphones', hint: '낮은 소음을 줄입니다', spoken: '소음 차단을 켰습니다.' },
];

/** 음악 한 곡의 밴드별 크기(저음이 크다) */
const BASE = [0.95, 0.9, 0.84, 0.76, 0.7, 0.66, 0.62, 0.56, 0.5, 0.44, 0.38, 0.32];
/** 모드가 밴드마다 곱하는 값 — 주변음은 말소리 대역을 올리고, 소음 차단은 저음을 누른다 */
const SHAPE: Record<AudioStudioMode, number[]> = {
  off: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ambient: [0.75, 0.8, 0.9, 1.05, 1.25, 1.35, 1.3, 1.15, 1, 0.9, 0.85, 0.8],
  anc: [0.16, 0.22, 0.3, 0.48, 0.78, 1, 1, 1, 1, 0.95, 0.9, 0.85],
};

const spectrum = (mode: AudioStudioMode, live: boolean) =>
  Array.from({ length: BANDS }, (_, band) =>
    Math.min(1, BASE[band] * SHAPE[mode][band] * (live ? 0.5 + 0.5 * Math.random() : 0.16)),
  );

/**
 * 공간 음향 — 12밴드 스펙트럼(Sparkline 막대)이 재생 중에 춤추고, 끔 · 주변음 · 소음 차단(Join segmented)이
 * 스펙트럼 모양을 바꾼다(소음 차단은 저음을 누른다). 일시정지하면 막대가 낮게 멈춘다.
 */
export function AudioStudioWidget({ initialMode = 'anc', initialPlaying = true }: AudioStudioWidgetProps) {
  const [mode, setMode] = useState(initialMode);
  const [playing, setPlaying] = useState(initialPlaying);
  const [levels, setLevels] = useState(() => spectrum(initialMode, initialPlaying));
  const [announcement, announce] = useAnnouncer();
  const current = MODES.find((item) => item.id === mode) ?? MODES[0];

  // 동작을 줄이면 막대가 1초에 한 번만 바뀐다
  useWidgetInterval(() => setLevels(spectrum(mode, true)), playing ? (prefersReducedMotion() ? 1000 : 130) : null);

  const choose = (next: AudioStudioMode) => {
    if (next === mode) return;
    setMode(next);
    setLevels(spectrum(next, playing));
    announce(MODES.find((item) => item.id === next)?.spoken ?? '');
  };
  const togglePlay = () => {
    setPlaying(!playing);
    setLevels(spectrum(mode, !playing));
    announce(playing ? '일시정지했습니다.' : '재생합니다.');
  };

  return (
    <div className="wg-audio-studio">
      <WidgetHead
        label="공간 음향"
        icon="audio-lines"
        action={
          <Button variant="ghost" shape="circle" size="xs" aria-label={playing ? '일시정지' : '재생'} onClick={togglePlay}>
            <Icon name={playing ? 'pause' : 'play'} size={14} fill="currentColor" />
          </Button>
        }
      />
      <Sparkline
        className="wg-audio-studio-spectrum"
        variant="bar"
        values={levels}
        min={0}
        max={1}
        color="primary"
        height="100%"
        label={`${current.label} · 12밴드 스펙트럼${playing ? '' : ', 일시정지됨'}`}
      />
      <p key={mode} className="widget-muted wg-audio-studio-hint">
        {current.hint}
      </p>
      <Join segmented fill aria-label="소음 제어">
        {MODES.map((item) => (
          <Button
            key={item.id}
            size="lg"
            className="wg-audio-studio-mode"
            aria-pressed={mode === item.id}
            onClick={() => choose(item.id)}
          >
            <Icon name={item.icon} size={16} />
            <span className="wg-audio-studio-mode-label">{item.label}</span>
          </Button>
        ))}
      </Join>
      <LiveRegion message={announcement} />
    </div>
  );
}
