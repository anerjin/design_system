import { Fragment, type ReactNode } from 'react';
import { Button, ColorPicker, Icon, Join, Popover, PopoverContent, PopoverTrigger, Range, Tooltip, TooltipShortcut, type IconName } from '@neowave/core';
import { CanvasBar, CanvasBarDivider } from './canvas-bar';
import { CROP_RATIOS, SHAPES, type ShapeKind, type ShapeStyle, type TextAlign, type TextStyle, type Tool } from './image-editor-model';

/*
 * 이미지 편집기의 떠 있는 막대 — 도구(넓으면 왼쪽 세로, 좁으면 아래)와 고른 도구의 옵션(위).
 * 색 고르기는 Popover로 연다: 옵션 막대가 가로로 스크롤해서 포털이 아닌 판은 잘린다.
 */

export const TOOLS: readonly { tool: Tool; label: string; icon: IconName; key: string }[] = [
  { tool: 'select', label: '선택', icon: 'mouse-pointer-2', key: 'V' },
  { tool: 'hand', label: '화면 이동', icon: 'hand', key: 'H' },
  { tool: 'crop', label: '자르기', icon: 'crop', key: 'C' },
  { tool: 'brush', label: '붓', icon: 'brush', key: 'B' },
  { tool: 'eraser', label: '지우개', icon: 'eraser', key: 'E' },
  { tool: 'text', label: '글', icon: 'type', key: 'T' },
  { tool: 'shape', label: '도형', icon: 'shapes', key: 'U' },
];

/** 그림에 칠하는 색 — 화면 테마가 아니라 저장되는 픽셀이라 토큰이 아니다 */
export const PAINT_COLORS = [
  { color: '#ffffff', label: '흰색' },
  { color: '#111111', label: '검정' },
  { color: '#e5484d', label: '빨강' },
  { color: '#f76b15', label: '주황' },
  { color: '#ffc53d', label: '노랑' },
  { color: '#30a46c', label: '초록' },
  { color: '#0090ff', label: '파랑' },
  { color: '#8e4ec6', label: '보라' },
] as const;

const SHAPE_ICON: Record<ShapeKind, IconName> = { rect: 'square', ellipse: 'circle', line: 'minus', arrow: 'move-right' };

export const TEXT_ALIGNS: readonly { align: TextAlign; label: string; icon: IconName }[] = [
  { align: 'left', label: '왼쪽 정렬', icon: 'text-align-start' },
  { align: 'center', label: '가운데 정렬', icon: 'text-align-center' },
  { align: 'right', label: '오른쪽 정렬', icon: 'text-align-end' },
];

export const BRUSH_RANGE = { min: 2, max: 160 };
export const TEXT_RANGE = { min: 12, max: 240 };

export function ImageEditorTools({ tool, onTool, docked }: { tool: Tool; onTool: (tool: Tool) => void; docked: boolean }) {
  return (
    <CanvasBar label="도구" dock={docked ? 'bottom' : 'free'} className={docked ? undefined : 'image-editor-tools'}>
      {TOOLS.map((item, index) => (
        <Fragment key={item.tool}>
          {index === 2 && docked && <CanvasBarDivider />}
          <Tooltip placement={docked ? 'top' : 'right'} content={<TooltipShortcut label={item.label} keys={[item.key]} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label={item.label} pressed={tool === item.tool} aria-keyshortcuts={item.key} onClick={() => onTool(item.tool)}>
              <Icon name={item.icon} size={18} />
            </Button>
          </Tooltip>
        </Fragment>
      ))}
    </CanvasBar>
  );
}

export function ColorButton({ label, value, onChange, onSettle }: { label: string; value: string; onChange: (color: string) => void; onSettle?: () => void }) {
  return (
    <Popover onOpenChange={(open) => !open && onSettle?.()}>
      <PopoverTrigger
        render={
          <Button size="sm" variant="ghost" shape="square" aria-label={`${label} — 지금 ${PAINT_COLORS.find((item) => item.color === value)?.label ?? value}`}>
            <span className="image-editor-chip" style={{ background: value }} />
          </Button>
        }
      />
      <PopoverContent size="auto" title={label} data-text-options="">
        <ColorPicker variant="inline" size="sm" value={value} presets={PAINT_COLORS} aria-label={`${label} 16진수 값`} onChange={onChange} />
      </PopoverContent>
    </Popover>
  );
}

/** 이름 · 슬라이더 · 값 한 줄 */
function BarRange({ label, value, min, max, onChange, onSettle }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void; onSettle?: () => void }) {
  return (
    <label className="image-editor-bar-range">
      <span>{label}</span>
      <Range size="xs" min={min} max={max} value={value} aria-valuetext={`${value}px`} onChange={(event) => onChange(Number(event.target.value))} onPointerUp={onSettle} onKeyUp={onSettle} />
      <output>{value}</output>
    </label>
  );
}

