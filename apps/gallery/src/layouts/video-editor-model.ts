/**
 * 비디오 에디터 — 데이터 모델과 순수 함수. owner: agent-v.
 * 시간 단위는 초(timeline seconds), 프레임은 30fps. 모든 편집은 Doc 스냅숏을 바꿔 실행 취소 기록에 남는다.
 */
import { useSyncExternalStore } from 'react';

export const FPS = 30;
export const FRAME = 1 / FPS;
/** 클립의 최소 길이(초) */
export const MIN_DURATION = 0.5;

export type TrackId = 'V2' | 'V1' | 'A1' | 'A2';
export type ClipKind = 'video' | 'image' | 'text' | 'audio';
export type ArtKind =
  | 'ocean'
  | 'road'
  | 'mountain'
  | 'portrait'
  | 'city'
  | 'forest'
  | 'logo'
  | 'gradient'
  | 'voice'
  | 'music'
  | 'sfx'
  | 'title'
  | 'lower'
  | 'credits';
export type TransitionKind = 'none' | 'fade' | 'slide';
export type TextAlign = 'left' | 'center' | 'right';
export type TextStyle = 'title' | 'lower' | 'credits';
export type AspectRatio = '16:9' | '9:16' | '1:1';

export interface Track {
  id: TrackId;
  /** 'V2 텍스트' 같은 짧은 이름 */
  name: string;
  kind: 'visual' | 'audio';
  muted: boolean;
  locked: boolean;
  hidden: boolean;
}

export interface Filters {
  grayscale: number; // 0–100 %
  contrast: number; // 50–200 %
  brightness: number; // 50–150 %
  blur: number; // 0–10 px (1080p 기준)
  invert: number; // 0–100 %
  vignette: number; // 0–100 %
}

export interface TextProps {
  content: string;
  size: number; // 1080p 기준 px
  align: TextAlign;
  style: TextStyle;
}

export interface Clip {
  id: string;
  trackId: TrackId;
  kind: ClipKind;
  art: ArtKind;
  name: string;
  /** 타임라인 시작(초) */
  start: number;
  /** 타임라인 길이(초) */
  duration: number;
  /** 원본 안에서 시작 위치(초) */
  offset: number;
  /** 원본 길이(초). 0이면 제한 없음(이미지·텍스트) */
  source: number;
  speed: number;
  /** 화면 폭·높이에 대한 비율(-0.5–0.5) */
  x: number;
  y: number;
  scale: number; // %
  rotation: number; // deg
  opacity: number; // %
  filters: Filters;
  inT: TransitionKind;
  inDur: number;
  outT: TransitionKind;
  outDur: number;
  text?: TextProps;
  volume: number; // %
  fadeIn: number; // 초
  fadeOut: number; // 초
}

export interface Marker {
  id: string;
  time: number;
}

export interface Doc {
  clips: Clip[];
  tracks: Track[];
  markers: Marker[];
}

export type AssetCategory = 'media' | 'audio' | 'text';

export interface Asset {
  id: string;
  category: AssetCategory;
  kind: ClipKind;
  art: ArtKind;
  name: string;
  /** 원본 길이(초). 이미지·텍스트는 기본 길이 */
  duration: number;
  text?: TextProps;
  /** 가져오는 중이면 진행률(0–100) */
  progress?: number;
}

export const DEFAULT_FILTERS: Filters = { grayscale: 0, contrast: 100, brightness: 100, blur: 0, invert: 0, vignette: 0 };

export const ASPECTS: Record<AspectRatio, { ratio: number; w: number; h: number; label: string }> = {
  '16:9': { ratio: 16 / 9, w: 1920, h: 1080, label: '16:9 가로' },
  '9:16': { ratio: 9 / 16, w: 1080, h: 1920, label: '9:16 세로' },
  '1:1': { ratio: 1, w: 1080, h: 1080, label: '1:1 정사각' },
};

export const TRACK_ORDER: TrackId[] = ['V2', 'V1', 'A1', 'A2'];

/* ------------------------------------------------------------------ */
/* 시간 표시                                                           */
/* ------------------------------------------------------------------ */

const pad = (n: number, w = 2) => String(Math.max(0, Math.floor(n))).padStart(w, '0');

