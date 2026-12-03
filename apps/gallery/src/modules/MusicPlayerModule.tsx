import './music-player.css';
import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Badge, Button, Highlight, Icon, Kbd, List, Range, type IconName } from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  art: 'rings' | 'waves' | 'rain' | 'grid' | 'dots' | 'sun';
  /** Licensing: listed but not playable in this region */
  unavailable?: boolean;
};
type Repeat = 'off' | 'all' | 'one';

const TRACKS: Track[] = [
  { id: 't1', title: '새벽의 끝에서', artist: '윤하늘', album: '푸른 시간', duration: 204, art: 'rings' },
  { id: 't2', title: '여름밤 산책', artist: '오늘의 온도', album: '여름밤', duration: 187, art: 'waves' },
  { id: 't3', title: '창가에 내린 비', artist: '이도담', album: '비의 기록', duration: 231, art: 'rain' },
  { id: 't4', title: '오래된 필름', artist: '김로운', album: '노스탤지어', duration: 198, art: 'grid' },
  { id: 't5', title: '다정한 소음', artist: '모노 플랜트', album: 'Low Light', duration: 256, art: 'dots', unavailable: true },
  { id: 't6', title: '돌아오는 길', artist: '한여울', album: '정류장', duration: 175, art: 'sun' },
];
const TOTAL = TRACKS.reduce((sum, track) => sum + track.duration, 0);

/** Transport icons come from the registry. Play/pause and the speaker are drawn glyphs that morph. */
const ICON: Record<'prev' | 'next' | 'shuffle' | 'repeat', IconName> = {
  prev: 'skip-back',
  next: 'skip-forward',
  shuffle: 'shuffle',
  repeat: 'repeat',
};
const REPEAT_LABEL: Record<Repeat, string> = { off: '반복 끔', all: '전체 반복', one: '한 곡 반복' };
const NEXT_REPEAT: Record<Repeat, Repeat> = { off: 'all', all: 'one', one: 'off' };

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
const spoken = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return minutes ? `${minutes}분 ${whole % 60}초` : `${whole % 60}초`;
};

/** Next playable index in a direction, wrapping around; null when nothing else can play */
function step(from: number, direction: 1 | -1) {
  for (let i = 1; i <= TRACKS.length; i += 1) {
    const index = (from + direction * i + TRACKS.length) % TRACKS.length;
    if (!TRACKS[index].unavailable) return index;
  }
  return null;
}
function randomOther(from: number) {
  const pool = TRACKS.map((_, i) => i).filter((i) => i !== from && !TRACKS[i].unavailable);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : from;
}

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

function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span className="music-player-eq" data-playing={playing ? '' : undefined} aria-hidden="true">
      {[0, 1, 2, 3].map((bar) => (
        <span key={bar} style={{ '--bar': bar } as CSSProperties} />
      ))}
    </span>
  );
}

/* ---- Module ---------------------------------------------------------- */

