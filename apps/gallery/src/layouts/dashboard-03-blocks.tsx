/**
 * 대시보드 03의 HTML/CSS 차트: KPI 타일, 플랫폼 분할 막대, 퍼널, 기능 순위, NPS 발산 막대,
 * 코호트·활동 히트맵(CSS grid), 분기 목표 미터 목록.
 *
 * 마크 설명은 코어 Tooltip(요소에 붙는 CSS 툴팁)이다. 포인터는 hover로, 키보드는 차트 하나에 포커스를 두고
 * 화살표로 옮기면 그 마크의 Tooltip이 열린다(open). 목표 막대는 코어 Progress.
 * 막대 길이는 CSS 변수(--p, 0~1)로 주고 폭이 전환된다. 처음에는 @starting-style로 0에서 자란다.
 * 히트맵은 행 단위로 나타난다. reduced motion이면 길이 전환·행 지연이 없다.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CountingNumber, Icon, Progress, Skeleton, Tooltip, type TooltipPlacement } from '@neowave/core';
import { stagger } from './dashboardShared';
import { compactNumber, formatNumber, signedNumber } from '../shared/format';
import {
  GOALS,
  QUARTER_ELAPSED,
  goalProgress,
  type DashboardData,
  type FunnelStep,
  type Kpi,
  type NpsRow,
  type Platform,
  type PlatformFilter,
} from './dashboard-03-data';
import {
  CursorStatus,
  RAMP,
  Sparkline,
  pct,
  useElementSize,
  usePlotCursor,
  useRampInk,
} from './dashboard-03-parts';

const vars = (values: Record<string, string | number>) => values as CSSProperties;
/** 큰 수는 '247만'처럼 줄인다(10만 이상) */
export const count = (value: number) =>
  value >= 100_000 ? compactNumber(value) : formatNumber(value);

/** 여러 줄 Tooltip 내용: 제목 + 값이 앞에 오는 줄들 */
function TipBody({ title, lines }: { title: string; lines: string[] }) {
  return (
    <>
      <strong className="dashboard-03-tt-title">{title}</strong>
      {lines.map((line) => (
        <span key={line} className="dashboard-03-tt-line">
          {line}
        </span>
      ))}
    </>
  );
}

/* ---- KPI -------------------------------------------------------------------------------- */

export function KpiTile({ kpi, compare, loading, index }: { kpi: Kpi; compare: boolean; loading: boolean; index: number }) {
  const delta = kpi.deltaKind === 'pct' ? (kpi.value / kpi.previous - 1) * 100 : kpi.value - kpi.previous;
  const digits = kpi.deltaKind === 'pp' ? 2 : 1;
  const unit = kpi.deltaKind === 'pct' ? '%' : kpi.deltaKind === 'pp' ? '%p' : (kpi.suffix ?? '');
  const flat = Math.abs(delta) < (kpi.deltaKind === 'pp' ? 0.005 : 0.05);
  const trend = flat ? 'flat' : delta > 0 ? 'up' : 'down';
  return (
    <div className="dashboard-03-kpi" style={stagger(index)} aria-busy={loading || undefined}>
      <p className="dashboard-03-kpi-label">{kpi.label}</p>
      {loading ? (
        <>
          <Skeleton className="dashboard-03-skel-value" />
          <Skeleton className="dashboard-03-skel-spark" />
        </>
      ) : (
        <>
          <p className="dashboard-03-kpi-value">
            <CountingNumber value={kpi.value} format={kpi.format} locale="ko-KR" />
            {kpi.suffix && <span className="dashboard-03-kpi-suffix">{kpi.suffix}</span>}
          </p>
          {compare && (
            <p className="dashboard-03-kpi-delta" data-trend={trend}>
              <Icon name={flat ? 'minus' : delta > 0 ? 'trending-up' : 'trending-down'} size={14} aria-hidden="true" />
              <span>{signedNumber(delta, { digits, unit })}</span>
              <span className="dashboard-03-muted">이전 기간 대비</span>
            </p>
          )}
          <Sparkline values={kpi.spark} />
        </>
      )}
    </div>
  );
}

