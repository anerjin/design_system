/**
 * 비디오 에디터 — 타임라인(아래 패널). owner: agent-v.
 * 눈금자(확대·마커·스크럽), 트랙 4개(표시·잠금·음소거), 클립(선택·다중 선택·이동·다듬기·스냅·키보드),
 * 재생 헤드, 오른쪽 클릭 메뉴. 편집 결과는 onCommit으로 Doc 전체를 넘겨 실행 취소 기록에 남긴다.
 */
import {
  Fragment,
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  Icon,
  Range,
  SlidingNumber,
  Tooltip,
  TooltipShortcut,
} from '@neowave/core';
import { Glyph, SceneArt, Waveform } from './video-editor-art';
import { SPEEDS } from './video-editor-inspector';
import {
  FRAME,
  KIND_LABEL,
  MIN_DURATION,
  capture,
  clamp,
  clipEnd,
  compatible,
  editPoints,
  findFreeStart,
  formatDuration,
  formatShort,
  formatTimecode,
  hasFilters,
  nearestSnap,
  overlaps,
  snapFrame,
  trimLimits,
  useTime,
  type Clip,
  type Doc,
  type TimeStore,
  type Track,
  type TrackId,
} from './video-editor-model';

export const ZOOM_LEVELS = [6, 9, 12, 17, 24, 34, 48, 68, 96, 136];
export const DEFAULT_ZOOM = 4;
const BASE_PPS = 24;
const SNAP_PX = 8;

export interface DropHint {
  trackId: TrackId;
  start: number;
  duration: number;
  valid: boolean;
}

export interface CutFlash {
  key: number;
  marks: { trackId: TrackId; time: number }[];
}

interface TimelineProps {
  doc: Doc;
  time: TimeStore;
  zoom: number;
  selection: string[];
  fresh: ReadonlySet<string>;
  cut: CutFlash | null;
  snap: boolean;
  ripple: boolean;
  dropHint: DropHint | null;
  status: { key: number; text: string } | null;
  scrollRef: RefObject<HTMLDivElement>;
  onSelect: (ids: string[]) => void;
  onCommit: (next: Doc, label: string, coalesce?: string) => void;
  onSeek: (t: number) => void;
  onZoom: (index: number) => void;
  onToggleSnap: () => void;
  onToggleRipple: () => void;
  onSplit: () => void;
  onDelete: (ripple?: boolean, ids?: string[]) => boolean;
  onDuplicate: () => void;
  onMarker: (at?: number) => void;
  onRemoveMarker: (id: string) => void;
  onSpeed: (ids: string[], speed: number) => void;
  onTrack: (id: TrackId, field: 'muted' | 'locked' | 'hidden') => void;
  onInspect: () => void;
  announce: (text: string) => void;
}

/** 첫 레인의 왼쪽 위치(트랙 머리 폭) — 스크롤 계산에 쓴다 */
export function laneOffset(scroll: HTMLElement | null): number {
  const lane = scroll?.querySelector<HTMLElement>('[data-lane]');
  return lane ? lane.offsetLeft : 0;
}

/** 화면 좌표 → 레인과 시간. 레인 밖이면 null */
export function hitLane(scroll: HTMLElement | null, x: number, y: number, pps: number): { trackId: TrackId; time: number } | null {
  if (!scroll) return null;
  const box = scroll.getBoundingClientRect();
  if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
  for (const lane of Array.from(scroll.querySelectorAll<HTMLElement>('[data-lane]'))) {
    const r = lane.getBoundingClientRect();
    if (y >= r.top && y < r.bottom) {
      const head = laneOffset(scroll);
      if (x < box.left + head) return null;
      return { trackId: lane.dataset.lane as TrackId, time: Math.max(0, (x - r.left) / pps) };
    }
  }
  return null;
}

function tickSpec(pps: number) {
  const majors = [1, 2, 5, 10, 15, 30, 60, 120];
  const major = majors.find((m) => m * pps >= 64) ?? 120;
  let minor = major / 5;
  if (minor * pps < 7) minor = major / 2;
  if (major === 1 && pps >= 120) minor = 1 / 10;
  return { major, minor };
}

const TRACK_KIND_LABEL: Record<TrackId, string> = { V2: '텍스트·오버레이 트랙', V1: '비디오 트랙', A1: '오디오 트랙', A2: '음악 트랙' };

/* ------------------------------------------------------------------ */
/* 재생 헤드                                                            */
/* ------------------------------------------------------------------ */

function PlayheadLine({ time, pps }: { time: TimeStore; pps: number }) {
  const t = useTime(time);
  return <div className="video-editor-playhead" style={{ transform: `translateX(${(t * pps).toFixed(2)}px)` }} aria-hidden="true" />;
}

