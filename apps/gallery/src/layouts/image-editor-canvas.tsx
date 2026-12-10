import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { Diff } from '@neowave/core';
import { toWorld, useCanvasTouch, useCanvasWheel, type Rect, type View, type ZoomRange } from '../shared/canvas';
import { resizeRect, roundRect, snapToRects, type Guide, type Handle } from '../shared/transform';
import { GuideLines, TransformBox } from './transform-box';
import {
  LINE_HEIGHT,
  addLayer,
  addPoint,
  beforePicture,
  hitLayer,
  isLine,
  keepInside,
  layerOf,
  layerScale,
  outlineOf,
  patchLayer,
  resizeCrop,
  toLayer,
  type ImageLayer,
  type Layer,
  type PaintLayer,
  type Picture,
  type Point,
  type ShapeLayer,
  type Stroke,
  type TextLayer,
  type Tool,
} from './image-editor-model';
import { TEXT_FONT, renderPicture, textHeight, type LiveStroke } from './image-editor-render';

/*
 * 이미지 편집기 캔버스 — 그림 한 장(<canvas>)과 그 위의 손잡이 · 자르기 상자 · 글 입력 칸.
 * 포인터: 선택 = 누른 레이어를 옮기고 손잡이로 크기(그림은 비율을 지키고 Shift로 푼다), Alt = 안내선에 붙지 않기.
 *   붓 · 지우개 = 긋기, 도형 = 끌어 그리기(Shift = 정사각형 · 45°), 글 = 누른 곳에 쓰기, 자르기 = 상자와 손잡이.
 *   손 도구 · 스페이스 · 가운데 버튼 = 화면 이동. 휠 · 두 손가락 = 이동, Ctrl · ⌘ + 휠 · 벌리기 = 확대.
 * 긋는 중인 자국과 옮기는 중인 자리는 여기 상태에만 있고, 손을 떼면 한 번 기록된다.
 * 키보드는 레이아웃이 받는다. 화면 낭독기에는 레이어 목록이 그림의 내용이다.
 */

export const IMAGE_ZOOM: ZoomRange = { min: 0.05, max: 8 };

/** 안내선이 붙는 거리(화면 px) */
const SNAP_PX = 6;
/** 이만큼 움직이기 전에는 누르기로 본다(화면 px) */
const CLICK_PX = 4;
const CORNERS: readonly Handle[] = ['nw', 'ne', 'se', 'sw'];

/** 그림을 그대로 그리는 캔버스. version이 바뀌면 다시 그린다(글꼴이 늦게 왔을 때) */
export function PictureCanvas({
  picture,
  live = null,
  draft = null,
  skip = null,
  version = 0,
  className,
}: {
  picture: Picture;
  live?: LiveStroke | null;
  draft?: string | null;
  skip?: string | null;
  version?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) renderPicture(ref.current, picture, { live, draft, skip });
  }, [picture, live, draft, skip, version]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

type Drag =
  | { kind: 'pan'; view: View }
  | { kind: 'move'; layer: Layer; box: Rect }
  | { kind: 'resize'; layer: Layer; handle: Handle }
  | { kind: 'crop'; start: Rect; handle: Handle | null }
  | { kind: 'stroke'; target: ImageLayer | PaintLayer; fresh: PaintLayer | null; stroke: Stroke }
  /** 그을 수 없는 레이어를 눌렀다 — 조금 끌거나 떼면 까닭을 알린다(두 손가락으로 화면을 잡으려던 것일 수 있다) */
  | { kind: 'blocked' }
  | { kind: 'shape'; from: Point }
  | { kind: 'text' };

/** 끄는 중의 모습 */
type Preview = { kind: 'layer'; id: string; rect: Rect; guides: Guide[] } | { kind: 'shape'; layer: ShapeLayer } | { kind: 'stroke'; live: LiveStroke; fresh: PaintLayer | null } | null;

const pickRect = ({ x, y, w, h }: Rect): Rect => ({ x, y, w, h });

/** 레이어마다 쓸 수 있는 손잡이 */
const handlesFor = (layer: Layer): readonly Handle[] | undefined => {
  if (layer.locked || layer.hidden || layer.kind === 'paint') return [];
  if (layer.kind === 'text') return ['e', 'w'];
  if (isLine(layer)) return layer.startRight === layer.startBottom ? ['nw', 'se'] : ['ne', 'sw'];
  return undefined;
};

