import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { newId } from '../shared/ids';
import {
  KIND,
  MIN_SIZE,
  addItems,
  addLink,
  describe,
  intersects,
  isShapeTool,
  linkEnds,
  moveItems,
  normalize,
  patchItems,
  snap,
  toWorld,
  zoomAt,
  type Board,
  type BoardItem,
  type Rect,
  type ShapeKind,
  type Tool,
  type View,
} from './whiteboard-model';

/*
 * 화이트보드 캔버스 — 점 격자 위의 개체(포스트잇·글상자·도형)와 연결선.
 * 포인터: 빈 곳 끌기 = 범위 선택(선택 도구) / 화면 이동(손 도구·스페이스·가운데 버튼), 개체 끌기 = 옮기기(격자 8px),
 * 오른쪽 아래 손잡이 = 크기, 도형 도구 = 눌러 놓기(끌면 그 크기), 연결선 도구 = 개체에서 개체로 끌기,
 * 같은 개체를 두 번 누르면 글 고치기. 휠 = 이동, Ctrl·⌘ + 휠 = 그 자리 확대/축소.
 * 키보드는 레이아웃이 받는다(개체는 Tab으로 가는 버튼).
 */

type Drag =
  | { kind: 'pan'; sx: number; sy: number; view: View }
  | { kind: 'move'; sx: number; sy: number; ids: string[] }
  | { kind: 'marquee'; wx: number; wy: number; base: string[] }
  | { kind: 'create'; wx: number; wy: number; shape: ShapeKind }
  | { kind: 'resize'; sx: number; sy: number; id: string; start: Rect }
  | { kind: 'link'; from: string };

type Preview =
  | { kind: 'move'; dx: number; dy: number; ids: string[] }
  | { kind: 'marquee'; rect: Rect }
  | { kind: 'create'; rect: Rect; shape: ShapeKind }
  | { kind: 'resize'; id: string; rect: Rect }
  | { kind: 'link'; from: string; x: number; y: number; target: string | null }
  | null;

export interface WhiteboardCanvasProps {
  board: Board;
  view: View;
  onView: (view: View) => void;
  tool: Tool;
  onTool: (tool: Tool) => void;
  selected: string[];
  onSelect: (ids: string[]) => void;
  editing: string | null;
  onEdit: (id: string | null) => void;
  /** 되돌리기 기록에 남는 바꾸기 + 알릴 말 */
  onCommit: (next: Board, message?: string) => void;
  /** 스페이스를 누르고 있는 동안 끌면 화면 이동 */
  spaceDown: boolean;
  viewportRef: RefObject<HTMLDivElement>;
  idPrefix: string;
  hintId: string;
  /** 캔버스 위에 뜨는 것(선택 막대·빈 보드 안내) */
  children?: ReactNode;
}

export const itemDomId = (prefix: string, id: string) => `${prefix}-item-${id}`;

/** 같은 개체를 이 시간 안에 두 번 누르면 글 고치기 */
const DOUBLE_MS = 350;

