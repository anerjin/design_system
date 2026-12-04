/**
 * 비디오 에디터 — 미리보기(무대 + 재생 컨트롤). owner: agent-v.
 * 무대는 재생 헤드 아래의 클립을 그린다: 장면 그림 + 텍스트 + 필터·변형·전환.
 * 매 프레임 바뀌는 시간은 TimeStore에서 읽어 이 컴포넌트만 다시 그린다.
 */
import { memo, type CSSProperties } from 'react';
import { Badge, Button, Icon, Range, Tooltip, TooltipShortcut } from '@neowave/core';
import { SceneArt } from './video-editor-art';
import {
  ASPECTS,
  clipEnd,
  formatTimecode,
  useTime,
  waveAmp,
  type AspectRatio,
  type Clip,
  type Doc,
  type TimeStore,
} from './video-editor-model';

const TEXT_STYLE = {
  title: 'video-editor-text--title',
  lower: 'video-editor-text--lower',
  credits: 'video-editor-text--credits',
} as const;

const ALIGN = {
  left: 'video-editor-text--left',
  center: 'video-editor-text--center',
  right: 'video-editor-text--right',
} as const;

/** 시간 t에서 보이는 비디오 트랙 클립 — 아래(V1)부터 위(V2)로 */
export function layersAt(doc: Doc, t: number): Clip[] {
  const out: Clip[] = [];
  for (const trackId of ['V1', 'V2'] as const) {
    const track = doc.tracks.find((tr) => tr.id === trackId);
    if (!track || track.hidden) continue;
    const clip = doc.clips.find((c) => c.trackId === trackId && t >= c.start && t < clipEnd(c));
    if (clip) out.push(clip);
  }
  return out;
}

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

/** 전환(시작·끝)의 현재 값 — 불투명도 배수와 가로 이동(화면 폭 비율) */
function transitionAt(clip: Clip, local: number): { fade: number; slide: number } {
  let fade = 1;
  let slide = 0;
  if (clip.inT !== 'none' && local < clip.inDur) {
    const p = Math.max(0, local / clip.inDur);
    if (clip.inT === 'fade') fade *= p;
    else slide = -(1 - easeOut(p));
  }
  const left = clip.duration - local;
  if (clip.outT !== 'none' && left < clip.outDur) {
    const p = Math.max(0, left / clip.outDur);
    if (clip.outT === 'fade') fade *= p;
    else slide = 1 - easeOut(p);
  }
  return { fade, slide };
}

function Layer({ clip, t }: { clip: Clip; t: number }) {
  const local = t - clip.start;
  const { fade, slide } = transitionAt(clip, local);
  const f = clip.filters;
  const inner = {
    '--x': clip.x,
    '--y': clip.y,
    '--s': clip.scale / 100,
    '--r': `${clip.rotation}deg`,
    '--o': clip.opacity / 100,
    '--gs': `${f.grayscale}%`,
    '--ct': `${f.contrast}%`,
    '--br': `${f.brightness}%`,
    '--bl': f.blur,
    '--iv': `${f.invert}%`,
    '--vg': f.vignette / 100,
  } as CSSProperties;
  return (
    <div
      className="video-editor-layer"
      data-kind={clip.kind}
      style={{ opacity: fade, transform: slide ? `translateX(${(slide * 100).toFixed(2)}%)` : undefined }}
    >
      <div className="video-editor-layer__inner" style={inner}>
        {clip.kind === 'text' && clip.text ? (
          <p
            className={['video-editor-text', TEXT_STYLE[clip.text.style], ALIGN[clip.text.align]].join(' ')}
            style={{ '--fs': clip.text.size } as CSSProperties}
          >
            <span>{clip.text.content || ' '}</span>
          </p>
        ) : (
          <SceneArt art={clip.art} t={clip.offset + local * clip.speed} className="video-editor-layer__art" />
        )}
        <span className="video-editor-layer__vignette" />
      </div>
    </div>
  );
}

