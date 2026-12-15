import './wg-voice-memo.css';
import { useRef, useState } from 'react';
import { Button, Icon, Sparkline, Status } from '@neowave/core';
import { josa } from '../shared/josa';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { prefersReducedMotion } from '../shared/motion';
import { duration, durationText } from '../shared/time';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface VoiceMemo {
  /** 메모 번호(메모 1 · 메모 2 …) */
  id: number;
  /** 길이(초) */
  seconds: number;
}

export interface VoiceMemoWidgetProps {
  /** 이미 녹음한 메모(오래된 것부터) */
  initialMemos?: VoiceMemo[];
}

const BARS = 32;
const FLAT = Array.from({ length: BARS }, () => 0.04);
const DEMO: VoiceMemo[] = [
  { id: 1, seconds: 48 },
  { id: 2, seconds: 95 },
  { id: 3, seconds: 12 },
];

/** 말소리처럼 — 대개 크고 가끔 숨 쉬듯 잦아든다 */
const level = () => (Math.random() < 0.18 ? 0.08 + Math.random() * 0.2 : 0.3 + Math.random() * 0.7);
/** "00:12" — 녹음 중 시간 */
const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * 음성 메모 — 녹음 버튼을 누르면 파형(Sparkline 막대, 가운데 정렬)이 오른쪽에서 흘러들고 시간이 흐른다.
 * 멈추면 메모로 저장되고 마지막 메모와 개수가 보인다. 마지막 메모를 지울 수 있다. 소리는 녹음하지 않는다.
 */
export function VoiceMemoWidget({ initialMemos = DEMO }: VoiceMemoWidgetProps) {
  const [memos, setMemos] = useState(initialMemos);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [levels, setLevels] = useState(FLAT);
  const [announcement, announce] = useAnnouncer();
  const recordRef = useRef<HTMLElement>(null);
  const recording = startedAt !== null;
  const elapsed = recording ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const last = memos.length ? memos[memos.length - 1] : null;

  useWidgetInterval(
    () => {
      setNow(Date.now());
      setLevels((list) => [...list.slice(1), level()]);
    },
    // 동작을 줄이면 파형이 0.5초에 한 칸씩 흐른다
    recording ? (prefersReducedMotion() ? 500 : 120) : null,
  );

  const start = () => {
    const at = Date.now();
    setStartedAt(at);
    setNow(at);
    setLevels(FLAT);
    announce('녹음을 시작합니다.');
  };
  const stop = () => {
    const seconds = startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000);
    setStartedAt(null);
    if (seconds < 1) {
      announce('1초보다 짧아 저장하지 않았습니다.');
      return;
    }
    const id = (last?.id ?? 0) + 1;
    setMemos([...memos, { id, seconds }]);
    announce(`${josa(`메모 ${id}`, '을/를')} 저장했습니다. ${durationText(seconds, { precise: true })}.`);
  };
  const remove = () => {
    if (!last) return;
    const rest = memos.slice(0, -1);
    setMemos(rest);
    announce(`${josa(`메모 ${last.id}`, '을/를')} 지웠습니다.`);
    // 지운 버튼이 사라지면(남은 메모 없음) 녹음 버튼으로
    if (!rest.length) recordRef.current?.focus();
  };

  return (
    <div className="wg-voice-memo" data-recording={recording ? '' : undefined}>
      <WidgetHead className="wg-voice-memo-head" label="음성 메모" icon="mic" action={<span className="widget-muted">{memos.length}개</span>} />
      <Sparkline
        className="wg-voice-memo-wave"
        variant="bar"
        align="center"
        values={recording ? levels : FLAT}
        min={0}
        max={1}
        color={recording ? 'error' : 'neutral'}
        height="100%"
        aria-hidden="true"
      />
      <span className="widget-figure wg-voice-memo-time">{clock(elapsed)}</span>
      <p className="wg-voice-memo-memo">
        {recording ? (
          <>
            <Status color="error" size="sm" pulse aria-hidden="true" />
            <span className="wg-voice-memo-state">녹음 중</span>
          </>
        ) : last ? (
          <>
            <span className="wg-voice-memo-last">
              메모 {last.id} · {duration(last.seconds)}
            </span>
            <Button variant="ghost" shape="circle" size="xs" aria-label={`메모 ${last.id} 지우기`} onClick={remove}>
              <Icon name="trash-2" size={13} />
            </Button>
          </>
        ) : (
          <span className="wg-voice-memo-last">메모가 없습니다</span>
        )}
      </p>
      <span className="wg-voice-memo-record">
        <Button
          ref={recordRef}
          shape="circle"
          size="xl"
          color={recording ? 'error' : 'primary'}
          aria-label={recording ? '녹음 멈추고 저장' : '녹음 시작'}
          onClick={recording ? stop : start}
        >
          <Icon name={recording ? 'square' : 'mic'} size={20} fill={recording ? 'currentColor' : 'none'} />
        </Button>
      </span>
      <LiveRegion message={announcement} />
    </div>
  );
}
