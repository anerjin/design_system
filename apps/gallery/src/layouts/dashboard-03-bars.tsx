/**
 * 대시보드 03의 누적 막대(코어 Chart = Chart.js): 유입 채널별 신규 사용자, 버전 채택(100%).
 *
 * 색은 코어 팔레트 순서(accent, tone-2, tone-4, tone-3)를 계열에 고정한다. 교차 필터로 채널을 고르면
 * 나머지는 같은 색을 옅게 둔다(색이 순위를 따라 바뀌지 않는다). 누적 조각 사이는 카드색 2px.
 * options는 모듈 수준·useMemo로 한 번만 만든다. 바뀌는 값(라벨, 콜백)은 ref로 읽는다.
 */
import { useMemo, useRef } from 'react';
import { Chart, type ChartProps } from '@neowave/core';
import { useTokenColors } from './dashboardShared';
import { CHANNELS, type Channel, type VersionSeries } from './dashboard-03-data';
import { axisNumber, withAlpha } from './dashboard-03-parts';
import { formatNumber } from '../shared/format';

const SERIES_TOKENS = ['--nw-cat-1', '--nw-cat-2', '--nw-cat-3', '--nw-cat-4', '--nw-card'] as const;
/** 누적 조각 사이에만 카드색 2px(막대 옆면에는 테를 두르지 않는다) */
const GAP = { top: 2, right: 0, bottom: 0, left: 0 };

interface TipItem {
  dataIndex: number;
  datasetIndex: number;
  parsed: { y: number | null };
  dataset: { label?: string };
}

function useSeriesColors() {
  const box = useRef<HTMLDivElement>(null);
  const colors = useTokenColors(box, SERIES_TOKENS);
  return { box, colors };
}

export function ChannelChart({
  labels,
  longLabels,
  channels,
  selected,
  onToggle,
  height = 240,
}: {
  labels: string[];
  longLabels: string[];
  channels: { channel: Channel; values: number[] }[];
  selected: Channel | null;
  onToggle: (channel: Channel) => void;
  height?: number;
}) {
  const { box, colors } = useSeriesColors();
  const long = useRef(longLabels);
  long.current = longLabels;
  const toggle = useRef(onToggle);
  toggle.current = onToggle;

  const options = useMemo(
    () =>
      ({
        interaction: { mode: 'index', intersect: false },
        datasets: { bar: { maxBarThickness: 24, borderSkipped: 'start' } },
        scales: {
          x: { stacked: true, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
          y: { stacked: true, ticks: { callback: (value: number | string) => axisNumber(Number(value)), maxTicksLimit: 5 } },
        },
        plugins: {
          tooltip: {
            itemSort: (a: TipItem, b: TipItem) => a.datasetIndex - b.datasetIndex,
            callbacks: {
              title: (items: TipItem[]) => long.current[items[0]?.dataIndex ?? 0] ?? '',
              label: (item: TipItem) => ` ${formatNumber(item.parsed.y ?? 0)}명  ${item.dataset.label ?? ''}`,
              footer: (items: TipItem[]) => `합계 ${formatNumber(items.reduce((total, item) => total + (item.parsed.y ?? 0), 0))}명`,
            },
          },
        },
        onClick: (_event: unknown, elements: { datasetIndex: number }[]) => {
          const hit = elements[0];
          if (hit) toggle.current(CHANNELS[hit.datasetIndex].value);
        },
        onHover: (event: { native?: Event | null }, elements: unknown[]) => {
          const target = event.native?.target;
          if (target instanceof HTMLElement) target.style.cursor = elements.length ? 'pointer' : '';
        },
      }) as unknown as ChartProps['options'],
    [],
  );

  const datasets = useMemo(
    () =>
      channels.map((item, i) => {
        const color = colors[i];
        return {
          label: CHANNELS[i].label,
          data: item.values,
          stack: 'new',
          backgroundColor: color ? (selected && selected !== item.channel ? withAlpha(color, 0.22) : color) : undefined,
          borderColor: colors[4] || undefined,
          borderWidth: GAP,
        };
      }) as unknown as ChartProps['datasets'],
    [channels, colors, selected],
  );

  return (
    <div ref={box} className="dashboard-03-canvas">
      <Chart
        type="bar"
        labels={labels}
        datasets={datasets}
        height={height}
        showLegend={false}
        options={options}
        title="유입 채널별 신규 사용자"
        className="dashboard-03-chart"
        hideTitle
      />
    </div>
  );
}

export function VersionChart({
  labels,
  longLabels,
  versions,
  height = 220,
}: {
  labels: string[];
  longLabels: string[];
  versions: VersionSeries[];
  height?: number;
}) {
  const { box, colors } = useSeriesColors();
  const long = useRef(longLabels);
  long.current = longLabels;

  const options = useMemo(
    () =>
      ({
        interaction: { mode: 'index', intersect: false },
        // 구간이 많으면(30일) 막대가 붙어 보이게 한다 — 얇은 막대가 바코드처럼 흩어지지 않게
        datasets: { bar: { maxBarThickness: 24, borderSkipped: 'start', categoryPercentage: 0.9, barPercentage: 1 } },
        scales: {
          x: { stacked: true, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
          y: { stacked: true, max: 100, ticks: { stepSize: 25, callback: (value: number | string) => `${value}%` } },
        },
        plugins: {
          tooltip: {
            itemSort: (a: TipItem, b: TipItem) => a.datasetIndex - b.datasetIndex,
            callbacks: {
              title: (items: TipItem[]) => long.current[items[0]?.dataIndex ?? 0] ?? '',
              label: (item: TipItem) => ` ${formatNumber(item.parsed.y ?? 0, { maximumFractionDigits: 1 })}%  ${item.dataset.label ?? ''}`,
            },
          },
        },
      }) as unknown as ChartProps['options'],
    [],
  );

  const datasets = useMemo(
    () =>
      versions.map((version, i) => ({
        label: version.label,
        data: version.values,
        stack: 'share',
        backgroundColor: colors[i] || undefined,
        borderColor: colors[4] || undefined,
        borderWidth: GAP,
      })) as unknown as ChartProps['datasets'],
    [versions, colors],
  );

  return (
    <div ref={box} className="dashboard-03-canvas">
      <Chart
        type="bar"
        labels={labels}
        datasets={datasets}
        height={height}
        showLegend={false}
        options={options}
        title="버전 채택"
        className="dashboard-03-chart"
        hideTitle
      />
    </div>
  );
}
