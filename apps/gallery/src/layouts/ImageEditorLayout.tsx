import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from 'react';
import { Button, Drawer, Dropdown, EmptyState, FileInput, Icon, Modal, ShortcutList, Tabs, ZoomControl, type DropdownItem } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { fitView, toWorld, zoomAt, type Rect, type View } from '../shared/canvas';
import { useHistory } from '../shared/history';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { useElementSize, useElementWidth } from '../shared/size';
import { notify } from '../shared/toast';
import { EditorBar } from './editor-bar';
import { SAMPLES, type SampleId } from './image-editor-art';
import { IMAGE_ZOOM, ImageEditorCanvas } from './image-editor-canvas';
import { ExportDialog, IMAGE_SHORTCUTS, OpenDialog } from './image-editor-dialogs';
import {
  LINE_HEIGHT,
  SHAPES,
  addLayer,
  addStroke,
  brushTarget,
  cropPicture,
  duplicateLayer,
  eraseTarget,
  fitRatio,
  flipLayer,
  gradeTarget,
  imageLayer,
  importRect,
  isLine,
  keepInside,
  layerName,
  layerOf,
  layerScale,
  layerTitle,
  moveLayer,
  paintLayer,
  ratioValue,
  removeLayer,
  replaceLayer,
  shapeLayer,
  textLayer,
  toLayer,
  turnLayer,
  type ImageLayer,
  type Layer,
  type PaintLayer,
  type Picture,
  type Point,
  type ShapeKind,
  type ShapeStyle,
  type Stroke,
  type TextLayer,
  type TextStyle,
  type Tool,
} from './image-editor-model';
import { AdjustPanel, HistoryPanel, LayersPanel, layerDomId } from './image-editor-panels';
import { loadImage, releasePixels, sampleAsset, textHeight } from './image-editor-render';
import { BRUSH_RANGE, ImageEditorTools, PAINT_COLORS, TOOLS, ToolOptions } from './image-editor-tools';
import './image-editor.css';

/**
 * NW-L-IMAGE-EDITOR — 도구 · 편집기. 사진을 자르고 보정하고 그 위에 그리고 써서 실제 파일로 저장한다.
 * 왼쪽 도구(선택 · 화면 이동 · 자르기 · 붓 · 지우개 · 글 · 도형), 가운데 캔버스와 위쪽 도구 옵션,
 * 오른쪽 탭: 레이어(순서 · 보이기 · 잠금 · 불투명도 · 섞기) · 보정(밝기 · 대비 · 채도 · 색온도 · 필터) · 작업 내역.
 * 화면과 내보낸 파일은 같은 그리기(image-editor-render.ts)라서 보이는 대로 저장된다. 모델 image-editor-model.ts ·
 * 색 계산 image-editor-color.ts에는 React가 없고 테스트가 있다.
 * 예제 그림은 코드로 그린다. 내 그림은 이 브라우저 안에서만 열리고 아무 데도 보내지 않는다.
 * 1000px 이하에서 옆 칸이 서랍으로, 760px 이하에서 도구가 아래로 간다.
 */

interface Doc {
  title: string;
  picture: Picture;
}

/** 글 레이어의 높이는 글이 정한다 */
const settleText = (layer: Layer): Layer => (layer.kind === 'text' ? { ...layer, h: textHeight(layer) } : layer);

function openSample(id: SampleId): Doc {
  const sample = SAMPLES.find((item) => item.id === id)!;
  const photo = { ...imageLayer(newId('layer'), sample.title, sampleAsset(id), sample.w, sample.h), locked: true };
  return { title: sample.title, picture: { w: sample.w, h: sample.h, layers: [photo] } };
}

/** 처음 보이는 문서 — 사진 위에 테두리와 글이 얹혀 있다 */
function firstDoc(): Doc {
  const { title, picture } = openSample('lake');
  const frame = shapeLayer(newId('layer'), '테두리', 'rect', [40, 40], [picture.w - 40, picture.h - 40], { color: '#ffffff', fill: false, stroke: 3 });
  const text = textLayer(newId('layer'), { x: 84, y: 84, w: 620, h: 0 }, '천천히, 저녁까지', { size: 76, color: '#ffffff', bold: true, align: 'left' });
  return { title, picture: { ...picture, layers: [...picture.layers, { ...frame, opacity: 70 }, settleText(text)] } };
}

const ARROWS: Record<string, Point> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const TEXT_W = 480;
/** 키보드 붓이 한 번에 가는 거리(그림 px) */
const BRUSH_STEP = 12;

/** 보정 슬라이더를 멈추고 원래 크기로 다시 그리기까지(ms) — 손을 뗐을 때, 떼는 이벤트가 없을 때(보조 기술) */
const SHARPEN_MS = { settled: 120, idle: 600 };

