/**
 * 대시보드 03의 SVG 차트: 선(추이·성능·번다운)과 히스토그램.
 *
 * 축은 하나, 그리드는 옅은 실선, 선은 2px. 크로스헤어는 가장 가까운 x에 붙고 툴팁 하나에 모든 계열을 보여 준다.
 * 키보드: 차트에 포커스를 두고 ←/→(Home/End)로 옮긴다. 전체 값은 카드의 '표로 보기'.
 * 모션: 처음과 구간 수가 바뀔 때 왼쪽에서부터 그려지고(clip 사각형), 같은 구간 수면 선이 새 값으로 바뀐다(CSS d).
 * 폭이 바뀌는 렌더(사이드바 접기 등)에는 d 전환을 끈다. reduced motion이면 둘 다 없다.
 */
import { useEffect, useId, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Icon } from '@neowave/core';
import {
  CursorStatus,
  Tip,
  TipRow,
  TipTitle,
  niceTicks,
  useElementSize,
  usePlotCursor,
  type Tone,
} from './dashboard-03-parts';

export interface LineSeries {
  key: string;
  label: string;
  values: (number | null)[];
  tone: Tone;
  dashed?: boolean;
  /** 선 아래 옅은 면(단일 강조 계열에만) */
  area?: boolean;
  /** 이 값을 넘은 부분은 warning 색으로 그리고 점과 라벨을 붙인다 */
  warnAbove?: number;
  /** 툴팁에서 계열 이름 뒤에 붙는 구간 이름(이전 기간의 날짜 등) */
  pointLabels?: string[];
  /** 마지막 값을 선 끝에 적는다 */
  endLabel?: boolean;
}

export interface LineChartProps {
  labels: string[];
  longLabels: string[];
  series: LineSeries[];
  format: (value: number) => string;
  axisFormat?: (value: number) => string;
  /** 세로 사건선(릴리스·범위 변경) */
  markers?: { index: number; label: string }[];
  /** 가로 기준선(SLO) */
  threshold?: { value: number; label: string };
  /** warnAbove를 넘은 곳에 붙이는 라벨 */
  warnLabel?: string;
  ariaLabel: string;
  minY?: number;
  maxY?: number;
  /** false면 축을 0이 아니라 값 근처에서 시작한다(면을 칠하지 않는 추이선) */
  zero?: boolean;
  /** 최소 높이(px). 카드가 더 크면 늘어난다 */
  height?: number;
  /** 바뀌면 처음부터 다시 그린다 */
  revealKey: string;
  extraTip?: (index: number) => ReactNode;
  /** 키보드로 옮길 때 읽을 문장 */
  describe: (index: number) => string;
}

/** 눈금 글자 폭 어림(12px): 한글 12, 그 밖 7 */
const textWidth = (text: string) => [...text].reduce((w, ch) => w + (/[ㄱ-힝]/.test(ch) ? 12 : 7), 0);
const f = (v: number) => v.toFixed(1);