/** 00:00:12:08 (시:분:초:프레임) */
export function formatTimecode(t: number): string {
  const frames = Math.max(0, Math.round(t * FPS));
  const f = frames % FPS;
  const s = Math.floor(frames / FPS);
  return `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
}

/** 00:12 */
export function formatShort(t: number): string {
  const s = Math.max(0, Math.round(t));
  return `${pad(s / 60)}:${pad(s % 60)}`;
}

/** 6초 · 6.5초 · 1분 2초 */
export function formatDuration(t: number): string {
  const r = Math.round(t * 10) / 10;
  if (r < 60) return `${Number.isInteger(r) ? r : r.toFixed(1)}초`;
  const m = Math.floor(r / 60);
  const s = Math.round(r - m * 60);
  return s ? `${m}분 ${s}초` : `${m}분`;
}

export const snapFrame = (t: number) => Math.round(t * FPS) / FPS;

/** 포인터 캡처 — 합성 이벤트·이미 끝난 포인터면 조용히 넘어간다 */
export function capture(el: Element, pointerId: number) {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    /* 캡처 없이도 같은 요소에서 이벤트를 받는다 */
  }
}
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/* ------------------------------------------------------------------ */
/* 클립 계산                                                            */
/* ------------------------------------------------------------------ */

export const clipEnd = (c: Clip) => c.start + c.duration;
export const isVisual = (kind: ClipKind) => kind !== 'audio';
export const trackKindOf = (id: TrackId): Track['kind'] => (id === 'V1' || id === 'V2' ? 'visual' : 'audio');
export const compatible = (kind: ClipKind, trackId: TrackId) => (isVisual(kind) ? trackKindOf(trackId) === 'visual' : trackKindOf(trackId) === 'audio');

/** 클립을 놓을 기본 트랙 */
export function defaultTrackFor(asset: Pick<Asset, 'kind' | 'art'>): TrackId {
  if (asset.kind === 'text') return 'V2';
  if (asset.kind === 'audio') return asset.art === 'music' ? 'A2' : 'A1';
  return 'V1';
}

export function projectEnd(clips: Clip[]): number {
  return clips.reduce((max, c) => Math.max(max, clipEnd(c)), 0);
}

const EPS = 1e-6;

export function overlaps(clips: Clip[], trackId: TrackId, start: number, duration: number, ignore: ReadonlySet<string>): boolean {
  return clips.some(
    (c) => c.trackId === trackId && !ignore.has(c.id) && start < clipEnd(c) - EPS && start + duration > c.start + EPS,
  );
}

/** 원하는 위치에서 가장 가까운 빈 자리(겹치지 않는 시작 시간) */
export function findFreeStart(clips: Clip[], trackId: TrackId, desired: number, duration: number, ignore: ReadonlySet<string> = new Set()): number {
  const others = clips.filter((c) => c.trackId === trackId && !ignore.has(c.id));
  const candidates = [Math.max(0, desired), ...others.map(clipEnd), ...others.map((c) => c.start - duration)].filter((s) => s >= 0);
  let best = Number.POSITIVE_INFINITY;
  let bestStart = Math.max(0, desired);
  for (const s of candidates) {
    if (overlaps(clips, trackId, s, duration, ignore)) continue;
    const d = Math.abs(s - desired);
    if (d < best) {
      best = d;
      bestStart = s;
    }
  }
  return snapFrame(bestStart);
}

/** 같은 트랙에서 바로 앞·뒤 클립의 경계 */
export function neighbours(clips: Clip[], clip: Clip): { prevEnd: number; nextStart: number } {
  let prevEnd = 0;
  let nextStart = Number.POSITIVE_INFINITY;
  for (const c of clips) {
    if (c.trackId !== clip.trackId || c.id === clip.id) continue;
    if (clipEnd(c) <= clip.start + EPS) prevEnd = Math.max(prevEnd, clipEnd(c));
    if (c.start >= clipEnd(clip) - EPS) nextStart = Math.min(nextStart, c.start);
  }
  return { prevEnd, nextStart };
}

/** 앞쪽 다듬기의 한계: 앞 클립 끝, 원본 시작 */
export function trimLimits(clips: Clip[], clip: Clip) {
  const { prevEnd, nextStart } = neighbours(clips, clip);
  const sourceBefore = clip.source ? clip.offset / clip.speed : Number.POSITIVE_INFINITY;
  const sourceAfter = clip.source ? (clip.source - clip.offset) / clip.speed : Number.POSITIVE_INFINITY;
  return {
    minStart: Math.max(prevEnd, clip.start - sourceBefore, 0),
    maxEnd: Math.min(nextStart, clip.start + sourceAfter),
  };
}

/** 스냅 후보 중 가장 가까운 것. 없으면 null */
export function nearestSnap(t: number, candidates: number[], threshold: number): number | null {
  let best: number | null = null;
  let dist = threshold;
  for (const c of candidates) {
    const d = Math.abs(c - t);
    if (d <= dist) {
      dist = d;
      best = c;
    }
  }
  return best;
}

/** 편집점(클립 경계) — ↑/↓ 이동과 스냅 후보 */
export function editPoints(clips: Clip[], ignore: ReadonlySet<string> = new Set()): number[] {
  const set = new Set<number>([0]);
  for (const c of clips) {
    if (ignore.has(c.id)) continue;
    set.add(snapFrame(c.start));
    set.add(snapFrame(clipEnd(c)));
  }
  return Array.from(set).sort((a, b) => a - b);
}

let counter = 0;
export const uid = (prefix = 'c') => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

/** 재생 헤드에서 둘로 나눈다. 경계에서 너무 가까우면 null */
export function splitClip(clip: Clip, t: number): [Clip, Clip] | null {
  const at = snapFrame(t);
  if (at <= clip.start + FRAME * 2 || at >= clipEnd(clip) - FRAME * 2) return null;
  const leftDur = at - clip.start;
  const left: Clip = { ...clip, duration: leftDur, outT: 'none', fadeOut: 0 };
  const right: Clip = {
    ...clip,
    id: uid(),
    start: at,
    duration: clip.duration - leftDur,
    offset: clip.offset + leftDur * clip.speed,
    inT: 'none',
    fadeIn: 0,
  };
  return [left, right];
}

/** 화면 효과(필터) → CSS filter */
export function cssFilter(f: Filters, frameScale = 1): string {
  const parts: string[] = [];
  if (f.grayscale) parts.push(`grayscale(${f.grayscale}%)`);
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
  if (f.blur) parts.push(`blur(${(f.blur * frameScale).toFixed(2)}px)`);
  if (f.invert) parts.push(`invert(${f.invert}%)`);
  return parts.length ? parts.join(' ') : 'none';
}

export const hasFilters = (f: Filters) =>
  f.grayscale !== 0 || f.contrast !== 100 || f.brightness !== 100 || f.blur !== 0 || f.invert !== 0 || f.vignette !== 0;

export const FILTER_PRESETS: { key: string; label: string; filters: Filters }[] = [
  { key: 'none', label: '원본', filters: DEFAULT_FILTERS },
  { key: 'mono', label: '흑백', filters: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 110 } },
  { key: 'punch', label: '고대비', filters: { ...DEFAULT_FILTERS, contrast: 160, brightness: 95 } },
  { key: 'soft', label: '소프트', filters: { ...DEFAULT_FILTERS, blur: 2, brightness: 108, contrast: 90 } },
  { key: 'fade', label: '페이드', filters: { ...DEFAULT_FILTERS, contrast: 75, brightness: 118, grayscale: 30 } },
  { key: 'noir', label: '누아르', filters: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 150, brightness: 85, vignette: 70 } },
];

export function matchPreset(f: Filters): string | null {
  const hit = FILTER_PRESETS.find((p) => (Object.keys(f) as (keyof Filters)[]).every((k) => p.filters[k] === f[k]));
  return hit ? hit.key : null;
}

/* ------------------------------------------------------------------ */
/* 오디오 파형 — 원본 시간에 대해 결정적(같은 자리 = 같은 모양)           */
/* ------------------------------------------------------------------ */

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function waveAmp(art: ArtKind, t: number): number {
  const seed = art === 'music' ? 3 : art === 'voice' ? 7 : 11;
  const i = Math.floor(t * 12);
  const n = hash(i + seed * 1000);
  if (art === 'music') {
    const beat = 0.55 + 0.45 * Math.abs(Math.sin(t * Math.PI * 2)); // 120bpm 박
    return clamp(0.25 + 0.55 * beat * (0.6 + 0.4 * n), 0.08, 1);
  }
  if (art === 'voice') {
    const phrase = Math.sin(t * 1.3) * 0.5 + 0.5; // 말 덩어리
    const gap = hash(Math.floor(t * 1.6) + 91) < 0.18 ? 0.12 : 1;
    return clamp((0.15 + 0.85 * n) * (0.35 + 0.65 * phrase) * gap, 0.04, 1);
  }
  return clamp(n * n * 1.2, 0.04, 1);
}

/* ------------------------------------------------------------------ */
/* 재생 헤드 시간 저장소 — 매 프레임 바뀌므로 React 상태 밖에 둔다        */
/* ------------------------------------------------------------------ */

export interface TimeStore {
  get: () => number;
  set: (t: number) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createTimeStore(initial = 0): TimeStore {
  let t = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => t,
    set: (next) => {
      if (next === t) return;
      t = next;
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useTime(store: TimeStore): number {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/* ------------------------------------------------------------------ */
/* 예시 프로젝트                                                       */
/* ------------------------------------------------------------------ */

const base = (over: Partial<Clip> & Pick<Clip, 'id' | 'trackId' | 'kind' | 'art' | 'name' | 'start' | 'duration'>): Clip => ({
  offset: 0,
  source: 0,
  speed: 1,
  x: 0,
  y: 0,
  scale: 100,
  rotation: 0,
  opacity: 100,
  filters: DEFAULT_FILTERS,
  inT: 'none',
  inDur: 0.6,
  outT: 'none',
  outDur: 0.6,
  volume: 100,
  fadeIn: 0,
  fadeOut: 0,
  ...over,
});

export const INITIAL_TRACKS: Track[] = [
  { id: 'V2', name: '텍스트', kind: 'visual', muted: false, locked: false, hidden: false },
  { id: 'V1', name: '비디오', kind: 'visual', muted: false, locked: false, hidden: false },
  { id: 'A1', name: '오디오', kind: 'audio', muted: false, locked: false, hidden: false },
  { id: 'A2', name: '음악', kind: 'audio', muted: false, locked: false, hidden: false },
];

export const INITIAL_DOC: Doc = {
  tracks: INITIAL_TRACKS,
  markers: [
    { id: 'm1', time: 8 },
    { id: 'm2', time: 24 },
  ],
  clips: [
    base({ id: 'v1', trackId: 'V1', kind: 'video', art: 'ocean', name: '오프닝 해변', start: 0, duration: 8, source: 14, inT: 'fade', inDur: 1 }),
    base({ id: 'v2', trackId: 'V1', kind: 'video', art: 'road', name: '해안 도로 주행', start: 8, duration: 7, source: 12, offset: 2, inT: 'slide', inDur: 0.6 }),
    base({ id: 'v3', trackId: 'V1', kind: 'video', art: 'mountain', name: '한라산 일출', start: 15, duration: 9, source: 20, offset: 4 }),
    base({ id: 'v4', trackId: 'V1', kind: 'video', art: 'portrait', name: '인터뷰 컷', start: 24, duration: 10, source: 18, offset: 3 }),
    base({ id: 'v5', trackId: 'V1', kind: 'video', art: 'city', name: '야경 타임랩스', start: 34, duration: 8, source: 24, speed: 2, outT: 'fade', outDur: 1.5 }),
    base({
      id: 't1',
      trackId: 'V2',
      kind: 'text',
      art: 'title',
      name: '타이틀',
      start: 1,
      duration: 5,
      inT: 'fade',
      outT: 'fade',
      text: { content: '여름, 제주', size: 120, align: 'center', style: 'title' },
    }),
    base({
      id: 't2',
      trackId: 'V2',
      kind: 'text',
      art: 'lower',
      name: '자막 — 출연자',
      start: 25,
      duration: 5,
      inT: 'slide',
      outT: 'fade',
      text: { content: '김하늘 · 여행 크리에이터', size: 44, align: 'left', style: 'lower' },
    }),
    base({ id: 'i1', trackId: 'V2', kind: 'image', art: 'logo', name: '로고 워터마크', start: 34, duration: 8, x: 0.36, y: -0.34, scale: 22, opacity: 70, inT: 'fade' }),
    base({ id: 'a1', trackId: 'A1', kind: 'audio', art: 'voice', name: '내레이션', start: 2, duration: 12, source: 16, fadeIn: 0.5, fadeOut: 0.5 }),
    base({ id: 'a2', trackId: 'A1', kind: 'audio', art: 'voice', name: '인터뷰 음성', start: 24, duration: 10, source: 18, offset: 3 }),
    base({ id: 'm1', trackId: 'A2', kind: 'audio', art: 'music', name: 'Summer Breeze', start: 0, duration: 42, source: 180, volume: 60, fadeIn: 1.5, fadeOut: 3 }),
  ],
};

export const INITIAL_ASSETS: Asset[] = [
  { id: 'as-ocean', category: 'media', kind: 'video', art: 'ocean', name: '오프닝 해변.mp4', duration: 14 },
  { id: 'as-road', category: 'media', kind: 'video', art: 'road', name: '해안 도로 주행.mp4', duration: 12 },
  { id: 'as-mountain', category: 'media', kind: 'video', art: 'mountain', name: '한라산 일출.mp4', duration: 20 },
  { id: 'as-portrait', category: 'media', kind: 'video', art: 'portrait', name: '인터뷰 컷.mov', duration: 18 },
  { id: 'as-city', category: 'media', kind: 'video', art: 'city', name: '야경 타임랩스.mp4', duration: 24 },
  { id: 'as-forest', category: 'media', kind: 'video', art: 'forest', name: '비자림 산책.mp4', duration: 16 },
  { id: 'as-logo', category: 'media', kind: 'image', art: 'logo', name: '로고 워터마크.png', duration: 5 },
  { id: 'as-gradient', category: 'media', kind: 'image', art: 'gradient', name: '배경 그라데이션.jpg', duration: 5 },
  { id: 'as-voice', category: 'audio', kind: 'audio', art: 'voice', name: '내레이션 테이크 2.wav', duration: 16 },
  { id: 'as-music', category: 'audio', kind: 'audio', art: 'music', name: 'Summer Breeze.mp3', duration: 180 },
  { id: 'as-music2', category: 'audio', kind: 'audio', art: 'music', name: 'Night Drive.mp3', duration: 142 },
  { id: 'as-sfx', category: 'audio', kind: 'audio', art: 'sfx', name: '파도 소리.wav', duration: 9 },
  {
    id: 'as-title',
    category: 'text',
    kind: 'text',
    art: 'title',
    name: '큰 제목',
    duration: 4,
    text: { content: '새 제목', size: 120, align: 'center', style: 'title' },
  },
  {
    id: 'as-lower',
    category: 'text',
    kind: 'text',
    art: 'lower',
    name: '하단 자막',
    duration: 4,
    text: { content: '이름 · 소개', size: 44, align: 'left', style: 'lower' },
  },
  {
    id: 'as-credits',
    category: 'text',
    kind: 'text',
    art: 'credits',
    name: '엔딩 크레딧',
    duration: 6,
    text: { content: '촬영 · 편집  김하늘', size: 56, align: 'center', style: 'credits' },
  },
];

export function clipFromAsset(asset: Asset, trackId: TrackId, start: number): Clip {
  const duration = asset.kind === 'video' || asset.kind === 'audio' ? Math.min(asset.duration, asset.kind === 'audio' && asset.art === 'music' ? 20 : 8) : asset.duration;
  return base({
    id: uid(),
    trackId,
    kind: asset.kind,
    art: asset.art,
    name: asset.name.replace(/\.[a-z0-9]+$/i, ''),
    start,
    duration,
    source: asset.kind === 'video' || asset.kind === 'audio' ? asset.duration : 0,
    text: asset.text ? { ...asset.text } : undefined,
    scale: asset.art === 'logo' ? 30 : 100,
    inT: asset.kind === 'text' ? 'fade' : 'none',
    outT: asset.kind === 'text' ? 'fade' : 'none',
  });
}

export const KIND_LABEL: Record<ClipKind, string> = { video: '비디오', image: '이미지', text: '텍스트', audio: '오디오' };
