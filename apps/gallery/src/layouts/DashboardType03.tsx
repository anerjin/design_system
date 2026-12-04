/**
 * 대시보드 타입 03 — 분석 · 모바일 앱 리뉴얼(NW-L-DASHBOARD-03). Owner: b5.
 *
 * 프로젝트 보드와 같은 워크스페이스 사이드바(WorkspaceSidebar, 41)를 쓰고, 본문은 차트 중심이다.
 * 도넛·파이·레이더·폴라는 쓰지 않는다. 필터(기간·이전 기간 비교·플랫폼)는 차트 위 한 줄이고,
 * 플랫폼 칸·채널 막대를 누르면 대시보드 전체가 그 값으로 걸러진다(교차 필터, 칩으로 해제).
 * '팀 전달' 구역(스프린트 번다운·사이클 타임·분기 목표)은 스프린트·분기 기준이라 필터와 관계없다.
 *
 * 로딩: 처음 한 번은 골격(skeleton). 필터를 바꾸면 지금 그림을 흐리게 두고 새 값으로 바뀐다
 * (다시 불러올 때 골격으로 깜빡이지 않는다). 숫자는 이어 세고, 차트는 새 값으로 움직인다.
 */
import './dashboard-03.css';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button, Icon, Join, Select, Toggle, toast } from '@neowave/core';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { WORKSPACE } from './workspace-sidebar-data';
import {
  CHANNELS,
  CYCLE,
  GOALS,
  PERIODS,
  PLATFORMS,
  QUARTER_ELAPSED,
  RELEASES,
  SLO_MS,
  SPRINT,
  TODAY,
  UPDATED_AT,
  buildDashboard,
  channelLabel,
  csvRows,
  goalProgress,
  platformLabel,
  type Channel,
  type Period,
  type Platform,
  type PlatformFilter,
} from './dashboard-03-data';
import { ChartCard, DataTable, Legend, pct } from './dashboard-03-parts';
import { Histogram, LineChart } from './dashboard-03-lines';
import { ChannelChart, VersionChart } from './dashboard-03-bars';
import {
  ActivityHeatmap,
  CohortHeatmap,
  FeatureBars,
  Funnel,
  GoalMeters,
  KpiTile,
  NpsBars,
  PlatformSplit,
  RampLegend,
  wholeShares,
} from './dashboard-03-blocks';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { TOAST_PLACEMENT } from '../shared/clipboard';
import { downloadCsv } from '../shared/download';
import { compactNumber, formatNumber, signedNumber } from '../shared/format';
import { clock, dayLabel } from '../shared/time';

interface Filters {
  period: Period;
  platform: PlatformFilter;
  channel: Channel | null;
}
const INITIAL: Filters = { period: '30d', platform: 'all', channel: null };
const sameFilters = (a: Filters, b: Filters) => a.period === b.period && a.platform === b.platform && a.channel === b.channel;
/** 필터를 바꾼 뒤 데이터가 오는 데 걸리는 시간(흉내) */
const FETCH_MS = 420;
const FIRST_LOAD_MS = 700;

const PLATFORM_OPTIONS = [{ value: 'all', label: '모든 플랫폼' }, ...PLATFORMS.map((p) => ({ value: p.value, label: p.label }))];
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const ms = (value: number) => `${formatNumber(Math.round(value))}ms`;
const people = (value: number) => `${formatNumber(Math.round(value))}명`;

