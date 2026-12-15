import './wg-delivery.css';
import { useRef, useState } from 'react';
import { Button, DotMatrix, Icon, SlidingNumber, Steps, type StepItem } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { clock } from '../shared/time';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface DeliveryStage {
  label: string;
  /** 이 단계가 시작되는 진행률(0~1) */
  at: number;
}

export interface DeliveryWidgetProps {
  /** 가게 · 주문 이름 */
  store?: string;
  /** 처음 도착까지 남은 분 */
  minutes?: number;
  /** 데모에서 주문부터 도착까지 걸리는 초(빨리 감기) */
  demoSeconds?: number;
  /** 단계 — 마지막이 도착 */
  stages?: DeliveryStage[];
}

const STAGES: DeliveryStage[] = [
  { label: '주문 접수', at: 0 },
  { label: '조리 중', at: 0.2 },
  { label: '배달 중', at: 0.48 },
  { label: '도착', at: 1 },
];

const DOTS = 24;
const TICK = 500;

/**
 * 배달 진행 — 도착까지 남은 분(굴러가는 숫자), 진행만큼 차오르는 LED 띠(DotMatrix, 머리 칸 primary),
 * 주문 접수 · 조리 중 · 배달 중 · 도착 단계(Steps). 빨리 감은 데모라 몇 초마다 다음 단계로 넘어가고,
 * 도착하면 알린 뒤 '처음부터'로 다시 주문한다.
 */
export function DeliveryWidget({ store = '네오 버거', minutes = 16, demoSeconds = 32, stages = STAGES }: DeliveryWidgetProps) {
  const [elapsed, setElapsed] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const etaLine = useRef<HTMLDivElement>(null);
  const total = demoSeconds * 1000;
  const progress = Math.min(elapsed / total, 1);
  const arrived = progress >= 1;

  useWidgetInterval(
    () => {
      const next = Math.min(elapsed + TICK, total);
      setElapsed(next);
      if (next >= total) announce(`${store} 주문이 도착했습니다.`);
    },
    arrived ? null : TICK,
  );

  // 지금 단계 — 진행률이 지난 마지막 단계
  let current = 0;
  stages.forEach((stage, index) => {
    if (progress >= stage.at) current = index;
  });
  const eta = Math.ceil(minutes * (1 - progress));
  const lit = Math.round(progress * DOTS);
  const values = Array.from({ length: DOTS }, (_, index) => (index < lit ? 1 : 0));
  const items: StepItem[] = stages.map((stage, index) => ({
    label: stage.label,
    content: index < current || (arrived && index === current) ? <Icon name="check" size={11} /> : undefined,
    status: !arrived && index === current && index > 0 ? 'loading' : undefined,
  }));

  const restart = () => {
    // 처음부터 버튼은 누르면 사라진다 — 포커스를 남은 시간 줄로 옮겨 둔다
    etaLine.current?.focus();
    setElapsed(0);
    announce(`${store}에 다시 주문했습니다. 약 ${minutes}분 뒤 도착합니다.`);
  };

  return (
    <div className="wg-delivery" data-arrived={arrived ? '' : undefined}>
      <WidgetHead
        label={`배달 · ${store}`}
        icon="bike"
        action={
          <span className="widget-muted wg-delivery-arrive">
            {arrived ? '도착 완료' : `${clock(Date.now() + eta * 60_000)} 도착`}
          </span>
        }
      />
      <div ref={etaLine} className="wg-delivery-eta" tabIndex={-1}>
        {arrived ? (
          <span key="arrived" className="widget-figure wg-delivery-done">
            도착
          </span>
        ) : (
          <span className="widget-figure">
            <span className="nw-sr-only">도착까지 약 </span>
            <SlidingNumber value={eta} />
            <span className="widget-unit">분</span>
          </span>
        )}
        {arrived && (
          <Button size="sm" variant="surface" leftIcon={<Icon name="rotate-ccw" size={14} />} onClick={restart} className="wg-delivery-restart">
            처음부터
          </Button>
        )}
      </div>
      <DotMatrix
        className="wg-delivery-strip"
        cols={DOTS}
        size="fluid"
        values={values}
        marks={arrived ? undefined : [Math.min(lit, DOTS - 1)]}
        color={arrived ? 'success' : undefined}
        glow
        label={`배달 진행 ${Math.round(progress * 100)}%`}
      />
      <Steps
        className="wg-delivery-steps"
        direction="vertical"
        size="xs"
        color={arrived ? 'success' : 'primary'}
        currentStep={current}
        steps={items}
        aria-label="배달 단계"
      />
      <LiveRegion message={announcement} />
    </div>
  );
}
