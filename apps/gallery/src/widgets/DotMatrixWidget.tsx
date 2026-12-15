import './wg-dot-matrix.css';
import { useState } from 'react';
import { Button, DotMatrix, Icon } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead } from './widget-parts';

export interface DotMatrixWidgetProps {
  /** 판의 한 변(칸 수) — 정사각형 판 */
  size?: number;
  /** 무작위로 칠할 때 켜질 확률(0~1) */
  density?: number;
}

/** 하트 — 11 × 11 판 가운데에 놓는 9 × 8 그림 */
const HEART = [
  '..XX...XX..',
  '.XXXX.XXXX.',
  '.XXXXXXXXX.',
  '.XXXXXXXXX.',
  '..XXXXXXX..',
  '...XXXXX...',
  '....XXX....',
  '.....X.....',
];

/** 하트를 size × size 판 가운데에 그린다 */
function heart(size: number) {
  const values = Array.from({ length: size * size }, () => 0);
  const top = Math.max(0, Math.floor((size - HEART.length) / 2));
  const left = Math.max(0, Math.floor((size - HEART[0].length) / 2));
  HEART.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      const r = top + y;
      const c = left + x;
      if (cell === 'X' && r < size && c < size) values[r * size + c] = 1;
    });
  });
  return values;
}

/**
 * 도트 그림판 — 점을 누르거나 끌어 칠하는 판(core DotMatrix editable, primary 번짐). 처음 누른 점이 켜져 있으면 지우개.
 * 키보드는 화살표로 옮기고 Space로 칠한다. 지우기 · 하트 · 무작위, 넓은 타일에서는 반전도. 켠 점 수를 센다.
 */
export function DotMatrixWidget({ size = 11, density = 0.35 }: DotMatrixWidgetProps) {
  const [values, setValues] = useState(() => heart(size));
  const [announcement, announce] = useAnnouncer();
  const lit = values.filter((value) => value > 0).length;

  const apply = (next: number[], message: string) => {
    setValues(next);
    announce(`${message} 켠 점 ${next.filter((value) => value > 0).length}개.`);
  };

  return (
    <div className="wg-dot-matrix">
      <WidgetHead
        label="도트 그림판"
        icon="grid-3x3"
        className="wg-dot-matrix-head"
        action={<span className="widget-muted wg-dot-matrix-count">켠 점 {lit}개</span>}
      />
      <div className="wg-dot-matrix-board">
        <DotMatrix
          cols={size}
          values={values}
          size="fluid"
          color="primary"
          glow
          editable
          onValuesChange={setValues}
          label={`도트 그림판 ${size} × ${size}, 켠 점 ${lit}개`}
        />
      </div>
      <p className="wg-dot-matrix-stat">
        {/* key: 점 수가 바뀔 때마다 숫자가 튄다 */}
        <span key={lit} className="widget-figure wg-dot-matrix-lit">
          {lit}
        </span>
        <span className="widget-unit">개 켜짐</span>
      </p>
      <div className="wg-dot-matrix-actions">
        <Button size="sm" variant="surface" leftIcon={<Icon name="eraser" size={14} className="wg-dot-matrix-action-icon" />} onClick={() => apply(values.map(() => 0), '지웠습니다.')}>
          지우기
        </Button>
        <Button size="sm" variant="surface" leftIcon={<Icon name="heart" size={14} className="wg-dot-matrix-action-icon" />} onClick={() => apply(heart(size), '하트를 그렸습니다.')}>
          하트
        </Button>
        <Button
          size="sm"
          variant="surface"
          leftIcon={<Icon name="shuffle" size={14} className="wg-dot-matrix-action-icon" />}
          onClick={() => apply(values.map(() => (Math.random() < density ? 1 : 0)), '무작위로 칠했습니다.')}
        >
          무작위
        </Button>
        <Button
          size="sm"
          variant="surface"
          leftIcon={<Icon name="flip-horizontal-2" size={14} className="wg-dot-matrix-action-icon" />}
          className="wg-dot-matrix-invert"
          onClick={() => apply(values.map((value) => (value > 0 ? 0 : 1)), '반전했습니다.')}
        >
          반전
        </Button>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
