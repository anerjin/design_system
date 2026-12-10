import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button, Icon, Progress, Tooltip, TooltipShortcut, type IconName } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { useElementSize } from '../shared/size';
import { clock, duration, durationText, useNow } from '../shared/time';
import { NotesText } from './presentation-panels';
import { SlideView } from './presentation-slide';
import { SLIDE_H, SLIDE_W, shownSlides, slideTitle, talkSeconds, type Deck, type Slide } from './presentation-model';

/*
 * 발표 화면 — 문서 전체를 덮는 <dialog>. 두 가지 보기:
 *   청중 보기: 검은 바탕에 슬라이드만. 손을 멈추면 아래 막대가 사라진다. 왼쪽 30%를 누르면 앞 장, 나머지는 다음 장, 옆으로 쓸기.
 *   발표자 보기: 지금 장 · 다음 장 · 메모 · 지난 시간 · 지금 시각.
 * 키: → ↓ Space PageDown Enter = 다음, ← ↑ Backspace PageUp = 앞, Home · End, S = 발표자 보기, B = 검은 화면, F = 전체 화면, Esc = 끝내기.
 * 지난 시간은 첫 장을 연 때부터 세고 멈추거나 다시 셀 수 있다.
 */

const IDLE_MS = 2600;

export interface PresentationShowProps {
  deck: Deck;
  /** 보이는 장 가운데 몇 번째부터 */
  start: number;
  presenter: boolean;
  /** 마지막으로 보던 장 — 편집 화면이 그 장을 연다 */
  onClose: (slideId: string | null) => void;
}

const fitWidth = (width: number, height: number) => Math.max(0, Math.floor(Math.min(width, (height * SLIDE_W) / SLIDE_H)));

