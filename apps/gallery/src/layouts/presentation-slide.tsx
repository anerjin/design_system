import { memo, type CSSProperties, type ReactNode } from 'react';
import { SceneArt } from './video-editor-art';
import { SLIDE_H, SLIDE_W, colorOf, type ChartElement, type Deck, type ShapeKind, type Slide, type SlideElement, type TextElement } from './presentation-model';

/*
 * 슬라이드 그리기 — 썸네일 · 캔버스 · 발표 화면이 모두 이 파일로 그린다.
 * 안쪽은 늘 1280 × 720이고 겉 상자의 폭(width)에 맞춰 배율만 바뀐다.
 * 문서의 밝게/어둡게는 data-nw-mode로 범위를 열어서, 갤러리가 다크여도 밝은 문서는 밝게 보인다.
 */

export const slideMode = (deckMode: Deck['mode'], slide: Slide): Deck['mode'] =>
  slide.background === 'invert' ? (deckMode === 'light' ? 'dark' : 'light') : deckMode;

/** 슬라이드 종이 한 장(1280 × 720, 배율 없음). 캔버스는 이것에 개체를 직접 얹는다 */
export function SlidePaper({ slide, mode, children, className }: { slide: Slide; mode: Deck['mode']; children: ReactNode; className?: string }) {
  return (
    <div
      className={['presentation-paper', className].filter(Boolean).join(' ')}
      data-nw-mode={slideMode(mode, slide)}
      data-background={slide.background}
    >
      {children}
    </div>
  );
}

export interface SlideViewProps {
  slide: Slide;
  mode: Deck['mode'];
  /** 그릴 폭(px). 높이는 16:9 */
  width: number;
  className?: string;
}

/** 보기 전용 — 썸네일과 발표 화면 */
export const SlideView = memo(function SlideView({ slide, mode, width, className }: SlideViewProps) {
  return (
    <div className={['presentation-view', className].filter(Boolean).join(' ')} style={{ width, height: (width * SLIDE_H) / SLIDE_W }}>
      <div className="presentation-view-scale" style={{ transform: `scale(${width / SLIDE_W})` }}>
        <SlidePaper slide={slide} mode={mode}>
          {slide.elements.map((element) => (
            <div key={element.id} className="presentation-element" style={elementBox(element)}>
              <ElementBody element={element} />
            </div>
          ))}
        </SlidePaper>
      </div>
    </div>
  );
});

export const elementBox = (element: SlideElement): CSSProperties => ({ left: element.x, top: element.y, width: element.w, height: element.h });

/** 글 모양 — 보기와 고치는 칸(textarea)이 같은 값을 쓴다 */
export function textStyle(element: Extract<SlideElement, { text: string }>): CSSProperties {
  const color = colorOf(element.color);
  return {
    color: element.kind === 'text' ? color.color : color.on,
    fontSize: element.size,
    fontWeight: element.bold ? 'var(--nw-weight-strong)' : 'var(--nw-weight-body)',
    textAlign: element.align,
  };
}

/** 상자 안의 내용. placeholder는 편집 화면에서 빈 글상자에만 보인다 */
export function ElementBody({ element, placeholder }: { element: SlideElement; placeholder?: string }) {
  switch (element.kind) {
    case 'text':
      return <TextBody element={element} placeholder={placeholder} />;
    case 'shape':
      return (
        <>
          <ShapeArt shape={element.shape} color={colorOf(element.color).color} width={element.w} height={element.h} />
          {element.text && element.shape !== 'line' && (
            <div className="presentation-shape-text" style={textStyle(element)} data-shape={element.shape}>
              {element.text}
            </div>
          )}
        </>
      );
    case 'image':
      return (
        <div className="presentation-image" data-rounded={element.rounded ? '' : undefined}>
          <SceneArt art={element.art} />
        </div>
      );
    case 'chart':
      return <ChartArt element={element} />;
  }
}

function TextBody({ element, placeholder }: { element: TextElement; placeholder?: string }) {
  const style = textStyle(element);
  if (!element.text.trim()) {
    return placeholder ? (
      <div className="presentation-text presentation-text-empty" style={style}>
        {placeholder}
      </div>
    ) : null;
  }
  if (!element.list) {
    return (
      <div className="presentation-text" style={style}>
        {element.text}
      </div>
    );
  }
  return (
    <ul className="presentation-text presentation-list" style={style}>
      {element.text.split('\n').map((row, index) => (
        <li key={index} data-empty={row.trim() ? undefined : ''}>
          {row}
        </li>
      ))}
    </ul>
  );
}

