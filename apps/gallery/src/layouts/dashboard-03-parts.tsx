/**
 * 대시보드 03 공용 부품: 차트 카드(제목·요약·표로 보기·로딩·빈 상태), 툴팁, 키보드/포인터 커서,
 * 크기 관찰, 표, 스파크라인, 범례, 숫자 서식.
 */
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Button, EmptyState, Icon, Legend as CoreLegend, Skeleton, Table, type IconName, type TableColumn } from '@neowave/core';
import { stagger } from './dashboardShared';
import { useTokenColors } from '../shared/tokens';
import { LiveRegion } from '../shared/announce';
import { compactNumber, formatNumber } from '../shared/format';

/* ---- 서식 -------------------------------------------------------------------------------- */

/** 축 눈금: 1만 미만은 그대로, 넘으면 '1.2만' */
export const axisNumber = (value: number) =>
  Math.abs(value) >= 10_000 ? compactNumber(value) : formatNumber(value);
/** 고정 자릿수 퍼센트 '12.3%' (증감은 shared/format의 signedNumber) */
export const pct = (value: number, digits = 1) =>
  `${formatNumber(value, { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;

/** 0에서 시작하는 깔끔한 눈금(1·2·2.5·5 × 10^n) */
export function niceTicks(min: number, max: number, count = 4) {
  const span = Math.max(1e-9, max - min);
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v < max + step * 0.999; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

/* ---- 크기 관찰 ----------------------------------------------------------------------------- */

/** 콜백 ref로 붙여서, 로딩 뒤에 나타나는 요소도 잰다 */
export function useElementSize<T extends HTMLElement>() {
  const [node, setNode] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!node) return undefined;
    const update = () => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, size] as const;
}

/* ---- 커서(호버·키보드) ---------------------------------------------------------------------- */

export type CursorMode = 'x' | 'y' | 'grid';

/**
 * 직접 만든 차트의 '지금 가리키는 값'. 포인터가 마크 위에 오거나, 차트에 포커스가 있을 때 화살표로 옮긴다.
 * 차트 하나가 탭 정지 하나다(마크마다 탭을 받지 않는다). 전체 값은 '표로 보기'로 읽는다.
 */
export function usePlotCursor(count: number, mode: CursorMode = 'x', cols = 1) {
  const [index, setIndex] = useState<number | null>(null);
  const [byKey, setByKey] = useState(false);
  const safe = index !== null && index < count ? index : null;
  const onKeyDown = (event: KeyboardEvent) => {
    const forward = mode === 'y' ? 'ArrowDown' : 'ArrowRight';
    const back = mode === 'y' ? 'ArrowUp' : 'ArrowLeft';
    let next: number | null = null;
    const from = safe ?? -1;
    if (event.key === forward) next = from + 1;
    else if (event.key === back) next = safe === null ? count - 1 : from - 1;
    else if (mode === 'grid' && event.key === 'ArrowDown') next = safe === null ? 0 : from + cols;
    else if (mode === 'grid' && event.key === 'ArrowUp') next = safe === null ? 0 : from - cols;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else if (event.key === 'Escape' && safe !== null) {
      event.preventDefault();
      event.stopPropagation();
      setIndex(null);
      return;
    }
    if (next === null) return;
    event.preventDefault();
    setByKey(true);
    setIndex(Math.max(0, Math.min(count - 1, next)));
  };
  const hover = useCallback((i: number | null) => {
    setByKey(false);
    setIndex(i);
  }, []);
  return {
    index: safe,
    byKey,
    hover,
    plotProps: {
      tabIndex: 0,
      onKeyDown,
      onBlur: () => setIndex(null),
      onPointerLeave: () => setIndex((current) => (byKey ? current : null)),
    },
  };
}

/* ---- 툴팁 -------------------------------------------------------------------------------- */

/**
 * 이 화면의 색 이름. cat-1…4 = 계열 · 범주(주 계열은 cat-1), context = 비교 · 기준선(이전 기간 · SLO · 이상선, 회색),
 * success · neutral · error = 좋음 · 중립 · 나쁨(NPS), warning = 기준을 넘은 값
 */
export type Tone = 'cat-1' | 'cat-2' | 'cat-3' | 'cat-4' | 'context' | 'warning' | 'success' | 'neutral' | 'error';

/**
 * 차트 상자(position: relative) 안에 뜨는 툴팁. side면 x 오른쪽(넘치면 왼쪽), 아니면 마크 위(넘치면 아래).
 * 스크린리더에는 숨긴다. 같은 내용은 키보드 이동 때 live region과 표로 읽힌다.
 */
export function Tip({
  x,
  y,
  below,
  bounds,
  side = false,
  children,
}: {
  x: number;
  y: number;
  /** 위에 자리가 없을 때 놓을 y */
  below?: number;
  bounds: number;
  side?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    setBox((current) => (current.w === w && current.h === h ? current : { w, h }));
  });
  let left: number;
  let top: number;
  if (side) {
    left = x + 14;
    if (left + box.w > bounds) left = x - 14 - box.w;
    top = y;
  } else {
    left = x - box.w / 2;
    top = y - box.h - 10;
    if (top < -4) top = (below ?? y) + 10;
  }
  left = Math.max(0, Math.min(bounds - box.w, left));
  return (
    <div
      ref={ref}
      className="dashboard-03-tip"
      style={{ left, top, visibility: box.w ? undefined : 'hidden' }}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}

export function TipTitle({ children }: { children: ReactNode }) {
  return <p className="dashboard-03-tip-title">{children}</p>;
}

/** 값이 먼저(굵게), 계열 이름은 뒤에. 계열 표시는 짧은 선 */
export function TipRow({ tone, dashed, value, label }: { tone?: Tone; dashed?: boolean; value: ReactNode; label: ReactNode }) {
  return (
    <p className="dashboard-03-tip-row">
      {tone && <span className="dashboard-03-key" data-tone={tone} data-dashed={dashed || undefined} />}
      <strong>{value}</strong>
      <span>{label}</span>
    </p>
  );
}

/* ---- 범례 -------------------------------------------------------------------------------- */

export interface LegendItem {
  key: string;
  label: ReactNode;
  tone: Tone;
  /** 막대·면은 사각형, 선은 짧은 선, 기준선(이전 기간·SLO·이상선)은 점선 */
  shape?: 'rect' | 'line' | 'dash';
  icon?: IconName;
}

/** 이 화면의 색 이름(Tone) → 표시 색. 차트 계열 순서(슬롯 1~4)도 같은 색을 쓴다 */
export const TONE_COLOR: Record<Tone, string> = {
  'cat-1': 'var(--nw-cat-1)',
  'cat-2': 'var(--nw-cat-2)',
  'cat-3': 'var(--nw-cat-3)',
  'cat-4': 'var(--nw-cat-4)',
  context: 'var(--nw-ink-subtle)',
  warning: 'var(--nw-warning)',
  success: 'var(--nw-success)',
  neutral: 'var(--nw-neutral)',
  error: 'var(--nw-error)',
};
export const SLOT_TONES = ['cat-1', 'cat-2', 'cat-3', 'cat-4'] as const;

/** core Legend에 이 화면의 Tone을 이어 준다. 아이콘(경고 표시)은 글자처럼 읽히게 -strong 색 */
export function Legend({ items, label }: { items: LegendItem[]; label?: string }) {
  return (
    <CoreLegend
      shape="rect"
      aria-label={label}
      items={items.map((item) => ({
        key: item.key,
        label: item.label,
        shape: item.shape,
        color: item.icon && item.tone === 'warning' ? 'var(--nw-warning-strong)' : TONE_COLOR[item.tone],
        icon: item.icon ? <Icon name={item.icon} size={14} /> : undefined,
      }))}
    />
  );
}

/* ---- 표 ---------------------------------------------------------------------------------- */

type Row = Record<string, string>;

/** '표로 보기': 코어 Table. 첫 열은 구간 이름, 나머지는 오른쪽 정렬 숫자. 머리글은 스크롤해도 남는다 */
export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  const columns: TableColumn<Row>[] = head.map((label, i) => ({ key: `c${i}`, label, align: i === 0 ? 'left' : 'right' }));
  const data: Row[] = rows.map((row) =>
    Object.fromEntries(row.map((cell, i) => [`c${i}`, typeof cell === 'number' ? formatNumber(cell) : cell])),
  );
  return <Table size="sm" pinRows columns={columns} data={data} aria-label={caption} className="dashboard-03-table" />;
}

/* ---- 카드 -------------------------------------------------------------------------------- */

export interface ChartCardProps {
  title: string;
  icon?: IconName;
  /** 한 줄 인사이트 */
  summary?: ReactNode;
  /** 3열 그리드에서 차지하는 폭: sm 1칸, lg 2칸, full 3칸 */
  size?: 'sm' | 'lg' | 'full';
  /** 2열 그리드에서 줄 전체를 쓴다(홀수 칸을 메운다) */
  wide2?: boolean;
  /** 카드 진입 순서 */
  index: number;
  /** 첫 로딩: 골격만 보인다 */
  loading?: boolean;
  /** 다시 불러오는 중: 지금 그림을 흐리게 둔다(골격으로 바꾸지 않는다) */
  busy?: boolean;
  /** 보여 줄 데이터가 없을 때의 문구 */
  empty?: ReactNode;
  /** 표로 보기 */
  table?: () => ReactNode;
  /** 차트 아래(범례 등). 표로 볼 때는 숨긴다 */
  legend?: ReactNode;
  /** 골격 높이(px) */
  plotHeight?: number;
  /** 카드 머리 오른쪽(배지 등) */
  aside?: ReactNode;
  children: ReactNode;
}

export function ChartCard({
  title,
  icon,
  summary,
  size = 'sm',
  wide2,
  index,
  loading,
  busy,
  empty,
  table,
  legend,
  plotHeight = 220,
  aside,
  children,
}: ChartCardProps) {
  const titleId = useId();
  const [tableView, setTableView] = useState(false);
  const showTable = tableView && !loading && !empty && !!table;
  return (
    <section
      className="dashboard-03-card"
      data-size={size}
      data-wide-2={wide2 || undefined}
      aria-labelledby={titleId}
      aria-busy={loading || busy || undefined}
      style={stagger(index)}
    >
      <header className="dashboard-03-card-head">
        <div className="dashboard-03-card-titles">
          <h4 id={titleId} className="dashboard-03-card-title">
            {icon && <Icon name={icon} size={16} aria-hidden="true" />}
            {title}
          </h4>
          {loading ? (
            <Skeleton className="dashboard-03-skel-line" />
          ) : (
            summary && <p className="dashboard-03-card-summary">{summary}</p>
          )}
        </div>
        {aside}
        {table && !empty && (
          <Button
            size="xs"
            variant="ghost"
            className="dashboard-03-table-toggle"
            aria-pressed={tableView}
            disabled={loading}
            leftIcon={<Icon name="table" size={14} />}
            onClick={() => setTableView((value) => !value)}
          >
            표로 보기
          </Button>
        )}
      </header>
      <div className="dashboard-03-card-body" data-busy={busy || undefined}>
        {loading ? (
          <Skeleton className="dashboard-03-skel-plot" style={{ height: plotHeight }} />
        ) : empty ? (
          <EmptyState
            size="sm"
            variant="dashed"
            className="dashboard-03-empty"
            style={{ minHeight: plotHeight }}
            icon={<Icon name="chart-bar" />}
            description={empty}
          />
        ) : showTable ? (
          <div className="dashboard-03-table-wrap" tabIndex={0} role="region" aria-label={`${title} 표`}>
            {table!()}
          </div>
        ) : (
          <>
            {children}
            {legend}
          </>
        )}
      </div>
    </section>
  );
}

/* ---- 순차 램프 ---------------------------------------------------------------------------- */

/** 히트맵 단계: 글자색(ink)을 카드색과 섞은 비율(%). 7단계 */
export const RAMP = [8, 16, 26, 38, 52, 68, 84] as const;

/** useTokenColors(resolveColors)가 돌려준 `rgb()`/`rgba()`의 r, g, b */
const parse = (color: string) => {
  const rgb = color.match(/rgba?\(([^)]+)\)/);
  return rgb ? rgb[1].split(',').slice(0, 3).map((part) => Number.parseFloat(part)) : null;
};
const luminance = ([r, g, b]: number[]) => {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const RAMP_TOKENS = ['--nw-cat-1', '--nw-card', '--nw-ink'] as const;
/**
 * 램프(주 계열 cat-1을 카드색에 섞은 단계)마다 칸 안 글자를 ink로 쓸지 card로 쓸지. 모드·스타일 테마마다 밝기 방향이 달라
 * 대비를 계산해 고른다(CSS에서 모드·테마 속성으로 나누지 않는다).
 */
export function useRampInk(ref: RefObject<HTMLElement | null>) {
  const [hue, card, ink] = useTokenColors(ref, RAMP_TOKENS);
  return useMemo(() => {
    const a = hue ? parse(hue) : null;
    const b = card ? parse(card) : null;
    const c = ink ? parse(ink) : null;
    if (!a || !b || !c) return RAMP.map((step) => (step >= 60 ? 'card' : 'ink'));
    const lInk = luminance(c);
    const lCard = luminance(b);
    return RAMP.map((step) => {
      const t = step / 100;
      const mixed = luminance(a.map((v, i) => v * t + b[i] * (1 - t)));
      return contrast(mixed, lInk) >= contrast(mixed, lCard) ? 'ink' : 'card';
    });
  }, [hue, card, ink]);
}

/** 알파를 준 색(캔버스용). useTokenColors가 돌려준 rgb()/rgba()를 받는다 */
export function withAlpha(color: string, alpha: number) {
  const rgb = parse(color);
  return rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})` : color;
}

/* ---- 스파크라인 --------------------------------------------------------------------------- */

/** 추세만 보여 주는 작은 선(주 계열 cat-1), 마지막 값은 점. 값은 타일의 숫자·이전 대비가 말한다 */
export function Sparkline({ values }: { values: number[] }) {
  const [ref, { width }] = useElementSize<HTMLDivElement>();
  const height = 32;
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, i) => [
    pad + (values.length === 1 ? 0 : (i * (width - pad * 2)) / (values.length - 1)),
    pad + (height - pad * 2) * (1 - (value - min) / span),
  ]);
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  return (
    <div ref={ref} className="dashboard-03-spark" aria-hidden="true">
      {width > 0 && values.length > 0 && (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <path className="dashboard-03-spark-line" d={d} />
          <circle className="dashboard-03-spark-end" cx={last[0]} cy={last[1]} r={3} />
        </svg>
      )}
    </div>
  );
}

/** 키보드로 옮길 때만 읽히는 live region */
export function CursorStatus({ text }: { text: string }) {
  return <LiveRegion message={text} />;
}
