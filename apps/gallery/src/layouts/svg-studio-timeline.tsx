/*
 * SVG 스튜디오 — 캔버스 아래 애니메이션 막대. 재생 · 처음으로 · 시간, 눈금자(끌어서 옮겨 보기),
 * 레이어마다 한 줄 — 움직임 막대를 끌어 시작을, 양 끝을 끌어 길이를 바꾼다(키보드: 화살표 · Shift+화살표 · Delete).
 * 시간을 보이는 부품(눈금자 · 재생 위치 · 시간 글자)만 시계를 구독해서 재생 중에도 나머지는 다시 그리지 않는다.
 */
import { useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Button, Icon, Tooltip, TooltipShortcut } from '@neowave/core';
import { fitMotion, layerRows, motionInfo, motionSpan, seconds, type Design, type Layer, type Motion } from './svg-studio-model';
import { useClockTime, type Clock } from './svg-studio-render';

export interface SvgStudioTimelineProps {
  design: Design;
  selected: string | null;
  onSelect: (id: string) => void;
  clock: Clock;
  playing: boolean;
  onPlaying: (playing: boolean) => void;
  /** merge가 같은 바꾸기는 되돌리기 한 번으로 묶인다(끄는 동안) */
  onMotion: (id: string, motion: Motion | null, label: string, merge?: string) => void;
  onSettle: () => void;
  /** 움직임 막대 키보드 안내 */
  hintId: string;
}

type Edge = 'move' | 'start' | 'end';
const STEP = 100;

