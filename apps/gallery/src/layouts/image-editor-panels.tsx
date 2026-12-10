import { useLayoutEffect, useRef } from 'react';
import { Button, EmptyState, Icon, Input, NumberInput, Select, Textarea, Tooltip } from '@neowave/core';
import type { Rect } from '../shared/canvas';
import type { HistoryStep } from '../shared/history';
import { useReorder } from '../shared/reorder';
import { ADJUSTMENTS, FILTERS, NO_ADJUST, type Adjust, type FilterId } from './image-editor-color';
import { BLENDS, KIND_LABEL, isLine, layerOf, layerTitle, type Blend, type ImageLayer, type Layer, type Picture, type ShapeLayer, type TextLayer } from './image-editor-model';
import { renderLook, renderThumb } from './image-editor-render';
import { ColorButton, TEXT_ALIGNS, TEXT_RANGE } from './image-editor-tools';
import { InspectorField, InspectorPair, InspectorRange, InspectorSection } from './inspector';

/*
 * 이미지 편집기의 옆 칸 — 레이어(순서 · 보이기 · 잠금)와 고른 레이어의 속성, 보정 · 필터, 작업 내역.
 * 상태는 모두 ImageEditorLayout이 쥔다. 이어지는 바꾸기는 merge로 한 단계, 손을 떼면 onSettle.
 */

export const layerDomId = (prefix: string, id: string) => `${prefix}-layer-${id}`;

