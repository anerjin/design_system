import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PieController,
  PointElement,
  PolarAreaController,
  RadarController,
  RadialLinearScale,
  Title,
  Tooltip,
  type ChartConfiguration,
  type ChartDataset as ChartJSDataset,
  type ChartOptions,
  type ScriptableContext,
} from 'chart.js';
import { color as parseColor, merge } from 'chart.js/helpers';
import { observeTheme } from './theme/observeTheme';
import { resolveColors } from './theme/resolveColor';

/**
 * `chart.js/auto`는 모든 컨트롤러·스케일·플러그인을 등록해 번들이 커진다.
 * `ChartKind`(+ area = line + Filler)에 필요한 것과 쓰는 플러그인만 등록한다.
 * Title은 `options.plugins.title`로 넘길 수 있어 함께 등록한다.
 * 그 밖의 스케일(logarithmic·time 등)이나 플러그인이 필요하면 앱에서 `Chart.register`한다.
 */
ChartJS.register(
  BarController,
  LineController,
  PieController,
  DoughnutController,
  RadarController,
  PolarAreaController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  Filler,
  Legend,
  Tooltip,
  Title,
);

export type ChartKind = 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'polarArea';
export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}
export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor?: string | string[];
  borderColor?: string;
  borderWidth?: number;
  fill?: boolean;
  stack?: string;
}
export interface ChartProps {
  type: ChartKind | 'area';
  data?: ChartDataPoint[];
  datasets?: ChartDataset[];
  labels?: string[];
  title?: string;
  /**
   * 제목을 화면에 그리지 않는다. 제목은 그대로 캔버스 이름(aria-label)과 데이터 표 캡션이 된다.
   * 카드 머리에 이미 제목이 있을 때 쓴다.
   * @default false
   */
  hideTitle?: boolean;
  width?: number | string;
  height?: number | string;
  showLegend?: boolean;
  showGrid?: boolean;
  animated?: boolean;
  responsive?: boolean;
  showTooltip?: boolean;
  theme?: 'default' | 'pastel' | 'vivid' | 'dark';
  beginAtZero?: boolean;
  /** Chart.js options, merged with NEOWAVE defaults. */
  options?: ChartOptions<ChartKind>;
  className?: string;
  onClick?: (dataPoint: ChartDataPoint | undefined, index: number) => void;
}

type ChartTheme = NonNullable<ChartProps['theme']>;

/**
 * Categorical palette (`--nw-cat-1…6`, set per theme). In neowave: the accent, then gray tones
 * ordered so neighbouring series differ in lightness in BOTH modes (the tone scale inverts in
 * dark), then info blue.
 *   light  #262626 #737373 #d4d4d4 #a3a3a3 #525252
 *   dark   #e5e5e5 #a3a3a3 #525252 #737373 #d4d4d4
 */
const BRAND_TOKENS = ['--nw-cat-1', '--nw-cat-2', '--nw-cat-3', '--nw-cat-4', '--nw-cat-5', '--nw-cat-6'];

/**
 * Series colors per `theme`, as token names. They are resolved in place (resolveColors) on
 * every render, so the chart follows the nearest theme / mode / brand scope.
 *   default  brand palette
 *   pastel   brand palette mixed toward the lighter of card / ink (soft in both themes)
 *   vivid    semantic role colors
 *   dark     sequential ramp from the ink toward the lightest tone
 */
const PALETTE_TOKENS: Record<ChartTheme, string[]> = {
  default: BRAND_TOKENS,
  pastel: BRAND_TOKENS,
  vivid: ['--nw-info', '--nw-accent', '--nw-success', '--nw-warning', '--nw-error', '--nw-neutral'],
  dark: ['--nw-ink', '--nw-tone-1', '--nw-tone-2', '--nw-tone-3', '--nw-tone-4'],
};

/** Every token the chart paints with. A change in any of them redraws the chart. */
const WATCHED_TOKENS = [
  ...new Set([
    ...Object.values(PALETTE_TOKENS).flat(),
    '--nw-card',
    '--nw-ink',
    '--nw-ink-muted',
    '--nw-line',
    '--nw-radius-item',
  ]),
];

const SURFACE_TOKENS = ['--nw-card', '--nw-ink', '--nw-ink-muted', '--nw-line'];

