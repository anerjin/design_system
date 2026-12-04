import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Avatar, Button, Countdown, Icon, Loading, Select, ShimmeringText } from '@neowave/core';
import { courseInfo, type CourseLesson, type CourseMotif } from './course-data';
import { scrollBehavior } from '../shared/motion';
// 이 파일은 `duration`을 영상 길이 변수로 쓰므로 공용 시간 포맷은 예전 이름으로 가져온다
import { duration as fmtTime } from '../shared/time';

export interface CoursePlayerHandle {
  seek: (seconds: number, play?: boolean) => void;
  time: () => number;
  focus: () => void;
}

interface CoursePlayerProps {
  lesson: CourseLesson;
  sectionLabel: string;
  next?: { id: string; title: string };
  previous?: { id: string; title: string };
  autoplay: boolean;
  startAt: number;
  onSecond: (seconds: number) => void;
  onEnded: () => void;
  onNavigate: (lessonId: string) => void;
  onAnnounce: (text: string) => void;
  onPlaying: (playing: boolean) => void;
  rate: string;
  onRate: (rate: string) => void;
  captions: boolean;
  onCaptions: (on: boolean) => void;
  /** 실패한 강의를 이미 다시 시도했는가 */
  retried: boolean;
  onRetry: () => void;
}

const RATES = ['0.75', '1', '1.25', '1.5', '2'];
const COUNTDOWN = 5;

function chapterIndexAt(lesson: CourseLesson, time: number) {
  let index = 0;
  lesson.chapters.forEach((chapter, i) => {
    if (time >= chapter.at) index = i;
  });
  return index;
}

/** 장면 그림 — 영상 대신 토큰으로 그린 슬라이드 */
function SceneArt({ motif, step }: { motif: CourseMotif; step: number }) {
  switch (motif) {
    case 'spacing':
      return (
        <div className="course-art-spacing">
          {[4, 8, 12, 16, 24, 32].map((size, index) => (
            <span key={size} style={{ '--size': size, '--i': index } as CSSProperties} data-on={index <= step + 2 || undefined}>
              <i />
              <small>{size}</small>
            </span>
          ))}
        </div>
      );
    case 'type':
      return (
        <div className="course-art-type">
          {[
            ['3xl', '30'],
            ['xl', '20'],
            ['base', '16'],
            ['sm', '14'],
          ].map(([name, size], index) => (
            <span key={name} style={{ '--i': index } as CSSProperties} data-size={name}>
              <b>가Aa</b>
              <small>
                text-{name} · {size}px
              </small>
            </span>
          ))}
        </div>
      );
    case 'color':
      return (
        <div className="course-art-color">
          {['ink', 'tone-1', 'tone-2', 'tone-3', 'tone-4', 'info', 'success', 'warning', 'error'].map((name, index) => (
            <span key={name} data-swatch={name} style={{ '--i': index } as CSSProperties}>
              <small>{name}</small>
            </span>
          ))}
        </div>
      );
    case 'motion':
      return (
        <div className="course-art-motion">
          <svg viewBox="0 0 240 120" aria-hidden="true">
            <path d="M10 110 C 70 110, 80 10, 230 10" />
            <circle className="course-art-dot" r="7" />
          </svg>
          <small>cubic-bezier(.16, 1, .3, 1)</small>
        </div>
      );
    case 'component':
      return (
        <div className="course-art-component">
          {['기본', 'hover', '누름', '포커스', '비활성'].map((state, index) => (
            <span key={state} data-state={index} style={{ '--i': index } as CSSProperties}>
              {state}
            </span>
          ))}
        </div>
      );
    case 'code':
      return (
        <div className="course-art-code">
          {[72, 54, 88, 40, 66, 30].map((width, index) => (
            <span key={index} style={{ '--w': `${width}%`, '--i': index } as CSSProperties} />
          ))}
        </div>
      );
    default:
      return (
        <div className="course-art-intro">
          <strong>NEOWAVE</strong>
          <small>Design System Course</small>
        </div>
      );
  }
}

