import { useState } from 'react';
import { AppBar, BottomSheet, Button, Carousel, Icon, Progress } from '@neowave/core';
import {
  MUSIC_TOTAL,
  MUSIC_TRACKS,
  MusicArt,
  MusicControls,
  MusicCover,
  MusicMeta,
  MusicPlayGlyph,
  MusicSeek,
  MusicTrackList,
  MusicVolume,
  useMusicPlayer,
} from '../modules/music-player-parts';
import { LiveRegion } from '../shared/announce';
import { MobileApp, MobileBody, MobileSection } from './mobile-app';
import './mb-music.css';

/**
 * NW-MB-MUSIC — 음악. 음악 플레이어 모듈의 부품(재생 상태 훅 · 레코드 · 재생 위치 · 조작 · 음량 · 재생 목록)을
 * 휴대폰 배치로: 최근 들은 앨범 선반(가로로 넘김) + 재생 목록, 아래에는 미니 플레이어(진행 막대 · 재생 · 다음 곡),
 * 미니 플레이어를 누르면 전체 화면 플레이어가 아래에서 올라온다(끌어내리면 닫힘). 소리는 나지 않는다.
 */
export function MusicScreen() {
  const player = useMusicPlayer();
  const [open, setOpen] = useState(false);
  const { track } = player;
  const albums = MUSIC_TRACKS.map((item, index) => ({ item, index })).filter(({ item }) => !item.unavailable);

  return (
    <MobileApp
      className="mb-music"
      appBar={<AppBar title="음악" large />}
      bottomBar={
        <div className="mb-music-mini">
          <Progress size="xs" className="mb-music-mini-progress" value={(player.elapsed / track.duration) * 100} aria-hidden="true" />
          <button type="button" className="mb-music-mini-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <MusicCover art={track.art} className="mb-music-mini-cover" />
            <span className="mb-music-mini-text">
              <strong>{track.title}</strong>
              <span>{track.artist}</span>
            </span>
            <span className="nw-sr-only">— 플레이어 열기{player.playing ? ', 재생 중' : ''}</span>
          </button>
          <Button variant="ghost" shape="circle" className="mb-music-mini-play" aria-label={player.playing ? '일시정지' : '재생'} onClick={player.togglePlay}>
            <MusicPlayGlyph playing={player.playing} />
          </Button>
          <Button variant="ghost" shape="circle" aria-label="다음 곡" onClick={player.next}>
            <Icon name="skip-forward" size={20} />
          </Button>
        </div>
      }
    >
      <MobileBody>
        <MobileSection title="최근 들은 앨범" box="none">
          <Carousel
            className="mb-music-shelf"
            aria-label="최근 들은 앨범"
            snap="start"
            items={albums.map(({ item, index }) => ({
              id: item.id,
              content: (
                <button
                  type="button"
                  className="mb-music-album"
                  aria-current={index === player.index ? 'true' : undefined}
                  onClick={() => player.playAt(index)}
                >
                  <MusicCover art={item.art} className="mb-music-album-cover" />
                  <span className="mb-music-album-title">{item.album}</span>
                  <span className="mb-music-album-artist">{item.artist}</span>
                </button>
              ),
            }))}
          />
        </MobileSection>
        <MobileSection title="재생 목록" description={`${MUSIC_TRACKS.length}곡 · ${Math.round(MUSIC_TOTAL / 60)}분`} box="flush">
          <MusicTrackList player={player} title={null} variant="plain" />
        </MobileSection>
      </MobileBody>

      <BottomSheet open={open} onClose={() => setOpen(false)} height="full" aria-label="지금 재생 중">
        <div className="music-player-now mb-music-now" tabIndex={-1} onKeyDown={player.onKeyDown}>
          <MusicArt player={player} className="mb-music-art" />
          <div className="music-player-main">
            <MusicMeta player={player} />
            <MusicSeek player={player} size="sm" />
            <MusicControls player={player} />
            <MusicVolume player={player} />
          </div>
        </div>
      </BottomSheet>
      <LiveRegion message={player.announcement} />
    </MobileApp>
  );
}
