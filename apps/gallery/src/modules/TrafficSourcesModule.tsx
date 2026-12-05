import './traffic-sources.css';
import { useMemo, useState, type CSSProperties } from 'react';
import {
  AutoHeight,
  Badge,
  Button,
  Chart,
  EmptyState,
  Highlight,
  Icon,
  Join,
  Progress,
  SlidingNumber,
  Stat,
  legendSeriesColor,
} from '@neowave/core';
import type { ChartProps } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { formatNumber } from '../shared/format';

type PeriodKey = 'today' | '7d' | '30d' | '90d';

const PERIODS: { key: PeriodKey; label: string; long: string }[] = [
  { key: 'today', label: '오늘', long: '오늘' },
  { key: '7d', label: '7일', long: '최근 7일' },
  { key: '30d', label: '30일', long: '최근 30일' },
  { key: '90d', label: '90일', long: '최근 90일' },
];

/**
 * 순서 = 분류색 번호(Chart 기본 팔레트 cat-1…5): 검색 1 · 직접 방문 2 · 소셜 3 · 추천 4 · 이메일 5.
 * 대시보드 02 방문 채널(dashboardCommerceData)과 같은 번호. 목록 · 견본도 이 순서라 정렬해도 채널 색은 그대로다.
 */
const CHANNELS = [
  { id: 'search', name: '검색' },
  { id: 'direct', name: '직접 방문' },
  { id: 'social', name: '소셜' },
  { id: 'referral', name: '추천' },
  { id: 'email', name: '이메일' },
];

/** 채널별 방문 수(CHANNELS 순서). 오늘은 아직 집계 전이다. */
const VISITS: Record<PeriodKey, number[] | null> = {
  today: null,
  '7d': [4820, 2940, 5130, 980, 620],
  '30d': [19450, 11280, 8930, 4170, 2380],
  '90d': [61870, 32640, 21460, 13920, 8350],
};
/** 바로 앞 같은 길이 기간의 총 방문 수 */
const PREVIOUS_TOTAL: Record<PeriodKey, number> = {
  today: 0,
  '7d': 12870,
  '30d': 44390,
  '90d': 141480,
};

const LOCALE = 'ko-KR';
const SHARE_FORMAT: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};
const percent = (value: number) => formatNumber(value, SHARE_FORMAT);

