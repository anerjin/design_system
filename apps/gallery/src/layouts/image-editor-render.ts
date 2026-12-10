/*
 * 이미지 편집기 그리기 — 화면 · 축소판 · 비교 · 내보내기가 모두 renderPicture 하나를 쓴다(보이는 대로 저장된다).
 * 그림 자료(픽셀)는 되돌리기 기록에 넣지 않고 여기 Map에 열쇠로 둔다. 불러온 파일은 이 탭의 메모리에만 있고,
 * 기록에서 사라지거나 화면을 떠나면 releasePixels가 놓는다.
 */
import { SAMPLES, type SampleId } from './image-editor-art';
import { applyMatrix, gradeMatrix, isPlain, type Adjust, type FilterId, type Matrix } from './image-editor-color';
import { BLENDS, LINE_HEIGHT, lineEnds, wrapText, type ImageLayer, type Layer, type PaintLayer, type Picture, type Stroke, type TextLayer } from './image-editor-model';

type Ctx = CanvasRenderingContext2D;

/** 그림 속 글꼴 — 화면 테마가 바뀌어도 그림은 그대로여야 해서 토큰이 아니라 고정 */
const FONT = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

/** 불러온 그림의 긴 변 한계 — 넘으면 줄여서 연다 */
export const MAX_SIDE = 2560;
export const MAX_BYTES = 30 * 1024 * 1024;

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
}

const context = (canvas: HTMLCanvasElement) => canvas.getContext('2d', { willReadFrequently: true })!;

/* ---- 그림 자료 ------------------------------------------------------------------- */
const assets = new Map<string, HTMLCanvasElement>();
const SAMPLE = 'sample:';

/** 예제 그림의 열쇠. 처음 부를 때 그린다 */
export function sampleAsset(id: SampleId): string {
  const key = `${SAMPLE}${id}`;
  if (!assets.has(key)) {
    const sample = SAMPLES.find((item) => item.id === id)!;
    const canvas = makeCanvas(sample.w, sample.h);
    sample.draw(context(canvas));
    assets.set(key, canvas);
  }
  return key;
}

export interface LoadedImage {
  asset: string;
  name: string;
  w: number;
  h: number;
  /** 너무 커서 줄여 열었다 */
  shrunk: boolean;
}

