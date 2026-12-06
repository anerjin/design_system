import './music-player.css';
import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Badge, Button, Highlight, Icon, List, Range, type IconName } from '@neowave/core';
import { useAnnouncer } from '../shared/announce';
import { duration, durationText } from '../shared/time';

/**
 * 음악 플레이어 부품 — 재생 상태 훅(useMusicPlayer)과 그 상태를 그리는 조각들.
 * MusicPlayerModule(카드 한 장)과 모바일 음악 화면(NW-MB-MUSIC: 미니 플레이어 + 전체 화면 플레이어)이 같이 쓴다.
 * 소리는 내지 않는다 — 재생 시계만 흉내 낸다.
 */

/* ---- Data ------------------------------------------------------------ */

export type MusicArtPattern = 'rings' | 'waves' | 'rain' | 'grid' | 'dots' | 'sun';
export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  /** 초 */
  duration: number;
  art: MusicArtPattern;
  /** 라이선스: 목록에는 있지만 이 지역에서 재생할 수 없다 */
  unavailable?: boolean;
}
export type MusicRepeat = 'off' | 'all' | 'one';

export const MUSIC_TRACKS: MusicTrack[] = [
  { id: 't1', title: '새벽의 끝에서', artist: '윤하늘', album: '푸른 시간', duration: 204, art: 'rings' },
  { id: 't2', title: '여름밤 산책', artist: '오늘의 온도', album: '여름밤', duration: 187, art: 'waves' },
  { id: 't3', title: '창가에 내린 비', artist: '이도담', album: '비의 기록', duration: 231, art: 'rain' },
  { id: 't4', title: '오래된 필름', artist: '김로운', album: '노스탤지어', duration: 198, art: 'grid' },
  { id: 't5', title: '다정한 소음', artist: '모노 플랜트', album: 'Low Light', duration: 256, art: 'dots', unavailable: true },
  { id: 't6', title: '돌아오는 길', artist: '한여울', album: '정류장', duration: 175, art: 'sun' },
];
export const MUSIC_TOTAL = MUSIC_TRACKS.reduce((sum, track) => sum + track.duration, 0);

/** Transport icons come from the registry. Play/pause and the speaker are drawn glyphs that morph. */
const ICON: Record<'prev' | 'next' | 'shuffle' | 'repeat', IconName> = {
  prev: 'skip-back',
  next: 'skip-forward',
  shuffle: 'shuffle',
  repeat: 'repeat',
};
const REPEAT_LABEL: Record<MusicRepeat, string> = { off: '반복 끔', all: '전체 반복', one: '한 곡 반복' };
const NEXT_REPEAT: Record<MusicRepeat, MusicRepeat> = { off: 'all', all: 'one', one: 'off' };

const spoken = (seconds: number) => durationText(seconds, { precise: true });

/** Next playable index in a direction, wrapping around; null when nothing else can play */
function step(from: number, direction: 1 | -1) {
  for (let i = 1; i <= MUSIC_TRACKS.length; i += 1) {
    const index = (from + direction * i + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    if (!MUSIC_TRACKS[index].unavailable) return index;
  }
  return null;
}
function randomOther(from: number) {
  const pool = MUSIC_TRACKS.map((_, i) => i).filter((i) => i !== from && !MUSIC_TRACKS[i].unavailable);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : from;
}

/* ---- State ----------------------------------------------------------- */

/** 재생 상태 하나 — 곡 · 위치 · 음량 · 셔플 · 반복과 그 동작, 알림 문구(LiveRegion에 넘긴다) */
export function useMusicPlayer() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(38);
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<MusicRepeat>('off');
  const [announcement, announce] = useAnnouncer();
  const track = MUSIC_TRACKS[index];

  // Simulated playback clock (no audio): advance by real elapsed time while playing
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - last) / 1000;
      last = now;
      setElapsed((value) => value + delta);
    }, 250);
    return () => window.clearInterval(timer);
  }, [playing]);

  // End of track: repeat one, move on, or stop after the last track
  useEffect(() => {
    if (elapsed < track.duration) return;
    if (repeat === 'one') {
      setElapsed(0);
      return;
    }
    const next = shuffle ? randomOther(index) : step(index, 1);
    const wrapped = next === null || (!shuffle && next <= index);
    if (next === null || (wrapped && repeat === 'off')) {
      setPlaying(false);
      setElapsed(0);
      announce('재생 목록을 모두 들었어요');
      return;
    }
    setIndex(next);
    setElapsed(0);
    announce(`재생 중: ${MUSIC_TRACKS[next].title}, ${MUSIC_TRACKS[next].artist}`);
  }, [elapsed, track.duration, repeat, shuffle, index]);

  const go = (next: number | null, play = playing) => {
    if (next === null) return;
    setIndex(next);
    setElapsed(0);
    if (play) announce(`재생 중: ${MUSIC_TRACKS[next].title}, ${MUSIC_TRACKS[next].artist}`);
  };
  const previous = () => {
    // Like most players: first press restarts the song
    if (elapsed > 3) setElapsed(0);
    else go(step(index, -1));
  };
  const next = () => go(shuffle ? randomOther(index) : step(index, 1));
  const togglePlay = () => {
    setPlaying((value) => !value);
    announce(playing ? '일시정지' : `재생 중: ${track.title}, ${track.artist}`);
  };
  /** 목록에서 곡을 고를 때 — 지금 곡이면 재생 · 일시정지, 아니면 그 곡부터 재생 */
  const playAt = (i: number) => {
    if (MUSIC_TRACKS[i]?.unavailable) return;
    if (i === index) togglePlay();
    else {
      go(i, true);
      setPlaying(true);
    }
  };
  const seek = (seconds: number) => setElapsed(Math.min(Math.max(0, seconds), track.duration - 0.5));
  const toggleMute = () => {
    if (muted || volume === 0) {
      setMuted(false);
      if (volume === 0) setVolume(40);
    } else setMuted(true);
  };
  const changeVolume = (value: number) => {
    setVolume(value);
    setMuted(value === 0);
  };

  const level: 0 | 1 | 2 = muted || volume === 0 ? 0 : volume < 50 ? 1 : 2;

  // Player shortcuts. Space / arrows only on the player itself (and Space on its sliders) so buttons keep
  // their own Space activation; M mutes from anywhere inside.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const onRoot = target === event.currentTarget;
    const onRange = target instanceof HTMLInputElement && target.type === 'range';
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === ' ' && (onRoot || onRange)) {
      event.preventDefault();
      togglePlay();
    } else if (event.key === 'm' || event.key === 'M') {
      toggleMute();
    } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && onRoot) {
      event.preventDefault();
      seek(elapsed + (event.key === 'ArrowLeft' ? -5 : 5));
    }
  };

  return {
    index,
    track,
    playing,
    elapsed,
    volume: muted ? 0 : volume,
    level,
    shuffle,
    repeat,
    announcement,
    togglePlay,
    previous,
    next,
    playAt,
    seek,
    toggleMute,
    changeVolume,
    toggleShuffle: () => setShuffle((value) => !value),
    cycleRepeat: () => setRepeat((value) => NEXT_REPEAT[value]),
    onKeyDown,
  };
}
export type MusicPlayer = ReturnType<typeof useMusicPlayer>;