/** Shift — 정사각형, 선은 45° 단위 */
function constrain(from: Point, to: Point, line: boolean): Point {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  if (!line) {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    return [from[0] + side * (dx < 0 ? -1 : 1), from[1] + side * (dy < 0 ? -1 : 1)];
  }
  const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const length = Math.hypot(dx, dy);
  return [from[0] + Math.cos(angle) * length, from[1] + Math.sin(angle) * length];
}

export interface ImageEditorCanvasProps {
  picture: Picture;
  view: View;
  onView: (view: View) => void;
  tool: Tool;
  spaceDown: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** 옮기기 · 크기 — 손을 뗐을 때 한 번 */
  onPlace: (id: string, rect: Rect, label: string) => void;
  /** 붓 · 지우개 굵기(그림 px) */
  brushSize: number;
  /** 그을 레이어를 정한다. fresh면 아직 그림에 없는 새 붓 레이어. 그을 수 없으면 null */
  onStrokeStart: () => { target: ImageLayer | PaintLayer; fresh: PaintLayer | null; color: string } | null;
  /** 그을 수 없는 까닭을 알린다 */
  onStrokeBlocked: () => void;
  onStroke: (id: string, stroke: Stroke, fresh: PaintLayer | null) => void;
  makeShape: (from: Point, to: Point) => ShapeLayer;
  /** 끌지 않고 누르기만 했으면 to = null */
  onShape: (from: Point, to: Point | null) => void;
  /** 글 도구로 빈 곳을 눌렀다 */
  onText: (at: Point) => void;
  /** 고치는 글 — 그림에 있는 레이어거나 아직 없는 새 글 */
  editing: TextLayer | null;
  onEdit: (id: string) => void;
  onEditEnd: (text: string, keepFocus: boolean) => void;
  crop: Rect | null;
  cropRatio: number | null;
  onCrop: (rect: Rect) => void;
  compare: boolean;
  /** 보정 슬라이더를 끄는 중인 레이어 — 큰 그림은 그동안 줄여서 그린다 */
  draft: string | null;
  /** 키보드로 움직이는 붓 자리 */
  cursor: Point | null;
  version: number;
  viewportRef: RefObject<HTMLDivElement>;
  hintId: string;
  label: string;
  children?: ReactNode;
}

