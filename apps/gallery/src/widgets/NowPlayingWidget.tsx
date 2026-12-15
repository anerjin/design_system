import './wg-now-playing.css';
import { useState } from 'react';
import { Button, Icon, Range, Sparkline } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { prefersReducedMotion } from '../shared/motion';
import { duration, durationText } from '../shared/time';
import { MusicCover, MusicPlayGlyph, useMusicPlayer } from '../modules/music-player-parts';
import { useWidgetInterval } from './widget-parts';

export interface NowPlayingWidgetProps {
  /** 처음부터 좋아요한 곡 id(MUSIC_TRACKS) */
  initialLiked?: string[];
}

const BANDS = 14;
const QUIET = Array.from({ length: BANDS }, () => 0.08);

/** 음악처럼 저음이 높은 이퀄라이저 한 장면 */
const frame = () => Array.from({ length: BANDS }, (_, index) => (0.92 - (index / BANDS) * 0.42) * (0.3 + 0.7 * Math.random()));

const spoken = (seconds: number) => durationText(seconds, { precise: true });

/**
 * 지금 재생 중 — 도는 음반(라벨은 앨범 표지), 곡 · 아티스트 · 좋아요, 움직이는 이퀄라이저(Sparkline 막대),
 * 재생 위치(Range로 옮긴다), 이전 · 재생 · 다음. 재생 상태는 음악 플레이어 모듈의 useMusicPlayer를 그대로 쓴다(소리는 없다).
 * 넓은 타일은 음반이 왼쪽 높이를 다 쓰고, 정사각형은 작은 음반 옆에 곡 이름을 둔다.
 */
export function NowPlayingWidget({ initialLiked = [] }: NowPlayingWidgetProps) {
  const player = useMusicPlayer();
  const { track, playing, elapsed } = player;
  const [liked, setLiked] = useState<ReadonlySet<string>>(() => new Set(initialLiked));
  const [levels, setLevels] = useState(QUIET);
  // 동작을 줄이면 막대가 1초에 한 번만 바뀐다
  useWidgetInterval(() => setLevels(frame()), playing ? (prefersReducedMotion() ? 1000 : 150) : null);
  const isLiked = liked.has(track.id);
  const toggleLike = () =>
    setLiked((current) => {
      const next = new Set(current);
      if (next.has(track.id)) next.delete(track.id);
      else next.add(track.id);
      return next;
    });

  return (
    <div className="wg-now-playing">
      <div className="wg-now-playing-art" aria-hidden="true">
        <span className="wg-now-playing-disc" data-playing={playing ? '' : undefined}>
          <MusicCover art={track.art} className="wg-now-playing-label" />
        </span>
      </div>
      <div key={track.id} className="wg-now-playing-meta">
        <span className="widget-label">{track.album}</span>
        <strong className="wg-now-playing-title">{track.title}</strong>
        <span className="wg-now-playing-artist">{track.artist}</span>
      </div>
      <Button
        className="wg-now-playing-like"
        variant="ghost"
        shape="circle"
        size="sm"
        color="primary"
        pressed={isLiked}
        aria-label={`좋아요: ${track.title}`}
        onClick={toggleLike}
      >
        <Icon name="heart" size={16} />
      </Button>
      <Sparkline
        className="wg-now-playing-eq"
        variant="bar"
        values={playing ? levels : QUIET}
        min={0}
        max={1}
        color="primary"
        height="100%"
        aria-hidden="true"
      />
      <div className="wg-now-playing-seek">
        <span className="wg-now-playing-time">{duration(elapsed)}</span>
        <Range
          size="xs"
          min={0}
          max={track.duration}
          step={1}
          value={Math.floor(elapsed)}
          aria-label="재생 위치"
          aria-valuetext={`${spoken(elapsed)} / 전체 ${spoken(track.duration)}`}
          onChange={(event) => player.seek(Number(event.target.value))}
        />
        <span className="wg-now-playing-time">{duration(track.duration)}</span>
      </div>
      <div className="wg-now-playing-controls">
        <Button variant="ghost" shape="circle" size="sm" aria-label="이전 곡" onClick={player.previous}>
          <Icon name="skip-back" size={16} />
        </Button>
        <Button color="primary" shape="circle" aria-label={playing ? '일시정지' : '재생'} onClick={player.togglePlay}>
          <MusicPlayGlyph playing={playing} />
        </Button>
        <Button variant="ghost" shape="circle" size="sm" aria-label="다음 곡" onClick={player.next}>
          <Icon name="skip-forward" size={16} />
        </Button>
      </div>
      <LiveRegion message={player.announcement} />
    </div>
  );
}