/* ---- Pieces ---------------------------------------------------------- */

/** Drawn speaker: 0 = muted (cross), 1 = one wave, 2 = two waves */
function Speaker({ level }: { level: 0 | 1 | 2 }) {
  return (
    <span className="music-player-speaker" data-level={level} aria-hidden="true">
      <span className="music-player-speaker-cone" />
      <span className="music-player-speaker-wave" />
      <span className="music-player-speaker-wave" />
      <span className="music-player-speaker-cross" />
    </span>
  );
}

export function MusicEqualizer({ playing }: { playing: boolean }) {
  return (
    <span className="music-player-eq" data-playing={playing ? '' : undefined} aria-hidden="true">
      {[0, 1, 2, 3].map((bar) => (
        <span key={bar} style={{ '--bar': bar } as CSSProperties} />
      ))}
    </span>
  );
}

/** 재생 · 일시정지 모양(삼각형 ↔ 막대 둘) — 재생 버튼 안에 */
export function MusicPlayGlyph({ playing }: { playing: boolean }) {
  return (
    <span className="music-player-glyph" data-state={playing ? 'pause' : 'play'} aria-hidden="true">
      <span />
      <span />
    </span>
  );
}

/** 슬리브 + 레코드 — 재생하면 레코드가 나와 돈다(라이트 고정: 레코드는 다크에서도 검다) */
export function MusicArt({ player, className }: { player: MusicPlayer; className?: string }) {
  const { track } = player;
  return (
    <div
      className={className ? `music-player-art ${className}` : 'music-player-art'}
      data-playing={player.playing ? '' : undefined}
      data-nw-palette="neutral"
      data-nw-mode="light"
      aria-hidden="true"
    >
      <span className="music-player-vinyl">
        <span className="music-player-disc">
          <span key={track.id} className="music-player-label" data-art={track.art} />
        </span>
      </span>
      <span key={track.id} className="music-player-sleeve" data-art={track.art} />
    </div>
  );
}

/** 앨범 표지 한 장(정사각형) — 목록 · 미니 플레이어. 크기는 놓는 쪽이 width로 */
export function MusicCover({ art, className }: { art: MusicArtPattern; className?: string }) {
  return (
    <span
      key={art}
      className={className ? `music-player-cover ${className}` : 'music-player-cover'}
      data-art={art}
      data-nw-palette="neutral"
      data-nw-mode="light"
      aria-hidden="true"
    />
  );
}

export function MusicMeta({ player, titleId }: { player: MusicPlayer; titleId?: string }) {
  const { track } = player;
  return (
    <div key={track.id} className="music-player-meta">
      <p className="module-small music-player-album">{track.album}</p>
      <h3 id={titleId} className="music-player-title">
        {track.title}
      </h3>
      <p className="music-player-artist">{track.artist}</p>
    </div>
  );
}