interface StageProps {
  doc: Doc;
  time: TimeStore;
  aspect: AspectRatio;
  guides: boolean;
}

/** 무대 — 비율이 바뀌면 프레임의 폭·높이가 함께 바뀌며 부드럽게 다시 짜인다 */
export const Stage = memo(function Stage({ doc, time, aspect, guides }: StageProps) {
  const t = useTime(time);
  const layers = layersAt(doc, t);
  const meta = ASPECTS[aspect];
  return (
    <div className="video-editor-stage" data-theme="neowave-dark">
      <div
        className="video-editor-frame"
        style={{ '--ratio': meta.ratio } as CSSProperties}
        data-aspect={aspect}
        role="img"
        aria-label={`미리보기 화면 ${formatTimecode(t)}: ${layers.length ? layers.map((c) => (c.kind === 'text' && c.text ? `${c.name} "${c.text.content}"` : c.name)).join(', ') : '클립 없음'}`}
      >
        {layers.length === 0 && (
          <div className="video-editor-frame__empty">
            <Icon name="image" size={22} />
            <span>이 구간에는 클립이 없습니다</span>
          </div>
        )}
        {layers.map((clip) => (
          <Layer key={clip.id} clip={clip} t={t} />
        ))}
        {guides && (
          <div className="video-editor-guides" aria-hidden="true">
            <span className="video-editor-guides__action" />
            <span className="video-editor-guides__title" />
            <span className="video-editor-guides__cross" />
          </div>
        )}
      </div>
      <Badge size="sm" variant="soft" className="video-editor-stage__badge">
        {aspect} · {meta.w}×{meta.h} · 30fps
      </Badge>
    </div>
  );
});

/** 현재 위치 / 전체 길이 — 고정폭 숫자 */
export function Timecode({ time, end }: { time: TimeStore; end: number }) {
  const t = useTime(time);
  return (
    <p className="video-editor-timecode" aria-label={`현재 위치 ${formatTimecode(t)}, 전체 ${formatTimecode(end)}`}>
      <span className="video-editor-timecode__now">{formatTimecode(t)}</span>
      <span className="video-editor-timecode__total" aria-hidden="true">
        {formatTimecode(end)}
      </span>
    </p>
  );
}

/** 오디오 레벨 미터 — 재생 헤드 아래 오디오 클립의 파형 크기 × 볼륨 */
function Meter({ doc, time, volume, muted, playing }: { doc: Doc; time: TimeStore; volume: number; muted: boolean; playing: boolean }) {
  const t = useTime(time);
  let level = 0;
  if (playing && !muted) {
    for (const c of doc.clips) {
      if (c.kind !== 'audio' || t < c.start || t >= clipEnd(c)) continue;
      const track = doc.tracks.find((tr) => tr.id === c.trackId);
      if (!track || track.muted) continue;
      const local = t - c.start;
      let gain = c.volume / 100;
      if (c.fadeIn && local < c.fadeIn) gain *= local / c.fadeIn;
      if (c.fadeOut && c.duration - local < c.fadeOut) gain *= (c.duration - local) / c.fadeOut;
      level = Math.max(level, waveAmp(c.art, c.offset + local * c.speed) * gain);
    }
    level *= volume / 100;
  }
  const l = Math.min(1, level);
  const r = Math.min(1, level * 0.92);
  return (
    <span className="video-editor-meter" aria-hidden="true" style={{ '--l': l.toFixed(3), '--r': r.toFixed(3) } as CSSProperties}>
      <span />
      <span />
    </span>
  );
}

interface TransportProps {
  doc: Doc;
  time: TimeStore;
  end: number;
  rate: number;
  loop: boolean;
  volume: number;
  muted: boolean;
  guides: boolean;
  compact?: boolean;
  onTogglePlay: () => void;
  onStep: (frames: number) => void;
  onJump: (to: 'start' | 'end') => void;
  onLoop: () => void;
  onVolume: (v: number) => void;
  onMute: () => void;
  onGuides: () => void;
}

