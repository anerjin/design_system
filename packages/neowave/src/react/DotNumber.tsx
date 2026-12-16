import React, { forwardRef } from 'react';
import { cx } from './utils';

export type DotNumberShape = 'circle' | 'square';

// 클래스 이름을 동적으로 조립하면 CSS 클래스로 사용처를 검색할 수 없으므로 리터럴로 나열한다.
const SHAPE: Record<DotNumberShape, string> = {
  circle: 'nw-dot-number--circle',
  square: 'nw-dot-number--square',
};

const ROWS = 7;

/** 세로 7점 글자판 — 숫자는 폭이 모두 5점이라 값이 바뀌어도 자리가 흔들리지 않는다. `#`이 켜진 점 */
const GLYPHS: Record<string, readonly string[]> = {
  '0': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ':': ['.', '.', '#', '.', '#', '.', '.'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ',': ['..', '..', '..', '..', '..', '.#', '#.'],
  '-': ['...', '...', '...', '###', '...', '...', '...'],
  '+': ['...', '...', '.#.', '###', '.#.', '...', '...'],
  '/': ['...', '..#', '..#', '.#.', '#..', '#..', '...'],
  '%': ['##..#', '##..#', '...#.', '..#..', '.#...', '#..##', '#..##'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
};
GLYPHS['−'] = GLYPHS['-'];

export interface DotNumberProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /**
   * 점으로 그릴 값. 글로 주면 숫자와 `: . , + - / %` · 빈칸을 그린다("15:03" · "98.5%").
   * 그 밖의 글자(한글 단위 …)는 그리지 않는다 — 단위는 옆에 글자로 둔다
   */
  value: string | number;
  /**
   * 점 모양
   * @default 'circle'
   */
  shape?: DotNumberShape;
  /**
   * 꺼진 점도 옅게 보인다(전광판처럼)
   * @default false
   */
  ghost?: boolean;
  /** 읽을 말. 기본은 값 그대로 — "3:05"가 시각이 아니라 흐른 시간이면 "3시간 5분"처럼 준다 */
  label?: string;
}

/**
 * NEOWAVE DotNumber — `nw-dot-number`
 *
 * 세로 7점 전광판 글자로 그린 숫자(시계 · 대표 지표). 크기는 글자 크기(`font-size`)가 숫자의 높이이고 색은 글자색을 따른다.
 * 값이 바뀌면 달라진 점만 켜지고 꺼진다. 화면 낭독기에는 값(또는 `label`)이 글자로 읽힌다.
 * 굴러가는 숫자는 `SlidingNumber`, 세어 올라가는 숫자는 `CountingNumber`.
 *
 * @example
 * ```tsx
 * <span style={{ fontSize: '4rem' }}><DotNumber value="15:03" /></span>
 * <DotNumber value={42} ghost />
 * ```
 */
export const DotNumber = forwardRef<HTMLSpanElement, DotNumberProps>(
  ({ value, shape = 'circle', ghost = false, label, className, ...props }, ref) => {
    const text = String(value);
    const drawn = Array.from(text).filter((char) => char in GLYPHS);
    return (
      <span ref={ref} className={cx('nw-dot-number', SHAPE[shape], ghost && 'nw-dot-number--ghost', className)} {...props}>
        <span className="nw-sr-only">{label ?? text}</span>
        {drawn.map((char, position) => {
          const rows = GLYPHS[char];
          const cols = rows[0].length;
          return (
            <svg
              // 끝에서 세는 자리 — 9 → 10처럼 앞에 자리가 늘어도 나머지 숫자는 그대로 이어진다.
              // 폭이 다른 글자로 바뀌면 점의 자리가 달라지므로 새로 그린다
              key={`${drawn.length - position}-${cols}`}
              className="nw-dot-number__char"
              viewBox={`0 0 ${cols} ${ROWS}`}
              style={{ '--_cols': cols, '--_char': position } as React.CSSProperties}
              aria-hidden="true"
              focusable="false"
            >
              {rows.flatMap((row, y) =>
                Array.from(row, (cell, x) => (
                  <rect
                    key={`${x}-${y}`}
                    className="nw-dot-number__dot"
                    x={x + 0.1}
                    y={y + 0.1}
                    width={0.8}
                    height={0.8}
                    data-on={cell === '#' ? '' : undefined}
                    style={{ '--_order': x + y } as React.CSSProperties}
                  />
                )),
              )}
            </svg>
          );
        })}
      </span>
    );
  },
);

DotNumber.displayName = 'DotNumber';

export default DotNumber;
