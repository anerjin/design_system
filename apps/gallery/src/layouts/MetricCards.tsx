import type { CSSProperties } from 'react';
import { Card, Icon, Stat, type CardVariant, type IconName, type StatFigurePosition, type StatItem } from '@neowave/core';
import './metric-cards.css';

/**
 * 지표 카드 줄 — 지표 하나에 작은 카드 하나(core Card + Stat bare size="sm"). 대시보드 01·02와 관리 콘솔(사용자·주문)이 쓴다.
 * 줄 폭에 따라 한 줄 N개 → 2개 → 1개로만 접히고(3 + 1처럼 어긋나지 않게, 3개는 2 + 1 대신 한 줄 그대로),
 * 카드는 차례로 떠오르며 숫자가 세어 올라간다.
 * 값 크기·설명 줄바꿈은 core Stat sm이 정한다 — 이 파일은 배치와 등장만 정한다.
 */

export interface MetricCardItem extends Omit<StatItem, 'figure'> {
  /** 아이콘 — 기본은 오른쪽 위, `figurePosition="top"`이면 제목 위(타일은 item.figureTile) */
  icon?: IconName;
}

export interface MetricCardsProps {
  items: MetricCardItem[];
  /** 지표 묶음 이름(화면 낭독기) */
  label: string;
  /** 아이콘 자리 — `top`은 제목 위에 타일로(스토어 대시보드) */
  figurePosition?: StatFigurePosition;
  /** 카드 모양 @default 'border' */
  variant?: CardVariant;
  className?: string;
}

export function MetricCards({ items, label, figurePosition = 'end', variant = 'border', className }: MetricCardsProps) {
  return (
    <div className={['metric-cards', className].filter(Boolean).join(' ')}>
      <ul
        className="metric-cards-list"
        aria-label={label}
        style={{ '--metric-cards-n': items.length, '--metric-cards-mid': items.length === 3 ? 3 : 2 } as CSSProperties}
      >
        {items.map(({ icon, ...item }, index) => (
          <li key={item.id} className="metric-cards-item" style={{ '--metric-cards-i': index } as CSSProperties}>
            <Card variant={variant} size="sm" className="metric-cards-card">
              <Card.Body>
                <Stat
                  bare
                  countUp
                  size="sm"
                  figurePosition={figurePosition}
                  items={[{ ...item, figure: icon ? <Icon name={icon} size={figurePosition === 'top' ? 20 : 17} /> : undefined }]}
                />
              </Card.Body>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