export function Transport(props: TransportProps) {
  const { doc, time, end, rate, loop, volume, muted, guides, compact, onTogglePlay, onStep, onJump, onLoop, onVolume, onMute, onGuides } = props;
  const playing = rate !== 0;
  const shuttle = playing && rate !== 1 ? `${rate < 0 ? '◀' : '▶'} ${Math.abs(rate)}×` : null;
  return (
    <div className="video-editor-transport" role="group" aria-label="재생 컨트롤">
      <Timecode time={time} end={end} />
      <div className="video-editor-transport__main">
        {!compact && (
          <Tooltip className="video-editor-transport__extra" content={<TooltipShortcut label="처음으로" keys={['Home']} />}>
            <Button variant="ghost" size="sm" shape="square" aria-label="처음으로" onClick={() => onJump('start')}>
              <Icon name="skip-back" size={16} />
            </Button>
          </Tooltip>
        )}
        <Tooltip content={<TooltipShortcut label="이전 프레임" keys={['←']} />}>
          <Button variant="ghost" size="sm" shape="square" aria-label="이전 프레임" onClick={() => onStep(-1)}>
            <Icon name="chevron-left" size={18} />
          </Button>
        </Tooltip>
        <Tooltip content={<TooltipShortcut label={playing ? '일시정지' : '재생'} keys={['Space']} />}>
          <Button
            color="primary"
            size="md"
            shape="circle"
            className="video-editor-play"
            aria-label={playing ? '일시정지' : '재생'}
            data-playing={playing || undefined}
            onClick={onTogglePlay}
          >
            <span className="video-editor-play__icon video-editor-play__icon--play">
              <Icon name="play" size={18} />
            </span>
            <span className="video-editor-play__icon video-editor-play__icon--pause">
              <Icon name="pause" size={18} />
            </span>
          </Button>
        </Tooltip>
        <Tooltip content={<TooltipShortcut label="다음 프레임" keys={['→']} />}>
          <Button variant="ghost" size="sm" shape="square" aria-label="다음 프레임" onClick={() => onStep(1)}>
            <Icon name="chevron-right" size={18} />
          </Button>
        </Tooltip>
        {!compact && (
          <Tooltip className="video-editor-transport__extra" content={<TooltipShortcut label="끝으로" keys={['End']} />}>
            <Button variant="ghost" size="sm" shape="square" aria-label="끝으로" onClick={() => onJump('end')}>
              <Icon name="skip-forward" size={16} />
            </Button>
          </Tooltip>
        )}
      </div>
      <div className="video-editor-transport__side">
        {shuttle && (
          <Badge size="sm" variant="soft" className="video-editor-shuttle" aria-label={`재생 속도 ${rate}배`}>
            {shuttle}
          </Badge>
        )}
        <Tooltip content="반복 재생">
          <Button variant="ghost" size="sm" shape="square" aria-label="반복 재생" aria-pressed={loop} active={loop} onClick={onLoop}>
            <Icon name="repeat" size={16} />
          </Button>
        </Tooltip>
        {!compact && (
          <div className="video-editor-volume">
            <Button variant="ghost" size="sm" shape="square" aria-label={muted ? '소리 켜기' : '음소거'} aria-pressed={muted} onClick={onMute}>
              <Icon name={muted || volume === 0 ? 'volume-x' : 'volume-2'} size={16} />
            </Button>
            <Range
              size="xs"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              aria-label="미리보기 볼륨"
              aria-valuetext={`${muted ? 0 : volume}%`}
              onChange={(e) => onVolume(Number(e.target.value))}
              className="video-editor-volume__range"
            />
            <Meter doc={doc} time={time} volume={volume} muted={muted} playing={playing} />
          </div>
        )}
        {!compact && (
          <Tooltip className="video-editor-transport__extra" content="안전 영역 가이드" placement="top">
            <Button variant="ghost" size="sm" shape="square" aria-label="안전 영역 가이드" aria-pressed={guides} active={guides} onClick={onGuides}>
              <Icon name="grid-2x2" size={16} />
            </Button>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