export function MusicPlayerModule() {
  const uid = useId();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(38);
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>('off');
  const [announcement, setAnnouncement] = useState('');
  const track = TRACKS[index];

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
      setAnnouncement('재생 목록을 모두 들었어요');
      return;
    }
    setIndex(next);
    setElapsed(0);
    setAnnouncement(`재생 중: ${TRACKS[next].title}, ${TRACKS[next].artist}`);
  }, [elapsed, track.duration, repeat, shuffle, index]);

  const go = (next: number | null, play = playing) => {
    if (next === null) return;
    setIndex(next);
    setElapsed(0);
    if (play) setAnnouncement(`재생 중: ${TRACKS[next].title}, ${TRACKS[next].artist}`);
  };
  const previous = () => {
    // Like most players: first press restarts the song
    if (elapsed > 3) setElapsed(0);
    else go(step(index, -1));
  };
  const next = () => go(shuffle ? randomOther(index) : step(index, 1));
  const togglePlay = () => {
    setPlaying((value) => !value);
    setAnnouncement(playing ? '일시정지' : `재생 중: ${track.title}, ${track.artist}`);
  };
  const seek = (seconds: number) => setElapsed(Math.min(Math.max(0, seconds), track.duration - 0.5));
  const toggleMute = () => {
    if (muted || volume === 0) {
      setMuted(false);
      if (volume === 0) setVolume(40);
    } else setMuted(true);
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

  return (
    <section
      className="music-player"
      aria-label={`음악 플레이어: ${track.title}`}
      aria-describedby={`${uid}-keys`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      data-playing={playing ? '' : undefined}
    >
      <div className="music-player-now">
        <div className="music-player-art" data-theme="neowave-light" aria-hidden="true">
          <span className="music-player-vinyl">
            <span className="music-player-disc">
              <span key={track.id} className="music-player-label" data-art={track.art} />
            </span>
          </span>
          <span key={track.id} className="music-player-sleeve" data-art={track.art} />
        </div>

        <div className="music-player-main">
          <div key={track.id} className="music-player-meta">
            <p className="module-small music-player-album">{track.album}</p>
            <h3 id={`${uid}-title`} className="music-player-title">
              {track.title}
            </h3>
            <p className="music-player-artist">{track.artist}</p>
          </div>

          <div className="music-player-seek">
            <Range
              size="xs"
              min={0}
              max={track.duration}
              step={1}
              value={Math.floor(elapsed)}
              aria-label="재생 위치"
              aria-valuetext={`${spoken(elapsed)} / 전체 ${spoken(track.duration)}`}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <div className="music-player-times" aria-hidden="true">
              <span>{clock(elapsed)}</span>
              <span>-{clock(track.duration - Math.floor(elapsed))}</span>
            </div>
          </div>

          <div className="music-player-controls">
            <Button
              variant="ghost"
              shape="circle"
              size="sm"
              className="music-player-toggle music-player-shuffle"
              aria-pressed={shuffle}
              aria-label="셔플"
              title="셔플"
              onClick={() => setShuffle((value) => !value)}
            >
              <Icon name={ICON.shuffle} size={16} />
            </Button>
            <Button variant="ghost" shape="circle" aria-label="이전 곡" title="이전 곡" onClick={previous}>
              <Icon name={ICON.prev} size={20} />
            </Button>
            <Button
              color="primary"
              shape="circle"
              size="xl"
              className="music-player-play"
              aria-label={playing ? '일시정지' : '재생'}
              onClick={togglePlay}
            >
              <span className="music-player-glyph" data-state={playing ? 'pause' : 'play'} aria-hidden="true">
                <span />
                <span />
              </span>
            </Button>
            <Button variant="ghost" shape="circle" aria-label="다음 곡" title="다음 곡" onClick={next}>
              <Icon name={ICON.next} size={20} />
            </Button>
            <Button
              variant="ghost"
              shape="circle"
              size="sm"
              className="music-player-toggle music-player-repeat"
              data-repeat={repeat}
              aria-pressed={repeat !== 'off'}
              aria-label={`반복: ${REPEAT_LABEL[repeat]}`}
              title={REPEAT_LABEL[repeat]}
              onClick={() => setRepeat((value) => NEXT_REPEAT[value])}
            >
              <Icon name={ICON.repeat} size={16} />
              {repeat === 'one' && <span className="music-player-repeat-one">1</span>}
            </Button>
          </div>

          <div className="music-player-volume">
            <Button
              variant="ghost"
              shape="circle"
              size="sm"
              aria-pressed={level === 0}
              aria-label="음소거"
              title="음소거 (M)"
              onClick={toggleMute}
            >
              <Speaker level={level} />
            </Button>
            <Range
              size="xs"
              min={0}
              max={100}
              step={5}
              value={muted ? 0 : volume}
              aria-label="음량"
              aria-valuetext={`${muted ? 0 : volume}%`}
              onChange={(event) => {
                const value = Number(event.target.value);
                setVolume(value);
                setMuted(value === 0);
              }}
            />
            <span className="music-player-volume-value" aria-hidden="true">
              {muted ? 0 : volume}
            </span>
          </div>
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

      <Highlight className="music-player-highlight" itemSelector=".music-player-track:not(:disabled)">
        <List
          className="music-player-list"
          title={`재생 목록 · ${TRACKS.length}곡 · ${Math.round(TOTAL / 60)}분`}
          aria-label="재생 목록"
        >
          {TRACKS.map((item, i) => {
            const current = i === index;
            return (
              <li key={item.id} className="nw-list__row music-player-row">
                <button
                  type="button"
                  className="music-player-track"
                  aria-current={current ? 'true' : undefined}
                  disabled={item.unavailable}
                  onClick={() => {
                    if (current) togglePlay();
                    else {
                      go(i, true);
                      setPlaying(true);
                    }
                  }}
                >
                  <span className="music-player-track-index">
                    {current ? <Equalizer playing={playing} /> : i + 1}
                  </span>
                  <span className="music-player-track-text">
                    <span className="music-player-track-title">{item.title}</span>
                    <span className="music-player-track-artist">{item.artist}</span>
                  </span>
                  {item.unavailable ? (
                    <Badge size="xs" variant="outline">
                      재생 불가
                    </Badge>
                  ) : (
                    <span className="music-player-track-time">{clock(item.duration)}</span>
                  )}
                  <span className="nw-sr-only">
                    {current ? (playing ? ', 재생 중' : ', 일시정지됨') : ''}
                    {item.unavailable ? ', 이 지역에서는 재생할 수 없어요' : ''}
                  </span>
                </button>
              </li>
            );
          })}
        </List>
      </Highlight>

      <p className="nw-sr-only" role="status">
        {announcement}
      </p>
    </section>
  );
}
