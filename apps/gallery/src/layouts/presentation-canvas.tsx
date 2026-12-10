import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { bounds, intersects, rectFromPoints, toWorld, useCanvasTouch, useCanvasWheel, type Rect, type View, type ZoomRange } from '../shared/canvas';
import { handleEdges, resizeRect, roundRect, snapToRects, type Guide, type Handle } from '../shared/transform';
import { GuideLines, TransformBox } from './transform-box';
import { ElementBody, SlidePaper, elementBox, textStyle } from './presentation-slide';
import { SLIDE, describe, hasText, patchElements, type Deck, type Slide, type SlideElement, type TextElement } from './presentation-model';

/*
 * 프레젠테이션 캔버스 — 슬라이드 한 장과 그 위의 개체.
 * 포인터: 개체 끌기 = 옮기기(다른 개체 · 슬라이드의 변과 가운데에 붙는 안내선, Alt = 붙지 않기), 손잡이 = 크기(Shift = 비율 지키기, 그림은 반대),
 * 빈 곳 끌기 = 범위 선택, 스페이스 · 가운데 버튼 + 끌기 = 화면 이동, 두 번 누르기 = 글 고치기. 휠 · 두 손가락 = 이동, Ctrl · ⌘ + 휠 · 벌리기 = 확대.
 * 키보드는 레이아웃이 받는다(개체는 Tab으로 가는 버튼).
 */

export const PRESENTATION_ZOOM: ZoomRange = { min: 0.1, max: 4 };

/** 안내선이 붙는 거리(화면 px) */
const SNAP_PX = 6;
/** 같은 개체를 이 시간 안에 두 번 누르면 글 고치기 */
const DOUBLE_MS = 350;

type Drag =
  | { kind: 'pan'; sx: number; sy: number; view: View }
  /** only: 여러 개 가운데 하나를 그냥 눌렀다 — 끌지 않고 떼면 그것만 남긴다 */
  | { kind: 'move'; sx: number; sy: number; ids: string[]; box: Rect; only: string | null }
  | { kind: 'resize'; sx: number; sy: number; id: string; handle: Handle; start: Rect; image: boolean }
  | { kind: 'marquee'; wx: number; wy: number; base: string[] }
  /** 누르기만 — Shift로 고른 것에서 뺐을 때. 이어서 오는 포커스가 다시 고르지 않게 */
  | { kind: 'press' };

type Preview =
  | { kind: 'move'; ids: string[]; dx: number; dy: number; guides: Guide[] }
  | { kind: 'resize'; id: string; rect: Rect; guides: Guide[] }
  | { kind: 'marquee'; rect: Rect }
  | null;

export const elementDomId = (prefix: string, id: string) => `${prefix}-el-${id}`;

/** 글자 크기 · 굵기를 바꾼 글상자에 필요한 높이 — 그려진 글을 새 모양으로 한 번 재고 지운다 */
export function textHeight(prefix: string, element: TextElement): number {
  const body = document.getElementById(elementDomId(prefix, element.id))?.querySelector<HTMLElement>('.presentation-text');
  if (!body) return element.h;
  const copy = body.cloneNode(true) as HTMLElement;
  const { fontSize, fontWeight } = textStyle(element);
  Object.assign(copy.style, { position: 'absolute', visibility: 'hidden', width: `${element.w}px`, fontSize: `${fontSize}px`, fontWeight });
  body.after(copy);
  const height = copy.offsetHeight;
  copy.remove();
  return height;
}

export interface PresentationCanvasProps {
  slide: Slide;
  mode: Deck['mode'];
  view: View;
  onView: (view: View) => void;
  selected: string[];
  onSelect: (ids: string[]) => void;
  editing: string | null;
  onEdit: (id: string | null) => void;
  /** 되돌리기 기록에 남는 바꾸기 — 단계 이름 + 알릴 말 */
  onCommit: (next: Slide, label: string, message?: string) => void;
  onAnnounce: (message: string) => void;
  spaceDown: boolean;
  viewportRef: RefObject<HTMLDivElement>;
  idPrefix: string;
  hintId: string;
  label: string;
  children?: ReactNode;
}