export function SvgStudioTimeline({ design, selected, onSelect, clock, playing, onPlaying, onMotion, onSettle, hintId }: SvgStudioTimelineProps) {
  const lanesRef = useRef<HTMLDivElement>(null);
  const rows = layerRows(design);
  const { total } = design;

  const drag = (event: ReactPointerEvent<HTMLButtonElement>, layer: Layer) => {
    if (event.button !== 0 || !layer.motion || !lanesRef.current) return;
    event.preventDefault();
    onSelect(layer.id);
    event.currentTarget.focus();
    const edge = ((event.target as HTMLElement).closest('[data-edge]')?.getAttribute('data-edge') ?? 'move') as Edge;
    const width = lanesRef.current.getBoundingClientRect().width;
    const from = { x: event.clientX, motion: layer.motion };
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    const move = (next: PointerEvent) => {
      const shift = ((next.clientX - from.x) / width) * total;
      const { delay, duration } = from.motion;
      const changed: Motion =
        edge === 'move'
          ? { ...from.motion, delay: delay + shift }
          : edge === 'end'
            ? { ...from.motion, duration: duration + shift }
            : { ...from.motion, delay: Math.max(0, Math.min(delay + shift, delay + duration - 200)), duration: duration + delay - Math.max(0, Math.min(delay + shift, delay + duration - 200)) };
      onMotion(layer.id, fitMotion(changed, total), edge === 'move' ? '시작 옮기기' : '길이 바꾸기', `timing:${layer.id}`);
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      onSettle();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  const keys = (event: KeyboardEvent<HTMLButtonElement>, layer: Layer) => {
    const motion = layer.motion;
    if (!motion) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onMotion(layer.id, null, '움직임 빼기');
      return;
    }
    const way = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!way) return;
    event.preventDefault();
    const next = event.shiftKey ? { ...motion, duration: motion.duration + way * STEP } : { ...motion, delay: motion.delay + way * STEP };
    onMotion(layer.id, fitMotion(next, total), event.shiftKey ? '길이 바꾸기' : '시작 옮기기', `timing:${layer.id}`);
  };

  return (
    <section className="svg-studio-timeline" aria-label="애니메이션">
      <div className="svg-studio-timeline-head">
        <Tooltip content={<TooltipShortcut label={playing ? '멈춤' : '재생'} keys={['Space']} />}>
          <Button size="sm" variant="ghost" shape="square" aria-label={playing ? '멈춤' : '재생'} aria-keyshortcuts="Space" onClick={() => onPlaying(!playing)}>
            <Icon name={playing ? 'pause' : 'play'} size={16} />
          </Button>
        </Tooltip>
        <Button
          size="sm"
          variant="ghost"
          shape="square"
          aria-label="처음으로"
          title="처음으로"
          onClick={() => {
            clock.set(0);
          }}
        >
          <Icon name="skip-back" size={16} />
        </Button>
        <TimeReadout clock={clock} total={total} />
        <span className="svg-studio-timeline-loop">
          <Icon name="repeat" size={14} aria-hidden="true" />
          반복
        </span>
      </div>
      <div className="svg-studio-timeline-body">
        <div className="svg-studio-timeline-names">
          <div className="svg-studio-timeline-corner">레이어</div>
          {rows.map(({ layer, depth }) => (
            <button
              key={layer.id}
              type="button"
              className="svg-studio-track-name"
              data-selected={selected === layer.id || undefined}
              data-hidden={layer.hidden || undefined}
              style={{ '--svg-studio-depth': depth } as React.CSSProperties}
              aria-pressed={selected === layer.id}
              onClick={() => onSelect(layer.id)}
            >
              {layer.name}
            </button>
          ))}
        </div>
        <div ref={lanesRef} className="svg-studio-timeline-lanes">
          <Ruler clock={clock} total={total} onScrubStart={() => onPlaying(false)} />
          {rows.map(({ layer }) => {
            const span = layer.motion && motionSpan(layer.motion, total);
            return (
              <div
                key={layer.id}
                className="svg-studio-track"
                data-selected={selected === layer.id || undefined}
                onPointerDown={(event) => {
                  if (event.target === event.currentTarget) onSelect(layer.id);
                }}
              >
                {layer.motion && span && (
                  <button
                    type="button"
                    className="svg-studio-clip"
                    data-selected={selected === layer.id || undefined}
                    style={{ left: `${(span.from / total) * 100}%`, width: `${((span.to - span.from) / total) * 100}%` }}
                    aria-label={`${layer.name}: ${motionInfo(layer.motion.preset).label}, ${seconds(layer.motion.delay)}부터 ${seconds(layer.motion.duration)}`}
                    aria-describedby={hintId}
                    onPointerDown={(event) => drag(event, layer)}
                    onKeyDown={(event) => keys(event, layer)}
                    onKeyUp={onSettle}
                    onFocus={() => onSelect(layer.id)}
                  >
                    <span className="svg-studio-clip-edge" data-edge="start" aria-hidden="true" />
                    <span className="svg-studio-clip-label">{motionInfo(layer.motion.preset).label}</span>
                    <span className="svg-studio-clip-edge" data-edge="end" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
          <Playhead clock={clock} total={total} />
        </div>
      </div>
    </section>
  );
}

function TimeReadout({ clock, total }: { clock: Clock; total: number }) {
  const time = useClockTime(clock);
  return (
    <span className="svg-studio-time">
      <strong>{seconds(time)}</strong> / {seconds(total)}
    </span>
  );
}

function Playhead({ clock, total }: { clock: Clock; total: number }) {
  const time = useClockTime(clock);
  return <div className="svg-studio-playhead" style={{ '--svg-studio-at': time / total } as React.CSSProperties} aria-hidden="true" />;
}

/** 눈금자 — 1초마다 글자, 0.25초마다 눈금. 끌거나 화살표로 재생 위치를 옮긴다(옮기면 멈춘다) */
function Ruler({ clock, total, onScrubStart }: { clock: Clock; total: number; onScrubStart: () => void }) {
  const time = useClockTime(clock);
  const labels = Array.from({ length: Math.floor(total / 1000) + 1 }, (_, index) => index);
  const seek = (event: ReactPointerEvent<HTMLDivElement> | PointerEvent, box: DOMRect) =>
    clock.set(Math.max(0, Math.min(total - 1, ((event.clientX - box.left) / box.width) * total)));

  return (
    <div
      className="svg-studio-ruler"
      role="slider"
      tabIndex={0}
      aria-label="재생 위치"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.round(time / STEP) * STEP}
      aria-valuetext={seconds(time)}
      style={{ '--svg-studio-major': `${(1000 / total) * 100}%`, '--svg-studio-minor': `${(250 / total) * 100}%` } as React.CSSProperties}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        onScrubStart();
        const target = event.currentTarget;
        const box = target.getBoundingClientRect();
        target.setPointerCapture(event.pointerId);
        seek(event, box);
        const move = (next: PointerEvent) => seek(next, box);
        const up = () => {
          target.removeEventListener('pointermove', move);
          target.removeEventListener('pointerup', up);
          target.removeEventListener('pointercancel', up);
        };
        target.addEventListener('pointermove', move);
        target.addEventListener('pointerup', up);
        target.addEventListener('pointercancel', up);
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 500 : STEP;
        const next =
          event.key === 'ArrowRight' || event.key === 'ArrowUp'
            ? time + step
            : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
              ? time - step
              : event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? total - 1
                  : null;
        if (next === null) return;
        event.preventDefault();
        onScrubStart();
        clock.set(Math.max(0, Math.min(total - 1, Math.round(next / STEP) * STEP)));
      }}
    >
      {labels.map((second) => (
        <span
          key={second}
          className="svg-studio-ruler-label"
          // 처음 글자는 눈금 오른쪽, 끝 글자는 왼쪽, 나머지는 눈금 가운데
          style={{ left: `${((second * 1000) / total) * 100}%`, translate: second === 0 ? undefined : second * 1000 >= total ? '-100%' : '-50%' }}
          aria-hidden="true"
        >
          {second}초
        </span>
      ))}
    </div>
  );
}
