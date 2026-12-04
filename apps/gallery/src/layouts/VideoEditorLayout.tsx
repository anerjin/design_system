import './video-editor.css';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Alert,
  Button,
  Icon,
  Input,
  Range,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  Select,
  Tooltip,
  TooltipShortcut,
  toast,
} from '@neowave/core';
import { SceneArt } from './video-editor-art';
import { ExportModal, ShortcutsModal, estimateMB, type ExportJob, type ExportSettings } from './video-editor-dialogs';
import { Inspector } from './video-editor-inspector';
import { MediaBin, type EffectAction } from './video-editor-media';
import {
  ASPECTS,
  FRAME,
  INITIAL_ASSETS,
  INITIAL_DOC,
  MIN_DURATION,
  capture,
  clamp,
  clipEnd,
  clipFromAsset,
  compatible,
  createTimeStore,
  defaultTrackFor,
  editPoints,
  findFreeStart,
  formatDuration,
  formatTimecode,
  nearestSnap,
  overlaps,
  projectEnd,
  snapFrame,
  splitClip,
  trimLimits,
  uid,
  useTime,
  type ArtKind,
  type AspectRatio,
  type Asset,
  type AssetCategory,
  type Clip,
  type Doc,
  type TimeStore,
  type TrackId,
} from './video-editor-model';
import { Stage, Transport } from './video-editor-preview';
import { DEFAULT_ZOOM, Timeline, ZOOM_LEVELS, hitLane, laneOffset, type CutFlash, type DropHint } from './video-editor-timeline';

/**
 * 비디오 에디터 — owner: agent-v.
 *
 * 상단 바(이름·자동 저장·실행 취소·화면 비율·내보내기), 미디어 라이브러리, 미리보기, 속성 패널,
 * 크기를 바꿀 수 있는 타임라인으로 이루어진 편집 화면. 미디어는 CSS 그림이고 재생은 타이머로 흉내 낸다.
 * 편집은 Doc 스냅숏으로 기록돼 실행 취소·다시 실행된다. 화면 폭에 따라 패널이 접힌다(data-mode).
 */

type Mode = 'full' | 'medium' | 'compact' | 'narrow';
const modeFor = (w: number): Mode => (w >= 1000 ? 'full' : w >= 760 ? 'medium' : w >= 560 ? 'compact' : 'narrow');

interface HistoryEntry {
  doc: Doc;
  label: string;
}
interface History {
  doc: Doc;
  past: HistoryEntry[];
  future: HistoryEntry[];
}

interface AssetDrag {
  asset: Asset;
  x: number;
  y: number;
  hint: DropHint | null;
}

const IMPORT_ART: ArtKind[] = ['forest', 'ocean', 'city', 'mountain', 'road', 'gradient'];

function isTyping(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset'].includes(el.type);
  return false;
}

function relativeSaved(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return '방금';
  const m = Math.round(s / 60);
  return m < 60 ? `${m}분 전` : `${Math.round(m / 60)}시간 전`;
}

/** 무대 아래 진행 막대(좁은 화면) — 시간 저장소를 따라 움직인다 */
function SeekBar({ time, end, onSeek }: { time: TimeStore; end: number; onSeek: (t: number) => void }) {
  const t = useTime(time);
  return (
    <Range
      size="xs"
      min={0}
      max={Math.max(1, Math.round(end * 30))}
      value={Math.round(t * 30)}
      aria-label="재생 위치"
      aria-valuetext={formatTimecode(t)}
      onChange={(e) => onSeek(Number(e.target.value) / 30)}
      className="video-editor-seek"
    />
  );
}