function LayerThumb({ picture, layer, version }: { picture: Picture; layer: Layer; version: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { w, h } = picture;
  useLayoutEffect(() => {
    if (ref.current) renderThumb(ref.current, { w, h, layers: [] }, layer, 72);
  }, [w, h, layer, version]);
  return (
    <span className="image-editor-thumb" aria-hidden="true">
      <canvas ref={ref} />
    </span>
  );
}

export interface LayersPanelProps {
  picture: Picture;
  selected: string | null;
  idPrefix: string;
  version: number;
  onSelect: (id: string) => void;
  /** to = 아래에서부터의 자리 */
  onMove: (id: string, to: number) => void;
  onPatch: (id: string, patch: Partial<Layer>, label: string, merge?: string) => void;
  onPlace: (id: string, rect: Rect, label: string, merge?: string) => void;
  onSettle: () => void;
  onImport: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onAnnounce: (message: string) => void;
}

export function LayersPanel({ picture, selected, idPrefix, version, onSelect, onMove, onPatch, onPlace, onSettle, onImport, onDuplicate, onDelete, onAnnounce }: LayersPanelProps) {
  /** 목록은 위에 있는 레이어부터 */
  const rows = [...picture.layers].reverse();
  const reorder = useReorder({
    ids: rows.map((layer) => layer.id),
    onMove: (id, to) => onMove(id, rows.length - 1 - to),
    name: (id) => layerTitle(layerOf(picture, id)!),
    announce: onAnnounce,
  });
  const picked = layerOf(picture, selected);

  return (
    <div className="image-editor-panel">
      <div className="image-editor-panel-head">
        <span className="image-editor-muted">위에 있는 것부터 {rows.length}개</span>
        <Button size="xs" variant="surface" leftIcon={<Icon name="image-plus" size={14} />} onClick={onImport}>
          그림 얹기
        </Button>
      </div>
      {rows.length ? (
        <ul className="image-editor-layers" aria-label="레이어">
          {rows.map((layer) => {
            const title = layerTitle(layer);
            return (
              <li key={layer.id} {...reorder.rowProps(layer.id)} className="image-editor-layer" data-selected={layer.id === selected ? '' : undefined} data-hidden={layer.hidden ? '' : undefined}>
                <button type="button" {...reorder.handleProps(layer.id)} className="image-editor-grip" aria-label={`${title} 순서 바꾸기`}>
                  <Icon name="grip-vertical" size={14} />
                </button>
                <button type="button" id={layerDomId(idPrefix, layer.id)} className="image-editor-layer-pick" aria-pressed={layer.id === selected} onClick={() => onSelect(layer.id)}>
                  <LayerThumb picture={picture} layer={layer} version={version} />
                  <span className="image-editor-layer-text">
                    <span className="image-editor-layer-name">{title}</span>
                    <span className="image-editor-muted">
                      {KIND_LABEL[layer.kind]}
                      {layer.opacity < 100 && ` · ${layer.opacity}%`}
                      {layer.blend !== 'normal' && ` · ${BLENDS.find((item) => item.value === layer.blend)?.label}`}
                    </span>
                  </span>
                </button>
                <Button
                  size="xs"
                  variant="ghost"
                  shape="square"
                  aria-label={`${title} 잠그기`}
                  pressed={layer.locked}
                  onClick={() => onPatch(layer.id, { locked: !layer.locked }, layer.locked ? '잠금 풀기' : '잠그기')}
                >
                  <Icon name={layer.locked ? 'lock' : 'lock-open'} size={14} />
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  shape="square"
                  aria-label={`${title} 숨기기`}
                  pressed={layer.hidden}
                  onClick={() => onPatch(layer.id, { hidden: !layer.hidden }, layer.hidden ? '보이기' : '숨기기')}
                >
                  <Icon name={layer.hidden ? 'eye-off' : 'eye'} size={14} />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState size="sm" icon={<Icon name="layers" />} title="레이어가 없어요" description="그림을 얹거나 붓 · 글 · 도형 도구로 시작해 보세요." />
      )}
      {picked ? (
        <LayerProps key={picked.id} layer={picked} onPatch={onPatch} onPlace={onPlace} onSettle={onSettle} onDuplicate={onDuplicate} onDelete={onDelete} />
      ) : (
        rows.length > 0 && <p className="image-editor-muted">레이어를 고르면 불투명도와 섞기, 자리를 바꿀 수 있어요.</p>
      )}
    </div>
  );
}

const BOX = [
  { key: 'x', label: 'X' },
  { key: 'y', label: 'Y' },
  { key: 'w', label: '폭' },
  { key: 'h', label: '높이' },
] as const;

function LayerProps({ layer, onPatch, onPlace, onSettle, onDuplicate, onDelete }: { layer: Layer } & Pick<LayersPanelProps, 'onPatch' | 'onPlace' | 'onSettle' | 'onDuplicate' | 'onDelete'>) {
  const { id } = layer;
  const patchText = (patch: Partial<TextLayer>, label: string, key?: string) => onPatch(id, patch, label, key && `${key}:${id}`);
  const patchShape = (patch: Partial<ShapeLayer>, label: string, key?: string) => onPatch(id, patch, label, key && `${key}:${id}`);
  /** 그림은 폭 · 높이가 함께 */
  const place = (key: (typeof BOX)[number]['key'], value: number) => {
    const rect = { x: layer.x, y: layer.y, w: layer.w, h: layer.h, [key]: value };
    if (layer.kind === 'image' && key === 'w') rect.h = Math.round((value * layer.h) / layer.w);
    if (layer.kind === 'image' && key === 'h') rect.w = Math.round((value * layer.w) / layer.h);
    onPlace(id, rect, key === 'x' || key === 'y' ? '옮기기' : '크기 바꾸기', `${key}:${id}`);
  };
  return (
    <div onBlur={onSettle}>
      <InspectorSection
        title="고른 레이어"
        action={
          <span className="image-editor-actions">
            <Tooltip placement="top" content="복제">
              <Button size="xs" variant="ghost" shape="square" aria-label="레이어 복제" onClick={() => onDuplicate(id)}>
                <Icon name="copy" size={14} />
              </Button>
            </Tooltip>
            <Tooltip placement="top" content="지우기">
              <Button size="xs" variant="ghost" shape="square" color="error" aria-label="레이어 지우기" onClick={() => onDelete(id)}>
                <Icon name="trash-2" size={14} />
              </Button>
            </Tooltip>
          </span>
        }
      >
        {layer.kind === 'text' ? (
          <InspectorField label="글">
            <Textarea size="sm" rows={2} aria-label="글" value={layer.text} onChange={(event) => patchText({ text: event.target.value }, '글 고치기', 'text')} />
          </InspectorField>
        ) : (
          <InspectorField label="이름">
            <Input size="sm" aria-label="레이어 이름" maxLength={40} value={layer.name} onChange={(event) => onPatch(id, { name: event.target.value }, '이름 바꾸기', `name:${id}`)} />
          </InspectorField>
        )}
        <InspectorRange
          label="불투명도"
          min={0}
          max={100}
          value={layer.opacity}
          display={`${layer.opacity}%`}
          onChange={(opacity) => onPatch(id, { opacity }, '불투명도', `opacity:${id}`)}
          onSettle={onSettle}
        />
        <InspectorField label="섞기">
          <Select size="sm" aria-label="섞기" value={layer.blend} options={BLENDS.map(({ value, label }) => ({ value, label }))} onChange={(event) => onPatch(id, { blend: event.target.value as Blend }, '섞기 바꾸기')} />
        </InspectorField>
      </InspectorSection>

      {layer.kind === 'text' && (
        <InspectorSection title="글자">
          <InspectorRange
            label="크기"
            {...TEXT_RANGE}
            value={layer.size}
            display={`${layer.size}px`}
            onChange={(size) => patchText({ size }, '글자 크기', 'size')}
            onSettle={onSettle}
          />
          <div className="image-editor-actions">
            <ColorButton label="글 색" value={layer.color} onChange={(color) => patchText({ color }, '글 색', 'color')} onSettle={onSettle} />
            <Button size="sm" variant="ghost" shape="square" aria-label="굵게" pressed={layer.bold} onClick={() => patchText({ bold: !layer.bold }, '굵게')}>
              <Icon name="bold" size={16} />
            </Button>
            {TEXT_ALIGNS.map((item) => (
              <Button key={item.align} size="sm" variant="ghost" shape="square" aria-label={item.label} pressed={layer.align === item.align} onClick={() => patchText({ align: item.align }, '글 정렬')}>
                <Icon name={item.icon} size={16} />
              </Button>
            ))}
          </div>
        </InspectorSection>
      )}

      {layer.kind === 'shape' && (
        <InspectorSection title="모양">
          <div className="image-editor-actions">
            <ColorButton label="도형 색" value={layer.color} onChange={(color) => patchShape({ color }, '도형 색', 'color')} onSettle={onSettle} />
            {!isLine(layer) && (
              <Button size="sm" variant="ghost" pressed={layer.fill} onClick={() => patchShape({ fill: !layer.fill }, '채우기')}>
                채우기
              </Button>
            )}
          </div>
          {(isLine(layer) || !layer.fill) && (
            <InspectorRange label="선 굵기" min={1} max={60} value={layer.stroke} display={`${layer.stroke}px`} onChange={(stroke) => patchShape({ stroke }, '선 굵기', 'stroke')} onSettle={onSettle} />
          )}
        </InspectorSection>
      )}

      {layer.kind !== 'paint' && (
        <InspectorSection title="자리와 크기">
          <InspectorPair>
            {BOX.map(({ key, label }) => (
              <InspectorField key={key} label={label}>
                <NumberInput
                  size="sm"
                  block
                  aria-label={label}
                  value={Math.round(layer[key])}
                  min={key === 'w' || key === 'h' ? (isLine(layer) ? 0 : 8) : -10000}
                  max={10000}
                  disabled={layer.locked || (layer.kind === 'text' && key === 'h')}
                  onChange={(value) => place(key, value)}
                />
              </InspectorField>
            ))}
          </InspectorPair>
          {layer.locked && <p className="image-editor-muted">잠긴 레이어예요. 잠금을 풀면 옮길 수 있어요.</p>}
        </InspectorSection>
      )}
    </div>
  );
}

/* ---- 보정 ----------------------------------------------------------------------- */
function Look({ asset, adjust, filter }: { asset: string; adjust: Adjust; filter: FilterId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) renderLook(ref.current, asset, adjust, filter, 144, 96);
  }, [asset, adjust, filter]);
  return <canvas ref={ref} aria-hidden="true" />;
}

export interface AdjustPanelProps {
  target: ImageLayer | null;
  onPatch: (id: string, patch: Partial<ImageLayer>, label: string, merge?: string) => void;
  onSettle: () => void;
  compare: boolean;
  onCompare: () => void;
  onImport: () => void;
}

export function AdjustPanel({ target, onPatch, onSettle, compare, onCompare, onImport }: AdjustPanelProps) {
  if (!target)
    return (
      <div className="image-editor-panel">
        <EmptyState
          size="sm"
          icon={<Icon name="sliders-horizontal" />}
          title="보정할 그림이 없어요"
          description="사진을 열면 밝기 · 색 · 필터를 바꿀 수 있어요."
          actions={
            <Button size="sm" variant="surface" onClick={onImport}>
              그림 얹기
            </Button>
          }
        />
      </div>
    );
  const { id, adjust, filter, amount } = target;
  const changed = filter !== 'none' || ADJUSTMENTS.some(({ key }) => adjust[key] !== 0);
  return (
    <div className="image-editor-panel">
      <div className="image-editor-panel-head">
        <span className="image-editor-muted image-editor-clip">대상 — {target.name}</span>
        <Button size="xs" variant="surface" pressed={compare} leftIcon={<Icon name="square-split-horizontal" size={14} />} onClick={onCompare}>
          전후 비교
        </Button>
      </div>
      <InspectorSection
        title="보정"
        action={
          <Button size="xs" variant="ghost" quiet disabled={!changed} onClick={() => onPatch(id, { adjust: NO_ADJUST, filter: 'none', amount: 100 }, '보정 지우기')}>
            처음으로
          </Button>
        }
      >
        {ADJUSTMENTS.map(({ key, label }) => (
          <InspectorRange
            key={key}
            label={label}
            min={-100}
            max={100}
            value={adjust[key]}
            display={`${adjust[key] > 0 ? '+' : adjust[key] < 0 ? '−' : ''}${Math.abs(adjust[key])}`}
            onChange={(value) => onPatch(id, { adjust: { ...adjust, [key]: value } }, label, `${key}:${id}`)}
            onSettle={onSettle}
          />
        ))}
      </InspectorSection>
      <InspectorSection title="필터">
        <div className="image-editor-looks" role="group" aria-label="필터">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="image-editor-look"
              aria-pressed={filter === item.id}
              onClick={() => onPatch(id, { filter: item.id, amount: 100 }, item.id === 'none' ? '필터 빼기' : `필터 — ${item.label}`)}
            >
              <Look asset={target.asset} adjust={adjust} filter={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        {filter !== 'none' && (
          <InspectorRange label="필터 세기" min={0} max={100} value={amount} display={`${amount}%`} onChange={(value) => onPatch(id, { amount: value }, '필터 세기', `amount:${id}`)} onSettle={onSettle} />
        )}
      </InspectorSection>
    </div>
  );
}

/* ---- 작업 내역 ------------------------------------------------------------------- */
export function HistoryPanel({ steps, index, onJump }: { steps: readonly HistoryStep<unknown>[]; index: number; onJump: (index: number) => void }) {
  const current = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    current.current?.scrollIntoView?.({ block: 'nearest' });
  }, [index]);
  return (
    <div className="image-editor-panel">
      <p className="image-editor-muted">한 줄을 누르면 그때로 돌아가요. 새로 바꾸기 전까지는 다시 앞으로 갈 수 있어요.</p>
      <ol className="image-editor-steps">
        {steps.map((step, i) => (
          <li key={i}>
            <button ref={i === index ? current : undefined} type="button" className="image-editor-step" aria-current={i === index ? 'step' : undefined} data-undone={i > index ? '' : undefined} onClick={() => onJump(i)}>
              <span className="image-editor-step-number">{i}</span>
              <span className="image-editor-clip">{step.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