export function MusicSeek({ player, size = 'xs' }: { player: MusicPlayer; size?: 'xs' | 'sm' }) {
  const { track, elapsed } = player;
  return (
    <div className="music-player-seek">
      <Range
        size={size}
        min={0}
        max={track.duration}
        step={1}
        value={Math.floor(elapsed)}
        aria-label="재생 위치"
        aria-valuetext={`${spoken(elapsed)} / 전체 ${spoken(track.duration)}`}
        onChange={(event) => player.seek(Number(event.target.value))}
      />
      <div className="music-player-times" aria-hidden="true">
        <span>{duration(elapsed)}</span>
        <span>-{duration(track.duration - Math.floor(elapsed))}</span>
      </div>
    </div>
  );
}

export function MusicControls({ player }: { player: MusicPlayer }) {
  const { repeat } = player;
  return (
    <div className="music-player-controls">
      <Button
        variant="ghost"
        shape="circle"
        size="sm"
        className="music-player-toggle music-player-shuffle"
        pressed={player.shuffle}
        aria-label="셔플"
        title="셔플"
        onClick={player.toggleShuffle}
      >
        <Icon name={ICON.shuffle} size={16} />
      </Button>
      <Button variant="ghost" shape="circle" aria-label="이전 곡" title="이전 곡" onClick={player.previous}>
        <Icon name={ICON.prev} size={20} />
      </Button>
      <Button color="primary" shape="circle" size="xl" className="music-player-play" aria-label={player.playing ? '일시정지' : '재생'} onClick={player.togglePlay}>
        <MusicPlayGlyph playing={player.playing} />
      </Button>
      <Button variant="ghost" shape="circle" aria-label="다음 곡" title="다음 곡" onClick={player.next}>
        <Icon name={ICON.next} size={20} />
      </Button>
      <Button
        variant="ghost"
        shape="circle"
        size="sm"
        className="music-player-toggle music-player-repeat"
        data-repeat={repeat}
        pressed={repeat !== 'off'}
        aria-label={`반복: ${REPEAT_LABEL[repeat]}`}
        title={REPEAT_LABEL[repeat]}
        onClick={player.cycleRepeat}
      >
        <Icon name={ICON.repeat} size={16} />
        {repeat === 'one' && <span className="music-player-repeat-one">1</span>}
      </Button>
    </div>
  );
}

export function MusicVolume({ player }: { player: MusicPlayer }) {
  return (
    <div className="music-player-volume">
      <Button variant="ghost" shape="circle" size="sm" pressed={player.level === 0} aria-label="음소거" title="음소거 (M)" onClick={player.toggleMute}>
        <Speaker level={player.level} />
      </Button>
      <Range
        size="xs"
        min={0}
        max={100}
        step={5}
        value={player.volume}
        aria-label="음량"
        aria-valuetext={`${player.volume}%`}
        onChange={(event) => player.changeVolume(Number(event.target.value))}
      />
      <span className="music-player-volume-value" aria-hidden="true">
        {player.volume}
      </span>
    </div>
  );
}

/**
 * 재생 목록 — 누르면 그 곡부터 재생(지금 곡이면 재생 · 일시정지), 재생할 수 없는 곡은 막혀 있다.
 * title={null}이면 제목 없이, variant="plain"이면 상자 없이(모바일: 바깥 구역 상자 안에 넣을 때)
 */
export function MusicTrackList({ player, title, variant = 'card' }: { player: MusicPlayer; title?: string | null; variant?: 'card' | 'plain' }) {
  return (
    <Highlight className="music-player-highlight" itemSelector=".music-player-track:not(:disabled)">
      <List
        className="music-player-list"
        variant={variant}
        title={title === null ? undefined : (title ?? `재생 목록 · ${MUSIC_TRACKS.length}곡 · ${Math.round(MUSIC_TOTAL / 60)}분`)}
        aria-label="재생 목록"
      >
        {MUSIC_TRACKS.map((item, i) => {
          const current = i === player.index;
          return (
            <li key={item.id} className="nw-list__row music-player-row">
              <button
                type="button"
                className="music-player-track"
                aria-current={current ? 'true' : undefined}
                disabled={item.unavailable}
                onClick={() => player.playAt(i)}
              >
                <span className="music-player-track-index">{current ? <MusicEqualizer playing={player.playing} /> : i + 1}</span>
                <span className="music-player-track-text">
                  <span className="music-player-track-title">{item.title}</span>
                  <span className="music-player-track-artist">{item.artist}</span>
                </span>
                {item.unavailable ? (
                  <Badge size="xs" variant="outline">
                    재생 불가
                  </Badge>
                ) : (
                  <span className="music-player-track-time">{duration(item.duration)}</span>
                )}
                <span className="nw-sr-only">
                  {current ? (player.playing ? ', 재생 중' : ', 일시정지됨') : ''}
                  {item.unavailable ? ', 이 지역에서는 재생할 수 없어요' : ''}
                </span>
              </button>
            </li>
          );
        })}
      </List>
    </Highlight>
  );
}