function pathOf(points: ([number, number] | null)[]) {
  let d = '';
  let pen = false;
  for (const point of points) {
    if (!point) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${f(point[0])} ${f(point[1])}`;
    pen = true;
  }
  return d;
}

function areaOf(points: ([number, number] | null)[], base: number) {
  const run = points.filter((p): p is [number, number] => p !== null);
  if (run.length < 2) return '';
  return `M${f(run[0][0])} ${f(base)}${run.map(([x, y]) => `L${f(x)} ${f(y)}`).join('')}L${f(run[run.length - 1][0])} ${f(base)}Z`;
}

/** 같은 구조의 path 문자열이면 CSS d로 바뀌며 이어진다(속성 d는 d를 지원하지 않는 브라우저용) */
const morph = (d: string) => ({ d: `path("${d}")` }) as CSSProperties;

function useResized(width: number) {
  const last = useRef(width);
  const resized = last.current !== width;
  useEffect(() => {
    last.current = width;
  });
  return resized;
}

const lastIndex = (values: (number | null)[]) => {
  for (let i = values.length - 1; i >= 0; i -= 1) if (values[i] !== null) return i;
  return -1;
};

export function LineChart({
  labels,
  longLabels,
  series,
  format,
  axisFormat = format,
  markers = [],
  threshold,
  warnLabel,
  ariaLabel,
  minY = 0,
  maxY,
  zero = true,
  height = 220,
  revealKey,
  extraTip,
  describe,
}: LineChartProps) {
  const uid = useId().replace(/:/g, '');
  const [ref, size] = useElementSize<HTMLDivElement>();
  const n = labels.length;
  const cursor = usePlotCursor(n, 'x');
  const width = size.width;
  const h = Math.max(height, size.height);
  const resized = useResized(width);

  const values = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const top = Math.max(maxY ?? 0, ...values, threshold ? threshold.value * 1.1 : 0);
  const low = zero ? minY : Math.min(...values) - (top - Math.min(...values)) * 0.15;
  const ticks = niceTicks(Math.max(0, low), top, 4);
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const ends = series.filter((s) => s.endLabel && lastIndex(s.values) >= 0);
  const edgeEnds = ends.filter((s) => lastIndex(s.values) === n - 1);
  const padLeft = Math.max(...ticks.map((t) => textWidth(axisFormat(t)))) + 10;
  const padRight = edgeEnds.length
    ? Math.max(...edgeEnds.map((s) => textWidth(format(s.values[n - 1]!)))) + 18
    : 14;
  const padTop = markers.length ? 24 : 12;
  const padBottom = 26;
  const iw = Math.max(10, width - padLeft - padRight);
  const ih = Math.max(10, h - padTop - padBottom);
  const x = (i: number) => padLeft + (n <= 1 ? iw / 2 : (i * iw) / (n - 1));
  const y = (v: number) => padTop + ih - ((v - y0) / (y1 - y0 || 1)) * ih;
  const base = padTop + ih;
  const labelStep = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 54))));
  const pointsOf = (s: LineSeries) => s.values.map((v, i) => (v === null ? null : ([x(i), y(v)] as [number, number])));

  const warn = series.find((s) => s.warnAbove !== undefined);
  const warnY = warn ? y(warn.warnAbove!) : 0;
  const hot = warn ? warn.values.map((v, i) => (v !== null && v > warn.warnAbove! ? i : -1)).filter((i) => i >= 0) : [];
  const peak = hot.length ? hot.reduce((a, b) => (warn!.values[b]! > warn!.values[a]! ? b : a)) : -1;

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const i = n <= 1 ? 0 : Math.round(((px - padLeft) / iw) * (n - 1));
    cursor.hover(Math.max(0, Math.min(n - 1, i)));
  };
  const active = cursor.index;

  return (
    <div
      ref={ref}
      className="dashboard-03-plot"
      role="group"
      aria-label={`${ariaLabel}. 화살표 키로 구간을 옮겨 값을 볼 수 있어요.`}
      style={{ minHeight: height }}
      {...cursor.plotProps}
    >
      {width > 0 && (
        <svg
          className="dashboard-03-svg"
          width={width}
          height={h}
          data-instant={resized || undefined}
          onPointerMove={onPointerMove}
          aria-hidden="true"
        >
          <defs>
            <clipPath id={`${uid}-reveal`}>
              <rect key={revealKey} className="dashboard-03-reveal" x={0} y={0} width={width} height={h} />
            </clipPath>
            {warn && (
              <>
                <clipPath id={`${uid}-ok`}>
                  <rect x={0} y={warnY} width={width} height={Math.max(0, h - warnY)} />
                </clipPath>
                <clipPath id={`${uid}-hot`}>
                  <rect x={0} y={0} width={width} height={Math.max(0, warnY)} />
                </clipPath>
              </>
            )}
          </defs>

          <g className="dashboard-03-gridlines">
            {ticks.map((t) => (
              <line key={t} x1={padLeft} x2={padLeft + iw} y1={y(t)} y2={y(t)} />
            ))}
          </g>
          <g className="dashboard-03-axis">
            {ticks.map((t) => (
              <text key={t} x={padLeft - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {axisFormat(t)}
              </text>
            ))}
            {labels.map((label, i) =>
              i % labelStep === 0 ? (
                <text
                  key={i}
                  x={x(i)}
                  y={base + 18}
                  textAnchor={n > 1 && i === n - 1 ? 'end' : i === 0 && n > 1 ? 'start' : 'middle'}
                >
                  {label}
                </text>
              ) : null,
            )}
          </g>

          {markers.map((marker) => {
            if (marker.index < 0 || marker.index >= n) return null;
            const mx = x(marker.index);
            const anchor = mx - padLeft < 24 ? 'start' : padLeft + iw - mx < 24 ? 'end' : 'middle';
            return (
              <g key={marker.label} className="dashboard-03-marker">
                <line x1={mx} x2={mx} y1={padTop - 6} y2={base} />
                <text x={mx} y={padTop - 10} textAnchor={anchor}>
                  {marker.label}
                </text>
              </g>
            );
          })}

          {threshold && (
            <g className="dashboard-03-threshold">
              <line x1={padLeft} x2={padLeft + iw} y1={y(threshold.value)} y2={y(threshold.value)} />
              <text x={padLeft + 4} y={y(threshold.value) - 6} textAnchor="start">
                {threshold.label}
              </text>
            </g>
          )}

          <g clipPath={`url(#${uid}-reveal)`}>
            {series.map((s) => {
              const points = pointsOf(s);
              const d = pathOf(points);
              const area = s.area ? areaOf(points, base) : '';
              return (
                <g key={s.key} className="dashboard-03-line" data-tone={s.tone} data-dashed={s.dashed || undefined}>
                  {area && <path className="dashboard-03-area" d={area} style={morph(area)} />}
                  <path
                    className="dashboard-03-stroke"
                    d={d}
                    style={morph(d)}
                    clipPath={s === warn ? `url(#${uid}-ok)` : undefined}
                  />
                  {s === warn && (
                    <path className="dashboard-03-stroke dashboard-03-stroke--hot" d={d} style={morph(d)} clipPath={`url(#${uid}-hot)`} />
                  )}
                </g>
              );
            })}
            {hot.map((i) => (
              <circle key={i} className="dashboard-03-dot" data-tone="warning" cx={x(i)} cy={y(warn!.values[i]!)} r={4} />
            ))}
            {ends.map((s) => {
              const i = lastIndex(s.values);
              const v = s.values[i]!;
              return (
                <g key={s.key}>
                  <circle className="dashboard-03-dot" data-tone={s.tone} cx={x(i)} cy={y(v)} r={4} />
                  <text className="dashboard-03-end-label" x={x(i) + 9} y={y(v)} dy="0.32em">
                    {format(v)}
                  </text>
                </g>
              );
            })}
          </g>

          {active !== null && (
            <g className="dashboard-03-cross">
              <line x1={x(active)} x2={x(active)} y1={padTop} y2={base} />
              {series.map((s) => {
                const v = s.values[active];
                if (v === null) return null;
                const tone = s === warn && v > s.warnAbove! ? 'warning' : s.tone;
                return <circle key={s.key} className="dashboard-03-dot" data-tone={tone} cx={x(active)} cy={y(v)} r={4} />;
              })}
            </g>
          )}
        </svg>
      )}

      {width > 0 && warn && peak >= 0 && warnLabel && (
        <span className="dashboard-03-flag" style={{ left: Math.min(x(peak), padLeft + iw - 40), top: y(warn.values[peak]!) }}>
          <Icon name="triangle-alert" size={12} aria-hidden="true" />
          {warnLabel}
        </span>
      )}

      {width > 0 && active !== null && (
        <Tip x={x(active)} y={padTop} bounds={width} side>
          <TipTitle>{longLabels[active]}</TipTitle>
          {/* 맨 위에 그린 계열(강조)이 먼저 */}
          {[...series].reverse().map((s) => {
            const v = s.values[active];
            if (v === null) return null;
            const over = s === warn && v > s.warnAbove!;
            return (
              <TipRow
                key={s.key}
                tone={over ? 'warning' : s.tone}
                dashed={s.dashed}
                value={format(v)}
                label={s.pointLabels ? `${s.label} · ${s.pointLabels[active]}` : s.label}
              />
            );
          })}
          {extraTip?.(active)}
        </Tip>
      )}
      <CursorStatus text={cursor.byKey && active !== null ? describe(active) : ''} />
    </div>
  );
}