export function ImageEditorCanvas({
  picture,
  view,
  onView,
  tool,
  spaceDown,
  selected,
  onSelect,
  onPlace,
  brushSize,
  onStrokeStart,
  onStrokeBlocked,
  onStroke,
  makeShape,
  onShape,
  onText,
  editing,
  onEdit,
  onEditEnd,
  crop,
  cropRatio,
  onCrop,
  compare,
  draft,
  cursor,
  version,
  viewportRef,
  hintId,
  label,
  children,
}: ImageEditorCanvasProps) {
  const drag = useRef<(Drag & { sx: number; sy: number; moved: boolean }) | null>(null);
  const [preview, setPreview] = useState<Preview>(null);
  const [panning, setPanning] = useState(false);
  const ring = useRef<HTMLSpanElement>(null);
  /** 이번 누르기가 글 고치기를 마쳤다 — 같은 누르기로 새 글을 만들지 않는다 */
  const closedText = useRef(false);
  /** 누르기 전에 고른 것 — 두 손가락으로 화면을 잡으면 돌려놓는다 */
  const selectedBefore = useRef(selected);
  const { zoom } = view;
  const drawing = tool === 'brush' || tool === 'eraser';
  /** 비교하며 화면을 움직일 때마다 다시 그리지 않게 */
  const before = useMemo(() => beforePicture(picture), [picture]);

  const finish = () => {
    drag.current = null;
    setPreview(null);
    setPanning(false);
  };
  /** 하던 끌기를 버린다 — 자르기 상자는 끄는 동안 바로 바뀌므로 돌려놓는다 */
  const cancel = () => {
    if (drag.current?.kind === 'crop') onCrop(drag.current.start);
    finish();
  };

  useCanvasWheel(viewportRef, view, onView, { range: IMAGE_ZOOM });
  useCanvasTouch(
    viewportRef,
    view,
    onView,
    () => {
      cancel();
      if (selectedBefore.current !== selected) onSelect(selectedBefore.current);
    },
    { range: IMAGE_ZOOM },
  );

  const local = (event: { clientX: number; clientY: number }) => {
    const box = viewportRef.current!.getBoundingClientRect();
    return { sx: event.clientX - box.left, sy: event.clientY - box.top };
  };
  const pointAt = (event: { clientX: number; clientY: number }): Point => {
    const { sx, sy } = local(event);
    const world = toWorld(view, sx, sy);
    return [world.x, world.y];
  };

  const start = (event: ReactPointerEvent<HTMLDivElement>, next: Drag) => {
    drag.current = { ...next, ...local(event), moved: false };
    // 합성 이벤트(테스트)에는 활성 포인터가 없어 던질 수 있다 — 잡지 못해도 캔버스 안에서는 동작한다
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* 그대로 둔다 */
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // 오른쪽 버튼처럼 아래에서 돌아가는 누르기여도 여기서 푼다 — 남으면 다음 누르기가 먹히지 않는다
    const closing = closedText.current;
    closedText.current = false;
    selectedBefore.current = selected;
    if (event.button === 2 || drag.current || compare) return;
    const target = event.target as Element;
    if (target.closest('[data-ui], textarea')) return;
    if (closing) return;
    const point = pointAt(event);
    if (spaceDown || tool === 'hand' || event.button === 1) {
      event.preventDefault();
      start(event, { kind: 'pan', view });
      setPanning(true);
      return;
    }
    const handle = (target.closest<HTMLElement>('[data-handle]')?.dataset.handle as Handle | undefined) ?? null;
    if (tool === 'crop') {
      const inside = crop && point[0] >= crop.x && point[0] <= crop.x + crop.w && point[1] >= crop.y && point[1] <= crop.y + crop.h;
      if (crop && (handle || inside)) start(event, { kind: 'crop', start: crop, handle });
    } else if (tool === 'select') {
      const picked = layerOf(picture, selected);
      if (handle && picked) {
        start(event, { kind: 'resize', layer: picked, handle });
        return;
      }
      const hit = hitLayer(picture, point[0], point[1], 5 / zoom);
      onSelect(hit?.id ?? null);
      if (hit) start(event, { kind: 'move', layer: hit, box: outlineOf(hit) });
    } else if (drawing) {
      const brush = onStrokeStart();
      if (!brush) {
        start(event, { kind: 'blocked' });
        return;
      }
      const stroke: Stroke = { erase: tool === 'eraser', color: brush.color, size: brushSize / layerScale(brush.target), points: [toLayer(brush.target, ...point)] };
      start(event, { kind: 'stroke', target: brush.target, fresh: brush.fresh, stroke });
      setPreview({ kind: 'stroke', live: { layer: brush.target.id, stroke }, fresh: brush.fresh });
    } else if (tool === 'shape') start(event, { kind: 'shape', from: point });
    else if (tool === 'text') start(event, { kind: 'text' });
  };

  /** 붙을 곳 — 그림의 변과 다른 레이어 */
  const anchors = (moving: string): Rect[] => [{ x: 0, y: 0, w: picture.w, h: picture.h }, ...picture.layers.filter((layer) => layer.id !== moving && !layer.hidden).map(outlineOf)];

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const { sx, sy } = local(event);
    if (ring.current) ring.current.style.translate = `${sx}px ${sy}px`;
    const now = drag.current;
    if (!now) return;
    if (Math.hypot(sx - now.sx, sy - now.sy) >= CLICK_PX) now.moved = true;
    const [dx, dy] = [(sx - now.sx) / zoom, (sy - now.sy) / zoom];

    if (now.kind === 'pan') onView({ ...now.view, x: now.view.x + sx - now.sx, y: now.view.y + sy - now.sy });
    else if (now.kind === 'stroke') {
      // 한 프레임에 묶인 중간 점까지 — 빠르게 그어도 모서리가 생기지 않는다
      const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
      const gap = 1.5 / zoom / layerScale(now.target);
      const points = (events.length ? events : [event]).reduce<readonly Point[]>((all, item) => addPoint(all, toLayer(now.target, ...pointAt(item)), gap), now.stroke.points);
      if (points === now.stroke.points) return;
      now.stroke = { ...now.stroke, points };
      setPreview({ kind: 'stroke', live: { layer: now.target.id, stroke: now.stroke }, fresh: now.fresh });
    } else if (!now.moved) return;
    else if (now.kind === 'blocked') {
      finish();
      onStrokeBlocked();
    } else if (now.kind === 'move') {
      const moved = { ...now.box, x: now.box.x + dx, y: now.box.y + dy };
      const snap = event.altKey ? { dx: 0, dy: 0, guides: [] } : snapToRects(moved, anchors(now.layer.id), SNAP_PX / zoom);
      const rect = { ...pickRect(now.layer), x: Math.round(now.layer.x + dx + snap.dx), y: Math.round(now.layer.y + dy + snap.dy) };
      setPreview({ kind: 'layer', id: now.layer.id, rect, guides: snap.guides });
    } else if (now.kind === 'resize') {
      const { layer, handle } = now;
      // 그림은 비율을 지키는 것이 보통, 도형은 Shift를 눌렀을 때
      const ratio = !isLine(layer) && layer.kind !== 'text' && (layer.kind === 'image') !== event.shiftKey ? layer.w / layer.h : null;
      const rect = roundRect(resizeRect(layer, handle, dx, dy, { min: isLine(layer) ? 0 : 8, ratio }));
      if (layer.kind === 'text') rect.h = textHeight({ ...layer, w: rect.w });
      setPreview({ kind: 'layer', id: layer.id, rect: layer.kind === 'text' ? { ...rect, y: layer.y } : rect, guides: [] });
    } else if (now.kind === 'crop') {
      onCrop(now.handle ? resizeCrop(now.start, now.handle, dx, dy, picture, cropRatio) : keepInside({ ...now.start, x: now.start.x + dx, y: now.start.y + dy }, picture));
    } else if (now.kind === 'shape') setPreview({ kind: 'shape', layer: makeShape(now.from, shapeEnd(now.from, event)) });
  };

  const shapeEnd = (from: Point, event: ReactPointerEvent<HTMLDivElement>): Point => {
    const to = pointAt(event);
    return event.shiftKey ? constrain(from, to, isLine(makeShape(from, to))) : to;
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const now = drag.current;
    if (!now) return;
    const shown = preview;
    finish();
    if (now.kind === 'stroke') onStroke(now.target.id, now.stroke, now.fresh);
    else if (now.kind === 'blocked') onStrokeBlocked();
    else if (now.kind === 'shape') onShape(now.from, now.moved ? shapeEnd(now.from, event) : null);
    else if (now.kind === 'text') {
      const point = pointAt(event);
      const hit = hitLayer(picture, point[0], point[1]);
      if (hit?.kind === 'text') onEdit(hit.id);
      else onText(point);
    } else if (shown?.kind === 'layer') onPlace(shown.id, shown.rect, now.kind === 'move' ? '옮기기' : '크기 바꾸기');
  };

  /* ---- 그리기 ---------------------------------------------------------------- */
  let shown = picture;
  if (preview?.kind === 'layer') shown = patchLayer(picture, preview.id, preview.rect);
  else if (preview?.kind === 'shape') shown = addLayer(picture, preview.layer, selected);
  else if (preview?.kind === 'stroke' && preview.fresh) shown = addLayer(picture, preview.fresh, selected);
  const picked = tool === 'select' && !editing ? layerOf(shown, selected) : undefined;
  const ringSize = Math.max(3, brushSize * zoom);
  const cursorAt = cursor && drawing ? { x: cursor[0] * zoom + view.x, y: cursor[1] * zoom + view.y } : null;

  return (
    <div
      ref={viewportRef}
      className="image-editor-viewport"
      data-tool={tool}
      data-panning={panning || spaceDown || tool === 'hand' ? '' : undefined}
      tabIndex={0}
      role="region"
      aria-roledescription="그림 편집"
      aria-label={label}
      aria-describedby={hintId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={cancel}
      onDoubleClick={(event) => {
        if (tool !== 'select' || (event.target as Element).closest('[data-ui], textarea')) return;
        const point = pointAt(event);
        const hit = hitLayer(picture, point[0], point[1], 5 / zoom);
        if (hit?.kind === 'text') onEdit(hit.id);
      }}
    >
      <div className="image-editor-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${zoom})`, '--image-editor-px': `${1 / zoom}px` } as CSSProperties}>
        <div className="image-editor-paper" style={{ width: picture.w, height: picture.h }}>
          {!compare && <PictureCanvas picture={shown} live={preview?.kind === 'stroke' ? preview.live : null} draft={draft} skip={editing?.id} version={version} />}
          {crop && <div className="image-editor-crop" style={{ left: crop.x, top: crop.y, width: crop.w, height: crop.h }} aria-hidden="true" />}
        </div>
        {picked && !compare && <TransformBox rect={outlineOf(picked)} zoom={zoom} handles={preview?.kind === 'layer' ? [] : handlesFor(picked)} />}
        {crop && <TransformBox rect={crop} zoom={zoom} handles={cropRatio ? CORNERS : undefined} />}
        {preview?.kind === 'layer' && <GuideLines guides={preview.guides} zoom={zoom} />}
        {editing && (
          <TextField
            key={editing.id}
            layer={editing}
            zoom={zoom}
            onEnd={onEditEnd}
            onOutside={(target) => {
              closedText.current = Boolean(viewportRef.current?.contains(target) && !target.closest('[data-ui]'));
            }}
          />
        )}
      </div>

      {compare && (
        <Diff
          data-ui=""
          className="image-editor-compare"
          style={{ left: view.x, top: view.y, width: picture.w * zoom, height: picture.h * zoom }}
          label="보정 전후 비교"
          handle="arrows"
          beforeLabel="전"
          afterLabel="후"
          before={<PictureCanvas picture={before} version={version} />}
          after={<PictureCanvas picture={picture} draft={draft} version={version} />}
        />
      )}
      {drawing && !compare && <span ref={ring} className="image-editor-ring" style={{ width: ringSize, height: ringSize, margin: -ringSize / 2 }} aria-hidden="true" />}
      {cursorAt && (
        <span
          className="image-editor-ring image-editor-ring-key"
          style={{ width: ringSize, height: ringSize, margin: -ringSize / 2, translate: `${cursorAt.x}px ${cursorAt.y}px` }}
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  );
}

/** 그림 위에서 바로 쓰는 글 칸 — 그려질 글과 같은 글꼴 · 줄 높이 */
function TextField({
  layer,
  zoom,
  onEnd,
  onOutside,
}: {
  layer: TextLayer;
  zoom: number;
  onEnd: (text: string, keepFocus: boolean) => void;
  /** 칸과 글 옵션 밖을 눌러 마쳤다 */
  onOutside: (target: Element) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  /** Escape로 마친 뒤 사라지며 오는 blur가 한 번 더 저장하지 않게 */
  const done = useRef(false);
  const grow = () => {
    const field = ref.current;
    if (!field) return;
    field.style.height = '0';
    field.style.height = `${field.scrollHeight}px`;
  };
  useLayoutEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.select();
  }, []);
  useLayoutEffect(grow, [layer.size, layer.w, layer.bold]);
  const end = (keepFocus: boolean) => {
    if (done.current) return;
    done.current = true;
    onEnd(ref.current?.value ?? '', keepFocus);
  };
  /* 글 옵션(색 · 크기)을 만지는 동안에는 포커스가 없어 blur가 오지 않는다 — 밖을 누르면 여기서 마친다 */
  const latest = useRef({ end, onOutside });
  latest.current = { end, onOutside };
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element;
      if (target === ref.current || target.closest('[data-text-options]')) return;
      latest.current.onOutside(target);
      latest.current.end(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);
  return (
    <textarea
      ref={ref}
      className="image-editor-text"
      style={{
        left: layer.x,
        top: layer.y,
        width: layer.w,
        color: layer.color,
        fontFamily: TEXT_FONT,
        fontSize: layer.size,
        fontWeight: layer.bold ? 700 : 500,
        lineHeight: LINE_HEIGHT,
        textAlign: layer.align,
        outlineWidth: 1.5 / zoom,
        outlineOffset: 4 / zoom,
      }}
      aria-label="그림에 넣을 글. Esc나 Ctrl+Enter로 마침"
      placeholder="글을 입력하세요"
      defaultValue={layer.text}
      onInput={grow}
      onBlur={(event) => {
        // 글 색 · 크기를 바꾸러 간 것이면 계속 고친다
        if (event.relatedTarget instanceof Element && event.relatedTarget.closest('[data-text-options]')) return;
        end(false);
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
          event.preventDefault();
          end(true);
        }
      }}
    />
  );
}