function PlayheadHead({
  time,
  pps,
  end,
  points,
  onSeek,
}: {
  time: TimeStore;
  pps: number;
  end: number;
  points: number[];
  onSeek: (t: number) => void;
}) {
  const t = useTime(time);
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    const step = e.shiftKey ? 1 : FRAME;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = t - step;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = t + step;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = end;
    else if (e.key === 'PageUp') next = [...points].reverse().find((p) => p < t - FRAME / 2) ?? 0;
    else if (e.key === 'PageDown') next = points.find((p) => p > t + FRAME / 2) ?? end;
    if (next === null) return;
    e.preventDefault();
    onSeek(snapFrame(clamp(next, 0, end)));
  };
  return (
    <div
      className="video-editor-playhead-head"
      style={{ transform: `translateX(${(t * pps).toFixed(2)}px)` }}
      role="slider"
      tabIndex={0}
      aria-label="재생 헤드"
      aria-valuemin={0}
      aria-valuemax={Math.round(end * 100) / 100}
      aria-valuenow={Math.round(t * 100) / 100}
      aria-valuetext={formatTimecode(t)}
      onKeyDown={onKeyDown}
    >
      <span className="video-editor-playhead-head__cap" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 클립                                                                 */
/* ------------------------------------------------------------------ */

interface ClipView {
  start: number;
  duration: number;
  offset: number;
  dy: number;
}

const ClipBlock = memo(function ClipBlock({
  clip,
  view,
  pps,
  selected,
  fresh,
  dragging,
  track,
  hintId,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
  onDoubleClick,
}: {
  clip: Clip;
  view: ClipView | null;
  pps: number;
  selected: boolean;
  fresh: boolean;
  dragging: boolean;
  track: Track;
  hintId: string;
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>, clip: Clip) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onKeyDown: (e: ReactKeyboardEvent<HTMLDivElement>, clip: Clip) => void;
  onDoubleClick: () => void;
}) {
  const start = view?.start ?? clip.start;
  const duration = view?.duration ?? clip.duration;
  const offset = view?.offset ?? clip.offset;
  const width = Math.max(2, duration * pps);
  const f = clip.filters;
  const style = {
    '--x': `${(start * pps).toFixed(2)}px`,
    '--dy': `${view?.dy ?? 0}px`,
    width: `${width.toFixed(2)}px`,
    '--gs': `${f.grayscale}%`,
    '--ct': `${f.contrast}%`,
    '--br': `${f.brightness}%`,
    '--bl': f.blur,
    '--iv': `${f.invert}%`,
  } as CSSProperties;

  const label = `${clip.name}, ${KIND_LABEL[clip.kind]}, 시작 ${formatShort(start)}, 길이 ${formatDuration(duration)}${clip.speed !== 1 ? `, ${clip.speed}배속` : ''}${selected ? ', 선택됨' : ''}${track.locked ? ', 잠김' : ''}`;

  let body = null;
  if (clip.kind === 'audio') {
    body = (
      <Waveform
        art={clip.art}
        from={offset}
        to={offset + duration * clip.speed}
        bars={width / 3.2}
        className="video-editor-clip__wave"
      />
    );
  } else if (clip.kind === 'text') {
    body = <span className="video-editor-clip__textprev">{clip.text?.content}</span>;
  } else {
    const tile = 56;
    const n = clamp(Math.ceil(width / tile), 1, 18);
    body = (
      <span className="video-editor-clip__strip">
        {Array.from({ length: n }, (_, i) => (
          <SceneArt key={i} art={clip.art} t={clip.kind === 'image' ? 0 : offset + ((i * tile) / pps) * clip.speed} />
        ))}
      </span>
    );
  }

  const inW = clip.kind === 'audio' ? clip.fadeIn : clip.inT !== 'none' ? clip.inDur : 0;
  const outW = clip.kind === 'audio' ? clip.fadeOut : clip.outT !== 'none' ? clip.outDur : 0;

  return (
    <div
      className="video-editor-clip"
      data-kind={clip.kind}
      data-clip-id={clip.id}
      data-selected={selected || undefined}
      data-fresh={fresh || undefined}
      data-dragging={dragging || undefined}
      data-locked={track.locked || undefined}
      data-muted={(track.kind === 'audio' && track.muted) || undefined}
      data-narrow={width < 44 || undefined}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-describedby={hintId}
      style={style}
      onPointerDown={(e) => onPointerDown(e, clip)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => onKeyDown(e, clip)}
      onDoubleClick={onDoubleClick}
    >
      <span className="video-editor-clip__body">{body}</span>
      <span className="video-editor-clip__head">
        <span className="video-editor-clip__name">{clip.name}</span>
        {clip.speed !== 1 && <span className="video-editor-clip__tag">{clip.speed}×</span>}
        {hasFilters(clip.filters) && <span className="video-editor-clip__tag">fx</span>}
      </span>
      {inW > 0 && <span className="video-editor-clip__fade video-editor-clip__fade--in" style={{ width: `${Math.min(inW * pps, width / 2)}px` }} />}
      {outW > 0 && <span className="video-editor-clip__fade video-editor-clip__fade--out" style={{ width: `${Math.min(outW * pps, width / 2)}px` }} />}
      {!track.locked && (
        <>
          <span className="video-editor-clip__handle video-editor-clip__handle--left" data-handle="left" aria-hidden="true" />
          <span className="video-editor-clip__handle video-editor-clip__handle--right" data-handle="right" aria-hidden="true" />
        </>
      )}
    </div>
  );
});

/* ------------------------------------------------------------------ */
/* 타임라인                                                             */
/* ------------------------------------------------------------------ */