/** A length token in px, or null. A display:none probe's `width` computes rem / calc() to px. */
function resolveLengthPx(el: Element, token: string): number | null {
  const probe = el.ownerDocument.createElement('span');
  probe.style.display = 'none';
  probe.style.width = `var(${token})`;
  el.appendChild(probe);
  const value = getComputedStyle(probe).width;
  probe.remove();
  return value.endsWith('px') ? parseFloat(value) : null;
}

/** Mixes a color toward another (weight is the share of `value`). Falls back to `value`. */
const mix = (value: string, other: string, weight: number) => {
  const base = parseColor(value);
  const target = parseColor(other);
  return base.valid && target.valid ? base.mix(target, weight).rgbString() : value;
};

/** Relative brightness (0–255), or -1 when the color can't be parsed. */
const brightness = (value: string) => {
  const parsed = parseColor(value);
  if (!parsed.valid) return -1;
  const { r, g, b } = parsed.rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Applies an alpha to a color. Falls back to `value`. */
const tint = (value: string, alpha: number) => {
  const base = parseColor(value);
  return base.valid ? base.alpha(alpha).rgbString() : value;
};

type Dataset = ChartJSDataset<ChartKind, number[]>;

/** Entry animation: --nw-duration-slow, and one --nw-stagger step per point / bar / slice. */
const ENTRY_MS = 450;
const STAGGER_MS = 30;
/** The fields the delay reads; narrow so the callback fits every chart type's option type. */
type StaggerContext = Pick<ScriptableContext<ChartKind>, 'type' | 'mode' | 'dataIndex' | 'datasetIndex'>;

/** SSR- and jsdom-safe `prefers-reduced-motion` check. */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Chart.js keys a series' metadata (legend-hidden flag, elements) by the identity of its
 * dataset object. Copies each next dataset onto the existing object with the same label —
 * or, for a renamed series, the one at the same index — so that state survives an update.
 * Keys Chart.js plugins keep on the object (`_*`) are left alone.
 */
function reuseDatasets(current: Dataset[], next: Dataset[]): Dataset[] {
  const unused = new Set(current);
  const byLabel = next.map((set) => {
    const hit = current.find((old) => unused.has(old) && old.label === set.label);
    if (hit) unused.delete(hit);
    return hit;
  });
  return next.map((set, index) => {
    let existing = byLabel[index];
    if (!existing && current[index] && unused.has(current[index])) {
      existing = current[index];
      unused.delete(existing);
    }
    if (!existing) return set;
    const target = existing as unknown as Record<string, unknown>;
    for (const key of Object.keys(target)) {
      if (!key.startsWith('_') && !(key in set)) delete target[key];
    }
    return Object.assign(existing, set);
  });
}

/**
 * NEOWAVE Chart — `nw-chart`, rendered with Chart.js.
 *
 * Series, axis, grid and tooltip colors come from the `--nw-*` tokens and are re-read
 * whenever the theme scope changes on the chart or any ancestor (observeTheme).
 */
export const Chart = forwardRef<HTMLDivElement, ChartProps>(
  (
    {
      type = 'bar',
      data,
      datasets,
      labels,
      title,
      hideTitle = false,
      width = '100%',
      height = 400,
      showLegend = true,
      showGrid = true,
      animated = true,
      responsive = true,
      showTooltip = true,
      theme = 'default',
      beginAtZero = true,
      options,
      className,
      onClick,
    },
    ref,
  ) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const instance = useRef<ChartJS<ChartKind, number[], string> | null>(null);
    /** True once the chart's first animation has finished: later updates are not staggered. */
    const entered = useRef(false);
    const click = useRef(onClick);
    click.current = onClick;
    const summaryId = useId();
    const [appearance, setAppearance] = useState('');
    const chartLabels = labels ?? data?.map((point) => point.label) ?? [];
    const hasData = datasets?.length
      ? datasets.some((set) => set.data.some(Number.isFinite))
      : !!data?.some((point) => Number.isFinite(point.value));
    useEffect(() => {
      const sync = () => {
        if (!canvas.current) return;
        const style = getComputedStyle(canvas.current);
        setAppearance(
          WATCHED_TOKENS.map((key) => style.getPropertyValue(key)).join('|') + style.colorScheme,
        );
      };
      sync();
      // The key above changes only when a token or the mode does, so unrelated style / class
      // mutations re-read cheaply and redraw nothing.
      return canvas.current ? observeTheme(canvas.current, sync) : undefined;
    }, []);
    useEffect(
      () => () => {
        instance.current?.destroy();
        instance.current = null;
      },
      [],
    );
    useEffect(() => {
      // Wait for the first token sync: creating the chart before it would update it again at once,
      // and an update turns the entry delays into longer durations.
      if (!canvas.current || !appearance) return;
      const style = getComputedStyle(canvas.current);
      // Tokens may be light-dark() / color-mix() / relative colors, which Chart.js can't parse:
      // resolve them to rgb() in place. Without the NEOWAVE stylesheet they are empty: fall back
      // to Chart.js defaults.
      const names = [...new Set([...PALETTE_TOKENS[theme], ...SURFACE_TOKENS])];
      const resolved = resolveColors(canvas.current, names);
      const colors = new Map(names.map((name, i) => [name, resolved[i]]));
      const fallback = String(ChartJS.defaults.color);
      const token = (name: string) => colors.get(name) ?? fallback;
      // Bars round with 3/4 of the theme's item radius: 6px in neowave, 0 in square themes
      const itemRadius = resolveLengthPx(canvas.current, '--nw-radius-item');
      const barRadius = itemRadius === null ? 6 : itemRadius * 0.75;
      const surface = token('--nw-card');
      // Pastel always lightens: toward the white card in light mode, toward the light ink in dark
      // mode (mixing toward a dark card made the dark-theme pastel muddy).
      const pastelTarget = brightness(token('--nw-ink')) > brightness(surface) ? token('--nw-ink') : surface;
      const palette = PALETTE_TOKENS[theme].map((name) =>
        theme === 'pastel' ? mix(token(name), pastelTarget, 0.55) : token(name),
      );
      const round = ['pie', 'doughnut', 'polarArea'].includes(type);
      const radial = type === 'radar' || type === 'polarArea';
      const actualType: ChartKind = type === 'area' ? 'line' : type;
      const finite = (value: number) => (Number.isFinite(value) ? value : 0);
      const source: ChartDataset[] = datasets?.length
        ? datasets
        : [{ label: title || '데이터', data: data?.map((point) => point.value) ?? [] }];
      const chartData = {
        labels: chartLabels,
        datasets: source.map((set, index) => {
          const seriesColor = palette[index % palette.length];
          const lineColor = set.borderColor ?? seriesColor;
          return {
            ...set,
            data: set.data.map(finite),
            backgroundColor:
              set.backgroundColor ??
              (round
                ? chartLabels.map((_, i) => data?.[i]?.color ?? palette[i % palette.length])
                : type === 'area'
                  ? tint(seriesColor, 0.18)
                  : data && !datasets && type === 'bar'
                    ? data.map((point) => point.color ?? palette[0])
                    : radial
                      ? tint(seriesColor, 0.2)
                      : seriesColor),
            // Round charts separate their segments with the card surface
            borderColor: round ? (set.borderColor ?? surface) : lineColor,
            borderWidth: set.borderWidth ?? (type === 'bar' ? 0 : 2),
            borderRadius: type === 'bar' ? barRadius : 0,
            fill: set.fill ?? type === 'area',
            tension: 0.3,
            pointBackgroundColor: lineColor,
            pointBorderColor: surface,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointHitRadius: 12,
          };
        }),
      };
      const foreground = token('--nw-ink');
      const muted = token('--nw-ink-muted');
      const grid = token('--nw-line');
      const font = { family: style.fontFamily, size: 12 };
      const scales: ChartOptions<ChartKind>['scales'] = radial
        ? {
            r: {
              beginAtZero,
              ticks: { color: muted, backdropColor: 'transparent', font },
              grid: { display: showGrid, color: grid },
              angleLines: { color: grid },
              pointLabels: { color: muted, font },
            },
          }
        : round
          ? {}
          : {
              x: { ticks: { color: muted, font }, grid: { display: false }, border: { display: false } },
              y: {
                beginAtZero,
                ticks: { color: muted, font },
                grid: { display: showGrid, color: grid },
                border: { display: false },
              },
            };
      merge(scales, options?.scales ?? {});
      const animate = animated && !prefersReducedMotion();
      const config: ChartConfiguration<ChartKind, number[], string> = {
        type: actualType,
        data: chartData,
        options: {
          responsive,
          maintainAspectRatio: false,
          animation: {
            duration: ENTRY_MS,
            easing: 'easeOutQuart',
            // Staggered entry, only until the first animation ends: points / bars / slices by
            // index (series by series), dataset-level elements by series.
            delay: (context: StaggerContext) => {
              if (entered.current || context.mode !== 'default') return 0;
              if (context.type === 'data') return (context.dataIndex + context.datasetIndex) * STAGGER_MS;
              if (context.type === 'dataset') return context.datasetIndex * STAGGER_MS;
              return 0;
            },
            onComplete: () => {
              entered.current = true;
            },
          },
          interaction: { mode: 'nearest', intersect: true },
          ...options,
          ...(!animate ? { animation: false as const } : {}),
          scales,
          onResize: (chart, size) => {
            // Stop an in-flight data animation before Chart.js recalculates pixel positions.
            chart.stop();
            options?.onResize?.(chart, size);
          },
          plugins: {
            ...options?.plugins,
            legend: {
              position: 'bottom',
              labels: { color: muted, font, usePointStyle: true, boxWidth: 8, padding: 16 },
              ...options?.plugins?.legend,
              display: showLegend,
            },
            tooltip: {
              backgroundColor: surface,
              titleColor: foreground,
              bodyColor: muted,
              borderColor: grid,
              borderWidth: 1,
              padding: 12,
              titleFont: font,
              bodyFont: font,
              ...options?.plugins?.tooltip,
              enabled: showTooltip,
            },
          },
          onClick: (event, elements, chart) => {
            options?.onClick?.(event, elements, chart);
            const hit = elements[0];
            click.current?.(
              hit
                ? {
                    label: String(chart.data.labels?.[hit.index] ?? ''),
                    value: Number(chart.data.datasets[hit.datasetIndex].data[hit.index]),
                    color: data?.[hit.index]?.color,
                  }
                : undefined,
              hit?.index ?? -1,
            );
          },
        },
      };
      if (
        instance.current &&
        'type' in instance.current.config &&
        instance.current.config.type !== actualType
      ) {
        instance.current.destroy();
        instance.current = null;
      }
      const chart = instance.current;
      if (chart) {
        // Update in place. Replacing the dataset objects would drop Chart.js's per-series
        // state (series hidden from the legend, element positions to animate from).
        chart.data.labels = config.data.labels;
        chart.data.datasets = reuseDatasets(chart.data.datasets, config.data.datasets);
        chart.options = config.options!;
        chart.update();
      } else {
        entered.current = !animate;
        instance.current = new ChartJS(canvas.current, config);
      }
    }, [
      type,
      data,
      datasets,
      labels,
      title,
      showLegend,
      showGrid,
      animated,
      responsive,
      showTooltip,
      theme,
      beginAtZero,
      options,
      appearance,
    ]);
    return (
      <div
        ref={ref}
        className={['nw-chart', responsive ? 'nw-chart--responsive' : '', className].filter(Boolean).join(' ')}
        style={{ width }}
        data-chart-engine="chart.js"
      >
        {title && !hideTitle && <h3 className="nw-chart__title">{title}</h3>}
        <div className="nw-chart__canvas" style={{ height }}>
          <canvas
            ref={canvas}
            width={typeof width === 'number' ? width : undefined}
            height={typeof height === 'number' ? height : undefined}
            role="img"
            aria-label={title || '차트'}
            aria-describedby={summaryId}
          />
        </div>
        {!hasData && <p className="nw-chart__empty">표시할 데이터가 없습니다.</p>}
        {/* Tables ignore `width: 1px` (they size to their content), so the sr-only box wraps the table. */}
        <div className="nw-sr-only">
        <table id={summaryId}>
          <caption>{title || '차트'} 데이터</caption>
          <thead>
            <tr>
              <th scope="col">항목</th>
              {(datasets?.length ? datasets : [{ label: '값' }]).map((set, i) => (
                <th scope="col" key={i}>
                  {set.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chartLabels.map((label, i) => (
              <tr key={i}>
                <th scope="row">{label}</th>
                {datasets?.length ? (
                  datasets.map((set, j) => (
                    <td key={j}>{Number.isFinite(set.data[i]) ? set.data[i] : '—'}</td>
                  ))
                ) : (
                  <td>{Number.isFinite(data?.[i]?.value) ? data?.[i]?.value : '—'}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    );
  },
);
Chart.displayName = 'Chart';
