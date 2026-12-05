import type { CSSProperties } from 'react';
import { Card, Icon, Stat, type IconName, type StatItem } from '@neowave/core';
import './metric-cards.css';

/**
 * 지표 카드 줄 — 지표 하나에 작은 카드 하나(core Card + Stat bare). 관리 콘솔(사용자·주문)이 쓴다.
 * 폭에 따라 한 줄 4개 → 2개 → 1개로 접히고(auto-fit), 카드는 차례로 떠오르며 숫자가 세어 올라간다.
 * Stat의 모양(값 크기·설명)은 core 그대로 — 이 파일은 배치와 등장만 정한다.
 */

export interface MetricCardItem extends Omit<StatItem, 'figure'> {
  /** 오른쪽 위 아이콘 */
  icon?: IconName;
}

export interface MetricCardsProps {
  items: MetricCardItem[];
  /** 지표 묶음 이름(화면 낭독기) */
  label: string;
  className?: string;
}

export function MetricCards({ items, label, className }: MetricCardsProps) {
  return (
    <ul className={['metric-cards', className].filter(Boolean).join(' ')} aria-label={label}>
      {items.map(({ icon, ...item }, index) => (
        <li key={item.id} className="metric-cards-item" style={{ '--metric-cards-i': index } as CSSProperties}>
          <Card variant="border" size="sm" className="metric-cards-card">
            <Card.Body>
              <Stat bare countUp items={[{ ...item, figure: icon ? <Icon name={icon} size={17} /> : undefined }]} />
            </Card.Body>
          </Card>
        </li>
      ))}
    </ul>
  );
}