/** 파일 → 그림 자료. 그림이 아니거나 너무 크면 사람에게 보일 문장으로 던진다 */
export async function loadImage(file: File, key: string): Promise<LoadedImage> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('그림 파일이 아니에요. PNG · JPEG · WebP를 골라 주세요.');
  if (file.size > MAX_BYTES) throw new Error('30MB보다 큰 파일은 열 수 없어요.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('empty');
    const k = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = makeCanvas(image.naturalWidth * k, image.naturalHeight * k);
    const ctx = context(canvas);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    assets.set(key, canvas);
    return { asset: key, name: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || '그림', w: canvas.width, h: canvas.height, shrunk: k < 1 };
  } catch {
    throw new Error('열 수 없는 그림이에요. 파일이 깨졌거나 이 브라우저가 모르는 형식이에요.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 그림마다 작게 줄인 것, 크기별로 한 장 — 보정 슬라이더를 끄는 동안 값마다 큰 그림을 다시 줄이지 않게 */
const small = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

/** w × h를 채우게 줄인다(비율이 다르면 가운데만) */
function shrink(source: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const sizes = small.get(source) ?? new Map<string, HTMLCanvasElement>();
  small.set(source, sizes);
  const kept = sizes.get(`${w}x${h}`);
  if (kept) return kept;
  const canvas = makeCanvas(w, h);
  const ctx = context(canvas);
  const k = Math.max(w / source.width, h / source.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, (w - source.width * k) / 2, (h - source.height * k) / 2, source.width * k, source.height * k);
  sizes.set(`${w}x${h}`, canvas);
  return canvas;
}

/* ---- 보정 · 붓 자국 ----------------------------------------------------------------- */
/** 보정한 그림 — 최근 것 몇 개만(슬라이더를 끄는 동안 값마다 생긴다) */
const graded = new Map<string, HTMLCanvasElement>();
const GRADED_LIMIT = 4;

/** 보정 한 번이 100ms에 가까워지는 크기(픽셀 수). 이보다 큰 그림은 슬라이더를 끄는 동안 긴 변 DRAFT_SIDE로 줄여 계산한다 */
const DRAFT_PIXELS = 2_500_000;
const DRAFT_SIDE = 1280;

function grade(source: HTMLCanvasElement, matrix: Matrix, target: HTMLCanvasElement) {
  target.width = source.width;
  target.height = source.height;
  const ctx = context(target);
  ctx.drawImage(source, 0, 0);
  const pixels = ctx.getImageData(0, 0, target.width, target.height);
  applyMatrix(pixels.data, matrix);
  ctx.putImageData(pixels, 0, 0);
  return target;
}

/** 보정까지 한 그림과 그 열쇠(캔버스는 다른 값에 다시 쓰이므로 같은지는 열쇠로 본다). k는 원래 크기의 몇 배인지 */
function gradedImage(layer: ImageLayer, draft: boolean): { key: string; canvas: HTMLCanvasElement; k: number } | null {
  const full = assets.get(layer.asset);
  if (!full) return null;
  const matrix = gradeMatrix(layer.adjust, layer.filter, layer.amount);
  if (isPlain(matrix)) return { key: layer.asset, canvas: full, k: 1 };
  const k = draft && full.width * full.height > DRAFT_PIXELS ? Math.min(1, DRAFT_SIDE / Math.max(full.width, full.height)) : 1;
  const source = k < 1 ? shrink(full, Math.max(1, Math.round(full.width * k)), Math.max(1, Math.round(full.height * k))) : full;
  const key = `${layer.asset}|${k}|${matrix.map((value) => value.toFixed(4)).join()}`;
  let canvas = graded.get(key);
  graded.delete(key);
  if (!canvas) {
    // 가장 오래된 캔버스를 다시 쓴다
    const oldest = graded.size >= GRADED_LIMIT ? graded.keys().next().value : undefined;
    const spare = oldest === undefined ? undefined : graded.get(oldest);
    if (oldest !== undefined) graded.delete(oldest);
    canvas = grade(source, matrix, spare ?? makeCanvas(1, 1));
  }
  graded.set(key, canvas);
  return { key, canvas, k };
}

function drawStroke(ctx: Ctx, stroke: Stroke) {
  const [first, ...rest] = stroke.points;
  if (!first) return;
  ctx.save();
  ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (!rest.length) {
    ctx.arc(first[0], first[1], stroke.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 점과 점의 가운데를 지나는 곡선 — 빠르게 그어도 꺾이지 않는다
    ctx.moveTo(first[0], first[1]);
    for (let i = 0; i < rest.length - 1; i += 1) ctx.quadraticCurveTo(rest[i][0], rest[i][1], (rest[i][0] + rest[i + 1][0]) / 2, (rest[i][1] + rest[i + 1][1]) / 2);
    const last = rest[rest.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** 긋는 중인 자국 — 아직 기록에 없다 */
export interface LiveStroke {
  layer: string;
  stroke: Stroke;
}

/** 레이어마다 마지막으로 칠한 결과 하나(되돌리기 단계마다 쥐면 메모리가 는다). 지운 레이어 것은 오래된 순서로 버린다 */
const painted = new Map<string, { strokes: readonly Stroke[]; source: string; canvas: HTMLCanvasElement }>();
const PAINTED_LIMIT = 24;
let scratch: HTMLCanvasElement | null = null;

function paintedPixels(layer: ImageLayer | PaintLayer, base: ReturnType<typeof gradedImage>): HTMLCanvasElement {
  const source = base?.key ?? '';
  const kept = painted.get(layer.id);
  painted.delete(layer.id);
  // 자국이 더해지기만 했으면 더해진 것만 — 손을 뗄 때마다 처음부터 다시 칠하지 않는다
  const done = kept && kept.source === source && kept.strokes.every((stroke, i) => stroke === layer.strokes[i]) ? kept.strokes.length : null;
  const canvas = kept?.canvas ?? makeCanvas(1, 1);
  const ctx = context(canvas);
  if (done === null) {
    const k = base?.k ?? 1;
    canvas.width = Math.max(1, Math.round(layer.nw * k));
    canvas.height = Math.max(1, Math.round(layer.nh * k));
    if (base) ctx.drawImage(base.canvas, 0, 0);
    // 자국은 원래 크기의 좌표다. 크기를 정하면 변환이 풀리므로 여기서 한 번만
    ctx.scale(k, k);
  }
  layer.strokes.slice(done ?? 0).forEach((stroke) => drawStroke(ctx, stroke));
  painted.set(layer.id, { strokes: layer.strokes, source, canvas });
  if (painted.size > PAINTED_LIMIT) painted.delete(painted.keys().next().value!);
  return canvas;
}

function pixelsOf(layer: ImageLayer | PaintLayer, live: LiveStroke | null, draft: string | null): HTMLCanvasElement | null {
  // 긋는 중이면 원래 크기로 — 자국을 원래 크기의 좌표로 얹는다
  const base = layer.kind === 'image' ? gradedImage(layer, draft === layer.id && live?.layer !== layer.id) : null;
  if (layer.kind === 'image' && !base) return null;
  const result = layer.kind === 'paint' || layer.strokes.length ? paintedPixels(layer, base) : base!.canvas;
  if (live?.layer !== layer.id) return result;
  scratch ??= makeCanvas(1, 1);
  scratch.width = result.width;
  scratch.height = result.height;
  const ctx = context(scratch);
  ctx.drawImage(result, 0, 0);
  drawStroke(ctx, live.stroke);
  return scratch;
}

/**
 * 되돌리기 기록 어디에도 없는 그림 자료와, 지금 그림에 없는 레이어의 칠한 결과를 놓는다(큰 그림은 한 장에 수십 MB).
 * 예제 그림은 남긴다. 칠한 결과는 되돌리면 자국에서 다시 만든다. 화면을 떠날 때는 빈 기록으로 부른다.
 */
export function releasePixels(steps: readonly Picture[], current: Picture | null) {
  const used = new Set(steps.flatMap((picture) => picture.layers.map((layer) => (layer.kind === 'image' ? layer.asset : ''))));
  const shown = new Set(current?.layers.map((layer) => layer.id));
  [...assets.keys()].forEach((key) => !key.startsWith(SAMPLE) && !used.has(key) && assets.delete(key));
  [...graded.keys()].forEach((key) => !used.has(key.split('|')[0]) && graded.delete(key));
  [...painted.keys()].forEach((id) => !shown.has(id) && painted.delete(id));
  if (!current) scratch = null;
}

/* ---- 글 · 도형 -------------------------------------------------------------------- */
const fontOf = (layer: Pick<TextLayer, 'bold' | 'size'>) => `${layer.bold ? 700 : 500} ${layer.size}px ${FONT}`;

let ruler: Ctx | null = null;
export function textLines(layer: Pick<TextLayer, 'text' | 'bold' | 'size' | 'w'>): string[] {
  ruler ??= context(makeCanvas(1, 1));
  ruler.font = fontOf(layer);
  return wrapText(layer.text, layer.w, (text) => ruler!.measureText(text).width);
}

/** 글 상자의 높이 — 글이 정한다 */
export const textHeight = (layer: Pick<TextLayer, 'text' | 'bold' | 'size' | 'w'>) => Math.ceil(textLines(layer).length * layer.size * LINE_HEIGHT);

export const TEXT_FONT = FONT;

function drawText(ctx: Ctx, layer: TextLayer) {
  ctx.font = fontOf(layer);
  ctx.fillStyle = layer.color;
  ctx.textAlign = layer.align;
  ctx.textBaseline = 'middle';
  const x = layer.align === 'left' ? layer.x : layer.align === 'center' ? layer.x + layer.w / 2 : layer.x + layer.w;
  const line = layer.size * LINE_HEIGHT;
  textLines(layer).forEach((text, i) => ctx.fillText(text, x, layer.y + line * (i + 0.5)));
}

function drawShape(ctx: Ctx, layer: Extract<Layer, { kind: 'shape' }>) {
  ctx.strokeStyle = layer.color;
  ctx.fillStyle = layer.color;
  ctx.lineWidth = layer.stroke;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (layer.shape === 'rect') ctx.rect(layer.x, layer.y, layer.w, layer.h);
  else if (layer.shape === 'ellipse') ctx.ellipse(layer.x + layer.w / 2, layer.y + layer.h / 2, layer.w / 2, layer.h / 2, 0, 0, Math.PI * 2);
  else {
    const [from, to] = lineEnds(layer);
    ctx.moveTo(from[0], from[1]);
    ctx.lineTo(to[0], to[1]);
    if (layer.shape === 'arrow') {
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      const head = Math.max(14, layer.stroke * 3.2);
      [-1, 1].forEach((side) => {
        ctx.moveTo(to[0], to[1]);
        ctx.lineTo(to[0] - Math.cos(angle + side * 0.55) * head, to[1] - Math.sin(angle + side * 0.55) * head);
      });
    }
    ctx.stroke();
    return;
  }
  if (layer.fill) ctx.fill();
  else ctx.stroke();
}

/* ---- 그림 ------------------------------------------------------------------------ */
function drawLayer(ctx: Ctx, layer: Layer, live: LiveStroke | null, draft: string | null) {
  ctx.save();
  ctx.globalAlpha = layer.opacity / 100;
  ctx.globalCompositeOperation = BLENDS.find((item) => item.value === layer.blend)?.op ?? 'source-over';
  if (layer.kind === 'text') drawText(ctx, layer);
  else if (layer.kind === 'shape') drawShape(ctx, layer);
  else {
    const pixels = pixelsOf(layer, live, draft);
    if (pixels) {
      const turned = layer.kind === 'image' && layer.turn % 2 === 1;
      const [w, h] = turned ? [layer.h, layer.w] : [layer.w, layer.h];
      ctx.translate(layer.x + layer.w / 2, layer.y + layer.h / 2);
      if (layer.kind === 'image') {
        if (layer.flip) ctx.scale(-1, 1);
        ctx.rotate((layer.turn * Math.PI) / 2);
      }
      ctx.drawImage(pixels, -w / 2, -h / 2, w, h);
    }
  }
  ctx.restore();
}

export interface RenderOptions {
  /** 그림 1px을 캔버스 몇 px로 */
  scale?: number;
  live?: LiveStroke | null;
  /** 보정 슬라이더를 끄는 중인 레이어 — 큰 그림이면 줄여서 빠르게 계산한다. 내보내기에는 주지 않는다 */
  draft?: string | null;
  /** 그리지 않을 레이어 — 글을 고치는 중이면 입력 칸이 대신 보인다 */
  skip?: string | null;
  /** 투명한 곳을 채울 색(JPEG) */
  backdrop?: string;
}

export function renderPicture(canvas: HTMLCanvasElement, picture: Picture, { scale = 1, live = null, draft = null, skip = null, backdrop }: RenderOptions = {}) {
  const [w, h] = [Math.max(1, Math.round(picture.w * scale)), Math.max(1, Math.round(picture.h * scale))];
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  } else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }
  if (backdrop) {
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.setTransform(w / picture.w, 0, 0, h / picture.h, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  picture.layers.forEach((layer) => {
    if (!layer.hidden && layer.id !== skip) drawLayer(ctx, layer, live, draft);
  });
}

/** 레이어 하나의 축소판 — 그림 안에서의 자리 그대로 */
export function renderThumb(canvas: HTMLCanvasElement, picture: Picture, layer: Layer, side: number) {
  renderPicture(canvas, { ...picture, layers: [{ ...layer, hidden: false, opacity: 100, blend: 'normal' }] }, { scale: side / Math.max(picture.w, picture.h) });
}

/** 필터 하나를 입힌 작은 그림 */
export function renderLook(canvas: HTMLCanvasElement, asset: string, adjust: Adjust, filter: FilterId, w: number, h: number) {
  const source = assets.get(asset);
  if (!source) return;
  canvas.width = w;
  canvas.height = h;
  const pixels = context(shrink(source, w, h)).getImageData(0, 0, w, h);
  applyMatrix(pixels.data, gradeMatrix(adjust, filter, 100));
  context(canvas).putImageData(pixels, 0, 0);
}

export type ExportType = 'image/png' | 'image/jpeg' | 'image/webp';

/** 실제 파일로 — 화면과 같은 그리기 */
export async function exportPicture(picture: Picture, { type, scale, quality }: { type: ExportType; scale: number; quality: number }): Promise<Blob> {
  const canvas = makeCanvas(1, 1);
  renderPicture(canvas, picture, { scale, backdrop: type === 'image/jpeg' ? 'white' : undefined });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality / 100));
  // 브라우저가 모르는 형식이면 PNG로 돌려준다 — 이름과 내용이 다른 파일을 만들지 않는다
  if (!blob || blob.type !== type) throw new Error('이 브라우저에서는 이 형식으로 저장할 수 없어요. PNG를 골라 주세요.');
  return blob;
}