export function VideoEditorLayout() {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLElement>(null);
  const inspRef = useRef<HTMLElement>(null);
  const [time] = useState(() => createTimeStore(12 + 8 / 30));

  /* ---- 문서와 실행 취소 기록 ------------------------------------------- */
  const [hist, setHist] = useState<History>({ doc: INITIAL_DOC, past: [], future: [] });
  const doc = hist.doc;
  const docRef = useRef(doc);
  docRef.current = doc;
  const histRef = useRef(hist);
  histRef.current = hist;
  const lastCommit = useRef<{ key?: string; at: number }>({ at: 0 });

  const [selection, setSelection] = useState<string[]>(['v3']);
  const selRef = useRef(selection);
  selRef.current = selection;

  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const saveTimer = useRef(0);

  const [live, setLive] = useState('');
  const [status, setStatus] = useState<{ key: number; text: string } | null>(null);
  const statusTimer = useRef(0);
  const announce = useCallback((text: string, pill?: string) => {
    setLive(text);
    if (pill) {
      setStatus({ key: Date.now(), text: pill });
      window.clearTimeout(statusTimer.current);
      statusTimer.current = window.setTimeout(() => setStatus(null), 1800);
    }
  }, []);

  const markDirty = useCallback(() => {
    setSaving(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      setSaving(false);
      setSavedAt(Date.now());
      setNow(Date.now());
    }, 900);
  }, []);

  const commit = useCallback(
    (next: Doc, label: string, coalesce?: string) => {
      const t = performance.now();
      const merge = !!coalesce && lastCommit.current.key === coalesce && t - lastCommit.current.at < 1000;
      lastCommit.current = { key: coalesce, at: t };
      setHist((h) => {
        if (next === h.doc) return h;
        return {
          doc: next,
          past: merge && h.past.length ? h.past : [...h.past.slice(-79), { doc: h.doc, label }],
          future: [],
        };
      });
      markDirty();
    },
    [markDirty],
  );

  const undo = useCallback(() => {
    const h = histRef.current;
    const entry = h.past[h.past.length - 1];
    if (!entry) return announce('실행 취소할 작업이 없습니다');
    lastCommit.current = { at: 0 };
    setHist({ doc: entry.doc, past: h.past.slice(0, -1), future: [{ doc: h.doc, label: entry.label }, ...h.future] });
    setSelection((s) => s.filter((id) => entry.doc.clips.some((c) => c.id === id)));
    markDirty();
    announce(`실행 취소: ${entry.label}`, `↶ ${entry.label}`);
  }, [announce, markDirty]);

  const redo = useCallback(() => {
    const h = histRef.current;
    const entry = h.future[0];
    if (!entry) return announce('다시 실행할 작업이 없습니다');
    lastCommit.current = { at: 0 };
    setHist({ doc: entry.doc, past: [...h.past, { doc: h.doc, label: entry.label }], future: h.future.slice(1) });
    setSelection((s) => s.filter((id) => entry.doc.clips.some((c) => c.id === id)));
    markDirty();
    announce(`다시 실행: ${entry.label}`, `↷ ${entry.label}`);
  }, [announce, markDirty]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(saveTimer.current);
      window.clearTimeout(statusTimer.current);
    };
  }, []);

  /* ---- 프로젝트 ------------------------------------------------------- */
  const [name, setName] = useState('여름 브이로그 — 제주');
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const nameBtnRef = useRef<HTMLButtonElement>(null);
  const [aspect, setAspect] = useState<AspectRatio>('16:9');

  const end = Math.max(projectEnd(doc.clips), 1);
  const endRef = useRef(end);
  endRef.current = end;

  /* ---- 화면 폭 → 레이아웃 모드 ----------------------------------------- */
  const [mode, setMode] = useState<Mode>('full');
  // 첫 측정 뒤 두 프레임이 지나야 패널·프레임 전환을 켠다(마운트 때 움직이지 않게)
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);
  const [mediaOpen, setMediaOpen] = useState(true);
  const [inspOpen, setInspOpen] = useState(true);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const apply = () => setMode(modeFor(el.getBoundingClientRect().width));
    apply();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const prevMode = useRef<Mode | null>(null);
  useLayoutEffect(() => {
    if (prevMode.current === mode) return;
    prevMode.current = mode;
    setMediaOpen(mode === 'full' || mode === 'medium');
    setInspOpen(mode === 'full');
  }, [mode]);
  const mediaOverlay = mode === 'compact';
  const inspOverlay = mode === 'medium' || mode === 'compact';

  // 접힌 패널은 Tab 순서와 보조 기술에서 뺀다
  useEffect(() => {
    mediaRef.current?.toggleAttribute('inert', !mediaOpen);
    inspRef.current?.toggleAttribute('inert', !inspOpen);
  }, [mediaOpen, inspOpen, mode]);

  /* ---- 재생 ----------------------------------------------------------- */
  const [rate, setRate] = useState(0);
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const [loop, setLoop] = useState(false);
  const loopRef = useRef(loop);
  loopRef.current = loop;
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [guides, setGuides] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const ppsRef = useRef(ZOOM_LEVELS[zoom]);
  ppsRef.current = ZOOM_LEVELS[zoom];
  const [snap, setSnap] = useState(true);
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const [ripple, setRipple] = useState(false);

  /** 재생 헤드가 보이도록 타임라인을 넘긴다 */
  const follow = useCallback((t: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const view = el.clientWidth - laneOffset(el);
    const x = t * ppsRef.current;
    if (x < el.scrollLeft + 8 || x > el.scrollLeft + view - 32) el.scrollLeft = Math.max(0, x - view * 0.2);
  }, []);

  useEffect(() => {
    if (rate === 0) return;
    let raf = 0;
    let last = performance.now();
    const tick = (nowT: number) => {
      const dt = Math.min(0.1, (nowT - last) / 1000);
      last = nowT;
      let t = time.get() + dt * rate;
      if (rate > 0 && t >= endRef.current) {
        if (loopRef.current) t = 0;
        else {
          time.set(endRef.current);
          setRate(0);
          return;
        }
      } else if (rate < 0 && t <= 0) {
        if (loopRef.current) t = endRef.current;
        else {
          time.set(0);
          setRate(0);
          return;
        }
      }
      time.set(t);
      follow(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rate, time, follow]);

  const seek = useCallback(
    (t: number) => {
      setRate(0);
      time.set(clamp(t, 0, Math.max(endRef.current, t)));
      follow(time.get());
    },
    [time, follow],
  );

  // 시간 저장소는 상태 갱신 함수 밖에서 바꾼다(렌더 중에 다른 컴포넌트를 갱신하지 않게)
  const togglePlay = useCallback(() => {
    if (rateRef.current !== 0) {
      time.set(snapFrame(time.get()));
      setRate(0);
      return;
    }
    if (time.get() >= endRef.current - FRAME) time.set(0);
    setRate(1);
  }, [time]);

  const step = useCallback((frames: number) => seek(snapFrame(time.get() + frames * FRAME)), [seek, time]);

  const shuttle = useCallback(
    (dir: -1 | 0 | 1) => {
      const r = rateRef.current;
      if (dir === 0) {
        time.set(snapFrame(time.get()));
        setRate(0);
      } else if (dir > 0) {
        if (r <= 0 && time.get() >= endRef.current - FRAME) time.set(0);
        setRate(r <= 0 ? 1 : Math.min(r * 2, 8));
      } else setRate(r >= 0 ? -1 : Math.max(r * 2, -8));
    },
    [time],
  );

  /* ---- 편집 동작 ------------------------------------------------------- */
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const freshTimer = useRef(0);
  const markFresh = useCallback((ids: string[]) => {
    setFresh(new Set(ids));
    window.clearTimeout(freshTimer.current);
    freshTimer.current = window.setTimeout(() => setFresh(new Set()), 900);
  }, []);
  const [cut, setCut] = useState<CutFlash | null>(null);

  const isLocked = (d: Doc, trackId: TrackId) => !!d.tracks.find((t) => t.id === trackId)?.locked;

  const split = useCallback(() => {
    const d = docRef.current;
    const t = snapFrame(time.get());
    const sel = new Set(selRef.current);
    const under = (c: Clip) => t > c.start + FRAME && t < clipEnd(c) - FRAME && !isLocked(d, c.trackId);
    let targets = d.clips.filter((c) => sel.has(c.id) && under(c));
    if (targets.length === 0) {
      if (sel.size > 0 && d.clips.some((c) => sel.has(c.id))) {
        announce('선택한 클립이 재생 헤드 아래에 없습니다', '분할할 클립 없음');
        return;
      }
      targets = d.clips.filter(under);
    }
    if (targets.length === 0) {
      announce('재생 헤드 아래에 분할할 클립이 없습니다', '분할할 클립 없음');
      return;
    }
    const rights: string[] = [];
    const marks: CutFlash['marks'] = [];
    let clips = d.clips;
    for (const c of targets) {
      const parts = splitClip(c, t);
      if (!parts) continue;
      rights.push(parts[1].id);
      marks.push({ trackId: c.trackId, time: t });
      clips = clips.flatMap((x) => (x.id === c.id ? parts : [x]));
    }
    if (!rights.length) return;
    commit({ ...d, clips }, '분할');
    setSelection(rights);
    setCut({ key: Date.now(), marks });
    announce(`클립 ${rights.length}개를 ${formatTimecode(t)}에서 분할함`, '분할됨');
  }, [announce, commit, time]);

  const remove = useCallback(
    (rippleDelete?: boolean, ids?: string[]): boolean => {
      const d = docRef.current;
      const targetIds = new Set((ids ?? selRef.current).filter((id) => {
        const c = d.clips.find((x) => x.id === id);
        return c && !isLocked(d, c.trackId);
      }));
      if (targetIds.size === 0) {
        announce(ids?.length || selRef.current.length ? '잠긴 트랙의 클립은 지울 수 없습니다' : '삭제할 클립을 먼저 선택하세요', '삭제할 수 없음');
        return false;
      }
      const useRipple = rippleDelete ?? ripple;
      const removed = d.clips.filter((c) => targetIds.has(c.id)).sort((a, b) => b.start - a.start);
      let clips = d.clips.filter((c) => !targetIds.has(c.id));
      if (useRipple) {
        for (const r of removed) {
          clips = clips.map((c) => (c.trackId === r.trackId && c.start >= clipEnd(r) - 1e-6 ? { ...c, start: snapFrame(c.start - r.duration) } : c));
        }
      }
      commit({ ...d, clips }, useRipple ? '리플 삭제' : '삭제');
      setSelection((s) => s.filter((id) => !targetIds.has(id)));
      announce(`클립 ${removed.length}개 ${useRipple ? '리플 ' : ''}삭제됨`, useRipple ? '리플 삭제됨' : '삭제됨');
      return true;
    },
    [announce, commit, ripple],
  );

  const duplicate = useCallback(() => {
    const d = docRef.current;
    const sel = d.clips.filter((c) => selRef.current.includes(c.id) && !isLocked(d, c.trackId)).sort((a, b) => a.start - b.start);
    if (!sel.length) {
      announce('복제할 클립을 먼저 선택하세요');
      return;
    }
    let clips = d.clips;
    const ids: string[] = [];
    for (const c of sel) {
      const start = findFreeStart(clips, c.trackId, clipEnd(c), c.duration);
      const copy: Clip = { ...c, id: uid(), start, name: c.name.endsWith('사본') ? c.name : `${c.name} 사본` };
      ids.push(copy.id);
      clips = [...clips, copy];
    }
    commit({ ...d, clips }, '복제');
    setSelection(ids);
    markFresh(ids);
    announce(`클립 ${ids.length}개 복제됨`, '복제됨');
  }, [announce, commit, markFresh]);

  const toggleMarker = useCallback(
    (at?: number) => {
      const d = docRef.current;
      const t = snapFrame(at ?? time.get());
      const hit = d.markers.find((m) => Math.abs(m.time - t) < FRAME / 2);
      if (hit && at === undefined) {
        commit({ ...d, markers: d.markers.filter((m) => m !== hit) }, '마커 제거');
        announce(`${formatTimecode(t)} 마커 제거됨`, '마커 제거됨');
        return;
      }
      if (hit) return;
      commit({ ...d, markers: [...d.markers, { id: uid('mk'), time: t }].sort((a, b) => a.time - b.time) }, '마커 추가');
      announce(`${formatTimecode(t)}에 마커 추가됨`, '마커 추가됨');
    },
    [announce, commit, time],
  );

  const removeMarker = useCallback(
    (id: string) => {
      const d = docRef.current;
      commit({ ...d, markers: d.markers.filter((m) => m.id !== id) }, '마커 제거');
      announce('마커 제거됨', '마커 제거됨');
    },
    [announce, commit],
  );

  const setSpeed = useCallback(
    (ids: string[], speed: number) => {
      const d = docRef.current;
      let changed = 0;
      const clips = d.clips.map((c) => {
        if (!ids.includes(c.id) || c.speed === speed || isLocked(d, c.trackId) || (c.kind !== 'video' && c.kind !== 'audio')) return c;
        const consumed = c.duration * c.speed;
        const { maxEnd } = trimLimits(d.clips, { ...c, speed });
        const duration = snapFrame(Math.max(MIN_DURATION, Math.min(consumed / speed, maxEnd - c.start)));
        changed++;
        return { ...c, speed, duration };
      });
      if (!changed) return;
      commit({ ...d, clips }, `속도 ${speed}×`);
      announce(`클립 ${changed}개 속도 ${speed}배`, `속도 ${speed}×`);
    },
    [announce, commit],
  );

  const toggleTrack = useCallback(
    (id: TrackId, field: 'muted' | 'locked' | 'hidden') => {
      const d = docRef.current;
      const track = d.tracks.find((t) => t.id === id)!;
      const value = !track[field];
      const label = field === 'locked' ? (value ? '잠금' : '잠금 해제') : field === 'hidden' ? (value ? '숨김' : '표시') : value ? '음소거' : '소리 켬';
      commit({ ...d, tracks: d.tracks.map((t) => (t.id === id ? { ...t, [field]: value } : t)) }, `${id} ${label}`);
      announce(`${id} ${track.name} 트랙 ${label}`, `${id} ${label}`);
    },
    [announce, commit],
  );

  const patchClip = useCallback(
    (id: string, patch: Partial<Clip>, label: string, field: string) => {
      const d = docRef.current;
      commit({ ...d, clips: d.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)) }, label, `${id}:${field}`);
    },
    [commit],
  );

  const setTiming = useCallback(
    (id: string, timing: { start?: number; duration?: number }) => {
      const d = docRef.current;
      const c = d.clips.find((x) => x.id === id);
      if (!c) return;
      let next = c;
      if (timing.start !== undefined) {
        let start = snapFrame(Math.max(0, timing.start));
        if (overlaps(d.clips, c.trackId, start, c.duration, new Set([c.id]))) start = findFreeStart(d.clips, c.trackId, start, c.duration, new Set([c.id]));
        next = { ...c, start };
      }
      if (timing.duration !== undefined) {
        const { maxEnd } = trimLimits(d.clips, next);
        next = { ...next, duration: snapFrame(clamp(timing.duration, MIN_DURATION, maxEnd - next.start)) };
      }
      if (next.start === c.start && next.duration === c.duration) {
        announce('바꿀 수 없는 값입니다 — 옆 클립이나 원본 길이를 확인하세요');
        return;
      }
      commit({ ...d, clips: d.clips.map((x) => (x.id === id ? next : x)) }, '타이밍 변경');
      announce(`${c.name} 시작 ${formatTimecode(next.start)}, 길이 ${formatDuration(next.duration)}`);
    },
    [announce, commit],
  );

  const applyEffect = useCallback(
    (effect: EffectAction) => {
      const d = docRef.current;
      const target = d.clips.find((c) => c.id === selRef.current[0]);
      if (!target || target.kind === 'audio') return;
      if (isLocked(d, target.trackId)) {
        announce('잠긴 트랙의 클립입니다');
        return;
      }
      const patch: Partial<Clip> =
        effect.type === 'filter' ? { filters: effect.filters } : effect.edge === 'in' ? { inT: effect.kind } : { outT: effect.kind };
      commit({ ...d, clips: d.clips.map((c) => (c.id === target.id ? { ...c, ...patch } : c)) }, effect.label);
      announce(`${target.name}에 ${effect.label} 적용됨`, `${effect.label} 적용됨`);
    },
    [announce, commit],
  );

  /** 자산을 트랙에 놓는다. 트랙이 잠겼으면 같은 종류의 다른 트랙을 쓴다 */
  const placeAsset = useCallback(
    (asset: Asset, trackId: TrackId, desired: number) => {
      const d = docRef.current;
      let track = trackId;
      if (isLocked(d, track)) {
        const alt = d.tracks.find((t) => compatible(asset.kind, t.id) && !t.locked);
        if (!alt) {
          announce('놓을 수 있는 트랙이 모두 잠겨 있습니다', '트랙 잠김');
          return;
        }
        track = alt.id;
      }
      const draft = clipFromAsset(asset, track, 0);
      const start = findFreeStart(d.clips, track, snapFrame(desired), draft.duration);
      const clip = { ...draft, start };
      commit({ ...d, clips: [...d.clips, clip] }, '클립 추가');
      setSelection([clip.id]);
      markFresh([clip.id]);
      requestAnimationFrame(() => follow(start));
      announce(`${clip.name}을(를) ${track} 트랙 ${formatTimecode(start)}에 추가함`, '클립 추가됨');
    },
    [announce, commit, follow, markFresh],
  );

  const addAsset = useCallback((asset: Asset) => placeAsset(asset, defaultTrackFor(asset), time.get()), [placeAsset, time]);

  /* ---- 미디어 라이브러리 ------------------------------------------------ */
  const [assets, setAssets] = useState<Asset[]>(INITIAL_ASSETS);
  const [tab, setTab] = useState<AssetCategory | 'effects'>('media');
  const importTimers = useRef(new Set<number>());
  const importCount = useRef(0);
  useEffect(() => {
    const timers = importTimers.current;
    return () => timers.forEach((t) => window.clearInterval(t));
  }, []);

  const importAsset = useCallback(
    (category: AssetCategory) => {
      importCount.current += 1;
      const n = String(importCount.current).padStart(2, '0');
      const audio = category === 'audio';
      const asset: Asset = audio
        ? { id: uid('as'), category, kind: 'audio', art: 'sfx', name: `녹음 ${n}.wav`, duration: 6 + importCount.current, progress: 0 }
        : {
            id: uid('as'),
            category: 'media',
            kind: 'video',
            art: IMPORT_ART[(importCount.current - 1) % IMPORT_ART.length],
            name: `가져온 클립 ${n}.mp4`,
            duration: 9 + importCount.current,
            progress: 0,
          };
      setAssets((list) => [asset, ...list]);
      announce(`${asset.name} 가져오는 중`);
      const timer = window.setInterval(() => {
        setAssets((list) =>
          list.map((a) => {
            if (a.id !== asset.id || a.progress === undefined) return a;
            const p = Math.min(100, a.progress + 7 + Math.random() * 11);
            return { ...a, progress: p };
          }),
        );
      }, 140);
      importTimers.current.add(timer);
      window.setTimeout(() => {
        window.clearInterval(timer);
        importTimers.current.delete(timer);
        setAssets((list) => list.map((a) => (a.id === asset.id ? { ...a, progress: undefined } : a)));
        announce(`${asset.name} 가져오기 완료`, '가져오기 완료');
      }, 2100);
    },
    [announce],
  );

  /* ---- 자산 끌어 놓기 --------------------------------------------------- */
  const [assetDrag, setAssetDrag] = useState<AssetDrag | null>(null);
  const resolveDrop = useCallback(
    (asset: Asset, x: number, y: number): DropHint | null => {
      const pps = ppsRef.current;
      const hit = hitLane(scrollRef.current, x, y, pps);
      if (!hit) return null;
      const d = docRef.current;
      const draft = clipFromAsset(asset, hit.trackId, 0);
      const valid = compatible(asset.kind, hit.trackId) && !isLocked(d, hit.trackId);
      let start = snapFrame(Math.max(0, hit.time));
      if (snapRef.current) {
        const s = nearestSnap(start, [...editPoints(d.clips), snapFrame(time.get())], 8 / pps);
        if (s !== null) start = s;
      }
      if (valid) start = findFreeStart(d.clips, hit.trackId, start, draft.duration);
      return { trackId: hit.trackId, start, duration: draft.duration, valid };
    },
    [time],
  );
  const beginAssetDrag = useCallback(
    (asset: Asset, e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const el = e.currentTarget;
      const pid = e.pointerId;
      const x0 = e.clientX;
      const y0 = e.clientY;
      let started = false;
      let hint: DropHint | null = null;
      capture(el, pid);
      const pos = (x: number, y: number) => {
        const box = rootRef.current!.getBoundingClientRect();
        return { x: x - box.left, y: y - box.top };
      };
      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
        started = true;
        hint = resolveDrop(asset, ev.clientX, ev.clientY);
        setAssetDrag({ asset, ...pos(ev.clientX, ev.clientY), hint });
      };
      const finish = (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', finish);
        el.removeEventListener('pointercancel', finish);
        setAssetDrag(null);
        if (!started || ev.type === 'pointercancel') return;
        if (hint?.valid) placeAsset(asset, hint.trackId, hint.start);
        else if (hint) announce(`${asset.kind === 'audio' ? '오디오는 A 트랙' : '영상·텍스트는 V 트랙'}에만 놓을 수 있습니다`, '놓을 수 없는 트랙');
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', finish);
      el.addEventListener('pointercancel', finish);
    },
    [announce, placeAsset, resolveDrop],
  );

  /* ---- 내보내기 ------------------------------------------------------- */
  const [exportOpen, setExportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [job, setJob] = useState<ExportJob>({ phase: 'idle' });
  const [settings, setSettings] = useState<ExportSettings>({ fileName: name, format: 'mp4', resolution: '1080', fps: '30', quality: 2, audio: true });
  const exportBtnRef = useRef<HTMLElement>(null);

  const openExport = () => {
    if (job.phase === 'idle') setSettings((s) => ({ ...s, fileName: name.replace(/[\\/:*?"<>|]/g, '') }));
    setExportOpen(true);
  };

  const runningSettings = job.phase === 'running' ? job.settings : null;
  useEffect(() => {
    if (!runningSettings) return;
    const res = runningSettings.resolution;
    const speed = res === '2160' ? 0.9 : res === '1080' ? 1.6 : 2.4;
    const id = window.setInterval(() => {
      setJob((j) => {
        if (j.phase !== 'running') return j;
        const p = Math.min(100, j.progress + speed * (0.6 + Math.random() * 0.8));
        return p >= 100 ? { phase: 'done', settings: j.settings, sizeMB: estimateMB(j.settings, aspect, endRef.current) } : { ...j, progress: p };
      });
    }, 110);
    return () => window.clearInterval(id);
  }, [runningSettings, aspect]);

  const prevPhase = useRef(job.phase);
  useEffect(() => {
    if (prevPhase.current === 'running' && job.phase === 'done') {
      const file = `${job.settings.fileName}.${job.settings.format}`;
      announce(`내보내기 완료: ${file}`, '내보내기 완료');
      toast.success(`${file} 파일이 준비되었습니다`, { title: '내보내기 완료', placement: 'bottom-end' });
    }
    prevPhase.current = job.phase;
  }, [job, announce]);

  const startExport = () => {
    setJob({ phase: 'running', progress: 0, settings, startedAt: Date.now() });
    announce(`${settings.fileName}.${settings.format} 내보내기 시작`);
  };
  const cancelExport = () => {
    setJob({ phase: 'idle' });
    announce('내보내기 취소됨', '내보내기 취소됨');
  };

  /* ---- 이름 바꾸기 ------------------------------------------------------ */
  const finishRename = (save: boolean) => {
    if (save) {
      const next = draftName.trim().slice(0, 40);
      if (next && next !== name) {
        setName(next);
        markDirty();
        announce(`프로젝트 이름을 ${next}(으)로 바꿈`);
      }
    }
    setRenaming(false);
    requestAnimationFrame(() => nameBtnRef.current?.focus());
  };

  /* ---- 키보드 단축키 ---------------------------------------------------- */
  const active = useRef(false);
  const modalOpen = exportOpen || shortcutsOpen;
  const modalRef = useRef(modalOpen);
  modalRef.current = modalOpen;
  const handlers = useRef({ togglePlay, step, shuttle, split, remove, duplicate, undo, redo, toggleMarker, seek });
  handlers.current = { togglePlay, step, shuttle, split, remove, duplicate, undo, redo, toggleMarker, seek };
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const overlayRef = useRef({ inspOverlay, inspOpen, mediaOverlay, mediaOpen });
  overlayRef.current = { inspOverlay, inspOpen, mediaOverlay, mediaOpen };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // 포커스가 키보드(Tab)로 왔는지 기억한다 — 그런 버튼은 Space로 눌리고, 포인터로 누른 버튼에 남은 포커스면 재생한다
    let modality: 'pointer' | 'keyboard' = 'pointer';
    let keyboardFocus: EventTarget | null = null;
    const mark = (e: Event) => {
      const t = e.target as Node | null;
      const inside = !!t && (root.contains(t) || !!(t as Element).closest?.('.nw-context-menu__positioner, .nw-toast'));
      active.current = inside;
      if (e.type === 'pointerdown') modality = 'pointer';
      if (e.type === 'focusin') keyboardFocus = modality === 'keyboard' ? e.target : null;
    };
    const onTabKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') modality = 'keyboard';
    };
    const onKey = (e: KeyboardEvent) => {
      if (!active.current || modalRef.current || e.defaultPrevented) return;
      const target = e.target as Element | null;
      if (target && target !== document.body && !root.contains(target)) return;
      if (target?.closest('[role="menu"], dialog')) return;
      if (isTyping(target)) return;
      const h = handlers.current;
      const mod = e.ctrlKey || e.metaKey;
      const code = e.code;
      const isRange = target instanceof HTMLInputElement && target.type === 'range';
      const isToggle = target instanceof HTMLInputElement && (target.type === 'checkbox' || target.type === 'radio');
      const onTab = target?.getAttribute('role') === 'tab';
      let handled = true;

      if (mod && code === 'KeyZ') e.shiftKey ? h.redo() : h.undo();
      else if (mod && code === 'KeyY') h.redo();
      else if (mod && code === 'KeyD') h.duplicate();
      else if (mod && code === 'KeyA') setSelection(docRef.current.clips.map((c) => c.id));
      else if (mod || e.altKey) handled = false;
      else if (e.key === ' ' || code === 'Space') {
        // 키보드로 옮겨 온 버튼·토글은 Space로 눌리게 둔다. 포인터로 누른 뒤 남은 포커스면 재생한다
        const keyboardButton = target instanceof HTMLButtonElement && keyboardFocus === target;
        if (isToggle || keyboardButton || onTab) handled = false;
        else h.togglePlay();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (isRange || onTab) handled = false;
        else h.step((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 30 : 1));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (isRange) handled = false;
        else {
          const t = time.get();
          const pts = editPoints(docRef.current.clips);
          const next = e.key === 'ArrowUp' ? [...pts].reverse().find((p) => p < t - FRAME / 2) ?? 0 : pts.find((p) => p > t + FRAME / 2) ?? endRef.current;
          h.seek(next);
        }
      } else if (e.key === 'Home') h.seek(0);
      else if (e.key === 'End') h.seek(endRef.current);
      else if (code === 'KeyJ') h.shuttle(-1);
      else if (code === 'KeyK') h.shuttle(0);
      else if (code === 'KeyL') h.shuttle(1);
      else if (code === 'KeyS') h.split();
      else if (code === 'KeyM') h.toggleMarker();
      else if (code === 'KeyN') {
        const v = snapRef.current;
        setSnap(!v);
        announce(`스냅 ${v ? '끔' : '켬'}`, `스냅 ${v ? '끔' : '켬'}`);
      } else if (e.key === 'Delete' || e.key === 'Backspace') h.remove(e.shiftKey ? true : undefined);
      else if (e.key === '?' || (e.shiftKey && code === 'Slash')) setShortcutsOpen(true);
      else if (e.key === '=' || e.key === '+' || code === 'NumpadAdd') setZoom(clamp(zoomRef.current + 1, 0, ZOOM_LEVELS.length - 1));
      else if (e.key === '-' || code === 'NumpadSubtract') setZoom(clamp(zoomRef.current - 1, 0, ZOOM_LEVELS.length - 1));
      else if (e.key === '\\') {
        const el = scrollRef.current;
        const avail = (el?.clientWidth ?? 800) - laneOffset(el) - 24;
        let idx = 0;
        ZOOM_LEVELS.forEach((z, i) => {
          if (z <= avail / endRef.current) idx = i;
        });
        setZoom(idx);
        if (el) el.scrollLeft = 0;
      } else if (e.key === 'Escape') {
        const o = overlayRef.current;
        if (o.inspOverlay && o.inspOpen) setInspOpen(false);
        else if (o.mediaOverlay && o.mediaOpen) setMediaOpen(false);
        else if (selRef.current.length) {
          setSelection([]);
          announce('선택 해제');
        } else handled = false;
      } else handled = false;

      if (handled) e.preventDefault();
    };
    document.addEventListener('pointerdown', mark, true);
    document.addEventListener('focusin', mark, true);
    document.addEventListener('keydown', onTabKey, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', mark, true);
      document.removeEventListener('focusin', mark, true);
      document.removeEventListener('keydown', onTabKey, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [announce, time]);

  /* ---- 파생 값 ------------------------------------------------------- */
  const selectedClip = selection.length === 1 ? doc.clips.find((c) => c.id === selection[0]) ?? null : null;
  const canUndo = hist.past.length > 0;
  const canRedo = hist.future.length > 0;
  const undoLabel = canUndo ? hist.past[hist.past.length - 1].label : '';
  const redoLabel = canRedo ? hist.future[0].label : '';
  const inspect = useCallback(() => setInspOpen(true), []);

  const transportProps = {
    doc,
    time,
    end,
    rate,
    loop,
    volume,
    muted,
    guides,
    onTogglePlay: togglePlay,
    onStep: step,
    onJump: (to: 'start' | 'end') => seek(to === 'start' ? 0 : end),
    onLoop: () => {
      setLoop((v) => !v);
      announce(`반복 재생 ${loop ? '끔' : '켬'}`);
    },
    onVolume: (v: number) => {
      setVolume(v);
      if (v > 0) setMuted(false);
    },
    onMute: () => setMuted((v) => !v),
    onGuides: () => setGuides((v) => !v),
  };

  const exportLabel =
    job.phase === 'running' ? (
      <>
        <span className="video-editor-export-pill" aria-hidden="true">
          <span style={{ '--p': job.progress / 100 } as CSSProperties} />
        </span>
        내보내는 중 {Math.floor(job.progress)}%
      </>
    ) : (
      '내보내기'
    );

  const narrow = mode === 'narrow';

  return (
    <div
      ref={rootRef}
      className="video-editor"
      data-mode={mode}
      data-ready={ready || undefined}
      data-playing={rate !== 0 || undefined}
      data-dragging={assetDrag ? '' : undefined}
      role="group"
      aria-label={`비디오 에디터 — ${name}`}
    >
      <header className="video-editor-topbar">
        <div className="video-editor-topbar__project">
          <span className="video-editor-logo" aria-hidden="true">
            <Icon name="play" size={14} />
          </span>
          <div className="video-editor-project">
            {renaming ? (
              <Input
                size="sm"
                autoFocus
                aria-label="프로젝트 이름"
                value={draftName}
                maxLength={40}
                className="video-editor-project__input"
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => finishRename(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    finishRename(true);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    finishRename(false);
                  }
                }}
              />
            ) : (
              <button
                ref={nameBtnRef}
                type="button"
                className="video-editor-project__name"
                aria-label={`프로젝트 이름 ${name}, 눌러서 바꾸기`}
                onClick={() => {
                  setDraftName(name);
                  setRenaming(true);
                }}
              >
                <span>{name}</span>
                <Icon name="pencil" size={13} />
              </button>
            )}
            <span className="video-editor-save" data-saving={saving || undefined} aria-live="off">
              <span className="video-editor-save__dot" aria-hidden="true" />
              {saving ? '저장 중…' : `저장됨 · ${relativeSaved(savedAt, now)}`}
            </span>
          </div>
        </div>

        {!narrow && (
          <div className="video-editor-topbar__history">
            <Tooltip placement="bottom" content={<TooltipShortcut label={canUndo ? `실행 취소: ${undoLabel}` : '실행 취소'} keys={['Ctrl', 'Z']} />}>
              <Button size="sm" variant="ghost" shape="square" aria-label={canUndo ? `실행 취소: ${undoLabel}` : '실행 취소'} disabled={!canUndo} onClick={undo}>
                <Icon name="undo-2" size={16} />
              </Button>
            </Tooltip>
            <Tooltip placement="bottom" content={<TooltipShortcut label={canRedo ? `다시 실행: ${redoLabel}` : '다시 실행'} keys={['Ctrl', 'Shift', 'Z']} />}>
              <Button size="sm" variant="ghost" shape="square" aria-label={canRedo ? `다시 실행: ${redoLabel}` : '다시 실행'} disabled={!canRedo} onClick={redo}>
                <Icon name="redo-2" size={16} />
              </Button>
            </Tooltip>
            <span className="video-editor-history-count" aria-hidden="true">
              {hist.past.length > 0 ? `${hist.past.length}단계` : ''}
            </span>
          </div>
        )}

        <div className="video-editor-topbar__actions">
          {!narrow && (
            <>
              <label className="nw-sr-only" htmlFor="video-editor-aspect">
                화면 비율
              </label>
              <Select
                id="video-editor-aspect"
                size="sm"
                className="video-editor-aspect"
                value={aspect}
                onChange={(e) => {
                  const next = e.target.value as AspectRatio;
                  setAspect(next);
                  markDirty();
                  announce(`화면 비율 ${ASPECTS[next].label}`);
                }}
                options={(Object.keys(ASPECTS) as AspectRatio[]).map((a) => ({ value: a, label: ASPECTS[a].label }))}
              />
              <Tooltip placement="bottom" content={<TooltipShortcut label="단축키" keys={['?']} />}>
                <Button size="sm" variant="ghost" shape="square" aria-label="키보드 단축키" onClick={() => setShortcutsOpen(true)}>
                  <Icon name="command" size={16} />
                </Button>
              </Tooltip>
              <Tooltip placement="bottom" content={mode === 'full' ? '미디어 패널' : '미디어 라이브러리 열기'}>
                <Button
                  size="sm"
                  variant="ghost"
                  shape="square"
                  aria-label="미디어 라이브러리"
                  aria-expanded={mediaOpen}
                  aria-controls="video-editor-media"
                  active={mediaOpen}
                  onClick={() => {
                    setMediaOpen((v) => !v);
                    if (mode === 'compact') setInspOpen(false);
                  }}
                >
                  <Icon name="folder-open" size={16} />
                </Button>
              </Tooltip>
              <Tooltip placement="bottom" content="속성 패널">
                <Button
                  size="sm"
                  variant="ghost"
                  shape="square"
                  aria-label="속성 패널"
                  aria-expanded={inspOpen}
                  aria-controls="video-editor-inspector"
                  active={inspOpen}
                  onClick={() => {
                    setInspOpen((v) => !v);
                    if (mode === 'compact') setMediaOpen(false);
                  }}
                >
                  <Icon name="panel-right" size={16} />
                </Button>
              </Tooltip>
            </>
          )}
          <Button
            ref={exportBtnRef}
            size="sm"
            color="primary"
            leftIcon={job.phase === 'running' ? undefined : <Icon name="download" size={15} />}
            onClick={openExport}
            className="video-editor-export-btn"
            data-running={job.phase === 'running' || undefined}
          >
            {exportLabel}
          </Button>
        </div>
      </header>

      {narrow ? (
        <div className="video-editor-narrow">
          <Alert
            color="info"
            variant="soft"
            title="데스크톱에서 편집하세요"
            description="화면이 좁아 미리보기만 볼 수 있습니다. 넓은 화면에서 타임라인과 미디어 편집을 이용하세요."
          />
          <section className="video-editor-preview" aria-label="미리보기">
            <Stage doc={doc} time={time} aspect={aspect} guides={false} />
            <SeekBar time={time} end={end} onSeek={seek} />
            <Transport {...transportProps} compact />
          </section>
        </div>
      ) : (
        <ResizablePanelGroup orientation="vertical" className="video-editor-split">
          <ResizablePanel id="video-editor-upper" minSize={200} className="video-editor-upper">
            <div
              className="video-editor-workspace"
              data-media={mediaOpen ? 'open' : 'closed'}
              data-inspector={inspOpen ? 'open' : 'closed'}
              data-media-overlay={mediaOverlay || undefined}
              data-inspector-overlay={inspOverlay || undefined}
            >
              <aside ref={mediaRef} id="video-editor-media" className="video-editor-media" aria-label="미디어 라이브러리">
                <MediaBin
                  assets={assets}
                  tab={tab}
                  selected={selectedClip}
                  onTab={setTab}
                  onAdd={addAsset}
                  onDragStart={beginAssetDrag}
                  onImport={importAsset}
                  onEffect={applyEffect}
                />
              </aside>
              <section className="video-editor-preview" aria-label="미리보기">
                <Stage doc={doc} time={time} aspect={aspect} guides={guides} />
                <Transport {...transportProps} compact={mode === 'compact'} />
              </section>
              <aside ref={inspRef} id="video-editor-inspector" className="video-editor-inspector" aria-label="속성">
                <div className="video-editor-inspector__head">
                  <h2>속성</h2>
                  {inspOverlay && (
                    <Button size="xs" variant="ghost" shape="square" aria-label="속성 패널 닫기" onClick={() => setInspOpen(false)}>
                      <Icon name="x" size={14} />
                    </Button>
                  )}
                </div>
                <div className="video-editor-inspector__body">
                  <Inspector
                    key={selection.length > 1 ? 'multi' : selection[0] ?? 'none'}
                    doc={doc}
                    selection={selection}
                    aspect={aspect}
                    end={end}
                    onPatch={patchClip}
                    onTiming={setTiming}
                    onSpeed={setSpeed}
                    onSelect={setSelection}
                    onAction={(a) => (a === 'split' ? split() : a === 'duplicate' ? duplicate() : remove())}
                  />
                </div>
              </aside>
              {(mediaOverlay && mediaOpen) || (inspOverlay && inspOpen) ? (
                <button
                  type="button"
                  className="video-editor-scrim"
                  aria-label="패널 닫기"
                  tabIndex={-1}
                  onClick={() => {
                    if (mediaOverlay) setMediaOpen(false);
                    if (inspOverlay) setInspOpen(false);
                  }}
                />
              ) : null}
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle className="video-editor-split__handle" aria-label="타임라인 높이 조절" />
          <ResizablePanel
            id="video-editor-lower"
            defaultSize={276}
            minSize={150}
            maxSize="72%"
            groupResizeBehavior="preserve-pixel-size"
            className="video-editor-lower"
          >
            <section className="video-editor-timeline" aria-label="타임라인">
              <Timeline
                doc={doc}
                time={time}
                zoom={zoom}
                selection={selection}
                fresh={fresh}
                cut={cut}
                snap={snap}
                ripple={ripple}
                dropHint={assetDrag?.hint ?? null}
                status={status}
                scrollRef={scrollRef}
                onSelect={setSelection}
                onCommit={commit}
                onSeek={seek}
                onZoom={setZoom}
                onToggleSnap={() => {
                  setSnap((v) => !v);
                  announce(`스냅 ${snap ? '끔' : '켬'}`, `스냅 ${snap ? '끔' : '켬'}`);
                }}
                onToggleRipple={() => {
                  setRipple((v) => !v);
                  announce(`리플 삭제 ${ripple ? '끔' : '켬'}`, `리플 ${ripple ? '끔' : '켬'}`);
                }}
                onSplit={split}
                onDelete={remove}
                onDuplicate={duplicate}
                onMarker={toggleMarker}
                onRemoveMarker={removeMarker}
                onSpeed={setSpeed}
                onTrack={toggleTrack}
                onInspect={inspect}
                announce={announce}
              />
            </section>
          </ResizablePanel>
        </ResizablePanelGroup>
      )}

      {assetDrag && (
        <div
          className="video-editor-ghost"
          data-valid={assetDrag.hint?.valid || undefined}
          data-over={assetDrag.hint ? '' : undefined}
          style={{ transform: `translate(${assetDrag.x}px, ${assetDrag.y}px)` }}
          aria-hidden="true"
        >
          <span className="video-editor-ghost__thumb">
            <SceneArt art={assetDrag.asset.art} t={3} />
          </span>
          <span className="video-editor-ghost__label">
            {assetDrag.hint ? (assetDrag.hint.valid ? `${assetDrag.hint.trackId} · ${formatTimecode(assetDrag.hint.start)}` : '놓을 수 없는 트랙') : assetDrag.asset.name}
          </span>
        </div>
      )}

      <p className="nw-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {live}
      </p>

      <ExportModal
        open={exportOpen}
        job={job}
        settings={settings}
        aspect={aspect}
        duration={end}
        onSettings={setSettings}
        onStart={startExport}
        onCancel={cancelExport}
        onClose={() => {
          setExportOpen(false);
          if (job.phase === 'done') setJob({ phase: 'idle' });
          requestAnimationFrame(() => exportBtnRef.current?.focus());
        }}
        onReset={() => setJob({ phase: 'idle' })}
        onDownload={() => {
          toast.info('다운로드를 시작했습니다 — 데모라서 실제 파일은 만들지 않습니다', { placement: 'bottom-end' });
          setExportOpen(false);
          setJob({ phase: 'idle' });
        }}
      />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