export interface ToolOptionsProps {
  tool: Tool;
  brush: { color: string; size: number };
  onBrush: (patch: Partial<{ color: string; size: number }>) => void;
  eraser: number;
  onEraser: (size: number) => void;
  /** 지우개가 지울 레이어 이름, 지울 수 없으면 까닭 */
  eraserNote: string;
  text: TextStyle;
  onText: (patch: Partial<TextStyle>) => void;
  shape: ShapeKind;
  onShape: (shape: ShapeKind) => void;
  shapeStyle: ShapeStyle;
  onShapeStyle: (patch: Partial<ShapeStyle>) => void;
  ratio: string;
  onRatio: (id: string) => void;
  /** 자를 크기 — '800 × 600' */
  cropSize: string;
  canTurn: boolean;
  onTurn: () => void;
  onFlip: () => void;
  onCropCancel: () => void;
  onCropApply: () => void;
}

export function ToolOptions(props: ToolOptionsProps) {
  const { tool } = props;
  const wrap = (label: string, children: ReactNode) => (
    <CanvasBar key={tool} label={label} className="image-editor-options" data-text-options={tool === 'text' ? '' : undefined}>
      {children}
    </CanvasBar>
  );

  if (tool === 'brush')
    return wrap(
      '붓 옵션',
      <>
        <ColorButton label="붓 색" value={props.brush.color} onChange={(color) => props.onBrush({ color })} />
        <BarRange label="굵기" value={props.brush.size} {...BRUSH_RANGE} onChange={(size) => props.onBrush({ size })} />
      </>,
    );
  if (tool === 'eraser')
    return wrap(
      '지우개 옵션',
      <>
        <BarRange label="굵기" value={props.eraser} {...BRUSH_RANGE} onChange={props.onEraser} />
        <CanvasBarDivider />
        <span className="image-editor-bar-note">{props.eraserNote}</span>
      </>,
    );
  if (tool === 'text')
    return wrap(
      '글 옵션',
      <>
        <ColorButton label="글 색" value={props.text.color} onChange={(color) => props.onText({ color })} />
        <BarRange label="크기" value={props.text.size} {...TEXT_RANGE} onChange={(size) => props.onText({ size })} />
        <CanvasBarDivider />
        <Button size="sm" variant="ghost" shape="square" aria-label="굵게" pressed={props.text.bold} onClick={() => props.onText({ bold: !props.text.bold })}>
          <Icon name="bold" size={16} />
        </Button>
        {TEXT_ALIGNS.map((item) => (
          <Button key={item.align} size="sm" variant="ghost" shape="square" aria-label={item.label} pressed={props.text.align === item.align} onClick={() => props.onText({ align: item.align })}>
            <Icon name={item.icon} size={16} />
          </Button>
        ))}
      </>,
    );
  if (tool === 'shape') {
    const line = props.shape === 'line' || props.shape === 'arrow';
    return wrap(
      '도형 옵션',
      <>
        {SHAPES.map((item) => (
          <Tooltip key={item.value} placement="bottom" content={item.label}>
            <Button size="sm" variant="ghost" shape="square" aria-label={item.label} pressed={props.shape === item.value} onClick={() => props.onShape(item.value)}>
              <Icon name={SHAPE_ICON[item.value]} size={16} />
            </Button>
          </Tooltip>
        ))}
        <CanvasBarDivider />
        <ColorButton label="도형 색" value={props.shapeStyle.color} onChange={(color) => props.onShapeStyle({ color })} />
        {!line && (
          <Button size="sm" variant="ghost" pressed={props.shapeStyle.fill} onClick={() => props.onShapeStyle({ fill: !props.shapeStyle.fill })}>
            채우기
          </Button>
        )}
        {(line || !props.shapeStyle.fill) && <BarRange label="선 굵기" value={props.shapeStyle.stroke} min={1} max={60} onChange={(stroke) => props.onShapeStyle({ stroke })} />}
      </>,
    );
  }
  if (tool === 'crop')
    return wrap(
      '자르기 옵션',
      <>
        <Join segmented aria-label="자르기 비율">
          {CROP_RATIOS.map((item) => (
            <Button key={item.id} size="xs" aria-pressed={props.ratio === item.id} onClick={() => props.onRatio(item.id)}>
              {item.label}
            </Button>
          ))}
        </Join>
        <span className="image-editor-bar-note">{props.cropSize}</span>
        <CanvasBarDivider />
        <Tooltip placement="bottom" content="사진을 오른쪽으로 90° 돌리기">
          <Button size="sm" variant="ghost" shape="square" aria-label="사진을 오른쪽으로 90° 돌리기" disabled={!props.canTurn} onClick={props.onTurn}>
            <Icon name="rotate-cw" size={16} />
          </Button>
        </Tooltip>
        <Tooltip placement="bottom" content="사진 좌우 뒤집기">
          <Button size="sm" variant="ghost" shape="square" aria-label="사진 좌우 뒤집기" disabled={!props.canTurn} onClick={props.onFlip}>
            <Icon name="flip-horizontal-2" size={16} />
          </Button>
        </Tooltip>
        <CanvasBarDivider />
        <Button size="sm" variant="ghost" onClick={props.onCropCancel}>
          취소
        </Button>
        <Button size="sm" color="primary" onClick={props.onCropApply}>
          자르기
        </Button>
      </>,
    );
  return null;
}
