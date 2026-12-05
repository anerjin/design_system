import './kpi-overview.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Chart, CountingNumber, Icon, SlidingNumber, Tabs, describeStatDelta } from '@neowave/core';
import type { ChartDataset, ChartProps } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { formatNumber, won } from '../shared/format';
import { useTokenColors } from '../shared/tokens';

type PeriodKey = 'month' | 'previous' | 'quarter';
type Kind = 'amount' | 'count' | 'rate';

const PERIODS: Record<PeriodKey, { label: string; compare: string; before: string }> = {
  month: { label: '이번 달', compare: '전월 대비', before: '전월' },
  previous: { label: '지난달', compare: '전월 대비', before: '전월' },
  quarter: { label: '분기', compare: '전 분기 대비', before: '전 분기' },
};
const PERIOD_KEYS = Object.keys(PERIODS) as PeriodKey[];

interface Metric {
  id: string;
  label: string;
  kind: Kind;
  /** 어느 쪽 변화가 좋은지 — 배지 색은 부호가 아니라 의미로 정한다 */
  better: 'up' | 'down';
  /** 1월 ~ 12월(이번 달) */
  monthly: number[];
}

const METRICS: Metric[] = [
  {
    id: 'revenue',
    label: '매출',
    kind: 'amount',
    better: 'up',
    monthly: [
      31_240_000, 29_880_000, 33_610_000, 34_920_000, 36_180_000, 35_470_000, 38_420_000, 40_150_000,
      39_880_000, 44_920_000, 43_580_000, 48_720_000,
    ],
  },
  {
    id: 'signups',
    label: '신규 가입',
    kind: 'count',
    better: 'up',
    monthly: [842, 798, 911, 968, 1024, 987, 1103, 1156, 1092, 1218, 1184, 1284],
  },
  {
    id: 'conversion',
    label: '전환율',
    kind: 'rate',
    better: 'up',
    monthly: [2.9, 3.0, 3.1, 3.0, 3.2, 3.3, 3.2, 3.4, 3.5, 3.6, 3.7, 3.4],
  },
  {
    id: 'churn',
    label: '이탈률',
    kind: 'rate',
    better: 'down',
    monthly: [3.1, 3.0, 3.2, 2.9, 3.0, 2.8, 2.9, 2.7, 2.8, 2.5, 2.6, 2.1],
  },
];

const LOCALE = 'ko-KR';
const FORMAT: Record<Kind, Intl.NumberFormatOptions> = {
  amount: { maximumFractionDigits: 0 },
  count: { maximumFractionDigits: 0 },
  rate: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
};
const PREFIX: Record<Kind, string> = { amount: '₩', count: '', rate: '' };
const SUFFIX: Record<Kind, string> = { amount: '', count: '명', rate: '%' };

const round1 = (value: number) => Math.round(value * 10) / 10;
const formatValue = (kind: Kind, value: number) =>
  kind === 'amount' ? won(value) : `${formatNumber(value, FORMAT[kind])}${SUFFIX[kind]}`;

/** 기간에 맞는 추이: 월은 최근 6개월, 분기는 1~4분기. 마지막 값이 선택한 기간이다. */
function seriesFor(metric: Metric, period: PeriodKey) {
  if (period === 'quarter') {
    const values = [0, 1, 2, 3].map((quarter) => {
      const sum = metric.monthly.slice(quarter * 3, quarter * 3 + 3).reduce((a, b) => a + b, 0);
      return metric.kind === 'rate' ? round1(sum / 3) : sum;
    });
    return { labels: ['1분기', '2분기', '3분기', '4분기'], values };
  }
  const end = period === 'month' ? 12 : 11;
  const months = Array.from({ length: 6 }, (_, i) => end - 6 + i);
  return {
    labels: months.map((month) => `${month + 1}월`),
    values: months.map((month) => metric.monthly[month]),
  };
}

/**
 * 금액·인원은 증감률(%), 비율은 차이(%p). 부호·좋고 나쁨·읽을 문장은 core describeStatDelta(Stat delta와 같은 규칙).
 * 카드는 숫자가 굴러가고 스파크라인이 옆에 붙어 Stat 대신 직접 짜되, 추세 알약의 계산만 맞춘다.
 */
function changeOf(metric: Metric, current: number, previous: number, compare: string) {
  const rate = metric.kind === 'rate';
  const { direction, tone, text, spoken } = describeStatDelta({
    value: rate ? current - previous : ((current - previous) / previous) * 100,
    format: rate ? 'point' : 'percent',
    goodWhen: metric.better,
    label: compare,
  });
  return {
    text,
    icon: direction === 'up' ? ('trending-up' as const) : direction === 'down' ? ('trending-down' as const) : undefined,
    color: tone === 'good' ? ('success' as const) : tone === 'bad' ? ('error' as const) : undefined,
    spoken,
  };
}

