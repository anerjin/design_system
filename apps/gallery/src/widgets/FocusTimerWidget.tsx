import './wg-focus-timer.css';
import { useRef, useState } from 'react';
import { Button, Icon, Join, RadialProgress, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { durationText } from '../shared/time';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface FocusTimerWidgetProps {
  /** 고를 수 있는 길이(분) */
  presets?: number[];
  /** 처음 길이(분) */
  initialMinutes?: number;
}

type TimerState = 'idle' | 'running' | 'paused' | 'done';

const STATE_LABEL: Record<TimerState, string> = {
  idle: '집중 준비',
  running: '집중 중',
  paused: '일시정지',
  done: '완료',
};

/** 주 버튼 — 상태마다 글과 아이콘 */
const MAIN: Record<TimerState, { label: string; icon: IconName }> = {
  idle: { label: '시작', icon: 'play' },
  running: { label: '일시정지', icon: 'pause' },
  paused: { label: '계속', icon: 'play' },
  done: { label: '다시', icon: 'rotate-ccw' },
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 집중 타이머 — 남은 시간만큼 줄어드는 링(RadialProgress) 가운데 "25:00". 시작 · 일시정지 · 처음부터, 15 · 25 · 50분 고르기.
 * 끝나면 링이 success로 다시 차고 알린 뒤 주 버튼이 '다시'가 된다.
 * 남은 시간은 끝나는 시각으로 잰다 — 타일이 화면 밖에 있던 동안도 시간이 흐른다.
 */
export function FocusTimerWidget({ presets = [15, 25, 50], initialMinutes = 25 }: FocusTimerWidgetProps) {
  const [minutes, setMinutes] = useState(initialMinutes);
  const [state, setState] = useState<TimerState>('idle');
  const [left, setLeft] = useState(initialMinutes * 60_000); // 멈춰 있을 때 남은 ms
  const [endAt, setEndAt] = useState(0); // 도는 동안 끝나는 시각
  const [now, setNow] = useState(() => Date.now());
  const [announcement, announce] = useAnnouncer();
  const mainButton = useRef<HTMLElement>(null);
  const total = minutes * 60_000;

  useWidgetInterval(
    () => {
      const at = Date.now();
      setNow(at);
      if (at >= endAt) {
        setState('done');
        setLeft(0);
        announce(`${minutes}분 집중을 마쳤습니다. 수고하셨습니다.`);
      }
    },
    state === 'running' ? 250 : null,
  );

  const remaining = state === 'running' ? Math.max(0, endAt - now) : left;
  const seconds = Math.ceil(remaining / 1000);
  const spokenLeft = durationText(seconds, { precise: true });

  const run = (ms: number) => {
    const at = Date.now();
    setNow(at);
    setEndAt(at + ms);
    setState('running');
  };
  const main = () => {
    if (state === 'running') {
      const rest = Math.max(0, endAt - Date.now());
      setLeft(rest);
      setState('paused');
      announce(`일시정지했습니다. ${durationText(Math.ceil(rest / 1000), { precise: true })} 남았습니다.`);
    } else if (state === 'done') {
      run(total);
      announce(`${minutes}분 집중을 다시 시작합니다.`);
    } else {
      run(left);
      announce(state === 'idle' ? `${minutes}분 집중을 시작합니다.` : `다시 시작합니다. ${spokenLeft} 남았습니다.`);
    }
  };
  const reset = () => {
    // 처음부터는 누르자마자 꺼진다 — 포커스를 주 버튼(시작)으로 옮겨 둔다
    mainButton.current?.focus();
    setState('idle');
    setLeft(total);
    announce(`처음으로 되돌렸습니다. ${minutes}분.`);
  };
  const pick = (value: number) => {
    setMinutes(value);
    setState('idle');
    setLeft(value * 60_000);
    announce(`${value}분으로 맞췄습니다.`);
  };

  const done = state === 'done';
  return (
    <div className="wg-focus-timer" data-state={state}>
      <WidgetHead
        className="wg-focus-timer-head"
        label="집중"
        icon="timer"
        action={
          <Join segmented aria-label="집중 시간" className="wg-focus-timer-presets">
            {presets.map((value) => (
              <Button
                key={value}
                size="xs"
                aria-pressed={minutes === value}
                aria-label={`${value}분`}
                disabled={state === 'running'}
                onClick={() => pick(value)}
              >
                {value}
              </Button>
            ))}
          </Join>
        }
      />
      <RadialProgress
        className="wg-focus-timer-ring"
        size="var(--wg-focus-timer-ring)"
        value={done ? 100 : (remaining / total) * 100}
        color={done ? 'success' : 'primary'}
        aria-label="남은 집중 시간"
        aria-valuetext={done ? '완료' : `${spokenLeft} 남음`}
      >
        <span className="wg-focus-timer-readout">
          <span className="widget-figure wg-focus-timer-time">
            {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
          </span>
          <span key={state} className="widget-muted wg-focus-timer-state">
            {done && <Icon name="check" size={12} />}
            {STATE_LABEL[state]}
          </span>
        </span>
      </RadialProgress>
      <div className="wg-focus-timer-actions">
        <Button ref={mainButton} size="sm" color="primary" leftIcon={<Icon name={MAIN[state].icon} size={14} />} onClick={main}>
          {MAIN[state].label}
        </Button>
        <Button size="sm" variant="surface" disabled={state === 'idle'} onClick={reset}>
          처음부터
        </Button>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