export function PresentationCanvas({
  slide,
  mode,
  view,
  onView,
  selected,
  onSelect,
  editing,
  onEdit,
  onCommit,
  onAnnounce,
  spaceDown,
  viewportRef,
  idPrefix,
  hintId,
  label,
  children,
}: PresentationCanvasProps) {
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<Preview>(null);
  const [panning, setPanning] = useState(false);
  const lastDown = useRef<{ id: string; at: number } | null>(null);
  const refocus = useRef<string | null>(null);
  /** 지금 열린 글 고치기 — Escape 뒤 blur가 한 번 더 저장하지 않게 */
  const editSession = useRef<string | null>(editing);
  useEffect(() => {
    editSession.current = editing;
  }, [editing]);

  useCanvasWheel(viewportRef, view, onView, { range: PRESENTATION_ZOOM });
  /** 누르기 전에 고른 것 — 두 손가락으로 화면을 잡으면 돌려놓는다 */
  const before = useRef(selected);
  useCanvasTouch(
    viewportRef,
    view,
    onView,
    () => {
      drag.current = null;
      lastDown.current = null;
      setPreview(null);
      setPanning(false);
      onSelect(before.current);
    },
    { range: PRESENTATION_ZOOM },
  );

  /* 글을 마치면 그 개체로 포커스(그린 뒤) */
  useEffect(() => {
    const id = refocus.current;
    if (!id || editing === id) return;
    refocus.current = null;
    document.getElementById(elementDomId(idPrefix, id))?.focus({ preventScroll: true });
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

  /** 붙을 곳 — 움직이지 않는 개체와 슬라이드 */
  const anchors = (moving: readonly string[]): Rect[] => [SLIDE, ...slide.elements.filter((element) => !moving.includes(element.id))];

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    before.current = selected;
    if (event.button === 2 || drag.current) return;
    const target = event.target as Element;
    if (target.closest('[data-ui], textarea')) return;
    const { sx, sy } = local(event);
    event.currentTarget.setPointerCapture(event.pointerId);

    if (spaceDown || event.button === 1) {
      event.preventDefault();
      drag.current = { kind: 'pan', sx, sy, view };
      setPanning(true);
      return;
    }
    const handle = target.closest<HTMLElement>('[data-handle]')?.dataset.handle as Handle | undefined;
    if (handle && selected.length === 1) {
      event.preventDefault();
      const element = slide.elements.find((item) => item.id === selected[0]);
      if (element) {
        const start = { x: element.x, y: element.y, w: element.w, h: element.h };
        drag.current = { kind: 'resize', sx, sy, id: element.id, handle, start, image: element.kind === 'image' };
      }
      return;
    }
    const id = target.closest<HTMLElement>('[data-element]')?.dataset.element;
    if (id) {
      const now = performance.now();
      const element = slide.elements.find((item) => item.id === id);
      if (!event.shiftKey && lastDown.current?.id === id && now - lastDown.current.at < DOUBLE_MS && element && hasText(element)) {
        lastDown.current = null;
        event.preventDefault();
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
      const box = bounds(slide.elements.filter((item) => next.includes(item.id)));
      drag.current = next.includes(id) && box ? { kind: 'move', sx, sy, ids: next, box, only: !event.shiftKey && next.length > 1 ? id : null } : { kind: 'press' };
      return;
    }
    // 빈 곳 — 범위 선택. 포커스는 캔버스로(단축키가 계속 닿게)
    event.preventDefault();
    viewportRef.current?.focus({ preventScroll: true });
    if (editing) onEdit(null);
    if (!event.shiftKey) onSelect([]);
    const world = toWorld(view, sx, sy);
    drag.current = { kind: 'marquee', wx: world.x, wy: world.y, base: event.shiftKey ? selected : [] };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const { sx, sy } = local(event);
    const reach = event.altKey ? 0 : SNAP_PX / view.zoom;
    switch (current.kind) {
      case 'pan':
        onView({ ...current.view, x: current.view.x + sx - current.sx, y: current.view.y + sy - current.sy });
        break;
      case 'move': {
        const dx = (sx - current.sx) / view.zoom;
        const dy = (sy - current.sy) / view.zoom;
        // 손이 떨린 만큼은 누르기로 본다
        if (!preview && Math.hypot(sx - current.sx, sy - current.sy) < 3) break;
        const moved = { ...current.box, x: Math.round(current.box.x + dx), y: Math.round(current.box.y + dy) };
        const snap = reach ? snapToRects(moved, anchors(current.ids), reach) : { dx: 0, dy: 0, guides: [] };
        setPreview({ kind: 'move', ids: current.ids, dx: moved.x + snap.dx - current.box.x, dy: moved.y + snap.dy - current.box.y, guides: snap.guides });
        break;
      }
      case 'resize': {
        const dx = (sx - current.sx) / view.zoom;
        const dy = (sy - current.sy) / view.zoom;
        // 그림은 비율을 지키는 것이 보통, 나머지는 Shift를 눌렀을 때
        const ratio = current.image !== event.shiftKey ? current.start.w / current.start.h : null;
        const rect = resizeRect(current.start, current.handle, dx, dy, { ratio });
        const snap = reach && !ratio ? snapToRects(rect, anchors([current.id]), reach, handleEdges(current.handle)) : { dx: 0, dy: 0, guides: [] };
        const fitted = snap.dx || snap.dy ? resizeRect(current.start, current.handle, dx + snap.dx, dy + snap.dy) : rect;
        setPreview({ kind: 'resize', id: current.id, rect: roundRect(fitted), guides: snap.guides });
        break;
      }
      case 'marquee': {
        const world = toWorld(view, sx, sy);
        const rect = rectFromPoints(current.wx, current.wy, world.x, world.y);
        setPreview({ kind: 'marquee', rect });
        const inside = slide.elements.filter((element) => intersects(rect, element)).map((element) => element.id);
        onSelect([...new Set([...current.base, ...inside])]);
        break;
      }
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const ended = drag.current;
    if (!ended) return;
    const shown = preview;
    finishDrag(event);
    if (ended.kind === 'move' && !shown && ended.only) onSelect([ended.only]);
    if (shown?.kind === 'move' && (shown.dx || shown.dy)) {
      const next = patchElements(slide, shown.ids, (element) => ({ x: element.x + shown.dx, y: element.y + shown.dy }));
      onCommit(next, '옮기기', `${shown.ids.length}개를 옮겼어요.`);
    } else if (shown?.kind === 'resize') {
      onCommit(patchElements(slide, [shown.id], () => shown.rect), '크기 바꾸기', `크기 ${shown.rect.w} × ${shown.rect.h}`);
    } else if (shown?.kind === 'marquee' && selected.length) {
      onAnnounce(`${selected.length}개를 골랐어요.`);
    }
  };

  /** 미리보기(끄는 중)를 반영한 개체 */
  const place = (element: SlideElement): SlideElement => {
    if (preview?.kind === 'move' && preview.ids.includes(element.id)) return { ...element, x: element.x + preview.dx, y: element.y + preview.dy };
    if (preview?.kind === 'resize' && preview.id === element.id) return { ...element, ...preview.rect };
    return element;
  };
  const placed = slide.elements.map(place);
  const picked = placed.filter((element) => selected.includes(element.id));
  const guides = preview?.kind === 'move' || preview?.kind === 'resize' ? preview.guides : [];

  const finishEdit = (element: SlideElement, field: HTMLTextAreaElement, keepFocus: boolean) => {
    if (editSession.current !== element.id || !hasText(element)) return;
    editSession.current = null;
    if (field.value !== element.text) {
      // 글이 상자보다 길어졌으면 상자를 늘린다(도형은 그대로)
      const h = element.kind === 'text' ? Math.max(element.h, field.scrollHeight) : element.h;
      onCommit(patchElements(slide, [element.id], () => ({ text: field.value, h })), '글 고치기', '글을 고쳤어요.');
    }
    onEdit(null);
    if (keepFocus) refocus.current = element.id;
  };

  return (
    <div
      ref={viewportRef}
      className="presentation-viewport"
      data-panning={panning || spaceDown ? '' : undefined}
      tabIndex={0}
      role="region"
      aria-roledescription="슬라이드 편집"
      aria-label={label}
      aria-describedby={hintId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={finishDrag}
    >
      <div className="presentation-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
        <SlidePaper slide={slide} mode={mode} className="presentation-paper-edit">
          {placed.map((element) => {
            const isSelected = selected.includes(element.id);
            const isEditing = editing === element.id && hasText(element);
            return (
              <div
                key={element.id}
                id={elementDomId(idPrefix, element.id)}
                data-element={element.id}
                data-kind={element.kind}
                data-editing={isEditing ? '' : undefined}
                className="presentation-element presentation-element-edit"
                style={elementBox(element)}
                role="button"
                tabIndex={0}
                aria-label={describe(element)}
                aria-pressed={isSelected}
                aria-describedby={hintId}
                onFocus={(event) => {
                  if (event.target === event.currentTarget && !isSelected && !drag.current) onSelect([element.id]);
                }}
              >
                {isEditing && hasText(element) ? (
                  <>
                    {element.kind === 'shape' && <ElementBody element={{ ...element, text: '' }} />}
                    <textarea
                      className="presentation-edit"
                      data-shape={element.kind === 'shape' ? '' : undefined}
                      style={textStyle(element)}
                      aria-label={`${describe(element)} — 글 고치기. Esc나 Ctrl+Enter로 마침`}
                      defaultValue={element.text}
                      autoFocus
                      onFocus={(event) => event.currentTarget.select()}
                      onBlur={(event) => finishEdit(element, event.currentTarget, false)}
                      onKeyDown={(event) => {
                        event.stopPropagation();
                        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                        if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
                          event.preventDefault();
                          finishEdit(element, event.currentTarget, true);
                        }
                      }}
                    />
                  </>
                ) : (
                  <ElementBody element={element} placeholder="글을 입력하세요" />
                )}
              </div>
            );
          })}
          {picked.map((element) => (
            <TransformBox key={element.id} rect={element} zoom={view.zoom} handles={picked.length > 1 || editing ? [] : undefined} />
          ))}
          <GuideLines guides={guides} zoom={view.zoom} />
          {preview?.kind === 'marquee' && (
            <span className="presentation-marquee" style={{ left: preview.rect.x, top: preview.rect.y, width: preview.rect.w, height: preview.rect.h, borderWidth: 1 / view.zoom }} />
          )}
        </SlidePaper>
      </div>
      {children}
    </div>
  );
}