/** 도형은 상자 크기대로 그린다(늘어나도 둥근 모서리 · 선 굵기가 그대로) */
function ShapeArt({ shape, color, width: w, height: h }: { shape: ShapeKind; color: string; width: number; height: number }) {
  const head = Math.min(w * 0.4, h * 0.6);
  return (
    <svg className="presentation-shape" viewBox={`0 0 ${w} ${h}`} style={{ color }} aria-hidden="true" focusable="false">
      {shape === 'rect' && <rect width={w} height={h} />}
      {shape === 'round' && <rect width={w} height={h} rx={Math.min(24, w / 2, h / 2)} />}
      {shape === 'ellipse' && <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} />}
      {shape === 'triangle' && <polygon points={`${w / 2},0 ${w},${h} 0,${h}`} />}
      {shape === 'arrow' && <polygon points={`0,${h * 0.14} ${w - head},${h * 0.14} ${w - head},0 ${w},${h / 2} ${w - head},${h} ${w - head},${h * 0.86} 0,${h * 0.86}`} />}
      {shape === 'line' && <rect y={h / 2 - 2} width={w} height={4} rx={2} />}
    </svg>
  );
}

/* ---- 차트 ---------------------------------------------------------------------- */

const DONUT_COLORS = ['var(--nw-cat-1)', 'var(--nw-cat-3)', 'var(--nw-cat-2)', 'var(--nw-cat-5)', 'var(--nw-cat-4)', 'var(--nw-cat-6)'];

const format = (value: number) => value.toLocaleString('ko-KR');

function ChartArt({ element }: { element: ChartElement }) {
  const { w, h, rows } = element;
  const label = `${rows.map((row) => `${row.label} ${format(row.value)}`).join(', ')}`;
  const total = rows.reduce((sum, row) => sum + Math.max(0, row.value), 0);
  if (!rows.length || total <= 0) return <div className="presentation-chart-empty">보여 줄 값이 없어요</div>;
  return (
    <svg className="presentation-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      {element.chart === 'donut' ? <Donut element={element} total={total} /> : <Axes element={element} />}
    </svg>
  );
}

function Axes({ element }: { element: ChartElement }) {
  const { w, h, rows, chart } = element;
  const top = 44;
  const bottom = h - 44;
  const max = Math.max(...rows.map((row) => row.value), 1);
  const slot = w / rows.length;
  const bar = Math.min(120, slot * 0.56);
  const color = colorOf(element.color).color;
  const points = rows.map((row, index) => ({ x: slot * (index + 0.5), y: bottom - ((bottom - top) * Math.max(0, row.value)) / max, row }));
  return (
    <>
      <line className="presentation-chart-base" x1={0} x2={w} y1={bottom} y2={bottom} />
      {chart === 'line' && <polyline className="presentation-chart-line" style={{ stroke: color }} points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />}
      {points.map(({ x, y, row }) => (
        <g key={row.id}>
          {chart === 'bar' ? (
            <rect x={x - bar / 2} y={y} width={bar} height={Math.max(2, bottom - y)} rx={Math.min(8, bar / 2)} style={{ fill: color }} />
          ) : (
            <circle cx={x} cy={y} r={8} style={{ fill: color }} />
          )}
          <text className="presentation-chart-value" x={x} y={y - 16} textAnchor="middle">
            {format(row.value)}
          </text>
          <text className="presentation-chart-label" x={x} y={bottom + 34} textAnchor="middle">
            {row.label}
          </text>
        </g>
      ))}
    </>
  );
}

function Donut({ element, total }: { element: ChartElement; total: number }) {
  const { w, h, rows } = element;
  const radius = Math.min(h / 2 - 8, w / 4);
  const ring = radius * 0.36;
  const middle = radius - ring / 2;
  const length = 2 * Math.PI * middle;
  const cx = radius + 16;
  const legendX = cx + radius + 64;
  const rowH = Math.min(56, h / rows.length);
  const legendTop = h / 2 - (rowH * (rows.length - 1)) / 2;
  let used = 0;
  return (
    <>
      {rows.map((row, index) => {
        const part = (Math.max(0, row.value) / total) * length;
        const offset = used;
        used += part;
        const color = DONUT_COLORS[index % DONUT_COLORS.length];
        const y = legendTop + rowH * index;
        return (
          <g key={row.id}>
            <circle
              className="presentation-chart-slice"
              cx={cx}
              cy={h / 2}
              r={middle}
              strokeWidth={ring}
              strokeDasharray={`${Math.max(0, part - 4)} ${length}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${h / 2})`}
              style={{ stroke: color }}
            />
            <rect x={legendX} y={y - 10} width={20} height={20} rx={5} style={{ fill: color }} />
            <text className="presentation-chart-legend" x={legendX + 36} y={y + 8}>
              {row.label}
            </text>
            <text className="presentation-chart-percent" x={w} y={y + 8} textAnchor="end">
              {Math.round((Math.max(0, row.value) / total) * 100)}%
            </text>
          </g>
        );
      })}
    </>
  );
}