const imageFile = (files: FileList | null | undefined) => {
  const all = [...(files ?? [])];
  return all.find((file) => file.type.startsWith('image/')) ?? all[0];
};

export function ImageEditorLayout() {
  const uid = useId().replace(/:/g, '');
  const history = useHistory<Doc>(firstDoc);
  const { title, picture } = history.value;
  const [selectedRaw, setSelected] = useState<string | null>(null);
  const [tool, setToolState] = useState<Tool>('select');
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [brush, setBrush] = useState<{ color: string; size: number }>({ color: PAINT_COLORS[4].color, size: 18 });
  const [eraser, setEraser] = useState(40);
  const [textStyle, setTextStyle] = useState<TextStyle>({ color: PAINT_COLORS[0].color, size: 64, bold: true, align: 'left' });
  const [shape, setShape] = useState<ShapeKind>('rect');
  const [shapeStyle, setShapeStyle] = useState<ShapeStyle>({ color: PAINT_COLORS[2].color, fill: false, stroke: 8 });
  const [ratio, setRatio] = useState('free');
  const [cropRaw, setCrop] = useState<Rect | null>(null);
  /** 아직 그림에 없는 새 글 — 내용이 있어야 레이어가 된다 */
  const [draft, setDraft] = useState<TextLayer | null>(null);
  const [editingRaw, setEditing] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  /** 보정 슬라이더를 끄는 중인 레이어 */
  const [sliding, setSliding] = useState<string | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [panel, setPanel] = useState('layers');
  const [panelOpen, setPanelOpen] = useState(false);
  const [dialog, setDialog] = useState<'open' | 'export' | 'help' | null>(null);
  /** 읽고 있는 파일 수 — 여러 개가 겹칠 수 있다 */
  const [loading, setLoading] = useState(0);
  const [dropping, setDropping] = useState(false);
  const [version, setVersion] = useState(0);
  const [announcement, announce] = useAnnouncer();

  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileMode = useRef<'open' | 'layer'>('layer');
  /** 손으로 옮기거나 확대하기 전까지는 화면 크기를 따라 맞춘다 */
  const autoFit = useRef(true);
  /** 키보드로 이어 긋는 중인 자국 */
  const keyStroke = useRef<{ base: Picture; layer: ImageLayer | PaintLayer; stroke: Stroke; merge: string } | null>(null);

  const sharpenTimer = useRef(0);
  /** 파일을 읽는 동안 화면을 떠났으면 결과를 버린다 */
  const alive = useRef(false);

  const width = useElementWidth(rootRef);
  const compact = width <= 1000;
  const docked = width <= 760;
  const size = useElementSize(viewportRef, { width: 0, height: 0 });

  /* 되돌리기로 사라진 레이어는 고른 것 · 고치는 것에서 빠진다 */
  const selected = layerOf(picture, selectedRaw) ? selectedRaw : null;
  const picked = layerOf(picture, selected);
  const editingLayer = layerOf(picture, editingRaw);
  const editing = draft ?? (editingLayer?.kind === 'text' ? editingLayer : null);
  const cropRatio = ratioValue(picture, ratio);
  const crop = tool === 'crop' ? keepInside(cropRaw ?? { x: 0, y: 0, w: picture.w, h: picture.h }, picture) : null;
  const grading = gradeTarget(picture, selected);

  /* 기록에서 사라진 그림의 픽셀을 놓는다. 넣기와 그리기 사이에 끼어들지 않게 layout effect */
  const { steps } = history;
  useLayoutEffect(() => releasePixels(steps.map((step) => step.value.picture), picture), [steps, picture]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(sharpenTimer.current);
      releasePixels([], null);
    };
  }, []);

  /* ---- 보기 ----------------------------------------------------------------- */
  const fitted = useCallback(
    (w: number, h: number): View => {
      // 떠 있는 막대(위 옵션 · 왼쪽이나 아래 도구 · 확대)가 그림을 덮지 않게 비운다
      const { top, bottom, left, padding } = docked ? { top: 60, bottom: 68, left: 0, padding: 12 } : { top: 56, bottom: 56, left: 52, padding: 12 };
      const next = fitView({ x: 0, y: 0, w, h }, size.width - left, size.height - top - bottom, { padding, max: 1, range: IMAGE_ZOOM });
      return { ...next, x: next.x + left, y: next.y + top };
    },
    [docked, size.width, size.height],
  );
  const pictureSize = `${picture.w}x${picture.h}`;
  const fittedSize = useRef('');
  useEffect(() => {
    if (size.width <= 0) return;
    // 자르기 · 돌리기 · 되돌리기로 그림 크기가 바뀌면 배율을 만졌어도 다시 맞춘다
    if (!autoFit.current && fittedSize.current === pictureSize) return;
    fittedSize.current = pictureSize;
    autoFit.current = true;
    setView(fitted(picture.w, picture.h));
  }, [fitted, pictureSize, picture.w, picture.h, size.width]);

  const changeView = useCallback((next: View) => {
    autoFit.current = false;
    setView(next);
  }, []);
  const zoomTo = (zoom: number) => {
    const next = zoomAt(view, zoom, size.width / 2, size.height / 2, IMAGE_ZOOM);
    changeView(next);
    announce(`${Math.round(next.zoom * 100)}%`);
  };
  const fit = () => {
    autoFit.current = true;
    const next = fitted(picture.w, picture.h);
    setView(next);
    announce(`화면에 맞춤 — ${Math.round(next.zoom * 100)}%`);
  };

  /* 글꼴은 쓰는 글자만 늦게 온다 — 오면 다시 그린다 */
  const letters = [...picture.layers, ...(draft ? [draft] : [])].map((layer) => (layer.kind === 'text' ? layer.text : '')).join('');
  useEffect(() => {
    if (!letters || !document.fonts) return undefined;
    let stale = false;
    Promise.all([500, 700].map((weight) => document.fonts.load(`${weight} 32px 'Pretendard Variable'`, letters))).then(
      () => !stale && setVersion((value) => value + 1),
      () => undefined,
    );
    return () => {
      stale = true;
    };
  }, [letters]);

  useEffect(() => {
    const release = () => setSpaceDown(false);
    window.addEventListener('blur', release);
    return () => window.removeEventListener('blur', release);
  }, []);

  const focusCanvas = () => requestAnimationFrame(() => viewportRef.current?.focus({ preventScroll: true }));
  const focusLayer = (id: string | null) =>
    requestAnimationFrame(() => {
      const row = id && document.getElementById(layerDomId(uid, id));
      if (row) row.focus();
      else viewportRef.current?.focus({ preventScroll: true });
    });

  /* ---- 바꾸기 ---------------------------------------------------------------- */
  const commit = (next: Picture | ((picture: Picture) => Picture), label: string, merge?: string) =>
    history.commit(
      (doc) => {
        const value = typeof next === 'function' ? next(doc.picture) : next;
        return value === doc.picture ? doc : { ...doc, picture: value };
      },
      label,
      { merge },
    );
  const patch = (id: string, change: Partial<Layer>, label: string, merge?: string) =>
    commit(
      (value) => {
        const layer = layerOf(value, id);
        // 바뀐 것이 없으면 되돌리기 단계를 만들지 않는다(제자리에 놓기, 같은 필터 다시 누르기)
        if (!layer || (Object.keys(change) as (keyof Layer)[]).every((key) => layer[key] === change[key])) return value;
        return replaceLayer(value, settleText({ ...layer, ...change } as Layer));
      },
      label,
      merge,
    );
  const sharpenAfter = (ms: number) => {
    window.clearTimeout(sharpenTimer.current);
    sharpenTimer.current = window.setTimeout(() => setSliding(null), ms);
  };
  const place = (id: string, rect: Rect, label: string, merge?: string) => {
    patch(id, rect, label, merge);
    announce(label === '옮기기' ? `가로 ${Math.round(rect.x)}, 세로 ${Math.round(rect.y)}로 옮겼어요.` : `크기 ${Math.round(rect.w)} × ${Math.round(rect.h)}`);
  };
  const put = (layer: Layer, label: string) => {
    commit((value) => addLayer(value, layer, selected), label);
    setSelected(layer.id);
    announce(`${layerTitle(layer)} 레이어를 넣었어요.`);
    setToolState('select');
  };
  const select = (id: string | null) => {
    setSelected(id);
    const layer = layerOf(picture, id);
    if (layer && id !== selected) announce(`${layerTitle(layer)} 레이어를 골랐어요.`);
  };

  const setTool = (next: Tool) => {
    setCompare(false);
    setCursor(null);
    if (next === 'crop') setCrop(fitRatio({ x: 0, y: 0, w: picture.w, h: picture.h }, cropRatio));
    if (next !== tool) announce(`${TOOLS.find((item) => item.tool === next)?.label} 도구`);
    setToolState(next);
  };
  const toggleCompare = () => {
    if (!compare && tool === 'crop') setToolState('select');
    setCompare(!compare);
    announce(compare ? '비교를 마쳤어요.' : '보정 전후를 나란히 봐요. 가운데 손잡이를 끌어 보세요.');
  };

  const remove = (id: string | null) => {
    const layer = layerOf(picture, id);
    if (!id || !layer) return;
    if (layer.locked) {
      announce('잠긴 레이어예요. 잠금을 풀고 지워 주세요.');
      notify.warning('잠금을 풀고 지워 주세요.', { title: '잠긴 레이어예요' });
      return;
    }
    const result = removeLayer(picture, id);
    const fromList = Boolean(document.activeElement?.closest('.image-editor-panel'));
    commit(result.picture, '레이어 지우기');
    setSelected(result.next);
    announce(`${josa(layerTitle(layer), '을/를')} 지웠어요. Ctrl+Z로 되돌릴 수 있어요.`);
    if (fromList) focusLayer(result.next);
    else focusCanvas();
  };
  const copy = (id: string | null) => {
    const result = id ? duplicateLayer(picture, id, newId) : null;
    if (!result?.id) return;
    commit(result.picture, '레이어 복제');
    setSelected(result.id);
    announce('레이어를 복제했어요.');
  };
  const undo = () => {
    const label = history.undo();
    if (label) announce(`되돌렸어요 — ${label}`);
  };
  const redo = () => {
    const label = history.redo();
    if (label) announce(`다시 했어요 — ${label}`);
  };

  /* ---- 붓 · 지우개 ------------------------------------------------------------- */
  const startStroke = () => {
    if (tool === 'eraser') {
      const { layer } = eraseTarget(picture, selected);
      return layer && { target: layer, fresh: null, color: brush.color };
    }
    const target = brushTarget(picture, selected);
    if (target) return { target, fresh: null, color: brush.color };
    const fresh = paintLayer(newId('layer'), layerName(picture, '붓'), picture);
    return { target: fresh, fresh, color: brush.color };
  };
  const warnStroke = () => {
    const { problem } = eraseTarget(picture, selected);
    if (!problem) return;
    announce(problem);
    notify.warning(problem, { title: '여기는 지울 수 없어요' });
  };
  const strokeLabel = tool === 'eraser' ? '지우개' : '붓';
  const finishStroke = (id: string, stroke: Stroke, fresh: PaintLayer | null) => {
    commit((value) => addStroke(fresh ? addLayer(value, fresh, selected) : value, id, stroke), strokeLabel);
    setSelected(id);
  };
  /** 화살표로 붓 자리를 옮기고, Shift를 누른 채면 긋는다 */
  const moveCursor = ([dx, dy]: Point, draw: boolean) => {
    const from = cursor ?? [picture.w / 2, picture.h / 2];
    const to: Point = [Math.min(picture.w, Math.max(0, from[0] + dx * BRUSH_STEP)), Math.min(picture.h, Math.max(0, from[1] + dy * BRUSH_STEP))];
    setCursor(to);
    if (!draw) {
      keyStroke.current = null;
      return;
    }
    if (!keyStroke.current) {
      const start = startStroke();
      if (!start) return warnStroke();
      const stroke = { erase: tool === 'eraser', color: start.color, size: (tool === 'eraser' ? eraser : brush.size) / layerScale(start.target), points: [toLayer(start.target, ...from)] };
      keyStroke.current = { base: start.fresh ? addLayer(picture, start.fresh, selected) : picture, layer: start.target, stroke, merge: newId('stroke') };
      setSelected(start.target.id);
    }
    const now = keyStroke.current;
    now.stroke = { ...now.stroke, points: [...now.stroke.points, toLayer(now.layer, ...to)] };
    commit(addStroke(now.base, now.layer.id, now.stroke), strokeLabel, now.merge);
  };

  /* ---- 글 · 도형 --------------------------------------------------------------- */
  const startText = ([x, y]: Point) => {
    const w = Math.max(120, Math.min(TEXT_W, Math.round(picture.w - x - 16)));
    const h = Math.round(textStyle.size * LINE_HEIGHT);
    setDraft(textLayer(newId('layer'), { x: Math.round(x), y: Math.round(y - h / 2), w, h }, '', textStyle));
    announce('글을 입력하세요. Esc로 마칩니다.');
  };
  const finishText = (text: string, keepFocus: boolean) => {
    if (draft) {
      setDraft(null);
      if (text.trim()) put(settleText({ ...draft, text }), '글 넣기');
    } else if (editing) {
      setEditing(null);
      if (!text.trim()) remove(editing.id);
      else if (text !== editing.text) patch(editing.id, { text }, '글 고치기');
    }
    if (keepFocus) focusCanvas();
  };
  const changeText = (change: Partial<TextStyle>) => {
    setTextStyle((style) => ({ ...style, ...change }));
    if (draft) setDraft({ ...draft, ...change });
    else if (editing) patch(editing.id, change, '글 모양', `style:${editing.id}`);
  };
  const edit = (id: string) => {
    const layer = layerOf(picture, id);
    if (layer?.kind !== 'text') return;
    if (layer.locked) {
      announce('잠긴 레이어예요. 잠금을 풀고 고쳐 주세요.');
      return;
    }
    setSelected(id);
    setEditing(id);
  };
  const shapeName = SHAPES.find((item) => item.value === shape)!.label;
  const makeShape = (from: Point, to: Point) => shapeLayer('draft', layerName(picture, shapeName), shape, from, to, shapeStyle);
  const finishShape = (from: Point, to: Point | null) => {
    const line = isLine(makeShape(from, from));
    // 누르기만 했으면 그 자리를 가운데로 보통 크기
    const [w, h] = [picture.w / 5, line ? 0 : picture.w / 7.5];
    const layer = to ? makeShape(from, to) : makeShape([from[0] - w / 2, from[1] - h / 2], [from[0] + w / 2, from[1] + h / 2]);
    put({ ...layer, id: newId('layer'), x: Math.round(layer.x), y: Math.round(layer.y), w: Math.round(layer.w), h: Math.round(layer.h) }, `${shapeName} 그리기`);
  };

  /* ---- 자르기 · 돌리기 ----------------------------------------------------------- */
  const pickRatio = (id: string) => {
    setRatio(id);
    setCrop(fitRatio({ x: 0, y: 0, w: picture.w, h: picture.h }, ratioValue(picture, id)));
  };
  const applyCrop = () => {
    if (!crop) return;
    const next = cropPicture(picture, crop);
    commit(next, '자르기');
    setToolState('select');
    setCrop(null);
    announce(next === picture ? '자를 곳이 없어 그대로 두었어요.' : `${next.w} × ${next.h}로 잘랐어요.`);
    focusCanvas();
  };
  const cancelCrop = () => {
    setToolState('select');
    setCrop(null);
    announce('자르기를 그만뒀어요.');
    focusCanvas();
  };
  const turn = () => {
    if (!grading) return;
    const next = turnLayer(picture, grading.id);
    commit(next, '돌리기');
    setCrop(fitRatio({ x: 0, y: 0, w: next.w, h: next.h }, ratioValue(next, ratio)));
    announce('오른쪽으로 90° 돌렸어요.');
  };
  const flip = () => {
    if (!grading) return;
    commit((value) => flipLayer(value, grading.id), '뒤집기');
    announce('좌우로 뒤집었어요.');
  };

  /* ---- 열기 ------------------------------------------------------------------- */
  const openDoc = (doc: Doc) => {
    history.commit(doc, `열기 — ${doc.title}`);
    setSelected(null);
    setCompare(false);
    setToolState('select');
    setDialog(null);
    autoFit.current = true;
    setView(fitted(doc.picture.w, doc.picture.h));
    announce(`${josa(doc.title, '을/를')} 열었어요. Ctrl+Z로 앞의 그림으로 돌아가요.`);
  };
  const browse = (mode: 'open' | 'layer') => {
    fileMode.current = mode;
    fileRef.current?.click();
  };
  const bring = async (file: File | undefined, mode: 'open' | 'layer', at?: Point) => {
    if (!file) return;
    setLoading((count) => count + 1);
    try {
      const image = await loadImage(file, newId('asset'));
      if (!alive.current) return;
      // 키보드로 긋던 자국은 얹기 전 그림에서 이어진다 — 여기서 끝내지 않으면 다음 칸에서 얹은 그림이 사라진다
      keyStroke.current = null;
      const note = image.shrunk ? ` 긴 변을 ${Math.max(image.w, image.h)}px로 줄여 열었어요.` : '';
      if (note) notify.info(note.trim());
      if (mode === 'open') {
        openDoc({ title: image.name, picture: { w: image.w, h: image.h, layers: [{ ...imageLayer(newId('layer'), image.name, image.asset, image.w, image.h), locked: true }] } });
      } else {
        // 읽는 동안 바뀌었을 수 있어 지금 그림에 얹는다
        const id = newId('layer');
        commit((value) => addLayer(value, imageLayer(id, layerName(value, image.name), image.asset, image.w, image.h, importRect(value, image.w, image.h, at))), '그림 얹기');
        setSelected(id);
        setToolState('select');
        announce(`${josa(image.name, '을/를')} 맨 위에 얹었어요.`);
      }
    } catch (error) {
      if (!alive.current) return;
      const message = (error as Error).message;
      announce(message);
      notify.error(message, { title: `${josa(file.name, '을/를')} 열지 못했어요` });
    } finally {
      setLoading((count) => count - 1);
    }
  };
  const onDrop = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setDropping(false);
    const file = imageFile(event.dataTransfer.files);
    if (dialog === 'open') {
      void bring(file, 'open');
      return;
    }
    const box = viewportRef.current?.getBoundingClientRect();
    const inside = box && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    const point = inside ? toWorld(view, event.clientX - box.left, event.clientY - box.top) : null;
    void bring(file, 'layer', point ? [point.x, point.y] : undefined);
  };
  const onPaste = (event: ClipboardEvent) => {
    if (isTypingTarget(event.target) || dialog) return;
    const file = imageFile(event.clipboardData.files);
    if (!file) return;
    event.preventDefault();
    void bring(file, 'layer');
  };

  /* ---- 키보드 ------------------------------------------------------------------ */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || dialog) return;
    if (isTypingTarget(event.target)) return;
    const mod = event.ctrlKey || event.metaKey;
    const { code } = event; // 글자 키는 자리로 — 한글 자판에서도 같은 키
    const inCanvas = Boolean(viewportRef.current?.contains(event.target as Node)) && !(event.target as Element).closest('[data-ui]');
    const arrow = ARROWS[event.key];
    const take = (action: () => void) => {
      event.preventDefault();
      action();
    };
    // 다른 일을 하면 키보드로 긋던 자국은 거기서 끝난다
    if (event.key !== 'Shift' && !(arrow && event.shiftKey)) keyStroke.current = null;

    if (mod) {
      if (code === 'KeyZ') take(event.shiftKey ? redo : undo);
      else if (code === 'KeyY') take(redo);
      else if (code === 'KeyD' && selected) take(() => copy(selected));
      return;
    }
    if (event.shiftKey && code === 'Digit1') return take(fit);
    if (code === 'Backslash' && !event.altKey) return take(toggleCompare);

    if (inCanvas && arrow) {
      const far = event.shiftKey ? 10 : 1;
      const [dx, dy] = [arrow[0] * far, arrow[1] * far];
      if (tool === 'brush' || tool === 'eraser') return take(() => moveCursor(arrow, event.shiftKey));
      if (crop && event.altKey)
        return take(() => {
          const w = Math.max(8, Math.min(picture.w - crop.x, crop.w + dx));
          const next = { ...crop, w, h: Math.max(8, Math.min(picture.h - crop.y, crop.h + dy)) };
          // 비율이 있으면 바꾼 쪽에 맞춰 다른 쪽이 따라간다
          if (cropRatio) Object.assign(next, dx ? { h: w / cropRatio } : { w: next.h * cropRatio });
          if (next.x + next.w > picture.w + 0.01 || next.y + next.h > picture.h + 0.01) return;
          setCrop(next);
          announce(`${Math.round(next.w)} × ${Math.round(next.h)}`);
        });
      if (crop) return take(() => setCrop(keepInside({ ...crop, x: crop.x + dx, y: crop.y + dy }, picture)));
      if (picked && !event.altKey)
        return take(() => {
          if (picked.locked) announce('잠긴 레이어예요. 잠금을 풀고 옮겨 주세요.');
          else place(picked.id, { x: picked.x + dx, y: picked.y + dy, w: picked.w, h: picked.h }, '옮기기', `nudge:${picked.id}`);
        });
      return;
    }
    if (event.altKey) return;

    if (inCanvas) {
      if (event.key === ' ') return take(() => setSpaceDown(true));
      if (event.key === 'Enter') {
        const center: Point = [picture.w / 2, picture.h / 2];
        if (tool === 'crop') return take(applyCrop);
        if (tool === 'text') return take(() => startText([center[0] - TEXT_W / 2, center[1]]));
        if (tool === 'shape') return take(() => finishShape(center, null));
        if (picked?.kind === 'text') return take(() => edit(picked.id));
        if (picked && compact) return take(() => setPanelOpen(true));
        return;
      }
      if (event.key === 'PageUp' || event.key === 'PageDown') {
        const { layers } = picture;
        const at = layers.findIndex((layer) => layer.id === selected);
        const next = at < 0 ? layers[layers.length - 1] : layers[at + (event.key === 'PageUp' ? 1 : -1)];
        return take(() => next && select(next.id));
      }
      if (event.key === 'Delete' || event.key === 'Backspace') return take(() => remove(selected));
    }
    if (event.key === 'Escape') {
      if (compare) take(toggleCompare);
      else if (tool === 'crop') take(cancelCrop);
      else if (tool !== 'select') take(() => setTool('select'));
      else if (inCanvas && selected) {
        take(() => {
          setSelected(null);
          announce('고르기를 풀었어요.');
        });
      }
      return;
    }
    if (event.key === '[' || event.key === ']') {
      if (tool !== 'brush' && tool !== 'eraser') return;
      const now = tool === 'brush' ? brush.size : eraser;
      const next = Math.min(BRUSH_RANGE.max, Math.max(BRUSH_RANGE.min, now + (event.key === ']' ? 1 : -1) * (now < 20 ? 2 : 10)));
      return take(() => {
        if (tool === 'brush') setBrush({ ...brush, size: next });
        else setEraser(next);
        announce(`굵기 ${next}`);
      });
    }
    const global: Record<string, () => void> = {
      '?': () => setDialog('help'),
      '+': () => zoomTo(view.zoom * 1.25),
      '=': () => zoomTo(view.zoom * 1.25),
      '-': () => zoomTo(view.zoom / 1.25),
      '0': () => zoomTo(1),
    };
    const next = TOOLS.find((item) => code === `Key${item.key}`);
    if (global[event.key]) take(global[event.key]);
    else if (next && !event.shiftKey) {
      take(() => setTool(next.tool));
      focusCanvas();
    }
  };

  /* ---- 화면 조각 ---------------------------------------------------------------- */
  const erasing = eraseTarget(picture, selected);
  const menu: DropdownItem[] = [
    { key: 'open', label: '그림 열기', icon: <Icon name="image" size={15} />, onClick: () => setDialog('open') },
    { key: 'layer', label: '그림 얹기', icon: <Icon name="image-plus" size={15} />, onClick: () => browse('layer') },
    { key: 'compare', label: compare ? '비교 마치기' : '전후 비교', icon: <Icon name="square-split-horizontal" size={15} />, disabled: !grading, onClick: toggleCompare },
    // 좁으면 떠 있는 확대 막대가 없다
    ...(docked
      ? ([
          { key: 'zoom-line', type: 'divider' },
          { key: 'in', label: '확대', icon: <Icon name="zoom-in" size={15} />, onClick: () => zoomTo(view.zoom * 1.5) },
          { key: 'out', label: '축소', icon: <Icon name="zoom-out" size={15} />, onClick: () => zoomTo(view.zoom / 1.5) },
          { key: 'fit', label: '화면에 맞추기', icon: <Icon name="maximize" size={15} />, onClick: fit },
          { key: 'help-line', type: 'divider' },
        ] satisfies DropdownItem[])
      : []),
    { key: 'help', label: '단축키', icon: <Icon name="command" size={15} />, onClick: () => setDialog('help') },
  ];

  /* 축소판을 그리는 칸이라 열린 탭만 그린다 */
  const side = (
    <Tabs
      fill
      size="sm"
      variant="border"
      justified
      panelSpacing="none"
      listLabel="옆 칸"
      className="image-editor-tabs"
      activeKey={panel}
      onChange={setPanel}
      items={[
        {
          key: 'layers',
          label: '레이어',
          content: panel === 'layers' && (
            <LayersPanel
              picture={picture}
              selected={selected}
              idPrefix={uid}
              version={version}
              onSelect={(id) => {
                select(id);
                if (tool === 'hand') setToolState('select');
              }}
              onMove={(id, to) => commit((value) => moveLayer(value, id, to), '순서 바꾸기')}
              onPatch={patch}
              onPlace={place}
              onSettle={history.seal}
              onImport={() => browse('layer')}
              onDuplicate={copy}
              onDelete={remove}
              onAnnounce={announce}
            />
          ),
        },
        {
          key: 'adjust',
          label: '보정',
          content: panel === 'adjust' && (
            <AdjustPanel
              target={grading}
              onPatch={(id, change, label, merge) => {
                // merge가 있는 것이 슬라이더
                if (merge) {
                  setSliding(id);
                  sharpenAfter(SHARPEN_MS.idle);
                }
                patch(id, change, label, merge);
              }}
              onSettle={() => {
                history.seal();
                sharpenAfter(SHARPEN_MS.settled);
              }}
              compare={compare}
              onCompare={toggleCompare}
              onImport={() => browse('layer')}
            />
          ),
        },
        {
          key: 'history',
          label: '내역',
          content: panel === 'history' && (
            <HistoryPanel
              steps={history.steps}
              index={history.index}
              onJump={(index) => {
                history.jump(index);
                announce(`${history.steps[index].label} 때로 갔어요.`);
              }}
            />
          ),
        },
      ]}
    />
  );

  return (
    <div
      ref={rootRef}
      className="image-editor"
      onKeyDown={onKeyDown}
      onKeyUp={(event) => event.key === ' ' && setSpaceDown(false)}
      onPointerDownCapture={() => {
        keyStroke.current = null;
      }}
      onPaste={onPaste}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setDropping(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={onDrop}
    >
      <EditorBar
        icon="image"
        title={title}
        titleLabel="그림 이름"
        onTitleChange={(next) => history.commit((doc) => ({ ...doc, title: next }), '이름 바꾸기', { merge: 'title' })}
        status={loading ? '여는 중…' : `${picture.w} × ${picture.h}px`}
        history={history}
        onUndo={undo}
        onRedo={redo}
        actions={
          <>
            {compact && (
              <Button size="sm" variant="ghost" leftIcon={<Icon name="layers" size={16} />} aria-expanded={panelOpen} onClick={() => setPanelOpen(true)}>
                <span className="editor-bar-label">레이어 · 보정</span>
              </Button>
            )}
            <Button size="sm" color="primary" leftIcon={<Icon name="download" size={14} />} onClick={() => setDialog('export')}>
              <span className="editor-bar-label">내보내기</span>
            </Button>
            <Dropdown
              size="sm"
              align="end"
              items={menu}
              trigger={
                <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" shape="square" aria-label="그림 메뉴">
                  <Icon name="ellipsis" size={16} />
                </Button>
              }
            />
          </>
        }
      />

      <Drawer fill side="end" size="md" className="image-editor-drawer" open={compact && panelOpen} onOpenChange={setPanelOpen} title={compact ? '레이어 · 보정' : undefined} sidebar={compact ? side : null}>
        <div className="image-editor-body">
          <div className="image-editor-stage">
            <ImageEditorCanvas
              picture={picture}
              view={view}
              onView={changeView}
              tool={tool}
              spaceDown={spaceDown}
              selected={selected}
              onSelect={select}
              onPlace={place}
              brushSize={tool === 'eraser' ? eraser : brush.size}
              onStrokeStart={startStroke}
              onStrokeBlocked={warnStroke}
              onStroke={finishStroke}
              makeShape={makeShape}
              onShape={finishShape}
              onText={startText}
              editing={editing}
              onEdit={edit}
              onEditEnd={finishText}
              crop={crop}
              cropRatio={cropRatio}
              onCrop={setCrop}
              compare={compare}
              draft={sliding}
              cursor={cursor}
              version={version}
              viewportRef={viewportRef}
              hintId={`${uid}-hint`}
              label={`${title} — 레이어 ${picture.layers.length}개${picked ? `, 고른 것 ${layerTitle(picked)}` : ''}`}
            >
              {!picture.layers.length && !draft && (
                <div className="image-editor-empty" data-ui="">
                  <EmptyState
                    variant="card"
                    size="sm"
                    icon={<Icon name="image" />}
                    title="빈 그림이에요"
                    description="사진을 열거나, 붓 · 글 · 도형으로 바로 시작해 보세요."
                    actions={
                      <Button size="sm" color="primary" onClick={() => setDialog('open')}>
                        그림 열기
                      </Button>
                    }
                  />
                </div>
              )}
            </ImageEditorCanvas>
            <ToolOptions
              tool={tool}
              brush={brush}
              onBrush={(change) => setBrush((value) => ({ ...value, ...change }))}
              eraser={eraser}
              onEraser={setEraser}
              eraserNote={erasing.layer ? `‘${layerTitle(erasing.layer)}’에서 지워요` : erasing.problem!}
              text={editing ?? textStyle}
              onText={changeText}
              shape={shape}
              onShape={setShape}
              shapeStyle={shapeStyle}
              onShapeStyle={(change) => setShapeStyle((value) => ({ ...value, ...change }))}
              ratio={ratio}
              onRatio={pickRatio}
              cropSize={crop ? `${Math.round(crop.w)} × ${Math.round(crop.h)}` : ''}
              canTurn={Boolean(grading)}
              onTurn={turn}
              onFlip={flip}
              onCropCancel={cancelCrop}
              onCropApply={applyCrop}
            />
            <ImageEditorTools tool={tool} onTool={setTool} docked={docked} />
            {!docked && <ZoomControl className="image-editor-zoom" zoom={view.zoom} onZoomChange={zoomTo} onFit={fit} min={IMAGE_ZOOM.min} max={IMAGE_ZOOM.max} shortcuts />}
            {dropping && dialog !== 'open' && (
              <div className="image-editor-drop" aria-hidden="true">
                <Icon name="image-plus" size={28} />
                <strong>여기에 놓으면 새 레이어로 얹어요</strong>
              </div>
            )}
          </div>
          {!compact && (
            <aside className="image-editor-side" aria-label="레이어 · 보정 · 작업 내역">
              {side}
            </aside>
          )}
        </div>
      </Drawer>

      <p id={`${uid}-hint`} className="nw-sr-only">
        화살표로 고른 레이어를 옮기고, PageUp · PageDown으로 다른 레이어를 고릅니다. 붓과 지우개는 화살표로 자리를 옮기고 Shift와 함께 누르면 긋습니다. 글과 도형 도구에서는 Enter로 가운데에 넣습니다. 물음표로
        단축키 전체를 봅니다.
      </p>

      <FileInput
        ref={fileRef}
        hidden
        accept="image/*"
        aria-label="그림 파일"
        onChange={(event) => {
          void bring(event.target.files?.[0], fileMode.current);
          event.target.value = '';
        }}
      />

      <OpenDialog open={dialog === 'open'} onClose={() => setDialog(null)} onSample={(id) => openDoc(openSample(id))} onFile={() => browse('open')} />
      <ExportDialog
        open={dialog === 'export'}
        onClose={() => setDialog(null)}
        picture={picture}
        title={title}
        version={version}
        onSaved={(file) => {
          setDialog(null);
          announce(`${josa(file, '을/를')} 저장했어요.`);
          notify.success(file, { title: '그림을 저장했어요' });
        }}
      />
      <Modal open={dialog === 'help'} onClose={() => setDialog(null)} size="md" title="이미지 편집기 단축키">
        <ShortcutList size="sm" groups={IMAGE_SHORTCUTS} />
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