export function WhiteboardCanvas({
  board,
  view,
  onView,
  tool,
  onTool,
  selected,
  onSelect,
  editing,
  onEdit,
  onCommit,
  spaceDown,
  viewportRef,
  idPrefix,
  hintId,
  children,
}: WhiteboardCanvasProps) {
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<Preview>(null);
  const [panning, setPanning] = useState(false);
  const lastDown = useRef<{ id: string; at: number } | null>(null);
  const refocus = useRef<string | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  /** 지금 열린 글 고치기 — Escape 뒤 blur가 한 번 더 저장하지 않게 */
  const editSession = useRef<string | null>(editing);
  useEffect(() => {
    editSession.current = editing;
  }, [editing]);

  /* 휠: 이동, Ctrl·⌘ + 휠: 확대/축소 — 페이지 스크롤을 막아야 해서 passive가 아닌 리스너 */
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onWheel = (event: WheelEvent) => {
      if ((event.target as Element).closest('textarea')) return;
      event.preventDefault();
      const current = viewRef.current;
      if (event.ctrlKey || event.metaKey) {
        const box = viewport.getBoundingClientRect();
        onView(zoomAt(current, current.zoom * Math.exp(-event.deltaY * 0.0015), event.clientX - box.left, event.clientY - box.top));
      } else {
        onView({ ...current, x: current.x - event.deltaX, y: current.y - event.deltaY });
      }
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [viewportRef, onView]);

  /* 새로 만든 개체로 포커스(그린 뒤) */
  useEffect(() => {
    const id = refocus.current;
    if (!id || editing === id) return;
    refocus.current = null;
    document.getElementById(itemDomId(idPrefix, id))?.focus({ preventScroll: true });
  });

  const local = (event: { clientX: number; clientY: number }) => {
    const box = viewportRef.current!.getBoundingClientRect();
    return { sx: event.clientX - box.left, sy: event.clientY - box.top };
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = null;
    setPreview(null);
    setPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button === 2 || drag.current) return;
    const target = event.target as Element;
    if (target.closest('[data-ui], textarea')) return;
    const { sx, sy } = local(event);
    const world = toWorld(view, sx, sy);
    const itemEl = target.closest<HTMLElement>('[data-item]');
    const id = itemEl?.dataset.item ?? null;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (tool === 'hand' || spaceDown || event.button === 1) {
      event.preventDefault();
      drag.current = { kind: 'pan', sx, sy, view };
      setPanning(true);
      return;
    }
    if (id && target.closest('[data-handle]')) {
      const item = board.items.find((entry) => entry.id === id);
      if (item) drag.current = { kind: 'resize', sx, sy, id, start: { x: item.x, y: item.y, w: item.w, h: item.h } };
      return;
    }
    if (tool === 'connector') {
      if (id) {
        drag.current = { kind: 'link', from: id };
        setPreview({ kind: 'link', from: id, x: world.x, y: world.y, target: null });
      }
      return;
    }
    if (isShapeTool(tool) && !id) {
      event.preventDefault();
      drag.current = { kind: 'create', wx: world.x, wy: world.y, shape: tool };
      return;
    }
    if (id) {
      const now = performance.now();
      if (!event.shiftKey && lastDown.current?.id === id && now - lastDown.current.at < DOUBLE_MS) {
        lastDown.current = null;
        onSelect([id]);
        onEdit(id);
        finishDrag(event);
        return;
      }
      lastDown.current = { id, at: now };
      let next = selected;
      if (event.shiftKey) next = selected.includes(id) ? selected.filter((key) => key !== id) : [...selected, id];
      else if (!selected.includes(id)) next = [id];
      onSelect(next);
      if (next.includes(id)) drag.current = { kind: 'move', sx, sy, ids: next };
      return;
    }
    // 빈 곳 — 범위 선택. 누른 자리로 포커스가 가지 않게(키보드 단축키가 계속 캔버스에 닿게)
    event.preventDefault();
    viewportRef.current?.focus({ preventScroll: true });
    if (editing) onEdit(null);
    if (!event.shiftKey) onSelect([]);
    drag.current = { kind: 'marquee', wx: world.x, wy: world.y, base: event.shiftKey ? selected : [] };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const { sx, sy } = local(event);
    const world = toWorld(view, sx, sy);
    switch (current.kind) {
      case 'pan':
        onView({ ...current.view, x: current.view.x + sx - current.sx, y: current.view.y + sy - current.sy });
        break;
      case 'move': {
        const dx = snap((sx - current.sx) / view.zoom);
        const dy = snap((sy - current.sy) / view.zoom);
        setPreview(dx || dy ? { kind: 'move', dx, dy, ids: current.ids } : null);
        break;
      }
      case 'marquee': {
        const rect = normalize(current.wx, current.wy, world.x, world.y);
        setPreview({ kind: 'marquee', rect });
        const inside = board.items.filter((item) => intersects(rect, item)).map((item) => item.id);
        onSelect([...new Set([...current.base, ...inside])]);
        break;
      }
      case 'create':
        setPreview({ kind: 'create', shape: current.shape, rect: normalize(snap(current.wx), snap(current.wy), snap(world.x), snap(world.y)) });
        break;
      case 'resize': {
        const w = Math.max(MIN_SIZE, snap(current.start.w + (sx - current.sx) / view.zoom));
        const h = Math.max(MIN_SIZE, snap(current.start.h + (sy - current.sy) / view.zoom));
        setPreview({ kind: 'resize', id: current.id, rect: { ...current.start, w, h } });
        break;
      }
      case 'link': {
        const over = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-item]')?.dataset.item ?? null;
        setPreview({ kind: 'link', from: current.from, x: world.x, y: world.y, target: over && over !== current.from ? over : null });
        break;
      }
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const shown = preview;
    finishDrag(event);
    if (current.kind === 'move' && shown?.kind === 'move') {
      onCommit(moveItems(board, current.ids, shown.dx, shown.dy), `${current.ids.length}개를 옮겼어요.`);
    } else if (current.kind === 'resize' && shown?.kind === 'resize') {
      onCommit(patchItems(board, [current.id], () => ({ w: shown.rect.w, h: shown.rect.h })), '크기를 바꿨어요.');
    } else if (current.kind === 'link' && shown?.kind === 'link' && shown.target) {
      const next = addLink(board, { id: newId('link'), from: current.from, to: shown.target });
      const from = board.items.find((item) => item.id === current.from);
      const to = board.items.find((item) => item.id === shown.target);
      onCommit(next, next === board ? '이미 이어져 있어요.' : `${from ? describe(from) : ''}에서 ${to ? describe(to) : ''}(으)로 이었어요.`);
    } else if (current.kind === 'create') {
      const [w, h] = KIND[current.shape].size;
      const drawn = shown?.kind === 'create' && shown.rect.w >= MIN_SIZE / 2 && shown.rect.h >= MIN_SIZE / 2;
      const rect = drawn
        ? { ...shown.rect, w: Math.max(MIN_SIZE, shown.rect.w), h: Math.max(MIN_SIZE, shown.rect.h) }
        : { x: snap(current.wx - w / 2), y: snap(current.wy - h / 2), w, h };
      const item: BoardItem = { id: newId('item'), kind: current.shape, ...rect, text: '', tone: KIND[current.shape].tone };
      onCommit(addItems(board, [item]), `${KIND[current.shape].label}을 놓았어요.`);
      onSelect([item.id]);
      onTool('select');
      onEdit(item.id);
    } else if (current.kind === 'marquee' && shown?.kind === 'marquee') {
      const count = board.items.filter((item) => intersects(shown.rect, item)).length + current.base.length;
      if (count) onCommit(board, `${count}개를 골랐어요.`);
    }
  };

  /** 미리보기(끄는 중)를 반영한 개체 위치·크기 */
  const place = (item: BoardItem): BoardItem => {
    if (preview?.kind === 'move' && preview.ids.includes(item.id)) return { ...item, x: item.x + preview.dx, y: item.y + preview.dy };
    if (preview?.kind === 'resize' && preview.id === item.id) return { ...item, ...preview.rect };
    return item;
  };
  const placed = board.items.map(place);
  const byId = new Map(placed.map((item) => [item.id, item]));
  const single = selected.length === 1 ? selected[0] : null;
  const arrow = `${idPrefix}-arrow`;
  const linkFrom = preview?.kind === 'link' ? byId.get(preview.from) : undefined;
  const linkTarget = preview?.kind === 'link' && preview.target ? byId.get(preview.target) : undefined;

  const finishEdit = (item: BoardItem, value: string, keepFocus: boolean) => {
    if (editSession.current !== item.id) return;
    editSession.current = null;
    if (value !== item.text) onCommit(patchItems(board, [item.id], () => ({ text: value })), '글을 고쳤어요.');
    onEdit(null);
    if (keepFocus) refocus.current = item.id;
  };

  const style = {
    '--whiteboard-x': `${view.x}px`,
    '--whiteboard-y': `${view.y}px`,
    '--whiteboard-zoom': view.zoom,
  } as CSSProperties;

  return (
    <div
      ref={viewportRef}
      className="whiteboard-viewport"
      data-tool={tool}
      data-panning={panning || spaceDown ? '' : undefined}
      style={style}
      tabIndex={-1}
      role="region"
      aria-roledescription="화이트보드"
      aria-label="보드"
      aria-describedby={hintId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={finishDrag}
    >
      <div className="whiteboard-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
        <svg className="whiteboard-links" width="1" height="1" aria-hidden="true">
          <defs>
            <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" />
            </marker>
          </defs>
          {board.links.map((link) => {
            const from = byId.get(link.from);
            const to = byId.get(link.to);
            if (!from || !to) return null;
            const ends = linkEnds(from, to);
            const lit = selected.includes(link.from) || selected.includes(link.to);
            return (
              <line
                key={link.id}
                className={['whiteboard-link', lit ? 'whiteboard-link-lit' : ''].filter(Boolean).join(' ')}
                {...ends}
                markerEnd={`url(#${arrow})`}
              />
            );
          })}
          {linkFrom && preview?.kind === 'link' && (
            <line
              className="whiteboard-link whiteboard-link-draft"
              {...(linkTarget ? linkEnds(linkFrom, linkTarget) : { ...linkEnds(linkFrom, { ...linkFrom, x: preview.x, y: preview.y, w: 0, h: 0 }), x2: preview.x, y2: preview.y })}
              markerEnd={`url(#${arrow})`}
            />
          )}
        </svg>

        {placed.map((item) => {
          const isSelected = selected.includes(item.id);
          const isEditing = editing === item.id;
          const original = board.items.find((entry) => entry.id === item.id)!;
          return (
            <div
              key={item.id}
              id={itemDomId(idPrefix, item.id)}
              data-item={item.id}
              data-kind={item.kind}
              data-tone={item.tone}
              className={[
                'whiteboard-item',
                preview?.kind === 'move' && preview.ids.includes(item.id) ? 'whiteboard-item-dragging' : '',
                linkTarget?.id === item.id ? 'whiteboard-item-target' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ left: item.x, top: item.y, width: item.w, height: item.h }}
              role="button"
              tabIndex={0}
              aria-label={describe(item)}
              aria-pressed={isSelected}
              aria-describedby={hintId}
              onFocus={() => {
                if (!selected.includes(item.id)) onSelect([item.id]);
              }}
            >
              {(item.kind === 'ellipse' || item.kind === 'diamond') && (
                <svg className="whiteboard-shape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {item.kind === 'ellipse' ? (
                    <ellipse cx="50" cy="50" rx="49" ry="49" vectorEffect="non-scaling-stroke" />
                  ) : (
                    <polygon points="50,1 99,50 50,99 1,50" vectorEffect="non-scaling-stroke" />
                  )}
                </svg>
              )}
              {isEditing ? (
                <textarea
                  className="whiteboard-edit"
                  aria-label={`${KIND[item.kind].label} 글 — Esc나 Ctrl+Enter로 마침`}
                  defaultValue={original.text}
                  autoFocus
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={(event) => finishEdit(original, event.currentTarget.value, false)}
                  onKeyDown={(event) => {
                    event.stopPropagation();
                    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                    if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
                      event.preventDefault();
                      const value = event.currentTarget.value;
                      // blur가 한 번 더 부르지 않게 편집을 먼저 끝낸다
                      finishEdit(original, value, true);
                    }
                  }}
                />
              ) : (
                <span className="whiteboard-text">{item.text || (isSelected ? `${KIND[item.kind].label} — 두 번 눌러 글 쓰기` : '')}</span>
              )}
              {single === item.id && !isEditing && <span className="whiteboard-handle" data-handle aria-hidden="true" />}
            </div>
          );
        })}

        {preview?.kind === 'create' && (
          <div
            className="whiteboard-ghost"
            data-kind={preview.shape}
            style={{ left: preview.rect.x, top: preview.rect.y, width: preview.rect.w, height: preview.rect.h }}
            aria-hidden="true"
          />
        )}

        <div className="whiteboard-peer whiteboard-peer-1" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="16" height="16">
            <path d="M1 1l5 14 2-6 6-2z" />
          </svg>
          <span>지유</span>
        </div>
        <div className="whiteboard-peer whiteboard-peer-2" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="16" height="16">
            <path d="M1 1l5 14 2-6 6-2z" />
          </svg>
          <span>도윤</span>
        </div>
      </div>

      {preview?.kind === 'marquee' && (
        <div
          className="whiteboard-marquee"
          aria-hidden="true"
          style={{
            left: preview.rect.x * view.zoom + view.x,
            top: preview.rect.y * view.zoom + view.y,
            width: preview.rect.w * view.zoom,
            height: preview.rect.h * view.zoom,
          }}
        />
      )}
      {!preview && children}
    </div>
  );
}