interface Gesture {
  mode: 'move' | 'trim-left' | 'trim-right';
  pointerId: number;
  x0: number;
  y0: number;
  started: boolean;
  anchor: Clip;
  ids: string[];
  /** 포인터를 누를 때 이미 선택돼 있던 클립(드래그 없이 떼면 그 클립만 선택) */
  wasSelected: boolean;
  lanes: { id: TrackId; top: number; bottom: number }[];
}

interface DragPreview {
  views: Map<string, ClipView>;
  trackId: TrackId;
  snapAt: number | null;
}

export function Timeline(props: TimelineProps) {
  const {
    doc,
    time,
    zoom,
    selection,
    fresh,
    cut,
    snap,
    ripple,
    dropHint,
    status,
    scrollRef,
    onSelect,
    onCommit,
    onSeek,
    onZoom,
    onToggleSnap,
    onToggleRipple,
    onSplit,
    onDelete,
    onDuplicate,
    onMarker,
    onRemoveMarker,
    onSpeed,
    onTrack,
    onInspect,
    announce,
  } = props;
  const pps = ZOOM_LEVELS[zoom];
  const zoomPct = Math.round((pps / BASE_PPS) * 100);
  const selected = useMemo(() => new Set(selection), [selection]);
  const end = Math.max(...doc.clips.map(clipEnd), 0);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [viewW, setViewW] = useState(800);
  const [preview, setPreview] = useState<DragPreview | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const [menu, setMenu] = useState<{ kind: 'clip' } | { kind: 'lane'; time: number }>({ kind: 'lane', time: 0 });
  const menuClip = useRef<string | null>(null);
  const hintId = 'video-editor-clip-hint';

  // 보이는 폭을 재서 눈금자를 화면 끝까지 그린다
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setViewW(el.clientWidth));
    ro.observe(el);
    setViewW(el.clientWidth);
    return () => ro.disconnect();
  }, [scrollRef]);

  // 확대·축소: 기준점(포인터 또는 재생 헤드)이 화면에서 같은 자리에 머물게 스크롤을 맞춘다
  const zoomAnchor = useRef<{ time: number; offset: number } | null>(null);
  const prevPps = useRef(pps);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const old = prevPps.current;
    prevPps.current = pps;
    if (!el || old === pps) return;
    const anchor = zoomAnchor.current ?? { time: time.get(), offset: time.get() * old - el.scrollLeft };
    zoomAnchor.current = null;
    const canvas = canvasRef.current;
    canvas?.setAttribute('data-instant', '');
    el.scrollLeft = Math.max(0, anchor.time * pps - anchor.offset);
    const f = requestAnimationFrame(() => requestAnimationFrame(() => canvas?.removeAttribute('data-instant')));
    return () => cancelAnimationFrame(f);
  }, [pps, scrollRef, time]);

  // Ctrl/⌘ + 휠: 포인터 아래 시간을 기준으로 확대
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      const next = clamp(zoomRef.current + dir, 0, ZOOM_LEVELS.length - 1);
      if (next === zoomRef.current) return;
      const box = el.getBoundingClientRect();
      const offset = e.clientX - box.left - laneOffset(el);
      const old = ZOOM_LEVELS[zoomRef.current];
      zoomAnchor.current = { time: Math.max(0, (el.scrollLeft + offset) / old), offset };
      onZoom(next);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [scrollRef, onZoom]);

  const totalSeconds = Math.max(end + 30, (viewW - 120) / pps + 2);
  const laneW = Math.ceil(totalSeconds * pps);
  const { major, minor } = tickSpec(pps);
  const labels = useMemo(() => {
    const out: number[] = [];
    for (let s = 0; s <= totalSeconds; s += major) out.push(s);
    return out;
  }, [totalSeconds, major]);
  const points = useMemo(() => editPoints(doc.clips), [doc.clips]);

  /* ---- 스크럽(눈금자·재생 헤드) ---------------------------------------- */
  const scrub = useRef<number | null>(null);
  const seekAt = (clientX: number) => {
    const lane = canvasRef.current?.querySelector<HTMLElement>('[data-lane]');
    if (!lane) return;
    const t = (clientX - lane.getBoundingClientRect().left) / pps;
    onSeek(snapFrame(clamp(t, 0, totalSeconds)));
  };
  const onScrubStart = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('.video-editor-marker')) return;
    e.preventDefault();
    const el = e.currentTarget;
    capture(el, e.pointerId);
    scrub.current = e.pointerId;
    seekAt(e.clientX);
    const move = (ev: PointerEvent) => scrub.current === ev.pointerId && seekAt(ev.clientX);
    const up = (ev: PointerEvent) => {
      if (scrub.current !== ev.pointerId) return;
      scrub.current = null;
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  /* ---- 클립 드래그(이동·다듬기) ---------------------------------------- */
  const trackOf = (id: TrackId) => doc.tracks.find((t) => t.id === id)!;

  const onClipPointerDown = (e: ReactPointerEvent<HTMLDivElement>, clip: Clip) => {
    if (e.button !== 0) return;
    const handle = (e.target as HTMLElement).closest<HTMLElement>('[data-handle]')?.dataset.handle;
    const was = selected.has(clip.id);
    let ids: string[];
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      ids = was ? selection.filter((id) => id !== clip.id) : [...selection, clip.id];
      onSelect(ids);
      if (was) return; // 선택을 뺐으면 드래그하지 않는다
    } else if (!was) {
      ids = [clip.id];
      onSelect(ids);
    } else ids = selection;
    if (trackOf(clip.trackId).locked) return;
    const moving = handle ? [clip.id] : ids.filter((id) => {
      const c = doc.clips.find((x) => x.id === id);
      return c && !trackOf(c.trackId).locked;
    });
    capture(e.currentTarget, e.pointerId);
    const lanes = Array.from(canvasRef.current?.querySelectorAll<HTMLElement>('[data-lane]') ?? []).map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.lane as TrackId, top: r.top, bottom: r.bottom };
    });
    gesture.current = {
      mode: handle === 'left' ? 'trim-left' : handle === 'right' ? 'trim-right' : 'move',
      pointerId: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      started: false,
      anchor: clip,
      ids: moving,
      wasSelected: was && !(e.shiftKey || e.metaKey || e.ctrlKey),
      lanes,
    };
  };

  const computePreview = (g: Gesture, x: number, y: number): DragPreview => {
    const dt = (x - g.x0) / pps;
    const ignore = new Set(g.ids);
    const threshold = SNAP_PX / pps;
    const candidates = snap ? [...editPoints(doc.clips, ignore), snapFrame(time.get()), ...doc.markers.map((m) => m.time)] : [];
    const views = new Map<string, ClipView>();
    const a = g.anchor;
    let snapAt: number | null = null;

    if (g.mode === 'move') {
      const group = doc.clips.filter((c) => ignore.has(c.id));
      const gStart = Math.min(...group.map((c) => c.start));
      const gEnd = Math.max(...group.map(clipEnd));
      let delta = dt;
      if (snap) {
        const s = nearestSnap(gStart + delta, candidates, threshold);
        const e2 = nearestSnap(gEnd + delta, candidates, threshold);
        const ds = s === null ? Infinity : Math.abs(s - (gStart + delta));
        const de = e2 === null ? Infinity : Math.abs(e2 - (gEnd + delta));
        if (s !== null && ds <= de) {
          delta = s - gStart;
          snapAt = s;
        } else if (e2 !== null) {
          delta = e2 - gEnd;
          snapAt = e2;
        }
      }
      delta = Math.max(delta, -gStart);
      // 한 클립만 옮길 때는 같은 종류의 다른 트랙으로도 옮긴다
      let trackId = a.trackId;
      let dy = 0;
      if (group.length === 1) {
        const lane = g.lanes.find((l) => y >= l.top && y < l.bottom);
        const from = g.lanes.find((l) => l.id === a.trackId);
        if (lane && from && compatible(a.kind, lane.id) && !trackOf(lane.id).locked) {
          trackId = lane.id;
          dy = lane.top - from.top;
        }
      }
      for (const c of group) views.set(c.id, { start: c.start + delta, duration: c.duration, offset: c.offset, dy });
      return { views, trackId, snapAt };
    }

    const { minStart, maxEnd } = trimLimits(doc.clips, a);
    if (g.mode === 'trim-left') {
      let s = clamp(a.start + dt, minStart, clipEnd(a) - MIN_DURATION);
      const hit = snap ? nearestSnap(s, candidates, threshold) : null;
      if (hit !== null && hit >= minStart && hit <= clipEnd(a) - MIN_DURATION) {
        s = hit;
        snapAt = hit;
      }
      views.set(a.id, { start: s, duration: clipEnd(a) - s, offset: a.offset + (s - a.start) * a.speed, dy: 0 });
    } else {
      let e2 = clamp(clipEnd(a) + dt, a.start + MIN_DURATION, maxEnd);
      const hit = snap ? nearestSnap(e2, candidates, threshold) : null;
      if (hit !== null && hit <= maxEnd && hit >= a.start + MIN_DURATION) {
        e2 = hit;
        snapAt = hit;
      }
      views.set(a.id, { start: a.start, duration: e2 - a.start, offset: a.offset, dy: 0 });
    }
    return { views, trackId: a.trackId, snapAt };
  };

  const onClipPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId || g.ids.length === 0) return;
    if (!g.started) {
      if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 4) return;
      g.started = true;
    }
    setPreview(computePreview(g, e.clientX, e.clientY));
  };

  const onClipPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    if (!g.started || e.type === 'pointercancel') {
      setPreview(null);
      if (!g.started && g.wasSelected && selection.length > 1) onSelect([g.anchor.id]);
      return;
    }
    const p = computePreview(g, e.clientX, e.clientY);
    setPreview(null);
    const ignore = new Set(g.ids);
    if (g.mode === 'move') {
      const moved = doc.clips.filter((c) => ignore.has(c.id));
      if (moved.length === 1) {
        const c = moved[0];
        const v = p.views.get(c.id)!;
        let start = snapFrame(v.start);
        if (overlaps(doc.clips, p.trackId, start, c.duration, ignore)) start = findFreeStart(doc.clips, p.trackId, start, c.duration, ignore);
        if (start === c.start && p.trackId === c.trackId) return;
        onCommit({ ...doc, clips: doc.clips.map((x) => (x.id === c.id ? { ...x, start, trackId: p.trackId } : x)) }, '클립 이동');
        announce(`${c.name}을(를) ${p.trackId !== c.trackId ? `${p.trackId} 트랙 ` : ''}${formatTimecode(start)}로 이동함`);
        return;
      }
      const next = doc.clips.map((c) => (ignore.has(c.id) ? { ...c, start: snapFrame(p.views.get(c.id)!.start) } : c));
      const blocked = next.some((c) => ignore.has(c.id) && overlaps(next, c.trackId, c.start, c.duration, new Set([c.id])));
      if (blocked) {
        announce('다른 클립과 겹쳐서 이동하지 않았습니다');
        return;
      }
      onCommit({ ...doc, clips: next }, `클립 ${moved.length}개 이동`);
      announce(`클립 ${moved.length}개를 이동함`);
      return;
    }
    const v = p.views.get(g.anchor.id)!;
    const start = snapFrame(v.start);
    const duration = snapFrame(v.start + v.duration) - start;
    const offset = g.anchor.offset + (start - g.anchor.start) * g.anchor.speed;
    if (start === g.anchor.start && duration === g.anchor.duration) return;
    onCommit(
      {
        ...doc,
        clips: doc.clips.map((c) =>
          c.id === g.anchor.id
            ? { ...c, start, duration, offset, inDur: Math.min(c.inDur, duration / 2), outDur: Math.min(c.outDur, duration / 2), fadeIn: Math.min(c.fadeIn, duration / 2), fadeOut: Math.min(c.fadeOut, duration / 2) }
            : c,
        ),
      },
      '클립 다듬기',
    );
    announce(`${g.anchor.name} 길이 ${formatDuration(duration)}`);
  };

  /* ---- 클립 키보드 ------------------------------------------------------ */
  const focusClip = (id: string) =>
    requestAnimationFrame(() => canvasRef.current?.querySelector<HTMLElement>(`[data-clip-id="${id}"]`)?.focus());

  const onClipKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>, clip: Clip) => {
    const k = e.key;
    const mod = e.ctrlKey || e.metaKey;
    if (k === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) onSelect(selected.has(clip.id) ? selection.filter((id) => id !== clip.id) : [...selection, clip.id]);
      else {
        onSelect([clip.id]);
        onInspect();
      }
      return;
    }
    if (k === 'ContextMenu' || (e.shiftKey && k === 'F10')) {
      e.preventDefault();
      if (!selected.has(clip.id)) onSelect([clip.id]);
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + Math.min(24, r.width / 2), clientY: r.bottom - 6 }));
      return;
    }
    if (k === 'Delete' || k === 'Backspace') {
      e.preventDefault();
      const ids = selected.has(clip.id) ? selection : [clip.id];
      const same = doc.clips.filter((c) => c.trackId === clip.trackId && !ids.includes(c.id)).sort((a, b) => a.start - b.start);
      const nextClip = same.find((c) => c.start >= clip.start) ?? same[same.length - 1];
      if (!onDelete(e.shiftKey || ripple, ids)) return;
      if (nextClip) focusClip(nextClip.id);
      else requestAnimationFrame(() => scrollRef.current?.focus());
      return;
    }
    const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (!arrows.includes(k)) return;
    e.preventDefault();
    const track = trackOf(clip.trackId);
    if (track.locked) {
      announce(`${track.id} 트랙이 잠겨 있습니다`);
      return;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      const order = doc.tracks.map((t) => t.id);
      const idx = order.indexOf(clip.trackId);
      const target = order[idx + (k === 'ArrowUp' ? -1 : 1)];
      if (!target || !compatible(clip.kind, target) || trackOf(target).locked) {
        announce('옮길 수 있는 트랙이 없습니다');
        return;
      }
      if (overlaps(doc.clips, target, clip.start, clip.duration, new Set([clip.id]))) {
        announce(`${target} 트랙의 같은 자리에 다른 클립이 있습니다`);
        return;
      }
      onCommit({ ...doc, clips: doc.clips.map((c) => (c.id === clip.id ? { ...c, trackId: target } : c)) }, '트랙 이동');
      announce(`${clip.name}을(를) ${target} 트랙으로 옮김`);
      focusClip(clip.id);
      return;
    }
    const dir = k === 'ArrowLeft' ? -1 : 1;
    const step = (mod ? 1 : FRAME) * dir;
    if (e.shiftKey) {
      // Shift: 끝 다듬기, Alt+Shift: 시작 다듬기
      const { minStart, maxEnd } = trimLimits(doc.clips, clip);
      let next: Clip;
      if (e.altKey) {
        const s = snapFrame(clamp(clip.start + step, minStart, clipEnd(clip) - MIN_DURATION));
        next = { ...clip, start: s, duration: clipEnd(clip) - s, offset: clip.offset + (s - clip.start) * clip.speed };
      } else {
        const en = snapFrame(clamp(clipEnd(clip) + step, clip.start + MIN_DURATION, maxEnd));
        next = { ...clip, duration: en - clip.start };
      }
      if (next.start === clip.start && next.duration === clip.duration) {
        announce('더 다듬을 수 없습니다');
        return;
      }
      onCommit({ ...doc, clips: doc.clips.map((c) => (c.id === clip.id ? next : c)) }, '클립 다듬기', `trim-${clip.id}`);
      announce(`길이 ${formatDuration(next.duration)}`);
      return;
    }
    const start = snapFrame(Math.max(0, clip.start + step));
    if (start === clip.start) return;
    if (overlaps(doc.clips, clip.trackId, start, clip.duration, new Set([clip.id]))) {
      announce('다른 클립과 겹쳐서 이동할 수 없습니다');
      return;
    }
    onCommit({ ...doc, clips: doc.clips.map((c) => (c.id === clip.id ? { ...c, start } : c)) }, '클립 이동', `nudge-${clip.id}`);
    announce(`시작 ${formatTimecode(start)}`);
  };

  /* ---- 오른쪽 클릭 메뉴 -------------------------------------------------- */
  const onContextCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const clipEl = target.closest<HTMLElement>('[data-clip-id]');
    if (clipEl) {
      const id = clipEl.dataset.clipId!;
      menuClip.current = id;
      if (!selected.has(id)) onSelect([id]);
      setMenu({ kind: 'clip' });
      return;
    }
    menuClip.current = null;
    const lane = canvasRef.current?.querySelector<HTMLElement>('[data-lane]');
    const t = lane ? Math.max(0, (e.clientX - lane.getBoundingClientRect().left) / pps) : 0;
    setMenu({ kind: 'lane', time: snapFrame(t) });
  };
  const menuSel = menuClip.current && !selected.has(menuClip.current) ? [menuClip.current] : selection;
  const menuClips = doc.clips.filter((c) => menuSel.includes(c.id));
  const speedValue = menuClips.length && menuClips.every((c) => c.speed === menuClips[0].speed) ? String(menuClips[0].speed) : '';
  const playheadT = time.get();
  const canSplit = menuClips.some((c) => playheadT > c.start + FRAME && playheadT < clipEnd(c) - FRAME);

  const lanePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    if (!e.shiftKey) onSelect([]);
  };

  const anySelected = selection.length > 0;

  return (
    <div className="video-editor-tl">
      <div className="video-editor-tl-toolbar" role="toolbar" aria-label="타임라인 도구" aria-orientation="horizontal">
        <div className="video-editor-tl-toolbar__group">
          <Tooltip placement="bottom" content={<TooltipShortcut label="재생 헤드에서 분할" keys={['S']} />}>
            <Button size="sm" variant="ghost" leftIcon={<Icon name="scissors" size={16} />} onClick={onSplit}>
              분할
            </Button>
          </Tooltip>
          <Tooltip placement="bottom" content={<TooltipShortcut label="복제" keys={['Ctrl', 'D']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="복제" disabled={!anySelected} onClick={onDuplicate}>
              <Icon name="copy" size={16} />
            </Button>
          </Tooltip>
          <Tooltip placement="bottom" content={<TooltipShortcut label={ripple ? '리플 삭제' : '삭제'} keys={['Delete']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label={ripple ? '리플 삭제' : '삭제'} disabled={!anySelected} onClick={() => onDelete()}>
              <Icon name="trash-2" size={16} />
            </Button>
          </Tooltip>
          <span className="video-editor-tl-toolbar__sep" aria-hidden="true" />
          <Tooltip placement="bottom" content={<TooltipShortcut label="스냅" keys={['N']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="스냅" aria-pressed={snap} active={snap} onClick={onToggleSnap}>
              <Icon name="magnet" size={16} />
            </Button>
          </Tooltip>
          <Tooltip placement="bottom" content="리플 삭제 — 지운 자리를 뒤 클립이 메운다">
            <Button size="sm" variant="ghost" shape="square" aria-label="리플 삭제" aria-pressed={ripple} active={ripple} onClick={onToggleRipple}>
              <Glyph name="ripple" />
            </Button>
          </Tooltip>
          <Tooltip placement="bottom" content={<TooltipShortcut label="마커 추가·제거" keys={['M']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="재생 헤드에 마커" onClick={() => onMarker()}>
              <Icon name="flag" size={16} />
            </Button>
          </Tooltip>
        </div>
        <div className="video-editor-tl-status" aria-hidden="true">
          {status && (
            <span key={status.key} className="video-editor-tl-status__pill">
              {status.text}
            </span>
          )}
        </div>
        <div className="video-editor-tl-toolbar__group video-editor-tl-zoom">
          <Tooltip placement="bottom" content={<TooltipShortcut label="축소" keys={['-']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="축소" disabled={zoom === 0} onClick={() => onZoom(zoom - 1)}>
              <Icon name="zoom-out" size={16} />
            </Button>
          </Tooltip>
          <Range
            size="xs"
            min={0}
            max={ZOOM_LEVELS.length - 1}
            value={zoom}
            aria-label="타임라인 확대"
            aria-valuetext={`${zoomPct}%`}
            className="video-editor-tl-zoom__range"
            onChange={(e) => onZoom(Number(e.target.value))}
          />
          <Tooltip placement="bottom" content={<TooltipShortcut label="확대" keys={['+']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="확대" disabled={zoom === ZOOM_LEVELS.length - 1} onClick={() => onZoom(zoom + 1)}>
              <Icon name="zoom-in" size={16} />
            </Button>
          </Tooltip>
          <span className="video-editor-tl-zoom__pct" aria-hidden="true">
            <SlidingNumber value={zoomPct} />%
          </span>
          <Tooltip placement="bottom" content={<TooltipShortcut label="전체 보기" keys={['\\']} />}>
            <Button
              size="sm"
              variant="ghost"
              shape="square"
              aria-label="전체 보기"
              onClick={() => {
                const avail = (scrollRef.current?.clientWidth ?? 800) - laneOffset(scrollRef.current) - 24;
                const target = avail / Math.max(end, 1);
                let idx = 0;
                ZOOM_LEVELS.forEach((z, i) => {
                  if (z <= target) idx = i;
                });
                zoomAnchor.current = { time: 0, offset: 0 };
                onZoom(idx);
                if (scrollRef.current) scrollRef.current.scrollLeft = 0;
              }}
            >
              <Icon name="expand" size={16} />
            </Button>
          </Tooltip>
        </div>
      </div>

      <p id={hintId} className="nw-sr-only">
        Enter 선택, Shift+Enter 선택 추가. 왼쪽·오른쪽 화살표 1프레임 이동, Ctrl과 함께 1초. Shift+화살표 끝 다듬기, Alt+Shift+화살표 시작 다듬기. 위·아래 화살표 트랙
        이동. Shift+F10 메뉴.
      </p>

      <ContextMenu
        onOpenChange={(open) => {
          if (!open && menuClip.current) {
            const id = menuClip.current;
            requestAnimationFrame(() => {
              if (document.activeElement === document.body || document.activeElement?.classList.contains('video-editor-tl-trigger')) focusClip(id);
            });
          }
        }}
      >
        <ContextMenuTrigger tabIndex={-1} className="video-editor-tl-trigger" onContextMenuCapture={onContextCapture}>
          <div className="video-editor-tl-scroll" ref={scrollRef} tabIndex={-1} aria-label="트랙">
            <div
              ref={canvasRef}
              className="video-editor-tl-canvas"
              data-gesture={preview ? 'active' : undefined}
              style={{ '--lane-w': `${laneW}px`, '--major': `${major * pps}px`, '--minor': `${minor * pps}px` } as CSSProperties}
            >
              <div className="video-editor-tl-corner">
                <span>{doc.tracks.length}개 트랙</span>
              </div>
              <div className="video-editor-ruler" onPointerDown={onScrubStart}>
                <div className="video-editor-ruler__ticks" aria-hidden="true" />
                {labels.map((s) => (
                  <span key={s} className="video-editor-ruler__label" style={{ transform: `translateX(${s * pps}px)` }} aria-hidden="true">
                    {formatShort(s)}
                  </span>
                ))}
                {doc.markers.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    className="video-editor-marker"
                    style={{ '--mx': `${m.time * pps}px` } as CSSProperties}
                    aria-label={`마커 ${i + 1}, ${formatTimecode(m.time)} — 누르면 이동, Delete로 제거`}
                    onClick={() => onSeek(m.time)}
                    onKeyDown={(e) => {
                      if (e.key === 'Delete' || e.key === 'Backspace') {
                        e.preventDefault();
                        onRemoveMarker(m.id);
                      }
                    }}
                  />
                ))}
                <PlayheadHead time={time} pps={pps} end={Math.max(end, 1)} points={points} onSeek={onSeek} />
              </div>

              {doc.tracks.map((track) => {
                const clips = doc.clips.filter((c) => c.trackId === track.id).sort((a, b) => a.start - b.start);
                const visual = track.kind === 'visual';
                return (
                  <Fragment key={track.id}>
                    <div className="video-editor-track-head" data-kind={track.kind} data-track={track.id}>
                      <span className="video-editor-track-head__id">{track.id}</span>
                      <span className="video-editor-track-head__name">{track.name}</span>
                      <span className="video-editor-track-head__toggles">
                        {visual ? (
                          <Button
                            size="xs"
                            variant="ghost"
                            shape="square"
                            className="video-editor-track-toggle"
                            data-off={track.hidden || undefined}
                            aria-label={`${track.id} ${track.name} 트랙 표시`}
                            aria-pressed={!track.hidden}
                            onClick={() => onTrack(track.id, 'hidden')}
                          >
                            <Icon name={track.hidden ? 'eye-off' : 'eye'} size={14} />
                          </Button>
                        ) : (
                          <Button
                            size="xs"
                            variant="ghost"
                            shape="square"
                            className="video-editor-track-toggle"
                            data-off={track.muted || undefined}
                            aria-label={`${track.id} ${track.name} 트랙 음소거`}
                            aria-pressed={track.muted}
                            onClick={() => onTrack(track.id, 'muted')}
                          >
                            <Icon name={track.muted ? 'volume-x' : 'volume-2'} size={14} />
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="ghost"
                          shape="square"
                          className="video-editor-track-toggle"
                          data-on={track.locked || undefined}
                          aria-label={`${track.id} ${track.name} 트랙 잠금`}
                          aria-pressed={track.locked}
                          onClick={() => onTrack(track.id, 'locked')}
                        >
                          <Icon name="lock" size={13} />
                        </Button>
                      </span>
                    </div>
                    <div
                      className="video-editor-lane"
                      data-lane={track.id}
                      data-kind={track.kind}
                      data-hidden={track.hidden || undefined}
                      data-locked={track.locked || undefined}
                      role="group"
                      aria-label={`${track.id} ${TRACK_KIND_LABEL[track.id]}, 클립 ${clips.length}개${track.locked ? ', 잠김' : ''}${track.hidden ? ', 숨김' : ''}${track.muted ? ', 음소거' : ''}`}
                      onPointerDown={lanePointerDown}
                    >
                      {clips.map((clip) => {
                        const view = preview?.views.get(clip.id) ?? null;
                        return (
                          <ClipBlock
                            key={clip.id}
                            clip={clip}
                            view={view}
                            pps={pps}
                            selected={selected.has(clip.id)}
                            fresh={fresh.has(clip.id)}
                            dragging={!!view}
                            track={track}
                            hintId={hintId}
                            onPointerDown={onClipPointerDown}
                            onPointerMove={onClipPointerMove}
                            onPointerUp={onClipPointerUp}
                            onKeyDown={onClipKeyDown}
                            onDoubleClick={onInspect}
                          />
                        );
                      })}
                      {dropHint && dropHint.trackId === track.id && (
                        <span
                          className="video-editor-drop"
                          data-valid={dropHint.valid || undefined}
                          style={{ transform: `translateX(${dropHint.start * pps}px)`, width: `${dropHint.duration * pps}px` }}
                          aria-hidden="true"
                        />
                      )}
                      {cut?.marks
                        .filter((m) => m.trackId === track.id)
                        .map((m) => (
                          <span key={`${cut.key}-${m.time}`} className="video-editor-cut" style={{ '--cx': `${m.time * pps}px` } as CSSProperties} aria-hidden="true" />
                        ))}
                    </div>
                  </Fragment>
                );
              })}

              <PlayheadLine time={time} pps={pps} />
              {preview?.snapAt != null && <span className="video-editor-snapline" style={{ '--sx': `${preview.snapAt * pps}px` } as CSSProperties} aria-hidden="true" />}
            </div>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="video-editor-menu">
          {menu.kind === 'clip' ? (
            <>
              <ContextMenuGroup>
              <ContextMenuLabel>{menuClips.length > 1 ? `클립 ${menuClips.length}개` : menuClips[0]?.name ?? '클립'}</ContextMenuLabel>
              <ContextMenuItem disabled={!canSplit} onClick={onSplit}>
                <Icon name="scissors" size={16} />
                재생 헤드에서 분할
                <ContextMenuShortcut>S</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem onClick={onDuplicate}>
                <Icon name="copy" size={16} />
                복제
                <ContextMenuShortcut>Ctrl+D</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem onClick={onInspect}>
                <Icon name="sliders-horizontal" size={16} />
                속성 보기
              </ContextMenuItem>
              </ContextMenuGroup>
              {menuClips.some((c) => c.kind === 'video' || c.kind === 'audio') && (
                <ContextMenuSub>
                  <ContextMenuSubTrigger>
                    <Icon name="zap" size={16} />
                    속도
                  </ContextMenuSubTrigger>
                  <ContextMenuSubContent>
                    <ContextMenuRadioGroup
                      value={speedValue}
                      onValueChange={(v) =>
                        onSpeed(
                          menuClips.filter((c) => c.kind === 'video' || c.kind === 'audio').map((c) => c.id),
                          Number(v),
                        )
                      }
                    >
                      {SPEEDS.map((s) => (
                        <ContextMenuRadioItem key={s} value={String(s)}>
                          {s}×{s === 1 ? ' 원래 속도' : ''}
                        </ContextMenuRadioItem>
                      ))}
                    </ContextMenuRadioGroup>
                  </ContextMenuSubContent>
                </ContextMenuSub>
              )}
              <ContextMenuSeparator />
              <ContextMenuItem variant="destructive" onClick={() => onDelete(false, menuSel)}>
                <Icon name="trash-2" size={16} />
                삭제
                <ContextMenuShortcut>Delete</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem variant="destructive" onClick={() => onDelete(true, menuSel)}>
                <Glyph name="ripple" />
                리플 삭제
                <ContextMenuShortcut>Shift+Del</ContextMenuShortcut>
              </ContextMenuItem>
            </>
          ) : (
            <>
              <ContextMenuGroup>
              <ContextMenuLabel>{formatTimecode(menu.time)}</ContextMenuLabel>
              <ContextMenuItem onClick={() => onSeek(menu.time)}>
                <Icon name="mouse-pointer-2" size={16} />
                재생 헤드를 여기로
              </ContextMenuItem>
              <ContextMenuItem onClick={() => onMarker(menu.time)}>
                <Icon name="flag" size={16} />
                여기에 마커 추가
              </ContextMenuItem>
              <ContextMenuItem onClick={() => onSelect(doc.clips.map((c) => c.id))}>
                <Icon name="layers" size={16} />
                모든 클립 선택
                <ContextMenuShortcut>Ctrl+A</ContextMenuShortcut>
              </ContextMenuItem>
              </ContextMenuGroup>
            </>
          )}
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