/* ---- 플랫폼 분할 막대 ----------------------------------------------------------------------- */

/** 반올림해도 합이 100이 되게(최대 나머지 방식) */
export function wholeShares(values: number[]) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const raw = values.map((v) => (v / total) * 100);
  const floor = raw.map(Math.floor);
  let left = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - floor[i], i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    floor[i] += 1;
    left -= 1;
  }
  return floor;
}

/**
 * 하나의 전체를 나눈 높은 분할 막대(28px). 칸 안에 비율, 아래에 이름 범례.
 * 칸은 버튼이고 누르면 대시보드 전체가 그 플랫폼으로 걸러진다(다시 누르면 해제).
 */
export function PlatformSplit({
  items,
  selected,
  onSelect,
}: {
  items: { platform: Platform; label: string; users: number }[];
  selected: PlatformFilter;
  onSelect: (platform: Platform) => void;
}) {
  const [ref, { width }] = useElementSize<HTMLDivElement>();
  const shares = wholeShares(items.map((item) => item.users));
  return (
    <div ref={ref} className="dashboard-03-split-wrap">
      <div className="dashboard-03-split" role="group" aria-label="플랫폼 비중. 칸을 누르면 그 플랫폼만 봅니다.">
        {items.map((item, i) => (
          <Tooltip
            key={item.platform}
            className="dashboard-03-split-tip"
            style={vars({ '--share': shares[i] })}
            // 마지막 칸은 카드 오른쪽 끝이라 왼쪽으로 연다(가운데 정렬이면 스크롤러 밖으로 넘친다)
            placement={i === items.length - 1 ? 'left' : 'bottom'}
            content={`${item.label} ${shares[i]}% · 일 평균 ${formatNumber(item.users)}명`}
          >
            <button
              type="button"
              className="dashboard-03-split-part"
              data-slot={i + 1}
              data-dim={(selected !== 'all' && selected !== item.platform) || undefined}
              aria-pressed={selected === item.platform}
              aria-label={`${item.label} ${shares[i]}%, 일 평균 ${formatNumber(item.users)}명`}
              onClick={() => onSelect(item.platform)}
            >
              {(shares[i] / 100) * width >= 40 && <span aria-hidden="true">{shares[i]}%</span>}
            </button>
          </Tooltip>
        ))}
      </div>
      <ul className="dashboard-03-legend" aria-hidden="true">
        {items.map((item, i) => (
          <li key={item.platform} className="dashboard-03-legend-item">
            <span className="dashboard-03-swatch" data-slot={i + 1} data-shape="rect" />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---- 가로 막대 목록(퍼널·기능 순위) ---------------------------------------------------------- */

/** 단계마다 앞 단계 대비 전환율과 이탈. 가장 많이 빠지는 단계의 설명은 굵게 */
export function Funnel({ steps }: { steps: FunnelStep[] }) {
  const cursor = usePlotCursor(steps.length, 'y');
  const first = steps[0].count || 1;
  const rate = steps.map((step, i) => (i ? step.count / (steps[i - 1].count || 1) : 1));
  const worst = rate.reduce((w, r, i) => (i > 0 && r < rate[w] ? i : w), 1);
  const lines = (i: number) =>
    i === 0
      ? [`${formatNumber(steps[0].count)}회 이번 기간`]
      : [
          `${formatNumber(steps[i].count)}회 이번 기간`,
          `${pct(rate[i] * 100)} 앞 단계에서 전환`,
          `${pct((steps[i].count / first) * 100)} ${steps[0].label} 대비`,
        ];
  return (
    <div className="dashboard-03-rows" role="group" aria-label="전환 퍼널. 화살표 키로 단계를 옮길 수 있어요." {...cursor.plotProps}>
      <ol className="dashboard-03-bars-list">
        {steps.map((step, i) => (
          <li
            key={step.key}
            className="dashboard-03-row"
            data-active={cursor.index === i || undefined}
            onPointerEnter={() => cursor.hover(i)}
          >
            <span className="dashboard-03-row-label">{step.label}</span>
            <Tooltip
              className="dashboard-03-row-tip"
              content={<TipBody title={step.label} lines={lines(i)} />}
              open={cursor.byKey && cursor.index === i}
              placement={i === 0 ? 'bottom' : 'top'}
            >
              <span className="dashboard-03-row-track">
                <span className="dashboard-03-row-bar" style={vars({ '--p': step.count / first })} />
                <span className="dashboard-03-row-value">{count(step.count)}</span>
              </span>
            </Tooltip>
            {i > 0 && (
              <span className="dashboard-03-row-note" data-worst={i === worst || undefined}>
                {i === worst && <Icon name="trending-down" size={12} aria-hidden="true" />}
                {pct(rate[i] * 100)} 전환 · 이탈 {pct((1 - rate[i]) * 100)}
              </span>
            )}
          </li>
        ))}
      </ol>
      <CursorStatus
        text={cursor.byKey && cursor.index !== null ? `${steps[cursor.index].label}, ${lines(cursor.index).join(', ')}` : ''}
      />
    </div>
  );
}

/** 활성 사용자 중 그 기능을 쓴 비율. 0~100% 눈금이라 길이가 비율 그대로다 */
export function FeatureBars({ features }: { features: DashboardData['features'] }) {
  const cursor = usePlotCursor(features.length, 'y');
  const lines = (i: number) => [
    `${pct(features[i].value)} 활성 사용자 중 사용`,
    `${signedNumber(features[i].value - features[i].previous, { unit: '%p' })} 이전 기간 대비`,
  ];
  return (
    <div className="dashboard-03-rows" role="group" aria-label="기능 사용 순위. 화살표 키로 기능을 옮길 수 있어요." {...cursor.plotProps}>
      <ol className="dashboard-03-bars-list" data-dense="">
        {features.map((feature, i) => (
          <li
            key={feature.key}
            className="dashboard-03-row"
            data-active={cursor.index === i || undefined}
            onPointerEnter={() => cursor.hover(i)}
          >
            <span className="dashboard-03-row-label">{feature.label}</span>
            <Tooltip
              className="dashboard-03-row-tip"
              content={<TipBody title={`${i + 1}위 ${feature.label}`} lines={lines(i)} />}
              open={cursor.byKey && cursor.index === i}
              placement={i === 0 ? 'bottom' : 'top'}
            >
              <span className="dashboard-03-row-track">
                <span className="dashboard-03-row-bar" style={vars({ '--p': feature.value / 100 })} />
                <span className="dashboard-03-row-value">{pct(feature.value)}</span>
              </span>
            </Tooltip>
          </li>
        ))}
      </ol>
      <CursorStatus
        text={cursor.byKey && cursor.index !== null ? `${cursor.index + 1}위 ${features[cursor.index].label}, ${lines(cursor.index).join(', ')}` : ''}
      />
    </div>
  );
}

/* ---- NPS 발산 막대 ------------------------------------------------------------------------ */

/**
 * 비추천 · 중립 · 추천을 중립의 가운데에 맞춰 놓는다(왼쪽이 비추천, 오른쪽이 추천).
 * 회색조라 양 끝은 밝기(진한 accent / 중간 tone-2)와 방향이 함께 말한다. 중립은 옅은 tone-4.
 */
export function NpsBars({ rows }: { rows: NpsRow[] }) {
  const [ref, { width }] = useElementSize<HTMLDivElement>();
  const cursor = usePlotCursor(rows.length, 'y');
  const extent = Math.max(...rows.flatMap((r) => [r.detractors + r.passives / 2, r.promoters + r.passives / 2]), 1);
  const s = (value: number) => (value / extent) * 50;
  const trackWidth = Math.max(0, width - 12);
  const fits = (value: number) => (s(value) / 100) * trackWidth >= 30;
  const score = (row: NpsRow) => row.promoters - row.detractors;
  const lines = (row: NpsRow) => [
    `${row.promoters}% 추천 (9–10점)`,
    `${row.passives}% 중립 (7–8점)`,
    `${row.detractors}% 비추천 (0–6점)`,
    `${formatNumber(row.responses)}건 응답`,
  ];
  return (
    <div ref={ref} className="dashboard-03-rows" role="group" aria-label="만족도(NPS). 화살표 키로 행을 옮길 수 있어요." {...cursor.plotProps}>
      <ol className="dashboard-03-nps">
        {rows.map((row, i) => (
          <li
            key={row.key}
            className="dashboard-03-nps-row"
            data-total={row.key === 'all' || undefined}
            data-active={cursor.index === i || undefined}
            onPointerEnter={() => cursor.hover(i)}
          >
            <span className="dashboard-03-row-label">
              {row.label}
              <small>응답 {formatNumber(row.responses)}건</small>
            </span>
            <Tooltip
              className="dashboard-03-nps-tip"
              content={<TipBody title={`${row.label} · NPS ${signedNumber(score(row), { digits: 0 })}`} lines={lines(row)} />}
              open={cursor.byKey && cursor.index === i}
              placement={i === 0 ? 'bottom' : 'top'}
            >
              <span className="dashboard-03-nps-track">
                <span
                  className="dashboard-03-nps-part"
                  data-part="detractors"
                  style={vars({ '--from': 50 - s(row.detractors + row.passives / 2), '--size': s(row.detractors) })}
                >
                  {fits(row.detractors) && `${row.detractors}%`}
                </span>
                <span
                  className="dashboard-03-nps-part"
                  data-part="passives"
                  style={vars({ '--from': 50 - s(row.passives / 2), '--size': s(row.passives) })}
                >
                  {fits(row.passives) && `${row.passives}%`}
                </span>
                <span
                  className="dashboard-03-nps-part"
                  data-part="promoters"
                  style={vars({ '--from': 50 + s(row.passives / 2), '--size': s(row.promoters) })}
                >
                  {fits(row.promoters) && `${row.promoters}%`}
                </span>
              </span>
            </Tooltip>
            <span className="dashboard-03-nps-score">
              <span className="dashboard-03-muted">NPS </span>
              {signedNumber(score(row), { digits: 0 })}
            </span>
          </li>
        ))}
      </ol>
      <CursorStatus
        text={
          cursor.byKey && cursor.index !== null
            ? `${rows[cursor.index].label}, NPS ${signedNumber(score(rows[cursor.index]), { digits: 0 })}, ${lines(rows[cursor.index]).join(', ')}`
            : ''
        }
      />
    </div>
  );
}

/* ---- 히트맵 ------------------------------------------------------------------------------- */

/**
 * 히트맵 칸의 Tooltip 방향: 스크롤 상자 밖으로 잘리지 않게 위쪽 두 줄은 아래로,
 * 양 끝 세 칸은 안쪽(오른쪽/왼쪽)으로 연다.
 */
function cellPlacement(row: number, col: number, cols: number): TooltipPlacement {
  if (col < 3) return 'right';
  if (col >= cols - 3) return 'left';
  return row < 2 ? 'bottom' : 'top';
}

function HeatScroller({
  label,
  count: cells,
  cols,
  children,
  describe,
}: {
  label: string;
  count: number;
  cols: number;
  children: (cursor: ReturnType<typeof usePlotCursor>, inks: string[]) => ReactNode;
  describe: (index: number) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inks = useRampInk(ref);
  const cursor = usePlotCursor(cells, 'grid', cols);
  useEffect(() => {
    if (!cursor.byKey || cursor.index === null) return;
    ref.current?.querySelector<HTMLElement>(`[data-index="${cursor.index}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [cursor.index, cursor.byKey]);
  return (
    <div
      ref={ref}
      className="dashboard-03-heat-scroll"
      role="group"
      aria-label={`${label}. 화살표 키로 칸을 옮겨 값을 볼 수 있어요. 좁은 화면에서는 가로로 스크롤해요.`}
      {...cursor.plotProps}
    >
      {children(cursor, inks)}
      <CursorStatus text={cursor.byKey && cursor.index !== null ? describe(cursor.index) : ''} />
    </div>
  );
}

/** 칸 단계 → 램프 범례 */
export function RampLegend({ low, high }: { low: string; high: string }) {
  return (
    <div className="dashboard-03-ramp" aria-hidden="true">
      <span>{low}</span>
      {RAMP.map((_, i) => (
        <span key={i} className="dashboard-03-ramp-step" data-step={i} />
      ))}
      <span>{high}</span>
    </div>
  );
}

const cohortStep = (value: number) => (value < 18 ? 0 : value < 22 ? 1 : value < 26 ? 2 : value < 30 ? 3 : value < 35 ? 4 : value < 40 ? 5 : 6);

export function CohortHeatmap({ cohorts, revealKey }: { cohorts: DashboardData['cohorts']; revealKey: string }) {
  const cols = 8;
  const { rows, unit } = cohorts;
  const text = (r: number, n: number) => {
    const row = rows[r];
    const value = row.values[n];
    const title = `${row.long} · ${n}${unit}차`;
    return value === null
      ? `${title}: 아직 지나지 않았어요`
      : `${title}: ${pct(value)} (${formatNumber(Math.round((row.size * value) / 100))}명 / ${formatNumber(row.size)}명)`;
  };
  return (
    <HeatScroller
      label="리텐션 코호트 히트맵"
      count={rows.length * cols}
      cols={cols}
      describe={(index) => text(Math.floor(index / cols), index % cols)}
    >
      {(cursor, inks) => (
        <div className="dashboard-03-heat dashboard-03-heat--cohort" style={vars({ '--cols': cols })}>
          <div className="dashboard-03-heat-row dashboard-03-heat-head">
            <span>가입 {unit === '주' ? '주' : '월'}</span>
            <span>사용자</span>
            {Array.from({ length: cols }, (_, n) => (
              <span key={n}>
                {n}
                {unit}차
              </span>
            ))}
          </div>
          {rows.map((row, r) => (
            <div key={`${revealKey}|${row.label}`} className="dashboard-03-heat-row" style={vars({ '--r': r })}>
              <span className="dashboard-03-heat-label">{row.label}</span>
              <span className="dashboard-03-heat-size">{formatNumber(row.size)}</span>
              {row.values.map((value, n) => {
                const index = r * cols + n;
                const step = value === null ? undefined : n === 0 ? 'base' : cohortStep(value);
                return (
                  <Tooltip
                    key={n}
                    className="dashboard-03-cell-tip"
                    content={text(r, n)}
                    placement={cellPlacement(r, n, cols)}
                    open={cursor.byKey && cursor.index === index}
                  >
                    <span
                      className="dashboard-03-cell"
                      data-index={index}
                      data-step={step}
                      data-ink={typeof step === 'number' ? inks[step] : undefined}
                      data-active={cursor.index === index || undefined}
                      onPointerEnter={() => cursor.hover(index)}
                    >
                      {value === null ? '' : `${Math.round(value)}%`}
                    </span>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </HeatScroller>
  );
}

const WEEK = ['월', '화', '수', '목', '금', '토', '일'];
const WEEK_LONG = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];

export function ActivityHeatmap({ activity, revealKey }: { activity: number[][]; revealKey: string }) {
  const cols = 24;
  const flat = activity.flat();
  const min = Math.min(...flat);
  const max = Math.max(...flat);
  const step = (value: number) => Math.min(6, Math.floor(((value - min) / (max - min || 1)) * 7));
  const text = (r: number, h: number) => `${WEEK_LONG[r]} ${h}시: 시간당 ${formatNumber(activity[r][h])}세션`;
  return (
    <>
      <HeatScroller
        label="요일과 시간대별 활동 히트맵"
        count={7 * cols}
        cols={cols}
        describe={(index) => text(Math.floor(index / cols), index % cols)}
      >
        {(cursor, inks) => (
          <div className="dashboard-03-heat dashboard-03-heat--week" style={vars({ '--cols': cols })}>
            <div className="dashboard-03-heat-row dashboard-03-heat-head">
              <span />
              {Array.from({ length: cols }, (_, h) => (
                <span key={h}>{h % 3 === 0 ? `${h}시` : ''}</span>
              ))}
            </div>
            {activity.map((hours, r) => (
              <div key={`${revealKey}|${r}`} className="dashboard-03-heat-row" style={vars({ '--r': r })}>
                <span className="dashboard-03-heat-label">{WEEK[r]}</span>
                {hours.map((value, h) => {
                  const index = r * cols + h;
                  const level = step(value);
                  return (
                    <Tooltip
                      key={h}
                      className="dashboard-03-cell-tip"
                      content={text(r, h)}
                      placement={cellPlacement(r, h, cols)}
                      open={cursor.byKey && cursor.index === index}
                    >
                      <span
                        className="dashboard-03-cell"
                        data-index={index}
                        data-step={level}
                        data-ink={inks[level]}
                        data-active={cursor.index === index || undefined}
                        onPointerEnter={() => cursor.hover(index)}
                      />
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </HeatScroller>
      <RampLegend low={`${formatNumber(min)}세션`} high={`${formatNumber(max)}세션`} />
    </>
  );
}

/* ---- 분기 목표 ---------------------------------------------------------------------------- */

/**
 * 이름 · 막대(코어 Progress) · 수치. 세로 눈금은 분기 경과.
 * 눈금보다 10%p 넘게 뒤처진 목표는 warning 색 + 아이콘 + '뒤처짐'.
 */
export function GoalMeters() {
  return (
    <>
      <ul className="dashboard-03-goals">
        {GOALS.map((goal) => {
          const progress = goalProgress(goal);
          const behind = progress < QUARTER_ELAPSED - 10;
          const value = (v: number) => formatNumber(v, { minimumFractionDigits: goal.digits ?? 0, maximumFractionDigits: goal.digits ?? 0 });
          return (
            <li key={goal.key} className="dashboard-03-goal" data-behind={behind || undefined}>
              <span className="dashboard-03-goal-name">
                {goal.label}
                {behind && (
                  <span className="dashboard-03-goal-status">
                    <Icon name="triangle-alert" size={13} aria-hidden="true" />
                    뒤처짐
                  </span>
                )}
              </span>
              <span className="dashboard-03-goal-figure">
                {value(goal.current)}
                {goal.unit}
                <span className="dashboard-03-muted">
                  {' '}
                  / {value(goal.target)}
                  {goal.unit}
                </span>
              </span>
              <span className="dashboard-03-meter" style={vars({ '--pace': QUARTER_ELAPSED / 100 })}>
                <Progress
                  value={Math.round(progress)}
                  max={100}
                  size="sm"
                  color={behind ? 'warning' : 'accent'}
                  aria-label={goal.label}
                  aria-valuetext={`목표의 ${Math.round(progress)}% 진행, 분기 ${QUARTER_ELAPSED}% 경과${behind ? ', 뒤처짐' : ''}`}
                />
                <span className="dashboard-03-meter-pace" aria-hidden="true" />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="dashboard-03-pace-legend">
        <span className="dashboard-03-pace-key" aria-hidden="true" />
        분기 경과 {QUARTER_ELAPSED}% — 막대가 이 눈금보다 짧으면 계획보다 늦어요
      </p>
    </>
  );
}
