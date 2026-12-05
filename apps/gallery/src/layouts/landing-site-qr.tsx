import { useMemo } from 'react';

/*
 * 랜딩 데모의 가짜 QR(앱 받기 창, 행사 티켓) — 씨앗마다 다른 무늬가 나오지만 읽히지는 않는다.
 * 색은 currentColor, 크기와 바탕은 .landing-site-qr(landing-site.css).
 */

const SIZE = 25;
const FINDERS = [
  [0, 0],
  [SIZE - 7, 0],
  [0, SIZE - 7],
] as const;

export function LandingSiteQr({ seed, className }: { seed: string; className?: string }) {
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
    <svg className={className ? `landing-site-qr ${className}` : 'landing-site-qr'} viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`} aria-hidden="true">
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
