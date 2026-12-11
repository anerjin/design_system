/*
 * SVG 스튜디오 — 가운데 캔버스. 그림판은 칸에 맞춘 크기(배율 100%)에서 키우고 줄인다. 넘치면 스크롤.
 * 도형을 누르면 그 레이어를 고른다(가장 안쪽 묶음). 바탕은 투명(바둑판) · 밝게 · 어둡게 — 로고가 어디에 놓여도 보이는지 본다.
 */
import { useRef, type PointerEvent } from 'react';
import { Button, Icon, Join, ZoomControl } from '@neowave/core';
import { useElementSize } from '../shared/size';
import { CanvasBar } from './canvas-bar';
import { layerOf, type Design } from './svg-studio-model';
import { SvgArt, useOutline, useSvgMotion, type Clock } from './svg-studio-render';

export type Backdrop = 'grid' | 'light' | 'dark';
const BACKDROPS: { value: Backdrop; label: string; icon: 'grid-2x2' | 'sun' | 'moon' }[] = [
  { value: 'grid', label: '투명', icon: 'grid-2x2' },
  { value: 'light', label: '밝은 바탕', icon: 'sun' },
  { value: 'dark', label: '어두운 바탕', icon: 'moon' },
];

export const STAGE_ZOOM = { min: 0.5, max: 3 };

export interface SvgStudioStageProps {
  design: Design;
  selected: string | null;
  onSelect: (id: string | null) => void;
  clock: Clock;
  zoom: number;
  onZoom: (zoom: number) => void;
  backdrop: Backdrop;
  onBackdrop: (backdrop: Backdrop) => void;
}

export function SvgStudioStage({ design, selected, onSelect, clock, zoom, onZoom, backdrop, onBackdrop }: SvgStudioStageProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const box = useElementSize(viewportRef);
  useSvgMotion(svgRef, design, clock);
  // 배율 100% = 칸에 꼭 맞는 크기(여백 48px)
  const fit = Math.max(160, Math.min(box.width, box.height) - 96);
  const side = Math.round(fit * zoom);
  useOutline(svgRef, design, selected, box.width > 0 && box.height > 0);
  const picked = layerOf(design, selected);

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as Element).closest('[data-ui]')) return;
    const group = (event.target as Element).closest('[data-layer]');
    onSelect(group?.getAttribute('data-layer') ?? null);
  };

  return (
    <div className="svg-studio-stage">
      {/* 누르면 포커스가 화면 안에 남아 Space(재생) · Esc(고르기 풀기)가 닿는다 */}
      <div ref={viewportRef} className="svg-studio-viewport" data-backdrop={backdrop} tabIndex={-1} onPointerDown={pick}>
        <div className="svg-studio-paper" style={{ width: side, height: side }}>
          <SvgArt
            design={design}
            animated
            selected={selected}
            svgRef={svgRef}
            className="svg-studio-art"
            label={`${design.title}${picked ? ` — 고른 레이어 ${picked.name}` : ''}`}
          />
        </div>
      </div>
      <CanvasBar label="바탕" className="svg-studio-backdrop">
        <Join segmented role="group" aria-label="바탕">
          {BACKDROPS.map((item) => (
            <Button key={item.value} size="sm" shape="square" aria-pressed={backdrop === item.value} aria-label={item.label} title={item.label} onClick={() => onBackdrop(item.value)}>
              <Icon name={item.icon} size={14} />
            </Button>
          ))}
        </Join>
      </CanvasBar>
      <ZoomControl className="svg-studio-zoom" zoom={zoom} onZoomChange={onZoom} onFit={() => onZoom(1)} fitLabel="칸에 맞추기" min={STAGE_ZOOM.min} max={STAGE_ZOOM.max} size="sm" />
    </div>
  );
}
