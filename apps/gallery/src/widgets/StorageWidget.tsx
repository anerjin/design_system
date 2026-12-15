import './wg-storage.css';
import { useState, type CSSProperties } from 'react';
import { Button, Icon, Legend } from '@neowave/core';
import { fileSize } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface StoragePart {
  key: string;
  label: string;
  /** 차지한 공간(GB) */
  gb: number;
  /** 종류 색 — 분류색 `var(--nw-cat-N)`, 종류마다 고정 */
  color: string;
}

export interface StorageWidgetProps {
  /** 전체 공간(GB) */
  total?: number;
  /** 도넛 조각(앱 · 미디어 · 시스템) */
  parts?: readonly StoragePart[];
  /** '정리'가 비우는 캐시(GB) — 이 key의 조각에서 줄어든다 */
  cache?: { key: string; gb: number };
}

const GB = 1024 ** 3;
const PARTS: StoragePart[] = [
  { key: 'apps', label: '앱', gb: 97, color: 'var(--nw-cat-1)' },
  { key: 'media', label: '미디어', gb: 69, color: 'var(--nw-cat-2)' },
  { key: 'system', label: '시스템', gb: 31, color: 'var(--nw-cat-3)' },
];
/** 조각 사이 틈(둘레 100 중) */
const GAP = 0.8;
/** 둘레가 100인 반지름 — dasharray를 퍼센트로 쓴다 */
const R = 50 / Math.PI;
const CLEAN_MS = 800;

const gbText = (gb: number) => fileSize(gb * GB);

/**
 * 저장 공간 — 앱 · 미디어 · 시스템이 차지한 공간을 세 갈래 도넛(분류색 1 · 2 · 3, 빈 곳은 회색 링)과 범례로.
 * '정리'를 누르면 잠시 돌다가 시스템 캐시를 비우고, 도넛 조각이 줄어든 자리로 이어서 움직인다. 한 번 비우면 '완료'.
 */
export function StorageWidget({ total = 256, parts = PARTS, cache = { key: 'system', gb: 4.2 } }: StorageWidgetProps) {
  const [cleaning, setCleaning] = useState(false);
  const [cleaned, setCleaned] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const sizes = parts.map((part) => (cleaned && part.key === cache.key ? Math.max(0, part.gb - cache.gb) : part.gb));
  const used = sizes.reduce((sum, gb) => sum + gb, 0);
  const free = Math.max(0, total - used);
  const percent = Math.round((used / total) * 100);

  useWidgetInterval(
    () => {
      setCleaning(false);
      setCleaned(true);
      announce(`${gbText(cache.gb)}를 비웠습니다. ${gbText(free + cache.gb)} 남았습니다.`);
    },
    cleaning ? CLEAN_MS : null,
  );

  let start = 0;
  const segments = parts.map((part, index) => {
    const share = (sizes[index] / total) * 100;
    const segment = { part, start, length: Math.max(0, share - GAP) };
    start += share;
    return segment;
  });

  return (
    <div className="wg-storage">
      <WidgetHead
        label="저장 공간"
        icon="hard-drive"
        action={
          <Button
            size="xs"
            variant="surface"
            loading={cleaning}
            disabled={cleaned}
            leftIcon={<Icon name={cleaned ? 'check' : 'sparkles'} size={12} />}
            onClick={() => setCleaning(true)}
          >
            {cleaned ? '완료' : '정리'}
          </Button>
        }
      />
      <div className="wg-storage-main">
        <div className="wg-storage-chart">
          <svg className="wg-storage-donut" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
            <circle className="wg-storage-track" cx="18" cy="18" r={R} />
            {segments.map(({ part, start: from, length }, index) => (
              <circle
                key={part.key}
                className="wg-storage-segment"
                cx="18"
                cy="18"
                r={R}
                style={{ '--_color': part.color, '--_start': from, '--_length': length, '--i': index } as CSSProperties}
              />
            ))}
          </svg>
          <p className="wg-storage-center">
            <span className="wg-storage-percent">
              <span className="widget-figure widget-figure--sm">{percent}</span>
              <span className="widget-unit">%</span>
            </span>
            <span className="widget-muted">사용</span>
          </p>
        </div>
        <div className="wg-storage-side">
          <Legend
            className="wg-storage-legend"
            direction="vertical"
            valueAlign="end"
            aria-label={`전체 ${gbText(total)} 중`}
            items={parts.map((part, index) => ({ key: part.key, label: part.label, color: part.color, value: gbText(sizes[index]) }))}
          />
          <span className="widget-muted wg-storage-free">
            {gbText(free)} 남음
          </span>
        </div>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
