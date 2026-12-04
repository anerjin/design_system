/**
 * 비디오 에디터 — 그림 요소. owner: agent-v.
 * 외부 미디어 없이 화면(장면)·파형·아이콘 보충 글리프를 CSS로 그린다.
 * 장면은 늘 어두운 테마 토큰으로 그린다(data-theme) — 영상은 UI 테마를 따라 반전되지 않는다.
 */
import type { CSSProperties } from 'react';
import { waveAmp, type ArtKind } from './video-editor-model';

const ART_CLASS: Record<ArtKind, string> = {
  ocean: 'video-editor-art--ocean',
  road: 'video-editor-art--road',
  mountain: 'video-editor-art--mountain',
  portrait: 'video-editor-art--portrait',
  city: 'video-editor-art--city',
  forest: 'video-editor-art--forest',
  logo: 'video-editor-art--logo',
  gradient: 'video-editor-art--gradient',
  voice: 'video-editor-art--voice',
  music: 'video-editor-art--music',
  sfx: 'video-editor-art--sfx',
  title: 'video-editor-art--title',
  lower: 'video-editor-art--lower',
  credits: 'video-editor-art--credits',
};

const ART_TEXT: Partial<Record<ArtKind, string>> = {
  title: '제목',
  lower: '이름 · 소개',
  credits: 'CREDITS',
};

/**
 * 장면 한 컷. `t`는 원본 안의 시간(초) — 파도·구름·차선이 시간에 따라 움직여 재생처럼 보인다.
 */
export function SceneArt({ art, t = 0, className }: { art: ArtKind; t?: number; className?: string }) {
  const sample = art === 'voice' || art === 'music' || art === 'sfx';
  return (
    <span
      className={['video-editor-art', ART_CLASS[art], className].filter(Boolean).join(' ')}
      data-theme="neowave-dark"
      style={{ '--t': t.toFixed(3) } as CSSProperties}
      aria-hidden="true"
    >
      <span className="video-editor-art__a" />
      <span className="video-editor-art__b" />
      <span className="video-editor-art__c" />
      {sample && <Waveform art={art} from={0} to={art === 'sfx' ? 9 : 8} bars={28} className="video-editor-art__wave" />}
      {ART_TEXT[art] && <span className="video-editor-art__text">{ART_TEXT[art]}</span>}
    </span>
  );
}

/**
 * 오디오 파형. 원본 시간 [from, to)를 `bars`개 막대로 그린다. 막대는 위아래 대칭.
 */
export function Waveform({ art, from, to, bars, className }: { art: ArtKind; from: number; to: number; bars: number; className?: string }) {
  const n = Math.max(4, Math.min(400, Math.round(bars)));
  const step = (to - from) / n;
  const rects = [];
  for (let i = 0; i < n; i++) {
    const a = waveAmp(art, from + step * (i + 0.5));
    const h = Math.max(4, a * 100);
    rects.push(<rect key={i} x={i + 0.18} y={(100 - h) / 2} width={0.64} height={h} rx={0.3} />);
  }
  return (
    <svg className={className} viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {rects}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 아이콘 보충 — icon-registry에 없는 모양만 CSS로 그린다                 */
/* pause · split(가위 대신) · undo · redo · volume · volume-off · magnet · eye-off */
/* ------------------------------------------------------------------ */

export type GlyphName = 'pause' | 'split' | 'undo' | 'redo' | 'volume' | 'volume-off' | 'magnet' | 'ripple';

const GLYPH_CLASS: Record<GlyphName, string> = {
  pause: 'video-editor-glyph--pause',
  split: 'video-editor-glyph--split',
  undo: 'video-editor-glyph--undo',
  redo: 'video-editor-glyph--redo',
  volume: 'video-editor-glyph--volume',
  'volume-off': 'video-editor-glyph--volume-off',
  magnet: 'video-editor-glyph--magnet',
  ripple: 'video-editor-glyph--ripple',
};

export function Glyph({ name, size = 16 }: { name: GlyphName; size?: number }) {
  return (
    <span
      className={`video-editor-glyph ${GLYPH_CLASS[name]}`}
      style={{ '--_g': `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      <span />
    </span>
  );
}
