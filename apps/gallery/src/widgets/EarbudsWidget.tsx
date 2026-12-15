import './wg-earbuds.css';
import { useState } from 'react';
import { Button, DotMatrix, Icon, Status, type Color } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface EarbudsWidgetProps {
  /** 왼쪽 이어폰 배터리(%) */
  left?: number;
  /** 오른쪽 이어폰 배터리(%) */
  right?: number;
  /** 처음 케이스 배터리(%) */
  initialCase?: number;
  /** 처음에 케이스가 열려 있는지(열려 있으면 충전된다) */
  initialLidOpen?: boolean;
}

/** 배터리 한 개의 칸 수 — 한 칸 10% */
const CELLS = 10;
/** 이 값 이하면 부족(error) */
const LOW = 20;

/** 위 칸부터의 밝기 — 아래부터 차고, 맨 위 칸은 남은 몫만큼 옅게 */
const cells = (percent: number) =>
  Array.from({ length: CELLS }, (_, index) => Math.min(1, Math.max(0, percent / 10 - (CELLS - 1 - index))));

/**
 * 이어폰 배터리 — 왼쪽 · 오른쪽 · 케이스를 세로 칸 배터리(DotMatrix 1열)로 본다. 케이스를 열면 1.5초마다 1%씩
 * 충전되고(success 색 + 번개), 20% 이하는 error 색이다. 다 차면 충전을 멈추고 알린다.
 */
export function EarbudsWidget({ left = 82, right = 76, initialCase = 58, initialLidOpen = true }: EarbudsWidgetProps) {
  const [caseLevel, setCaseLevel] = useState(initialCase);
  const [lidOpen, setLidOpen] = useState(initialLidOpen);
  const [announcement, announce] = useAnnouncer();
  const charging = lidOpen && caseLevel < 100;

  useWidgetInterval(
    () => {
      const next = Math.min(100, caseLevel + 1);
      setCaseLevel(next);
      if (next === 100) announce('케이스 충전을 마쳤습니다.');
    },
    charging ? 1500 : null,
  );

  const toggleLid = () => {
    setLidOpen(!lidOpen);
    if (lidOpen) announce('케이스를 닫았습니다.');
    else announce(caseLevel < 100 ? `케이스를 열었습니다. 충전 중, ${caseLevel}%.` : '케이스를 열었습니다. 충전 완료.');
  };

  const parts = [
    { id: 'left', label: '왼쪽', level: left, charging: false },
    { id: 'right', label: '오른쪽', level: right, charging: false },
    { id: 'case', label: '케이스', level: caseLevel, charging },
  ];

  return (
    <div className="wg-earbuds">
      <WidgetHead
        label="이어폰"
        icon="headphones"
        action={
          <span className="wg-earbuds-anc">
            <Status color="primary" size="xs" aria-hidden="true" />
            노이즈 캔슬링
          </span>
        }
      />
      <ul className="wg-earbuds-parts">
        {parts.map((part) => {
          const color: Color | undefined = part.charging ? 'success' : part.level <= LOW ? 'error' : undefined;
          return (
            <li key={part.id} className="wg-earbuds-part">
              {/* 케이스 뚜껑 — 이어폰 칸은 자리만 둔다(세 배터리 높이를 맞춘다) */}
              <span
                className="wg-earbuds-lid"
                data-case={part.id === 'case' ? '' : undefined}
                data-open={part.id === 'case' && lidOpen ? '' : undefined}
                aria-hidden="true"
              />
              <span className="wg-earbuds-cells">
                <DotMatrix
                  cols={1}
                  shape="square"
                  size="fluid"
                  values={cells(part.level)}
                  color={color}
                  label={`${part.label} 배터리 ${part.level}%${part.charging ? ', 충전 중' : ''}`}
                />
              </span>
              <span className="wg-earbuds-text" aria-hidden="true">
                <span className="wg-earbuds-level">
                  <span className="widget-figure wg-earbuds-figure">{part.level}</span>
                  <span className="widget-unit">%</span>
                  {part.charging && <Icon name="zap" size={12} fill="currentColor" className="wg-earbuds-bolt" />}
                </span>
                <span className="widget-muted">{part.label}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Button size="xs" variant="surface" block onClick={toggleLid}>
        {lidOpen ? '케이스 닫기' : '케이스 열기'}
      </Button>
      <LiveRegion message={announcement} />
    </div>
  );
}
