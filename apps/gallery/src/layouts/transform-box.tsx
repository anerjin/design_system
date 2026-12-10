import type { CSSProperties } from 'react';
import type { Rect } from '../shared/canvas';
import { HANDLES, type Guide, type Handle } from '../shared/transform';
import './transform-box.css';

/*
 * 고른 개체의 테두리와 크기 손잡이 8개, 끄는 동안의 정렬 안내선 — 프레젠테이션 · 이미지 편집기가 같이 쓴다.
 * 월드(배율이 걸린 상자) 안에 놓는다. 선 · 손잡이 굵기는 zoom으로 나눠 화면에서 늘 같은 크기다.
 * 손잡이는 data-handle만 갖고 포인터 처리는 캔버스가 한다(계산은 shared/transform의 resizeRect).
 * 키보드는 속성 칸의 숫자 입력이 맡으므로 손잡이는 Tab으로 가지 않는다.
 */

const HANDLE_CLASS: Record<Handle, string> = {
  nw: 'transform-box-nw',
  n: 'transform-box-n',
  ne: 'transform-box-ne',
  e: 'transform-box-e',
  se: 'transform-box-se',
  s: 'transform-box-s',
  sw: 'transform-box-sw',
  w: 'transform-box-w',
};

export interface TransformBoxProps {
  rect: Rect;
  zoom: number;
  /** 보일 손잡이. 빈 배열이면 테두리만(여러 개 고름 · 잠김) */
  handles?: readonly Handle[];
}

export function TransformBox({ rect, zoom, handles = HANDLES }: TransformBoxProps) {
  // 화면에서 너무 작으면 변 손잡이를 빼서 모서리를 잡을 수 있게
  const tight = (side: number) => side * zoom < 48;
  const shown = handles.filter((handle) => !((handle === 'n' || handle === 's') && tight(rect.w)) && !((handle === 'e' || handle === 'w') && tight(rect.h)));
  return (
    <div
      className="transform-box"
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, '--transform-box-px': `${1 / zoom}px` } as CSSProperties}
      aria-hidden="true"
    >
      {shown.map((handle) => (
        <span key={handle} data-handle={handle} className={`transform-box-handle ${HANDLE_CLASS[handle]}`} />
      ))}
    </div>
  );
}

export function GuideLines({ guides, zoom }: { guides: readonly Guide[]; zoom: number }) {
  return (
    <>
      {guides.map((guide) => (
        <span
          key={`${guide.axis}${guide.at}`}
          className="transform-guide"
          aria-hidden="true"
          style={
            guide.axis === 'x'
              ? { left: guide.at, top: guide.from, width: 1 / zoom, height: guide.to - guide.from }
              : { left: guide.from, top: guide.at, width: guide.to - guide.from, height: 1 / zoom }
          }
        />
      ))}
    </>
  );
}
