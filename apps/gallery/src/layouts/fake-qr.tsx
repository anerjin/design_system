import './fake-qr.css';
import { useMemo } from 'react';

/*
 * 가짜 QR 그림 — 데모의 앱 받기 창(랜딩 앱), 행사 · 공연 티켓. 씨앗(seed)마다 다른 무늬가 나오지만 읽히지는 않는다.
 *   <FakeQr seed className />
 * 장식이라 aria-hidden — 옆에 글(입장 코드 · 안내)을 둔다. 색은 currentColor(잉크), 바탕은 카드 색.
 * 크기 · 안쪽 여백은 화면 클래스에서 --fake-qr-size(152px) · --fake-qr-pad(8px)로 — 불러오는 순서와 상관없이 맞는다.
 */

const SIZE = 25;
const FINDERS = [
  [0, 0],
  [SIZE - 7, 0],
  [0, SIZE - 7],
] as const;

export interface FakeQrProps {
  /** 같은 씨앗이면 같은 무늬 */
  seed: string;
  className?: string;
}

export function FakeQr({ seed, className }: FakeQrProps) {
  const cells = useMemo(() => {
    let state = [...seed].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) >>> 0;
    const random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 2 ** 32;
    };
    const finder = (x: number, y: number) => FINDERS.some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7);
    const out: [number, number][] = [];
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        if (!finder(x, y) && random() > 0.52) out.push([x, y]);
      }
    }
    return out;
  }, [seed]);

  return (
    <svg className={className ? `fake-qr ${className}` : 'fake-qr'} viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`} aria-hidden="true">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
      {FINDERS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" strokeWidth="1" stroke="currentColor" />
          <rect x={x + 2} y={y + 2} width="3" height="3" />
        </g>
      ))}
    </svg>
  );
}