/* ---- 히스토그램 --------------------------------------------------------------------------- */

export interface HistogramBin {
  label: string;
  count: number;
}

/**
 * 1일 단위 구간의 히스토그램과 중앙값 선. 마지막 구간은 '10일 이상'.
 * 막대는 한 색, 중앙값 선은 글자색에 카드색 테를 둘러 막대 위에서도 보인다.
 */
export function Histogram({
  bins,
  median,
  total,
  unit,
  height = 220,
  ariaLabel,
  revealKey,
}: {
  bins: HistogramBin[];
  median: number;
  total: number;
  unit: string;
  height?: number;
  ariaLabel: string;
  revealKey: string;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const n = bins.length;
  const cursor = usePlotCursor(n, 'x');
  const width = size.width;
  const h = Math.max(height, size.height);
  const resized = useResized(width);
  const ticks = niceTicks(0, Math.max(...bins.map((b) => b.count)), 4);
  const top = ticks[ticks.length - 1] || 1;
  const padLeft = Math.max(...ticks.map((t) => textWidth(String(t)))) + 10;
  const padRight = 12;
  const padTop = 26;
  const padBottom = 26;
  const iw = Math.max(10, width - padLeft - padRight);
  const ih = Math.max(10, h - padTop - padBottom);
  const bw = iw / n;
  const base = padTop + ih;
  const x = (days: number) => padLeft + days * bw;
  const y = (v: number) => base - (v / top) * ih;
  const step = bw >= 24 ? 1 : 2;
  const mx = x(Math.min(median, n));
  const medianText = `중앙값 ${median}일`;
  const medianAnchor = mx - padLeft < 40 ? 'start' : padLeft + iw - mx < 40 ? 'end' : 'middle';

  const bar = (i: number) => {
    const x0 = x(i) + 1;
    const x1 = x(i + 1) - 1;
    const yTop = y(bins[i].count);
    const r = Math.min(4, (x1 - x0) / 2, base - yTop);
    return `M${f(x0)} ${f(base)}V${f(yTop + r)}Q${f(x0)} ${f(yTop)} ${f(x0 + r)} ${f(yTop)}H${f(x1 - r)}Q${f(x1)} ${f(yTop)} ${f(x1)} ${f(yTop + r)}V${f(base)}Z`;
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const i = Math.floor((event.clientX - rect.left - padLeft) / bw);
    cursor.hover(i >= 0 && i < n ? i : null);
  };
  const active = cursor.index;
  const share = (count: number) => Math.round((count / total) * 100);

  return (
    <div
      ref={ref}
      className="dashboard-03-plot"
      role="group"
      aria-label={`${ariaLabel}. 화살표 키로 구간을 옮겨 값을 볼 수 있어요.`}
      style={{ minHeight: height }}
      {...cursor.plotProps}
    >
      {width > 0 && (
        <svg className="dashboard-03-svg" width={width} height={h} data-instant={resized || undefined} onPointerMove={onPointerMove} aria-hidden="true">
          <g className="dashboard-03-gridlines">
            {ticks.map((t) => (
              <line key={t} x1={padLeft} x2={padLeft + iw} y1={y(t)} y2={y(t)} />
            ))}
          </g>
          <g className="dashboard-03-axis">
            {ticks.map((t) => (
              <text key={t} x={padLeft - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {t}
              </text>
            ))}
            {bins.map((_, i) =>
              i < n - 1 && i % step === 0 ? (
                <text key={i} x={x(i)} y={base + 18} textAnchor={i === 0 ? 'start' : 'middle'}>
                  {i}
                </text>
              ) : null,
            )}
            <text x={x(n - 0.5)} y={base + 18} textAnchor="middle">
              {n - 1}+
            </text>
          </g>
          <g key={revealKey} className="dashboard-03-bars">
            {bins.map((_, i) => (
              <path
                key={i}
                className="dashboard-03-hist-bar"
                data-active={active === i || undefined}
                d={bar(i)}
                style={morph(bar(i))}
              />
            ))}
          </g>
          <g className="dashboard-03-median">
            <line className="dashboard-03-median-halo" x1={mx} x2={mx} y1={padTop - 4} y2={base} />
            <line className="dashboard-03-median-line" x1={mx} x2={mx} y1={padTop - 4} y2={base} />
            <text x={mx} y={padTop - 10} textAnchor={medianAnchor}>
              {medianText}
            </text>
          </g>
        </svg>
      )}
      {width > 0 && active !== null && (
        <Tip x={x(active + 0.5)} y={y(bins[active].count)} below={base} bounds={width}>
          <TipTitle>{bins[active].label}</TipTitle>
          <TipRow tone="accent" value={`${bins[active].count}${unit}`} label={`전체의 ${share(bins[active].count)}%`} />
        </Tip>
      )}
      <CursorStatus
        text={cursor.byKey && active !== null ? `${bins[active].label}, ${bins[active].count}${unit}, 전체의 ${share(bins[active].count)}%` : ''}
      />
    </div>
  );
}
