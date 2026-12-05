import { useMemo } from 'react';
import { Chart, Icon, Legend, type ChartProps } from '@neowave/core';
import { compactNumber, won } from '../shared/format';
import { monthLabel, monthStart, totals, type Transaction } from '../modules/financeData';

/* 가계부의 월별 수입 · 지출 막대(core Chart) + 범례 + 이번 달을 지난달 같은 기간과 견준 한 줄. 색은 Chart 계열 순서. */

interface TipItem {
  dataset: { label?: string };
  parsed: { y: number | null };
}

const OPTIONS = {
  scales: {
    y: { ticks: { callback: (value: number | string) => compactNumber(Number(value)) } },
  },
  plugins: {
    tooltip: {
      callbacks: { label: (item: TipItem) => ` ${item.dataset.label ?? ''} ${won(item.parsed.y ?? 0)}` },
    },
  },
} as unknown as ChartProps['options'];

export interface FinanceChartProps {
  transactions: readonly Transaction[];
  now: number;
  /** 보여 줄 달 수(이번 달 포함) @default 6 */
  months?: number;
  height?: number;
}

export function FinanceChart({ transactions, now, months = 6, height = 220 }: FinanceChartProps) {
  const series = useMemo(
    () =>
      Array.from({ length: months }, (_, index) => {
        const offset = index - months + 1;
        const from = monthStart(now, offset);
        return { label: monthLabel(from, now), ...totals(transactions, from, monthStart(now, offset + 1)) };
      }),
    [transactions, now, months],
  );
  const datasets = useMemo(
    () => [
      { label: '수입', data: series.map((month) => month.income) },
      { label: '지출', data: series.map((month) => month.expense) },
    ],
    [series],
  );

  // 이번 달 오늘까지 vs 지난달 같은 날 수
  const elapsed = now - monthStart(now);
  const thisSpend = totals(transactions, monthStart(now), now + 1).expense;
  const lastSpend = totals(transactions, monthStart(now, -1), monthStart(now, -1) + elapsed + 1).expense;
  const diff = thisSpend - lastSpend;

  return (
    <div className="finance-chart">
      <Legend items={[{ key: 'in', label: '수입' }, { key: 'out', label: '지출' }]} className="finance-chart-legend" />
      <Chart type="bar" labels={series.map((month) => month.label)} datasets={datasets} height={height} showLegend={false} options={OPTIONS} title="월별 수입과 지출" hideTitle />
      <p className="finance-chart-note" data-tone={diff > 0 ? 'more' : 'less'}>
        <Icon name={diff > 0 ? 'trending-up' : 'trending-down'} size={14} />
        <span>
          이번 달 지출은 지난달 같은 기간보다 <strong>{won(Math.abs(diff))}</strong> {diff > 0 ? '많아요' : '적어요'}.
        </span>
      </p>
    </div>
  );
}