export function PresentationShow({ deck, start, presenter: startPresenter, onClose }: PresentationShowProps) {
  const slides = shownSlides(deck);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(stageRef, { width: 0, height: 0 });
  const side = useElementSize(sideRef, { width: 0, height: 0 });
  /** slides.length이면 "끝" 화면 */
  const [at, setAt] = useState({ index: start, from: null as Slide | null, back: false });
  const [presenter, setPresenter] = useState(startPresenter);
  const [black, setBlack] = useState(false);
  const [idle, setIdle] = useState(false);
  const [full, setFull] = useState(false);
  const idleTimer = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [announcement, announce] = useAnnouncer();

  /* 지난 시간 — 쌓인 초 + 지금 구간 */
  const now = useNow(1000);
  const [timer, setTimer] = useState({ kept: 0, since: Date.now() as number | null });
  const elapsed = Math.max(0, Math.floor((timer.kept + (timer.since === null ? 0 : Math.max(0, now - timer.since))) / 1000));

  const ended = at.index >= slides.length;
  const slide = ended ? null : slides[at.index];
  const next = slides[at.index + 1];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    stageRef.current?.focus();
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      window.clearTimeout(idleTimer.current);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      dialog.close();
    };
  }, []);

  const pausedByEnd = useRef(false);
  const toggleTimer = () =>
    setTimer((current) => (current.since === null ? { ...current, since: Date.now() } : { kept: current.kept + Date.now() - current.since, since: null }));

  const go = (index: number) => {
    const to = Math.min(slides.length, Math.max(0, index));
    setBlack(false);
    if (to === at.index) return;
    // 끝 화면에서는 시간을 세지 않고, 앞 장으로 돌아가면 이어 센다
    if (to >= slides.length) {
      pausedByEnd.current = timer.since !== null;
      if (timer.since !== null) toggleTimer();
    } else if (ended && pausedByEnd.current && timer.since === null) toggleTimer();
    setAt({ index: to, from: slide, back: to < at.index });
    announce(to >= slides.length ? '발표가 끝났어요.' : `${to + 1} / ${slides.length}${slideTitle(slides[to]) ? ` — ${slideTitle(slides[to])}` : ''}`);
  };
  const close = () => onClose((slide ?? slides[slides.length - 1])?.id ?? null);

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void rootRef.current?.requestFullscreen?.().catch(() => announce('이 브라우저에서는 전체 화면을 열 수 없어요.'));
  };
  const togglePresenter = () => {
    setPresenter(!presenter);
    announce(presenter ? '청중 보기' : '발표자 보기');
    requestAnimationFrame(() => stageRef.current?.focus());
  };

  const wake = () => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const onButton = Boolean((event.target as HTMLElement).closest('button'));
    if (onButton && (event.key === 'Enter' || event.key === ' ')) return;
    const { key, code } = event; // 글자 키는 자리(code)로 — 한글 자판에서도 같은 키
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(key)) go(at.index + 1);
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(key)) go(at.index - 1);
    else if (key === 'Home') go(0);
    else if (key === 'End') go(slides.length - 1);
    else if (code === 'KeyS') togglePresenter();
    else if (code === 'KeyF') toggleFull();
    else if (code === 'KeyB' || key === '.') setBlack(!black);
    else return;
    event.preventDefault();
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from || event.button !== 0) return;
    // 가린 화면을 누르면 돌아오기만 한다 — 모르는 사이에 장이 넘어가지 않게
    if (black) {
      setBlack(false);
      return;
    }
    const dx = event.clientX - from.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(event.clientY - from.y)) {
      go(at.index + (dx < 0 ? 1 : -1));
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    go(at.index + (event.clientX - box.left < box.width * 0.3 ? -1 : 1));
  };

  const width = fitWidth(size.width, size.height);
  const sideWidth = Math.floor(side.width);
  const left = slides.slice(at.index).reduce((sum, item) => sum + talkSeconds(item.notes), 0);

  const control = (label: string, icon: IconName, keys: string[], onClick: () => void, pressed?: boolean, placement: 'top' | 'bottom' = 'top') => (
    <Tooltip placement={placement} content={<TooltipShortcut label={label} keys={keys} />}>
      <Button
        size="sm"
        variant="ghost"
        shape="square"
        aria-label={label}
        aria-pressed={pressed}
        onClick={(event) => {
          onClick();
          // 마우스로 눌렀으면 포커스를 슬라이드로 — 버튼에 남으면 막대가 사라지지 않고 Space가 다음 장 대신 그 버튼을 또 누른다
          if (event.detail > 0) stageRef.current?.focus();
        }}
      >
        <Icon name={icon} size={17} />
      </Button>
    </Tooltip>
  );

  const stage = (
    <div
      ref={stageRef}
      className="presentation-show-stage"
      tabIndex={-1}
      role="group"
      aria-roledescription="슬라이드"
      aria-label={slide ? `${at.index + 1} / ${slides.length}${slideTitle(slide) ? ` — ${slideTitle(slide)}` : ''}` : '발표 끝'}
      onPointerDown={(event) => {
        swipe.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        swipe.current = null;
      }}
    >
      {slide && width > 0 && (
        <div className="presentation-show-frame" style={{ width, height: (width * SLIDE_H) / SLIDE_W }} data-transition={slide.transition} data-back={at.back ? '' : undefined}>
          {at.from && at.from.id !== slide.id && (
            <div key={`under-${slide.id}`} className="presentation-show-under" aria-hidden="true">
              <SlideView slide={at.from} mode={deck.mode} width={width} />
            </div>
          )}
          <div key={slide.id} className="presentation-show-slide">
            <SlideView slide={slide} mode={deck.mode} width={width} />
          </div>
        </div>
      )}
      {ended && (
        <div className="presentation-show-end">
          <strong>발표가 끝났어요</strong>
          <span>
            {slides.length}장 · {durationText(elapsed, { precise: true })}
          </span>
          <span>←를 누르면 마지막 장으로 돌아가고, Esc를 누르면 편집으로 나갑니다.</span>
        </div>
      )}
      {black && <div className="presentation-show-black">화면을 가렸어요 — 누르거나 B로 돌아옵니다</div>}
    </div>
  );

  return (
    <dialog
      ref={dialogRef}
      className="presentation-show"
      aria-label="발표"
      data-nw-mode="dark"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onFocus={wake}
    >
      <div ref={rootRef} className="presentation-show-root" data-presenter={presenter ? '' : undefined} data-idle={idle && !presenter ? '' : undefined}>
        {presenter && (
          <header className="presentation-show-head">
            <div className="presentation-show-time">
              <span className="presentation-show-elapsed" role="timer" aria-label="지난 시간" data-paused={timer.since === null ? '' : undefined}>
                {duration(elapsed)}
              </span>
              {control(timer.since === null ? '시간 이어 세기' : '시간 멈추기', timer.since === null ? 'play' : 'pause', [], toggleTimer, undefined, 'bottom')}
              {control('0부터 다시 세기', 'rotate-ccw', [], () => setTimer({ kept: 0, since: Date.now() }), undefined, 'bottom')}
            </div>
            <span className="presentation-show-left">{ended ? '마지막 장까지 왔어요' : left > 0 ? `메모로 어림한 남은 시간 ${durationText(left)}` : ''}</span>
            <span className="presentation-show-clock">지금 {clock(now)}</span>
          </header>
        )}
        {stage}
        {presenter && (
          <aside className="presentation-show-side">
            <section aria-label="다음 슬라이드">
              <h2>다음</h2>
              <div ref={sideRef} className="presentation-show-next">
                {next && sideWidth > 0 ? (
                  <SlideView slide={next} mode={deck.mode} width={sideWidth} />
                ) : (
                  <p className="presentation-muted">{ended ? '더 보여 줄 장이 없어요.' : '이 장이 마지막이에요.'}</p>
                )}
              </div>
            </section>
            <section className="presentation-show-notes" aria-label="발표자 메모">
              <h2>메모</h2>
              {/* 긴 메모는 키보드로도 스크롤 */}
              <p tabIndex={0}>{slide ? <NotesText slide={slide} /> : null}</p>
            </section>
          </aside>
        )}
        <footer className="presentation-show-bar">
          {control('앞 장', 'chevron-left', ['←'], () => go(at.index - 1))}
          <span className="presentation-show-count">
            {Math.min(at.index + 1, slides.length)} / {slides.length}
          </span>
          {control('다음 장', 'chevron-right', ['→'], () => go(at.index + 1))}
          <Progress size="xs" className="presentation-show-progress" value={Math.min(at.index + 1, slides.length)} max={slides.length} aria-label="발표 진행" />
          {control(presenter ? '청중 보기' : '발표자 보기', 'notebook-pen', ['S'], togglePresenter, presenter)}
          {control('검은 화면', 'eye-off', ['B'], () => setBlack(!black), black)}
          {control(full ? '전체 화면 끝내기' : '전체 화면', 'fullscreen', ['F'], toggleFull, full)}
          <Button size="sm" variant="surface" leftIcon={<Icon name="x" size={15} />} onClick={close}>
            끝내기
          </Button>
        </footer>
      </div>
      <LiveRegion message={announcement} />
    </dialog>
  );
}