/** 스파크라인 한 계열(주 계열 cat-1): 선택한 기간(마지막 막대)은 꽉 차게, 지난 기간은 옅게(-soft) */
const SPARK_TOKENS = ['--nw-cat-1', '--nw-cat-1-soft'] as const;

/** 막대 스파크라인: 선택한 기간(마지막 막대)만 진하게. 색은 SPARK_TOKENS를 읽은 값 */
function sparkline(label: string, values: number[], [strong, soft]: string[]) {
  const last = values.length - 1;
  const datasets: ChartDataset[] = [
    {
      label,
      data: values.map((value, i) => (i === last ? value : NaN)),
      stack: 'spark',
      backgroundColor: strong || undefined,
    },
    {
      label: '이전',
      data: values.map((value, i) => (i === last ? NaN : value)),
      stack: 'spark',
      backgroundColor: soft || undefined,
    },
  ];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const options: ChartProps['options'] = {
    events: [],
    layout: { padding: 0 },
    scales: {
      x: { display: false, stacked: true },
      // 바닥을 최저값 아래로 내려 작은 차이도 보이게 한다
      y: {
        display: false,
        stacked: true,
        min: Math.max(0, low - Math.max(high - low, low * 0.1) * 0.8),
      },
    },
  };
  return { datasets, options };
}

/** 카드가 30% 보이면 true — 스파크라인을 그때 그려 막대가 자라는 진입이 보이게 한다 */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setSeen(true);
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function KpiOverviewModule() {
  const [tab, setTab] = useState<PeriodKey>('month');
  // 화면의 숫자가 따르는 기간. 첫 전환에서 CountingNumber를 SlidingNumber로 바꾼 뒤 한 프레임 그려야 굴러간다.
  const [shown, setShown] = useState<PeriodKey>('month');
  const [rolling, setRolling] = useState(false);
  const [gridRef, seen] = useSeen<HTMLUListElement>();
  const sparkColors = useTokenColors(gridRef, SPARK_TOKENS);

  useEffect(() => {
    if (shown === tab) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setShown(tab));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [tab, shown]);

  const views = useMemo(
    () =>
      METRICS.map((metric) => {
        const { labels, values } = seriesFor(metric, shown);
        const current = values[values.length - 1];
        const previous = values[values.length - 2];
        return {
          metric,
          labels,
          current,
          previous,
          change: changeOf(metric, current, previous, PERIODS[shown].compare),
          ...sparkline(PERIODS[shown].label, values, sparkColors),
        };
      }),
    [shown, sparkColors],
  );

  const period = PERIODS[shown];
  const announcement = rolling
    ? `${period.label} 기준: ${views.map((view) => `${view.metric.label} ${formatValue(view.metric.kind, view.current)}`).join(', ')}`
    : '';

  return (
    <>
      <div className="module-row">
        <Tabs
          variant="box"
          size="sm"
          activeKey={tab}
          onChange={(key) => {
            setTab(key as PeriodKey);
            setRolling(true);
          }}
          contentClassName="kpi-overview-panels"
          items={PERIOD_KEYS.map((key) => ({
            key,
            label: PERIODS[key].label,
            content: null,
          }))}
        />
        <span className="module-small">매일 오전 6시 갱신</span>
      </div>
      <ul ref={gridRef} className="kpi-overview-grid" aria-label={`${period.label} 핵심 지표`}>
        {views.map(({ metric, labels, current, previous, change, datasets, options }) => (
          <li key={metric.id} className="kpi-overview-item">
            <div className="kpi-overview-head">
              <span className="kpi-overview-label">{metric.label}</span>
              <Badge size="sm" variant="soft" color={change.color} aria-hidden="true">
                {change.icon && <Icon name={change.icon} size="1em" aria-hidden="true" />}
                {change.text}
              </Badge>
            </div>
            <span className="kpi-overview-value">
              {PREFIX[metric.kind] && <span className="kpi-overview-unit">{PREFIX[metric.kind]}</span>}
              {rolling ? (
                <SlidingNumber value={current} format={FORMAT[metric.kind]} locale={LOCALE} />
              ) : (
                <CountingNumber
                  value={current}
                  format={FORMAT[metric.kind]}
                  locale={LOCALE}
                  start="visible"
                />
              )}
              {SUFFIX[metric.kind] && <span className="kpi-overview-unit">{SUFFIX[metric.kind]}</span>}
            </span>
            <span className="nw-sr-only">{change.spoken}</span>
            <p
              key={shown}
              className={rolling ? 'kpi-overview-caption kpi-overview-caption--swap' : 'kpi-overview-caption'}
            >
              {period.before} {formatValue(metric.kind, previous)}
            </p>
            <div className="kpi-overview-spark" aria-hidden="true">
              {seen && (
                <Chart
                  type="bar"
                  height={44}
                  labels={labels}
                  datasets={datasets}
                  options={options}
                  showLegend={false}
                  showGrid={false}
                  showTooltip={false}
                  beginAtZero={false}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      <LiveRegion message={announcement} />
    </>
  );
}