/**
 * 동영상 플레이어 흉내 — 장면은 토큰으로 그리고, 재생은 타이머로 시간을 흘린다.
 * 키보드: Space·K 재생/일시정지, ←/→ 5초, J/L 10초, C 자막, F 전체 화면, Home/End, 0–9 위치.
 */
export const CoursePlayer = forwardRef<CoursePlayerHandle, CoursePlayerProps>(
  (
    {
      lesson,
      sectionLabel,
      next,
      previous,
      autoplay,
      startAt,
      onSecond,
      onEnded,
      onNavigate,
      onAnnounce,
      onPlaying,
      rate,
      onRate,
      captions,
      onCaptions,
      retried,
      onRetry,
    },
    ref,
  ) => {
    const frame = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const [time, setTime] = useState(startAt);
    const [playing, setPlaying] = useState(false);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [countdown, setCountdown] = useState<number | null>(null);
    const [hover, setHover] = useState<number | null>(null);
    const [idle, setIdle] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);
    const timeRef = useRef(startAt);
    timeRef.current = time;
    const idleTimer = useRef(0);
    const lastSecond = useRef(-1);

    const duration = lesson.duration;
    const ended = time >= duration;
    const chapterIndex = chapterIndexAt(lesson, time);
    const chapter = lesson.chapters[chapterIndex];
    const cue = chapter.captions[Math.floor(Math.max(0, time - chapter.at) / 6) % chapter.captions.length];
    const progress = Math.min(1, time / duration);
    const buffered = Math.min(1, (time + 45) / duration);

    // 강의마다 새로 마운트된다(key). 불러오는 중 → 준비(한 강의는 처음에 실패한다)
    useEffect(() => {
      setStatus('loading');
      const timer = window.setTimeout(() => {
        if (lesson.failsOnce && !retried) {
          setStatus('error');
          onAnnounce('동영상을 불러오지 못했습니다.');
        } else {
          setStatus('ready');
          if (autoplay && startAt === 0) setPlaying(true);
        }
      }, 650);
      return () => window.clearTimeout(timer);
      // 마운트와 다시 시도 때만
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [retried]);

    // 재생: 0.1초마다 시간을 흘린다
    useEffect(() => {
      if (!playing || status !== 'ready') return;
      const step = Number(rate) * 0.1;
      const timer = window.setInterval(() => {
        setTime((current) => Math.min(duration, current + step));
      }, 100);
      return () => window.clearInterval(timer);
    }, [playing, rate, status, duration]);

    useEffect(() => onPlaying(playing), [playing, onPlaying]);

    // 초가 바뀔 때만 위로 알린다(노트 시각 등)
    useEffect(() => {
      const second = Math.floor(time);
      if (second !== lastSecond.current) {
        lastSecond.current = second;
        onSecond(second);
      }
    }, [time, onSecond]);

    // 끝까지 보면 멈추고 다음 강의 카운트다운
    useEffect(() => {
      if (!ended || status !== 'ready') return;
      setPlaying(false);
      onEnded();
      if (next && autoplay) {
        setCountdown(COUNTDOWN);
        onAnnounce(`강의가 끝났습니다. ${COUNTDOWN}초 뒤 다음 강의 ‘${next.title}’을 재생합니다.`);
      } else onAnnounce('강의가 끝났습니다.');
      // 끝난 순간 한 번
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ended, status]);

    useEffect(() => {
      if (countdown === null) return;
      if (countdown <= 0) {
        if (next) onNavigate(next.id);
        return;
      }
      const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => window.clearTimeout(timer);
    }, [countdown, next, onNavigate]);

    useEffect(() => {
      const sync = () => setFullscreen(document.fullscreenElement === frame.current);
      document.addEventListener('fullscreenchange', sync);
      return () => {
        document.removeEventListener('fullscreenchange', sync);
        window.clearTimeout(idleTimer.current);
      };
    }, []);

    const seek = useCallback(
      (seconds: number, play?: boolean) => {
        const target = Math.max(0, Math.min(duration, seconds));
        setTime(target);
        setCountdown(null);
        if (play !== undefined) setPlaying(play && target < duration);
        else if (target < duration && timeRef.current >= duration) setPlaying(false);
      },
      [duration],
    );

    useImperativeHandle(
      ref,
      () => ({
        seek: (seconds, play = true) => {
          seek(seconds, play);
          frame.current?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
        },
        time: () => timeRef.current,
        focus: () => frame.current?.focus(),
      }),
      [seek],
    );

    function wake() {
      setIdle(false);
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setIdle(true), 2600);
    }

    function togglePlay() {
      if (status !== 'ready') return;
      if (ended) {
        seek(0, true);
        return;
      }
      setPlaying((value) => !value);
      setCountdown(null);
      wake();
    }

    function toggleFullscreen() {
      const element = frame.current;
      if (!element) return;
      if (document.fullscreenElement) void document.exitFullscreen?.();
      else void element.requestFullscreen?.().catch(() => onAnnounce('전체 화면을 열 수 없습니다.'));
    }

    function onKey(event: KeyboardEvent<HTMLDivElement>) {
      if (event.target !== event.currentTarget && (event.target as HTMLElement).closest('button, select, [role="slider"]')) {
        if (event.key !== 'k' && event.key !== 'j' && event.key !== 'l' && event.key !== 'c' && event.key !== 'f') return;
      }
      const key = event.key.toLowerCase();
      let handled = true;
      if (key === ' ' || key === 'k') togglePlay();
      else if (key === 'arrowleft') seek(time - 5);
      else if (key === 'arrowright') seek(time + 5);
      else if (key === 'j') seek(time - 10);
      else if (key === 'l') seek(time + 10);
      else if (key === 'home') seek(0);
      else if (key === 'end') seek(duration - 1);
      else if (key === 'c') {
        onCaptions(!captions);
        onAnnounce(captions ? '자막을 껐습니다.' : '자막을 켰습니다.');
      } else if (key === 'f') toggleFullscreen();
      else if (key === 'escape' && countdown !== null) setCountdown(null);
      else if (/^[0-9]$/.test(key)) seek((Number(key) / 10) * duration);
      else handled = false;
      if (handled) {
        event.preventDefault();
        wake();
      }
    }

    const fromPointer = (event: PointerEvent<HTMLElement>) => {
      const rect = track.current?.getBoundingClientRect();
      if (!rect) return 0;
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      return ratio * duration;
    };

    function onSliderKey(event: KeyboardEvent<HTMLDivElement>) {
      const steps: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -30, PageUp: 30 };
      if (event.key in steps) {
        event.preventDefault();
        event.stopPropagation();
        seek(time + steps[event.key]);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        seek(event.key === 'Home' ? 0 : duration - 1);
      }
    }

    const hoverChapter = hover !== null ? lesson.chapters[chapterIndexAt(lesson, hover)] : undefined;
    const showControls = !playing || !idle || status !== 'ready';

    return (
      <div
        ref={frame}
        className="course-frame"
        data-theme="neowave-dark"
        tabIndex={0}
        role="group"
        aria-roledescription="동영상 플레이어"
        aria-label={`${lesson.title} · ${playing ? '재생 중' : '일시정지'} · ${fmtTime(time)} / ${fmtTime(duration)}`}
        aria-keyshortcuts="Space K J L C F"
        data-playing={playing || undefined}
        data-controls={showControls || undefined}
        data-fullscreen={fullscreen || undefined}
        onKeyDown={onKey}
        onPointerMove={wake}
      >
        <div className="course-stage" onClick={togglePlay} aria-hidden="true">
          <div key={`${lesson.id}-${chapterIndex}`} className="course-scene" data-motif={chapter.motif}>
            <span className="course-scene-kicker">{sectionLabel}</span>
            <h3 className="course-scene-title">{chapter.title}</h3>
            <div className="course-scene-art">
              <SceneArt motif={chapter.motif} step={Math.floor((time - chapter.at) / 20)} />
            </div>
          </div>
          <div className="course-pip">
            <Avatar size="xs" initials={courseInfo.instructor.initials} color="neutral" />
            <span className="course-pip-wave">
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
          {captions && status === 'ready' && time > 0.4 && !ended && (
            <p key={cue} className="course-caption">
              {cue}
            </p>
          )}
        </div>

        {status === 'ready' && !playing && !ended && (
          <button type="button" className="course-bigplay" onClick={togglePlay} aria-label={time > 0 ? '이어서 재생' : '재생'}>
            <span className="course-bigplay-icon" aria-hidden="true">
              <Icon name="play" size={24} />
            </span>
            <span className="course-bigplay-label">{time > 0 ? `${fmtTime(time)}부터 이어 보기` : '재생'}</span>
          </button>
        )}

        {status === 'loading' && (
          <div className="course-overlay" role="status">
            <Loading variant="spinner" size="md" />
            <ShimmeringText>강의를 불러오는 중…</ShimmeringText>
          </div>
        )}

        {status === 'error' && (
          <div className="course-overlay course-overlay-error" role="alert">
            <Icon name="triangle-alert" size={28} aria-hidden="true" />
            <strong>동영상을 불러오지 못했습니다</strong>
            <p>네트워크가 잠시 불안정했어요. 다시 시도하거나 다른 강의를 먼저 들어 보세요.</p>
            <Button
              size="sm"
              color="primary"
              leftIcon={<Icon name="refresh-cw" size={14} />}
              onClick={() => {
                onRetry();
                frame.current?.focus();
              }}
            >
              다시 시도
            </Button>
          </div>
        )}

        {ended && status === 'ready' && (
          <div className="course-overlay course-next">
            {next ? (
              <>
                <span className="course-next-label">다음 강의</span>
                <strong className="course-next-title">{next.title}</strong>
                {countdown !== null && (
                  <span className="course-next-ring" aria-label={`${countdown}초 뒤 재생`}>
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      <circle cx="24" cy="24" r="21" />
                      <circle cx="24" cy="24" r="21" className="course-next-ring-fill" />
                    </svg>
                    <Countdown value={countdown} />
                  </span>
                )}
                <div className="course-next-actions">
                  <Button size="sm" color="primary" leftIcon={<Icon name="play" size={14} />} onClick={() => onNavigate(next.id)}>
                    지금 재생
                  </Button>
                  {countdown !== null ? (
                    <Button size="sm" variant="ghost" onClick={() => setCountdown(null)}>
                      취소
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={() => seek(0, true)}>
                      다시 보기
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <Icon name="circle-check-big" size={30} aria-hidden="true" />
                <strong className="course-next-title">마지막 강의를 마쳤습니다</strong>
                <Button size="sm" variant="ghost" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={() => seek(0, true)}>
                  다시 보기
                </Button>
              </>
            )}
          </div>
        )}

        <div className="course-controls" onClick={(event) => event.stopPropagation()}>
          <div className="course-seek">
            <div
              ref={track}
              className="course-seek-track"
              role="slider"
              tabIndex={0}
              aria-label="재생 위치"
              aria-valuemin={0}
              aria-valuemax={duration}
              aria-valuenow={Math.floor(time)}
              aria-valuetext={`${fmtTime(time)} / ${fmtTime(duration)} · ${chapter.title}`}
              style={{ '--p': progress, '--b': buffered } as CSSProperties}
              onKeyDown={onSliderKey}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                event.currentTarget.dataset.dragging = '';
                seek(fromPointer(event));
              }}
              onPointerMove={(event) => {
                setHover(fromPointer(event));
                if (event.currentTarget.hasPointerCapture(event.pointerId)) seek(fromPointer(event));
              }}
              onPointerUp={(event) => {
                delete event.currentTarget.dataset.dragging;
                event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onPointerLeave={() => setHover(null)}
            >
              <span className="course-seek-rail" />
              <span className="course-seek-buffer" />
              <span className="course-seek-played" />
              {lesson.chapters.slice(1).map((item) => (
                <span key={item.at} className="course-seek-mark" style={{ '--at': item.at / duration } as CSSProperties} />
              ))}
              <span className="course-seek-thumb-lane">
                <span className="course-seek-thumb" />
              </span>
              {hover !== null && hoverChapter && (
                <span className="course-seek-preview" style={{ '--h': hover / duration } as CSSProperties} aria-hidden="true">
                  <strong>{fmtTime(hover)}</strong>
                  {hoverChapter.title}
                </span>
              )}
            </div>
          </div>
          <div className="course-bar">
            <button
              type="button"
              className="course-control"
              aria-label={playing ? '일시정지 (K)' : '재생 (K)'}
              title={playing ? '일시정지 · K' : '재생 · K'}
              disabled={status !== 'ready'}
              onClick={togglePlay}
            >
              <span className="course-glyph" data-state={playing ? 'pause' : 'play'} aria-hidden="true">
                <span />
                <span />
              </span>
            </button>
            <button
              type="button"
              className="course-control course-control-skip"
              aria-label="10초 뒤로 (J)"
              title="10초 뒤로 · J"
              disabled={status !== 'ready'}
              onClick={() => seek(time - 10)}
            >
              <Icon name="chevrons-left" size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="course-control course-control-skip"
              aria-label="10초 앞으로 (L)"
              title="10초 앞으로 · L"
              disabled={status !== 'ready'}
              onClick={() => seek(time + 10)}
            >
              <Icon name="chevrons-right" size={18} aria-hidden="true" />
            </button>
            <span className="course-time">
              <span>{fmtTime(time)}</span>
              <span aria-hidden="true"> / </span>
              <span>{fmtTime(duration)}</span>
            </span>
            <span className="course-chapter-name" aria-hidden="true">
              · {chapter.title}
            </span>
            <span className="course-bar-spacer" />
            <button
              type="button"
              className="course-control course-control-lesson"
              aria-label={previous ? `이전 강의: ${previous.title}` : '이전 강의 없음'}
              title="이전 강의"
              disabled={!previous}
              onClick={() => previous && onNavigate(previous.id)}
            >
              <Icon name="skip-back" size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="course-control course-control-lesson"
              aria-label={next ? `다음 강의: ${next.title}` : '다음 강의 없음'}
              title="다음 강의"
              disabled={!next}
              onClick={() => next && onNavigate(next.id)}
            >
              <Icon name="skip-forward" size={16} aria-hidden="true" />
            </button>
            <Select
              size="xs"
              className="course-rate"
              aria-label="재생 속도"
              value={rate}
              onChange={(event) => {
                onRate(event.target.value);
                onAnnounce(`재생 속도 ${event.target.value}배`);
              }}
              options={RATES.map((value) => ({ value, label: `${value}x` }))}
            />
            <button
              type="button"
              className="course-control course-cc"
              aria-pressed={captions}
              aria-label="자막 (C)"
              title="자막 · C"
              onClick={() => onCaptions(!captions)}
            >
              <Icon name="captions" size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="course-control"
              aria-label={fullscreen ? '전체 화면 종료 (F)' : '전체 화면 (F)'}
              title="전체 화면 · F"
              onClick={toggleFullscreen}
            >
              <Icon name="expand" size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  },
);
CoursePlayer.displayName = 'CoursePlayer';