export function TrafficSourcesModule() {
  const [period, setPeriod] = useState<PeriodKey>('30d');
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [chartHovered, setChartHovered] = useState<number | null>(null);
  const [changed, setChanged] = useState(false);

  const visits = VISITS[period];
  const meta = PERIODS.find((item) => item.key === period)!;
  const total = visits ? visits.reduce((a, b) => a + b, 0) : 0;
  const shares = visits ? visits.map((value) => Math.round((value / total) * 1000) / 10) : [];
  const top = visits ? visits.indexOf(Math.max(...visits)) : -1;
  const growth = visits
    ? Math.round(((total - PREVIOUS_TOTAL[period]) / PREVIOUS_TOTAL[period]) * 1000) / 10
    : 0;
  // 목록 hover·포커스 > 차트 hover > 고정한 채널
  const emphasized = hovered ?? chartHovered ?? selected;
  const focus = emphasized ?? top;

  const chartData = useMemo(
    () =>
      visits
        ? CHANNELS.map((channel, i) => ({
            label: channel.name,
            value: visits[i],
          }))
        : [],
    [visits],
  );
  const chartOptions = useMemo<ChartProps['options']>(
    () => ({
      cutout: '70%',
      elements: {
        arc: {
          // 강조한 채널의 조각이 밖으로 나온다. Chart.js는 offset의 1/4만큼 옮기고, 반지름은 hoverOffset만큼
          // 미리 비워 두므로 둘을 같게 해 도넛 크기가 흔들리지 않게 한다.
          hoverOffset: 24,
          offset: (context: { dataIndex: number }) => (context.dataIndex === emphasized ? 24 : 0),
        },
      },
      onHover: (event, elements) => {
        const index = elements[0]?.index ?? null;
        setChartHovered(index);
        const target = event.native?.target;
        if (target instanceof HTMLElement) target.style.cursor = index === null ? '' : 'pointer';
      },
    }),
    [emphasized],
  );

  const changePeriod = (key: PeriodKey) => {
    setPeriod(key);
    setHovered(null);
    setChartHovered(null);
    setChanged(true);
  };
  const toggle = (index: number) => setSelected((current) => (current === index ? null : index));

  const announcement = !changed
    ? ''
    : visits
      ? `${meta.long} 방문 ${formatNumber(total)}회, 최다 유입 ${CHANNELS[top].name} ${percent(shares[top])}%`
      : '오늘 방문 데이터는 아직 집계 중입니다.';

  return (
    <>
      <Join segmented aria-label="기간">
        {PERIODS.map((item) => (
          <Button
            key={item.key}
            size="sm"
            aria-pressed={period === item.key}
            onClick={() => period !== item.key && changePeriod(item.key)}
          >
            {item.label}
          </Button>
        ))}
      </Join>
      <AutoHeight>
        {visits ? (
          <div className="module-stack traffic-sources-body">
            <div className="traffic-sources-summary">
              <div className="traffic-sources-summary-inner">
                <div className="traffic-sources-donut">
                  <Chart
                    type="doughnut"
                    title={`${meta.long} 채널별 방문 수`}
                    hideTitle
                    height={168}
                    data={chartData}
                    options={chartOptions}
                    showLegend={false}
                    showTooltip={false}
                    onClick={(_, index) => index >= 0 && toggle(index)}
                  />
                  <div className="traffic-sources-center" aria-hidden="true">
                    <span key={CHANNELS[focus].id} className="traffic-sources-center-label">
                      {CHANNELS[focus].name}
                    </span>
                    <strong className="traffic-sources-center-value">
                      <SlidingNumber value={shares[focus]} format={SHARE_FORMAT} locale={LOCALE} />
                      <span className="traffic-sources-unit">%</span>
                    </strong>
                  </div>
                </div>
                <Stat
                  bare
                  direction="vertical"
                  className="traffic-sources-stats"
                  items={[
                    {
                      id: 'visits',
                      title: '방문 수',
                      value: (
                        <>
                          <SlidingNumber value={total} locale={LOCALE} />
                          <span className="traffic-sources-unit">회</span>
                        </>
                      ),
                      delta: { value: growth, label: '이전 기간 대비' },
                      description: '이전 기간 대비',
                    },
                    {
                      id: 'top',
                      title: '최다 유입',
                      value: CHANNELS[top].name,
                      description: `비중 ${percent(shares[top])}%`,
                    },
                  ]}
                />
              </div>
            </div>
            <Highlight
              className="traffic-sources-list"
              activeSelector="[data-active]"
              onMouseLeave={() => setHovered(null)}
            >
              <ul
                aria-label={`${meta.long} 채널별 방문`}
                data-emphasis={emphasized === null ? undefined : ''}
              >
                {CHANNELS.map((channel, i) => (
                  <li key={channel.id}>
                    <button
                      type="button"
                      className="traffic-sources-row"
                      data-highlight-item
                      data-active={emphasized === i ? '' : undefined}
                      aria-pressed={selected === i}
                      onMouseEnter={() => setHovered(i)}
                      onFocus={() => setHovered(i)}
                      onBlur={() => setHovered(null)}
                      onClick={() => toggle(i)}
                    >
                      <span
                        className="traffic-sources-swatch"
                        style={{ '--traffic-sources-color': legendSeriesColor(i) } as CSSProperties}
                      />
                      <span className="traffic-sources-name">
                        {channel.name}
                        {i === top && (
                          <Badge size="xs" variant="outline">
                            최다
                          </Badge>
                        )}
                      </span>
                      <span className="traffic-sources-visits">{formatNumber(visits[i])}회</span>
                      <span className="traffic-sources-share">{percent(shares[i])}%</span>
                      <Progress
                        className="traffic-sources-bar"
                        size="xs"
                        value={visits[i]}
                        max={total}
                        aria-label={`${channel.name} 비중`}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </Highlight>
            <p className="module-small">채널을 누르면 차트에서 강조가 고정됩니다.</p>
          </div>
        ) : (
          <EmptyState
            variant="dashed"
            size="sm"
            icon={<Icon name="clock" />}
            title="오늘 방문 데이터는 아직 집계 중입니다"
            description="매시 정각에 반영됩니다."
            actions={
              <Button size="sm" variant="surface" onClick={() => changePeriod('7d')}>
                최근 7일 보기
              </Button>
            }
          />
        )}
      </AutoHeight>
      <LiveRegion message={announcement} />
    </>
  );
}
