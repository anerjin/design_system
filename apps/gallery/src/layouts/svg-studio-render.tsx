/*
 * SVG 스튜디오 — 그리기와 움직이기. 그림은 모델의 shapeAttrs를 그대로 써서 내보낸 SVG와 화면이 같다.
 * 움직임은 Web Animations로 걸고 늘 멈춰 둔다 — 시계(Clock)가 currentTime을 정한다. 재생은 시계를 흘리는 것뿐이라
 * 재생 · 멈춤 · 타임라인 끌기 · 레이어마다 다른 시작이 한 가지 방법으로 맞는다.
 */
import { createElement, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode, type Ref, type RefObject } from 'react';
import { childrenOf, isHiddenIn, motionFrames, originOf, shapeAttrs, toSvg, type Design } from './svg-studio-model';

/* ---- 시계 ---------------------------------------------------------------------------- */

export interface Clock {
  get: () => number;
  set: (time: number) => void;
  subscribe: (listener: () => void) => () => void;
}

function createClock(): Clock {
  let time = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => time,
    set: (next) => {
      if (next === time) return;
      time = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** 화면 하나에 시계 하나 — 바뀌어도 다시 그리지 않는다. 시간을 보이는 부품만 useClockTime으로 */
export const useClock = () => useState(createClock)[0];
export const useClockTime = (clock: Clock) => useSyncExternalStore(clock.subscribe, clock.get);

/** 재생 중이면 시계를 흘린다 — 한 바퀴(total)를 돌면 처음으로 */
export function usePlayback(clock: Clock, playing: boolean, total: number) {
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.set((clock.get() + now - last) % total);
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [clock, playing, total]);
}

/* ---- 그리기 ---------------------------------------------------------------------------- */

/** 'stroke-width' → strokeWidth (React 속성 이름) */
const reactAttrs = (attrs: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(attrs).map(([key, value]) => [key.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()), value]));

export interface SvgArtProps {
  design: Design;
  /** 움직임 미리보기 — 선 그리기 레이어가 pathLength를 갖는다 */
  animated?: boolean;
  /** 고른 레이어의 윤곽선 */
  selected?: string | null;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  /** 접근성 이름 — 없으면 장식(aria-hidden) */
  label?: string;
}

export function SvgArt({ design, animated = false, selected = null, svgRef, className, label }: SvgArtProps) {
  const draw = (parent: string | undefined, drawing: boolean): ReactNode =>
    childrenOf(design, parent)
      .filter((layer) => !layer.hidden)
      .map((layer) => {
        const drawn = drawing || (animated && layer.motion?.preset === 'draw');
        return (
          <g
            key={layer.id}
            data-layer={layer.id}
            className="svg-studio-layer"
            style={{ transformOrigin: originOf(layer), strokeDasharray: animated && layer.motion?.preset === 'draw' ? 1 : undefined }}
          >
            {layer.shapes.map((shape, index) => {
              const attrs = reactAttrs(shapeAttrs(design, shape, drawn));
              return shape.tag === 'text' ? (
                <text key={index} {...attrs}>
                  {shape.text}
                </text>
              ) : (
                createElement(shape.tag, { key: index, ...attrs })
              );
            })}
            {draw(layer.id, drawn)}
            {/* 잴 때까지 숨긴다 — 보이는 상자는 도형 상자와 꼭 같아서 움직임 기준(fill-box)을 바꾸지 않는다 */}
            {selected === layer.id && <rect className="svg-studio-outline" data-outline="" style={{ display: 'none' }} />}
          </g>
        );
      });
  return (
    <svg
      ref={svgRef}
      className={className}
      viewBox={`0 0 ${design.size} ${design.size}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {draw(undefined, false)}
    </svg>
  );
}

/**
 * 고른 레이어의 윤곽선을 그 레이어의 도형 크기에 맞춘다(윤곽선은 그 레이어 안에 있어 같이 움직인다).
 * shown이 바뀌면 다시 잰다 — 숨어 있던 캔버스(좁은 화면의 채팅 보기)에서는 잴 수 없어서.
 */
export function useOutline(svgRef: RefObject<SVGSVGElement | null>, design: Design, selected: string | null, shown: unknown) {
  useLayoutEffect(() => {
    const outline = svgRef.current?.querySelector<SVGRectElement>('[data-outline]');
    const group = outline?.parentElement as unknown as SVGGElement | null;
    if (!outline || !group) return;
    outline.style.display = 'none';
    const box = group.getBBox();
    if (!box.width && !box.height) return;
    outline.setAttribute('x', String(box.x));
    outline.setAttribute('y', String(box.y));
    outline.setAttribute('width', String(box.width));
    outline.setAttribute('height', String(box.height));
    outline.style.display = '';
  }, [svgRef, design, selected, shown]);
}

/**
 * 레이어마다 움직임을 건다 — 모두 한 바퀴(total) 길이라서 currentTime 하나로 맞는다.
 * 디자인이 바뀌면 다시 걸고, 시계가 가면 currentTime만 옮긴다.
 */
export function useSvgMotion(svgRef: RefObject<SVGSVGElement | null>, design: Design, clock: Clock) {
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof Element === 'undefined' || !('animate' in Element.prototype)) return undefined;
    const animations: Animation[] = [];
    for (const layer of design.layers) {
      if (!layer.motion || isHiddenIn(design, layer)) continue;
      const group = svg.querySelector<SVGGElement>(`[data-layer="${CSS.escape(layer.id)}"]`);
      if (!group) continue;
      const frames = motionFrames(layer.motion, design.total).map((frame) => ({ offset: frame.offset, easing: frame.easing, ...frame.props }));
      const animation = group.animate(frames, { duration: design.total, iterations: Infinity, fill: 'both' });
      animation.pause();
      animation.currentTime = clock.get();
      animations.push(animation);
    }
    const unsubscribe = clock.subscribe(() => {
      const time = clock.get();
      for (const animation of animations) animation.currentTime = time;
    });
    return () => {
      unsubscribe();
      animations.forEach((animation) => animation.cancel());
    };
  }, [svgRef, design, clock]);
}

/* ---- 파일 ---------------------------------------------------------------------------- */

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('그림을 읽지 못했어요.'));
    image.src = src;
  });
}

/** 멈춘 그림을 PNG로 — 투명 바탕 */
export async function toPng(design: Design, size: number): Promise<Blob> {
  const image = await loadImage(svgUrl(toSvg(design, { animated: false, size })));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.drawImage(image, 0, 0, size, size);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG를 만들지 못했어요.'))), 'image/png'));
}

/**
 * 참고 그림의 대표 색 — 작게 줄여 채도가 높은 칸에 무게를 두고 평균. 흑백 그림이면 null.
 * 그림은 이 브라우저 안에서만 읽는다.
 */
export async function accentOf(src: string): Promise<string | null> {
  try {
    const image = await loadImage(src);
    const canvas = document.createElement('canvas');
    canvas.width = 24;
    canvas.height = 24;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, 24, 24);
    const { data } = context.getImageData(0, 0, 24, 24);
    let r = 0;
    let g = 0;
    let b = 0;
    let weight = 0;
    for (let i = 0; i < data.length; i += 4) {
      const max = Math.max(data[i], data[i + 1], data[i + 2]);
      const min = Math.min(data[i], data[i + 1], data[i + 2]);
      const w = ((max - min) / 255) ** 2 * (data[i + 3] / 255);
      r += data[i] * w;
      g += data[i + 1] * w;
      b += data[i + 2] * w;
      weight += w;
    }
    if (weight < 1) return null;
    return `#${[r, g, b].map((value) => Math.round(value / weight).toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return null;
  }
}