export function DashboardType03() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<Filters>(INITIAL);
  const [applied, setApplied] = useState<Filters>(INITIAL);
  const [compare, setCompare] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [status, announce] = useAnnouncer();

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), FIRST_LOAD_MS);
    return () => window.clearTimeout(timer);
  }, []);

  /**
   * 사이드바 폭이 전환되는 동안 본문 폭을 그대로 두었다가, 끝나면 한 번만 새 폭으로 그린다.
   * 매 프레임 차트 13개(캔버스 2개 포함)를 다시 그리면 프레임이 길어지고 캔버스가 폭을 늦게 따라온다.
   */
  useEffect(() => {
    const root = rootRef.current;
    const main = mainRef.current;
    if (!root || !main) return undefined;
    const fromSidebar = (event: TransitionEvent) =>
      event.propertyName === 'width' && event.target instanceof HTMLElement && event.target.classList.contains('workspace-sidebar');
    const hold = (event: TransitionEvent) => {
      if (!fromSidebar(event)) return;
      // 스크롤러(크기 컨테이너)째 폭을 고정해야 안쪽이 매 프레임 다시 배치되지 않는다
      main.style.width = `${main.getBoundingClientRect().width}px`;
      root.dataset.resizing = '';
    };
    const release = (event: TransitionEvent) => {
      if (!fromSidebar(event)) return;
      main.style.width = '';
      delete root.dataset.resizing;
    };
    root.addEventListener('transitionrun', hold);
    root.addEventListener('transitionend', release);
    root.addEventListener('transitioncancel', release);
    return () => {
      root.removeEventListener('transitionrun', hold);
      root.removeEventListener('transitionend', release);
      root.removeEventListener('transitioncancel', release);
    };
  }, []);

  useEffect(() => {
    if (sameFilters(filters, applied)) return undefined;
    const timer = window.setTimeout(() => {
      setApplied(filters);
      const parts = [
        PERIODS.find((p) => p.value === filters.period)!.label,
        filters.platform === 'all' ? '모든 플랫폼' : platformLabel(filters.platform),
        ...(filters.channel ? [`${channelLabel(filters.channel)} 유입`] : []),
      ];
      announce(`${parts.join(', ')} 기준으로 바꿨어요.`);
    }, FETCH_MS);
    return () => window.clearTimeout(timer);
  }, [filters, applied]);

  useEffect(() => {
    if (!refreshing) return undefined;
    const timer = window.setTimeout(() => {
      setRefreshing(false);
      const now = new Date(UPDATED_AT.getTime() + 60_000 * 7);
      setUpdatedAt(now);
      announce(`${clock(now.getTime())}에 새로 불러왔어요.`);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [refreshing]);

  const busy = !sameFilters(filters, applied) || refreshing;
  const data = useMemo(() => buildDashboard(applied.period, applied.platform, applied.channel), [applied]);
  const periodInfo = PERIODS.find((p) => p.value === applied.period)!;
  const revealKey = `${applied.period}`;
  const filterKey = `${applied.period}|${applied.platform}|${applied.channel}`;
  const labels = data.buckets.map((b) => b.label);
  const longLabels = data.buckets.map((b) => b.long);

  const setFilter = (patch: Partial<Filters>) => setFilters((current) => ({ ...current, ...patch }));
  const togglePlatform = (platform: Platform) =>
    setFilter({ platform: filters.platform === platform ? 'all' : platform });
  const toggleChannel = (channel: Channel) => setFilter({ channel: filters.channel === channel ? null : channel });

  /** 칩을 빼면 같은 자리의 칩, 없으면 제목으로 포커스(누른 칩이 사라지므로) */
  const clearChip = (index: number, patch: Partial<Filters>) => {
    setFilter(patch);
    requestAnimationFrame(() => {
      const chips = chipsRef.current?.querySelectorAll<HTMLElement>('.dashboard-03-chip');
      if (chips?.length) chips[Math.min(index, chips.length - 1)].focus();
      else headingRef.current?.focus();
    });
  };

  const exportCsv = () => {
    downloadCsv(
      `analytics-mobile-renewal-${applied.period}-${applied.platform}${applied.channel ? `-${applied.channel}` : ''}.csv`,
      csvRows(data, compare),
    );
    toast.success('CSV 파일을 내보냈어요.', { placement: TOAST_PLACEMENT, autoClose: 2200 });
  };

  /* ---- 요약(한 줄 인사이트) ---------------------------------------------------------------- */
  const active = data.active.current;
  const peakIndex = active.reduce((best, value, i) => (value > active[best] ? i : best), 0);
  const activeKpi = data.kpis[0];
  const activeChange = (activeKpi.value / activeKpi.previous - 1) * 100;
  const markers = RELEASES.map((release) => ({
    index: data.buckets.findIndex((b) => b.days.some((d) => sameDay(d, release.date))),
    label: release.version,
  })).filter((m) => m.index >= 0);

  const platformShares = wholeShares(data.platforms.map((p) => p.users));
  const topPlatform = platformShares.indexOf(Math.max(...platformShares));

  const channelTotals = data.channels.map((c) => c.values.reduce((a, b) => a + b, 0));
  const channelSum = channelTotals.reduce((a, b) => a + b, 0) || 1;
  const channelShares = wholeShares(channelTotals);
  const topChannel = channelTotals.indexOf(Math.max(...channelTotals));

  const funnelRates = data.funnel.map((step, i) => (i ? step.count / (data.funnel[i - 1].count || 1) : 1));
  const worstStep = funnelRates.reduce((w, r, i) => (i > 0 && r < funnelRates[w] ? i : w), 1);

  const riser = [...data.features].sort((a, b) => b.value - b.previous - (a.value - a.previous))[0];

  const week1 = data.cohorts.rows.map((row) => row.values[1]).filter((v): v is number => v !== null);
  const recentWeek1 = week1.slice(-2);
  const olderWeek1 = week1.slice(0, -2);
  const avg = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

  let busiest = { row: 0, hour: 0, value: -1 };
  data.activity.forEach((hours, row) =>
    hours.forEach((value, hour) => {
      if (value > busiest.value) busiest = { row, hour, value };
    }),
  );
  const WEEKDAYS = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];

  const breaches = data.latency.p95.map((v, i) => (v > SLO_MS ? i : -1)).filter((i) => i >= 0);
  const latestVersion = data.versions?.[0].values.at(-1) ?? 0;
  const npsAll = data.nps[0];
  const npsWorst = data.nps.slice(1).reduce((w, row) => (row.detractors > w.detractors ? row : w), data.nps[1]);

  const idealAt = (i: number) => SPRINT.start * (1 - i / (SPRINT.days.length - 1));
  const remaining = SPRINT.remaining[SPRINT.todayIndex]!;
  const behindCards = Math.round(remaining - idealAt(SPRINT.todayIndex));
  const behindGoals = GOALS.filter((goal) => goalProgress(goal) < QUARTER_ELAPSED - 10).length;

  const chips: { key: string; label: string; patch: Partial<Filters> }[] = [
    ...(filters.platform !== 'all'
      ? [{ key: 'platform', label: `${platformLabel(filters.platform)}만 보기`, patch: { platform: 'all' as const } }]
      : []),
    ...(filters.channel ? [{ key: 'channel', label: `${channelLabel(filters.channel)} 유입만 보기`, patch: { channel: null } }] : []),
  ];

  const scopeText = [
    `최근 ${periodInfo.label}`,
    applied.platform === 'all' ? '모든 플랫폼' : platformLabel(applied.platform),
    ...(applied.channel ? [`${channelLabel(applied.channel)} 유입`] : []),
  ].join(' · ');

  return (
    <div ref={rootRef} className="dashboard-03">
      <WorkspaceSidebar {...WORKSPACE} activeKey="analytics">
        <div ref={mainRef} className="dashboard-03-main" role="region" aria-labelledby={`${uid}-title`}>
          <div className="dashboard-03-content">
            <header className="dashboard-03-head">
              <p className="dashboard-03-eyebrow">
                <Icon name="smartphone" size={14} aria-hidden="true" />
                {WORKSPACE.projects.find((p) => p.key === WORKSPACE.activeProjectKey)?.label}
              </p>
              <h2 id={`${uid}-title`} ref={headingRef} tabIndex={-1} className="dashboard-03-title">
                분석
              </h2>
              <p className="dashboard-03-lead">제품 사용과 팀 전달 지표를 한 화면에서 봅니다. 2026년 12월 4일 기준.</p>
            </header>

            <div className="dashboard-03-filters" role="group" aria-label="필터">
              <Join segmented role="group" aria-label="기간" className="dashboard-03-periods">
                {PERIODS.map((period) => (
                  <Button
                    key={period.value}
                    size="sm"
                    aria-pressed={filters.period === period.value}
                    onClick={() => setFilter({ period: period.value })}
                  >
                    {period.label}
                  </Button>
                ))}
              </Join>
              <Toggle size="sm" label="이전 기간과 비교" checked={compare} onChange={(event) => setCompare(event.target.checked)} />
              <Select
                size="sm"
                aria-label="플랫폼"
                className="dashboard-03-platform"
                options={PLATFORM_OPTIONS}
                value={filters.platform}
                onChange={(event) => setFilter({ platform: event.target.value as PlatformFilter })}
              />
              <span className="dashboard-03-filters-end">
                <span className="dashboard-03-updated">
                  <Icon name="clock" size={14} aria-hidden="true" />
                  {updatedAt
                    ? `${clock(updatedAt.getTime())} 갱신`
                    : `${dayLabel(UPDATED_AT.getTime(), TODAY.getTime())} ${clock(UPDATED_AT.getTime())} 갱신`}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  shape="circle"
                  aria-label="새로 불러오기"
                  disabled={refreshing}
                  onClick={() => setRefreshing(true)}
                >
                  <Icon name="refresh-cw" size={15} className="dashboard-03-refresh" data-spin={refreshing || undefined} />
                </Button>
                <Button size="sm" variant="outline" leftIcon={<Icon name="download" size={15} />} onClick={exportCsv}>
                  CSV 내보내기
                </Button>
              </span>
            </div>

            {chips.length > 0 && (
              <div ref={chipsRef} className="dashboard-03-chips" role="group" aria-label="교차 필터">
                {chips.map((chip, index) => (
                  <button
                    key={chip.key}
                    type="button"
                    className="dashboard-03-chip"
                    aria-label={`${chip.label} 필터 해제`}
                    onClick={() => clearChip(index, chip.patch)}
                  >
                    {chip.label}
                    <Icon name="x" size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            <LiveRegion message={status} />

            {/* ---- 제품 사용 ------------------------------------------------------------- */}
            <section className="dashboard-03-section" aria-labelledby={`${uid}-product`}>
              <div className="dashboard-03-section-head">
                <h3 id={`${uid}-product`}>제품 사용</h3>
                <p>{scopeText}</p>
              </div>

              <div className="dashboard-03-kpis" data-busy={busy || undefined}>
                {data.kpis.map((kpi, i) => (
                  <KpiTile key={kpi.key} kpi={kpi} compare={compare} loading={loading} index={i} />
                ))}
              </div>

              <div className="dashboard-03-grid">
                <ChartCard
                  size="lg"
                  index={5}
                  title="활성 사용자 추이"
                  icon="chart-line"
                  loading={loading}
                  busy={busy}
                  plotHeight={260}
                  summary={
                    <>
                      일 평균 {people(activeKpi.value)}
                      {compare && `, 이전 기간보다 ${signedNumber(activeChange, { unit: '%' })}`}. 가장 많았던 때는 {longLabels[peakIndex]},{' '}
                      {people(active[peakIndex])}이에요.
                    </>
                  }
                  legend={
                    <Legend
                      items={[
                        { key: 'current', label: '이번 기간', tone: 'accent', shape: 'line' },
                        ...(compare ? [{ key: 'previous', label: '이전 기간', tone: 'context' as const, shape: 'dash' as const }] : []),
                        ...(markers.length ? [{ key: 'release', label: '릴리스', tone: 'context' as const, shape: 'line' as const }] : []),
                      ]}
                    />
                  }
                  table={() => (
                    <DataTable
                      caption={`활성 사용자 추이 (${periodInfo.unit} 일 평균)`}
                      head={['구간', '이번 기간', ...(compare ? ['이전 기간'] : [])]}
                      rows={data.buckets.map((b, i) => [b.long, active[i], ...(compare ? [data.active.previous[i]] : [])])}
                    />
                  )}
                >
                  <LineChart
                    labels={labels}
                    longLabels={longLabels}
                    revealKey={`${revealKey}|${compare}`}
                    height={240}
                    format={people}
                    axisFormat={(v) => (v >= 10_000 ? compactNumber(v) : formatNumber(v))}
                    markers={markers}
                    zero={false}
                    ariaLabel="활성 사용자 추이 선 차트"
                    series={[
                      ...(compare
                        ? [
                            {
                              key: 'previous',
                              label: '이전 기간',
                              values: data.active.previous,
                              tone: 'context' as const,
                              dashed: true,
                              pointLabels: data.active.previousLabels,
                            },
                          ]
                        : []),
                      { key: 'current', label: '이번 기간', values: active, tone: 'accent' as const, endLabel: true },
                    ]}
                    extraTip={(i) => {
                      const release = markers.find((m) => m.index === i);
                      return release ? <p className="dashboard-03-tip-note">{release.label} 출시</p> : null;
                    }}
                    describe={(i) =>
                      `${longLabels[i]}, 이번 기간 ${people(active[i])}${compare ? `, 이전 기간 ${people(data.active.previous[i])}` : ''}`
                    }
                  />
                </ChartCard>

                <div className="dashboard-03-stack">
                  <ChartCard
                    size="sm"
                    index={6}
                    title="플랫폼 비중"
                    icon="monitor-smartphone"
                    loading={loading}
                    busy={busy}
                    plotHeight={64}
                    summary={`${platformLabel(data.platforms[topPlatform].platform)} 사용자가 ${platformShares[topPlatform]}%로 가장 많아요. 칸을 누르면 그 플랫폼만 봐요.`}
                    table={() => (
                      <DataTable
                        caption="플랫폼 비중 (일 평균 활성 사용자)"
                        head={['플랫폼', '일 평균 사용자', '비중']}
                        rows={data.platforms.map((p, i) => [platformLabel(p.platform), p.users, `${platformShares[i]}%`])}
                      />
                    )}
                  >
                    <PlatformSplit
                      items={data.platforms.map((p) => ({ ...p, label: platformLabel(p.platform) }))}
                      selected={filters.platform}
                      onSelect={togglePlatform}
                    />
                  </ChartCard>

                  <ChartCard
                    size="sm"
                    index={7}
                    title="전환 퍼널"
                    icon="funnel"
                    loading={loading}
                    busy={busy}
                    plotHeight={240}
                    summary={`${data.funnel[worstStep].label} 단계에서 가장 많이 빠져요(이탈 ${pct((1 - funnelRates[worstStep]) * 100)}).`}
                    table={() => (
                      <DataTable
                        caption="전환 퍼널"
                        head={['단계', '횟수', '앞 단계 대비', '처음 대비']}
                        rows={data.funnel.map((step, i) => [
                          step.label,
                          step.count,
                          i ? pct(funnelRates[i] * 100) : '—',
                          pct((step.count / data.funnel[0].count) * 100),
                        ])}
                      />
                    )}
                  >
                    <Funnel steps={data.funnel} />
                  </ChartCard>
                </div>

                <ChartCard
                  size="lg"
                  index={8}
                  title="유입 채널별 신규 사용자"
                  icon="chart-column"
                  loading={loading}
                  busy={busy}
                  plotHeight={240}
                  summary={`${CHANNELS[topChannel].label}이 신규 사용자의 ${channelShares[topChannel]}%로 가장 커요(${periodInfo.unit}, 총 ${formatNumber(channelSum)}명).`}
                  legend={
                    <div className="dashboard-03-legend dashboard-03-legend--buttons" role="group" aria-label="유입 채널. 누르면 그 채널만 봅니다.">
                      {CHANNELS.map((channel, i) => (
                        <button
                          key={channel.value}
                          type="button"
                          className="dashboard-03-legend-item"
                          aria-pressed={filters.channel === channel.value}
                          data-dim={(filters.channel !== null && filters.channel !== channel.value) || undefined}
                          onClick={() => toggleChannel(channel.value)}
                        >
                          <span className="dashboard-03-swatch" data-slot={i + 1} data-shape="rect" aria-hidden="true" />
                          {channel.label}
                          <span className="dashboard-03-muted">{channelShares[i]}%</span>
                        </button>
                      ))}
                    </div>
                  }
                  table={() => (
                    <DataTable
                      caption={`유입 채널별 신규 사용자 (${periodInfo.unit})`}
                      head={['구간', ...CHANNELS.map((c) => c.label), '합계']}
                      rows={data.buckets.map((b, i) => [
                        b.long,
                        ...data.channels.map((c) => c.values[i]),
                        data.channels.reduce((total, c) => total + c.values[i], 0),
                      ])}
                    />
                  )}
                >
                  <ChannelChart
                    labels={labels}
                    longLabels={longLabels}
                    channels={data.channels}
                    selected={applied.channel}
                    onToggle={toggleChannel}
                  />
                </ChartCard>

                <ChartCard
                  size="sm"
                  index={9}
                  title="기능 사용 순위"
                  icon="chart-bar"
                  loading={loading}
                  busy={busy}
                  plotHeight={260}
                  summary={`${riser.label} 사용률이 가장 많이 올랐어요(${signedNumber(riser.value - riser.previous, { unit: '%p' })}).`}
                  table={() => (
                    <DataTable
                      caption="기능 사용 순위 (활성 사용자 중 사용 비율)"
                      head={['기능', '이번 기간', '이전 기간', '변화']}
                      rows={data.features.map((f) => [f.label, pct(f.value), pct(f.previous), signedNumber(f.value - f.previous, { unit: '%p' })])}
                    />
                  )}
                >
                  <FeatureBars features={data.features} />
                </ChartCard>

                <ChartCard
                  size="lg"
                  index={10}
                  title="리텐션 코호트"
                  icon="grid-2x2"
                  loading={loading}
                  busy={busy}
                  plotHeight={300}
                  summary={
                    recentWeek1.length && olderWeek1.length
                      ? `최근 코호트의 1${data.cohorts.unit}차 리텐션 ${pct(avg(recentWeek1))}, 그전 평균은 ${pct(avg(olderWeek1))}예요.`
                      : '코호트별로 남은 사용자 비율이에요.'
                  }
                  legend={<RampLegend low="18% 미만" high="40% 이상" />}
                  table={() => (
                    <DataTable
                      caption={`리텐션 코호트 (%, ${data.cohorts.unit} 단위)`}
                      head={['코호트', '가입', ...Array.from({ length: 8 }, (_, n) => `${n}${data.cohorts.unit}차`)]}
                      rows={data.cohorts.rows.map((row) => [row.long, row.size, ...row.values.map((v) => (v === null ? '—' : pct(v)))])}
                    />
                  )}
                >
                  <CohortHeatmap cohorts={data.cohorts} revealKey={filterKey} />
                </ChartCard>

                <ChartCard
                  size="sm"
                  index={11}
                  title="만족도 (NPS)"
                  icon="smile"
                  loading={loading}
                  busy={busy}
                  plotHeight={240}
                  summary={`전체 NPS ${signedNumber(npsAll.promoters - npsAll.detractors, { digits: 0 })}. ${npsWorst.label} 사용자의 비추천이 ${npsWorst.detractors}%로 가장 많아요.`}
                  legend={
                    <Legend
                      items={[
                        { key: 'd', label: '비추천 0–6점', tone: 'tone-2' },
                        { key: 'p', label: '중립 7–8점', tone: 'tone-4' },
                        { key: 'r', label: '추천 9–10점', tone: 'accent' },
                      ]}
                    />
                  }
                  table={() => (
                    <DataTable
                      caption="만족도 (NPS) — 사용 기간별"
                      head={['구분', '비추천', '중립', '추천', 'NPS', '응답']}
                      rows={data.nps.map((row) => [
                        row.label,
                        `${row.detractors}%`,
                        `${row.passives}%`,
                        `${row.promoters}%`,
                        signedNumber(row.promoters - row.detractors, { digits: 0 }),
                        row.responses,
                      ])}
                    />
                  )}
                >
                  <NpsBars rows={data.nps} />
                </ChartCard>

                <ChartCard
                  size="full"
                  index={12}
                  title="요일 × 시간대 활동"
                  icon="calendar-range"
                  loading={loading}
                  busy={busy}
                  plotHeight={230}
                  summary={`${WEEKDAYS[busiest.row]} ${busiest.hour}시에 가장 활발해요(시간당 ${formatNumber(busiest.value)}세션). 평일은 점심과 밤, 주말은 오후가 길어요.`}
                  table={() => (
                    <DataTable
                      caption="요일 × 시간대 활동 (시간당 평균 세션)"
                      head={['요일', ...Array.from({ length: 24 }, (_, h) => `${h}시`)]}
                      rows={data.activity.map((hours, r) => [WEEKDAYS[r], ...hours])}
                    />
                  )}
                >
                  <ActivityHeatmap activity={data.activity} revealKey={filterKey} />
                </ChartCard>

                <ChartCard
                  size="lg"
                  index={13}
                  title="앱 성능 (응답 시간)"
                  icon="gauge"
                  loading={loading}
                  busy={busy}
                  plotHeight={240}
                  summary={
                    breaches.length
                      ? `p95가 ${breaches.length}개 구간에서 SLO ${formatNumber(SLO_MS)}ms를 넘었어요(${breaches.map((i) => labels[i]).join(', ')}).`
                      : `모든 구간의 p95가 SLO ${formatNumber(SLO_MS)}ms 안이에요.`
                  }
                  legend={
                    <Legend
                      items={[
                        { key: 'p95', label: 'p95', tone: 'accent', shape: 'line' },
                        { key: 'p50', label: 'p50', tone: 'tone-3', shape: 'line' },
                        { key: 'slo', label: `SLO ${formatNumber(SLO_MS)}ms`, tone: 'context', shape: 'dash' },
                        ...(breaches.length ? [{ key: 'over', label: 'SLO 초과', tone: 'warning' as const, icon: 'triangle-alert' as const }] : []),
                      ]}
                    />
                  }
                  table={() => (
                    <DataTable
                      caption="앱 성능 (응답 시간, ms)"
                      head={['구간', 'p50', 'p95', 'SLO']}
                      rows={data.buckets.map((b, i) => [
                        b.long,
                        data.latency.p50[i],
                        data.latency.p95[i],
                        data.latency.p95[i] > SLO_MS ? '초과' : '지킴',
                      ])}
                    />
                  )}
                >
                  <LineChart
                    labels={labels}
                    longLabels={longLabels}
                    revealKey={revealKey}
                    height={220}
                    format={ms}
                    axisFormat={(v) => formatNumber(v)}
                    threshold={{ value: SLO_MS, label: `SLO ${formatNumber(SLO_MS)}ms` }}
                    warnLabel="SLO 초과"
                    ariaLabel="앱 응답 시간 선 차트"
                    series={[
                      { key: 'p50', label: 'p50', values: data.latency.p50, tone: 'tone-3' },
                      { key: 'p95', label: 'p95', values: data.latency.p95, tone: 'accent', warnAbove: SLO_MS },
                    ]}
                    extraTip={(i) =>
                      data.latency.p95[i] > SLO_MS ? (
                        <p className="dashboard-03-tip-note" data-tone="warning">
                          <Icon name="triangle-alert" size={12} aria-hidden="true" />
                          p95가 SLO를 {ms(data.latency.p95[i] - SLO_MS)} 넘었어요
                        </p>
                      ) : null
                    }
                    describe={(i) =>
                      `${longLabels[i]}, p95 ${ms(data.latency.p95[i])}${data.latency.p95[i] > SLO_MS ? ', SLO 초과' : ''}, p50 ${ms(data.latency.p50[i])}`
                    }
                  />
                </ChartCard>

                <ChartCard
                  size="sm"
                  wide2
                  index={14}
                  title="버전 채택"
                  icon="git-branch"
                  loading={loading}
                  busy={busy}
                  plotHeight={220}
                  empty={data.versions ? null : '웹은 접속할 때마다 최신 버전이라 버전 채택을 집계하지 않아요.'}
                  summary={`v2.4가 출시 뒤 ${pct(latestVersion)}까지 올라왔어요(마지막 구간).`}
                  legend={
                    data.versions && (
                      <Legend items={data.versions.map((v, i) => ({ key: v.key, label: v.label, tone: (['accent', 'tone-2', 'tone-4', 'tone-3'] as const)[i] }))} />
                    )
                  }
                  table={() => (
                    <DataTable
                      caption={`버전 채택 (%, ${periodInfo.unit})`}
                      head={['구간', ...(data.versions ?? []).map((v) => v.label)]}
                      rows={data.buckets.map((b, i) => [b.long, ...(data.versions ?? []).map((v) => pct(v.values[i]))])}
                    />
                  )}
                >
                  {data.versions && <VersionChart labels={labels} longLabels={longLabels} versions={data.versions} />}
                </ChartCard>
              </div>
            </section>

            {/* ---- 팀 전달 --------------------------------------------------------------- */}
            <section className="dashboard-03-section" aria-labelledby={`${uid}-delivery`}>
              <div className="dashboard-03-section-head">
                <h3 id={`${uid}-delivery`}>팀 전달</h3>
                <p>{SPRINT.name}(12월 1일 – 12일)와 4분기 기준이에요. 위의 기간·플랫폼 필터는 적용되지 않아요.</p>
              </div>
              <div className="dashboard-03-grid">
                <ChartCard
                  size="sm"
                  index={15}
                  title="스프린트 번다운"
                  icon="target"
                  loading={loading}
                  plotHeight={220}
                  summary={`남은 카드 ${remaining}장. 범위가 2장 늘어 이상선보다 ${behindCards}장 뒤처져 있어요.`}
                  legend={
                    <Legend
                      items={[
                        { key: 'actual', label: '남은 카드', tone: 'accent', shape: 'line' },
                        { key: 'ideal', label: '이상선', tone: 'context', shape: 'dash' },
                        { key: 'scope', label: '범위 변경', tone: 'context', shape: 'line' },
                      ]}
                    />
                  }
                  table={() => (
                    <DataTable
                      caption={`${SPRINT.name} 번다운 (남은 카드)`}
                      head={['날짜', '남은 카드', '이상선', '메모']}
                      rows={SPRINT.days.map((day, i) => [
                        day,
                        SPRINT.remaining[i] ?? '—',
                        formatNumber(idealAt(i), { maximumFractionDigits: 1 }),
                        SPRINT.scope.find((s) => s.index === i)?.label ?? (i === SPRINT.todayIndex ? '오늘' : ''),
                      ])}
                    />
                  )}
                >
                  <LineChart
                    labels={SPRINT.days}
                    longLabels={SPRINT.days.map((day, i) => (i === SPRINT.todayIndex ? `${day} (오늘)` : day))}
                    revealKey="sprint"
                    height={220}
                    format={(v) => `${formatNumber(v, { maximumFractionDigits: 1 })}장`}
                    axisFormat={(v) => formatNumber(v)}
                    markers={SPRINT.scope.map((s) => ({ index: s.index, label: s.label }))}
                    maxY={16}
                    ariaLabel="스프린트 번다운 선 차트"
                    series={[
                      { key: 'ideal', label: '이상선', values: SPRINT.days.map((_, i) => Math.round(idealAt(i) * 10) / 10), tone: 'context', dashed: true },
                      { key: 'actual', label: '남은 카드', values: SPRINT.remaining, tone: 'accent', endLabel: true },
                    ]}
                    describe={(i) =>
                      `${SPRINT.days[i]}, ${SPRINT.remaining[i] === null ? '아직 오지 않은 날' : `남은 카드 ${SPRINT.remaining[i]}장`}, 이상선 ${formatNumber(idealAt(i), { maximumFractionDigits: 1 })}장`
                    }
                  />
                </ChartCard>

                <ChartCard
                  size="sm"
                  index={16}
                  title="사이클 타임 분포"
                  icon="clock"
                  loading={loading}
                  plotHeight={220}
                  summary={`최근 90일 완료 카드 ${CYCLE.total}장. 중앙값 ${CYCLE.median}일, ${CYCLE.within3}장(${Math.round((CYCLE.within3 / CYCLE.total) * 100)}%)이 3일 안에 끝났어요.`}
                  table={() => (
                    <DataTable
                      caption="사이클 타임 분포 (최근 90일 완료 카드)"
                      head={['구간', '카드', '비율']}
                      rows={CYCLE.bins.map((b) => [b.label, b.count, `${Math.round((b.count / CYCLE.total) * 100)}%`])}
                    />
                  )}
                >
                  <Histogram
                    bins={CYCLE.bins}
                    median={CYCLE.median}
                    total={CYCLE.total}
                    unit="장"
                    height={220}
                    revealKey="cycle"
                    ariaLabel="사이클 타임 히스토그램(일)"
                  />
                </ChartCard>

                <ChartCard
                  size="sm"
                  wide2
                  index={17}
                  title="4분기 목표"
                  icon="flag"
                  loading={loading}
                  plotHeight={260}
                  summary={`분기 ${QUARTER_ELAPSED}% 경과. ${GOALS.length}개 중 ${behindGoals}개가 계획보다 늦어요.`}
                  table={() => (
                    <DataTable
                      caption="4분기 목표"
                      head={['목표', '현재', '목표값', '진행', '상태']}
                      rows={GOALS.map((goal) => {
                        const progress = goalProgress(goal);
                        return [
                          goal.label,
                          `${formatNumber(goal.current)}${goal.unit}`,
                          `${formatNumber(goal.target)}${goal.unit}`,
                          `${Math.round(progress)}%`,
                          progress < QUARTER_ELAPSED - 10 ? '뒤처짐' : '순조',
                        ];
                      })}
                    />
                  )}
                >
                  <GoalMeters />
                </ChartCard>
              </div>
            </section>
          </div>
        </div>
      </WorkspaceSidebar>
    </div>
  );
}
