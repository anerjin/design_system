import './wg-stock-ticker.css';
import { useState } from 'react';
import { Badge, Button, Icon, Sparkline } from '@neowave/core';
import { formatNumber, signedPercent } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { WidgetHead, useWidgetInterval } from './widget-parts';

export interface StockTickerWidgetProps {
  /** 종목 이름 */
  name?: string;
  /** 종목 코드 */
  symbol?: string;
  /** 오늘 시작 가격(원) — 등락률의 기준 */
  open?: number;
  /** 처음 보유 수량 */
  initialHeld?: number;
}

const POINTS = 36;

/** 시작 가격 둘레를 천천히 걷는 가짜 시세 — 씨앗이 고정이라 같은 화면에서 늘 같은 모양으로 시작한다 */
function seed(open: number) {
  let state = 7;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  let price = open;
  let drift = 0;
  return Array.from({ length: POINTS }, () => {
    drift = drift * 0.7 + (random() - 0.5) * open * 0.003;
    price += drift + (open - price) * 0.05;
    return Math.round(price);
  });
}

/**
 * 주가 — 몇 초마다 한 번 움직이는 시세 선(Sparkline), 등락률 배지, 사기 · 팔기.
 * 색은 한국 시장 관례: 오르면 빨강(error 색), 내리면 파랑(info 색). 상태(등락)를 칠하는 것이라 상태색이다.
 */
export function StockTickerWidget({ name = '네오웨이브랩스', symbol = 'NWL', open = 102_400, initialHeld = 0 }: StockTickerWidgetProps) {
  const [prices, setPrices] = useState(() => seed(open));
  const [held, setHeld] = useState(initialHeld);
  const [announcement, announce] = useAnnouncer();
  useWidgetInterval(() => {
    setPrices((list) => {
      const last = list[list.length - 1];
      // 시작 가격으로 조금씩 끌려오는 걸음 — 하루 종일 한쪽으로만 달아나지 않게
      const step = (Math.random() - 0.5) * open * 0.004 + (open - last) * 0.05;
      return [...list.slice(1), Math.max(1, Math.round(last + step))];
    });
  }, 1400);
  const price = prices[prices.length - 1];
  const change = ((price - open) / open) * 100;
  const up = change >= 0;
  const trade = (delta: 1 | -1) => {
    const next = Math.max(0, held + delta);
    setHeld(next);
    announce(`${delta > 0 ? '1주를 샀습니다' : '1주를 팔았습니다'}. 보유 ${next}주.`);
  };
  return (
    <div className="wg-stock-ticker">
      <WidgetHead
        label={`${symbol} · ${name}`}
        action={
          <Badge size="sm" variant="soft" color={up ? 'error' : 'info'} className="wg-stock-ticker-change">
            <Icon name={up ? 'trending-up' : 'trending-down'} size={12} />
            {signedPercent(change, 2)}
          </Badge>
        }
      />
      <p className="wg-stock-ticker-price">
        <span className="widget-figure">{formatNumber(price)}</span>
        <span className="widget-unit">원</span>
      </p>
      <Sparkline
        className="wg-stock-ticker-chart"
        values={prices}
        variant="area"
        min={open * 0.97}
        max={open * 1.03}
        color={up ? 'error' : 'info'}
        height="100%"
        label={`최근 시세, 지금 ${formatNumber(price)}원, 시작 대비 ${signedPercent(change, 2)}`}
      />
      <div className="wg-stock-ticker-actions">
        <Button size="sm" color="primary" onClick={() => trade(1)}>
          사기
        </Button>
        <Button size="sm" variant="surface" disabled={held === 0} onClick={() => trade(-1)}>
          팔기
        </Button>
        <span className="widget-muted wg-stock-ticker-held">보유 {held}주</span>
      </div>
      <LiveRegion message={announcement} />
    </div>
  );
}
