import { useId } from 'react';
import { Kbd } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { MusicArt, MusicControls, MusicMeta, MusicSeek, MusicTrackList, MusicVolume, useMusicPlayer } from './music-player-parts';

/**
 * 음악 플레이어 — 슬리브에서 나와 도는 레코드, 재생 위치 · 셔플 · 반복 · 음량, 재생 목록(재생할 수 없는 곡 포함).
 * 부품과 재생 상태는 music-player-parts(모바일 음악 화면도 같이 쓴다).
 */
export function MusicPlayerModule() {
  const uid = useId();
  const player = useMusicPlayer();

  return (
    <section
      className="music-player"
      aria-label={`음악 플레이어: ${player.track.title}`}
      aria-describedby={`${uid}-keys`}
      tabIndex={0}
      onKeyDown={player.onKeyDown}
    >
      <div className="music-player-now">
        <MusicArt player={player} />
        <div className="music-player-main">
          <MusicMeta player={player} titleId={`${uid}-title`} />
          <MusicSeek player={player} />
          <MusicControls player={player} />
          <MusicVolume player={player} />
        </div>
      </div>

      <p id={`${uid}-keys`} className="music-player-keys module-small">
        <span>
          <Kbd size="xs">Space</Kbd> 재생·일시정지
        </span>
        <span>
          <Kbd size="xs">←</Kbd>
          <Kbd size="xs">→</Kbd> 5초 이동
        </span>
        <span>
          <Kbd size="xs">M</Kbd> 음소거
        </span>
      </p>

      <MusicTrackList player={player} />
      <LiveRegion message={player.announcement} />
    </section>
  );
}
