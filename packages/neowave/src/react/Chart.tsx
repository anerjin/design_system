import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import ChartJS from 'chart.js/auto';
import { color as parseColor, merge } from 'chart.js/helpers';
import type { ChartConfiguration, ChartOptions } from 'chart.js';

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
 * NEOWAVE brand palette: the accent, then gray tones ordered so neighbouring series
 * differ in lightness in BOTH themes (the tone scale inverts in dark), then info blue.
 *   light  #262626 #737373 #d4d4d4 #a3a3a3 #525252
 *   dark   #e5e5e5 #a3a3a3 #525252 #737373 #d4d4d4
 */
const BRAND_TOKENS = ['--nw-accent', '--nw-tone-2', '--nw-tone-4', '--nw-tone-3', '--nw-tone-1', '--nw-info'];

/**
 * Series colors per `theme`, as token names. They are resolved with getComputedStyle
 * on every render, so the chart follows the nearest `[data-theme]` scope.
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
  ]),
];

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

/**
 * NEOWAVE Chart — `nw-chart`, rendered with Chart.js.
 *
 * Series, axis, grid and tooltip colors come from the `--nw-*` tokens and are re-read
 * whenever `data-theme` (or class/style) changes on the chart or any ancestor.
 */
export const Chart = forwardRef<HTMLDivElement, ChartProps>(
  (
    {
      type = 'bar',
      data,
      datasets,
      labels,
      title,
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
      const observer = new MutationObserver(sync);
      let node: HTMLElement | null = canvas.current;
      while (node) {
        observer.observe(node, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
        node = node.parentElement;
      }
      const media = matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', sync);
      return () => {
        observer.disconnect();
        media.removeEventListener('change', sync);
      };
    }, []);
    useEffect(
      () => () => {
        instance.current?.destroy();
        instance.current = null;
      },
      [],
    );
    useEffect(() => {
      if (!canvas.current) return;
      const style = getComputedStyle(canvas.current);
      // Without the NEOWAVE stylesheet the tokens are empty: fall back to Chart.js defaults.
      const fallback = String(ChartJS.defaults.color);
      const token = (name: string) => style.getPropertyValue(name).trim() || fallback;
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
            borderRadius: type === 'bar' ? 6 : 0,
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
      const config: ChartConfiguration<ChartKind, number[], string> = {
        type: actualType,
        data: chartData,
        options: {
          responsive,
          maintainAspectRatio: false,
          animation: { duration: 300 },
          interaction: { mode: 'nearest', intersect: true },
          ...options,
          ...(!animated || matchMedia('(prefers-reduced-motion: reduce)').matches
            ? { animation: false as const }
            : {}),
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
      if (instance.current) {
        instance.current.data = config.data;
        instance.current.options = config.options!;
        instance.current.update();
      } else instance.current = new ChartJS(canvas.current, config);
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
        {title && <h3 className="nw-chart__title">{title}</h3>}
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
        <table id={summaryId} className="nw-sr-only">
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
    );
  },
);
Chart.displayName = 'Chart';
