/*
 * SVG 스튜디오 — 오른쪽 탭의 내용. 레이어(고르기 · 숨기기 · 색 견본 · 톤), 모션(기본 동작 · 시작 · 길이 · 곡선 · 한 바퀴), 코드(SVG 보기 · 복사).
 * 바꾸기는 모두 onCommit으로 — 슬라이더처럼 이어지는 바꾸기는 merge가 같아서 되돌리기 한 번에 묶인다.
 */
import { useId, useRef, useState } from 'react';
import { Badge, Button, ColorPicker, CopyButton, EmptyState, Icon, Join, Radio, RadioGroup, Select, Status } from '@neowave/core';
import { fileSize } from '../shared/format';
import { InspectorField, InspectorRange, InspectorSection } from './inspector';
import {
  DURATION_RANGE,
  EASINGS,
  MOTIONS,
  TONES,
  TOTAL_RANGE,
  layerOf,
  layerRows,
  makeMotion,
  recolor,
  seconds,
  setMotion,
  setTotal,
  shiftTone,
  slotsOf,
  toSvg,
  updateLayer,
  type Design,
  type MotionEasing,
  type MotionPreset,
  type Tone,
} from './svg-studio-model';

export type Commit = (change: (design: Design) => Design, label: string, merge?: string) => void;

interface PanelProps {
  design: Design;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onCommit: Commit;
  onSettle: () => void;
}

export function LayersPanel({ design, selected, onSelect, onCommit, onSettle }: PanelProps) {
  const picked = layerOf(design, selected);
  const used = new Set(picked ? slotsOf(picked) : []);
  return (
    <div className="svg-studio-panel">
      <InspectorSection title={`레이어 ${design.layers.length}개`}>
        <ul className="svg-studio-layers">
          {layerRows(design).map(({ layer, depth }) => (
            <li
              key={layer.id}
              className="svg-studio-layer-row"
              data-selected={selected === layer.id || undefined}
              data-hidden={layer.hidden || undefined}
              style={{ '--svg-studio-depth': depth } as React.CSSProperties}
            >
              <button type="button" className="svg-studio-layer-pick" aria-pressed={selected === layer.id} onClick={() => onSelect(selected === layer.id ? null : layer.id)}>
                <Icon name={layer.shapes.length ? 'shapes' : 'layers'} size={14} aria-hidden="true" />
                <span className="svg-studio-layer-name">{layer.name}</span>
                {layer.motion && (
                  <Badge size="xs" variant="soft">
                    {MOTIONS.find((item) => item.id === layer.motion!.preset)!.label}
                  </Badge>
                )}
              </button>
              <Button
                size="xs"
                variant="ghost"
                shape="square"
                aria-label={`${layer.name} 숨기기`}
                aria-pressed={!!layer.hidden}
                onClick={() => onCommit((value) => updateLayer(value, layer.id, (item) => ({ ...item, hidden: !item.hidden })), layer.hidden ? '보이기' : '숨기기')}
              >
                <Icon name={layer.hidden ? 'eye-off' : 'eye'} size={14} />
              </Button>
            </li>
          ))}
        </ul>
      </InspectorSection>

      <InspectorSection title="색 견본">
        <p className="svg-studio-muted">{picked ? `‘${picked.name}’이 쓰는 색에 점이 붙어요. 바꾸면 같은 색을 쓰는 곳이 모두 바뀌어요.` : '바꾸면 같은 색을 쓰는 곳이 모두 바뀌어요.'}</p>
        <ul className="svg-studio-swatches">
          {design.palette.map((swatch) => (
            <li key={swatch.slot} className="svg-studio-swatch">
              <ColorPicker
                variant="swatch"
                size="sm"
                value={swatch.color}
                openLabel={`${swatch.label} 색 바꾸기`}
                onChange={(color) => onCommit((value) => recolor(value, swatch.slot, color), `${swatch.label} 색`, `color:${swatch.slot}`)}
              />
              <span className="svg-studio-swatch-name">
                {swatch.label}
                {used.has(swatch.slot) && <Status size="xs" color="primary" label={`‘${picked!.name}’이 쓰는 색`} />}
              </span>
              <code className="svg-studio-swatch-hex">{swatch.color}</code>
            </li>
          ))}
        </ul>
        <div className="svg-studio-tones" role="group" aria-label="색 전체를">
          {(Object.keys(TONES) as Tone[]).map((tone) => (
            <Button
              key={tone}
              size="xs"
              variant="outline"
              onClick={() => {
                onCommit((value) => ({ ...value, palette: shiftTone(value.palette, tone) }), `색 ${TONES[tone]}`);
                onSettle();
              }}
            >
              {TONES[tone]}
            </Button>
          ))}
        </div>
      </InspectorSection>
    </div>
  );
}

export function MotionPanel({ design, selected, onCommit, onSettle }: PanelProps) {
  const uid = useId();
  /** 한 바퀴 슬라이더를 끄는 동안의 처음 디자인 — 매번 여기서 비율을 계산해 반올림이 쌓이지 않게 */
  const totalFrom = useRef<Design | null>(null);
  const layer = layerOf(design, selected);
  const motion = layer?.motion ?? null;
  const change = (patch: Partial<NonNullable<typeof motion>>, label: string, merge?: string) =>
    layer && motion && onCommit((value) => setMotion(value, layer.id, { ...motion, ...patch }), label, merge);

  return (
    <div className="svg-studio-panel">
      {layer ? (
        <InspectorSection title={`‘${layer.name}’의 움직임`}>
          <RadioGroup
            name={`${uid}-preset`}
            value={motion?.preset ?? 'none'}
            aria-label="움직임"
            className="svg-studio-presets"
            onChange={(event) => {
              const preset = event.target.value as MotionPreset | 'none';
              onCommit(
                (value) => setMotion(value, layer.id, preset === 'none' ? null : makeMotion(preset, value.total, motion?.delay ?? 0)),
                preset === 'none' ? '움직임 빼기' : `${MOTIONS.find((item) => item.id === preset)!.label} 붙이기`,
              );
              onSettle();
            }}
          >
            <Radio variant="chip" size="sm" value="none" label="없음" />
            {MOTIONS.map((item) => (
              <Radio key={item.id} variant="chip" size="sm" value={item.id} label={item.label} />
            ))}
          </RadioGroup>
          {motion && (
            <>
              <InspectorRange
                label="시작"
                value={motion.delay}
                min={0}
                max={design.total - motion.duration}
                step={100}
                display={seconds(motion.delay)}
                disabled={design.total - motion.duration <= 0}
                onChange={(delay) => change({ delay }, '시작 옮기기', `timing:${layer.id}`)}
                onSettle={onSettle}
              />
              <InspectorRange
                label="길이"
                value={motion.duration}
                min={DURATION_RANGE.min}
                max={design.total}
                step={100}
                display={seconds(motion.duration)}
                onChange={(duration) => change({ duration }, '길이 바꾸기', `timing:${layer.id}`)}
                onSettle={onSettle}
              />
              <InspectorField label="움직임 곡선">
                <Select
                  size="sm"
                  block
                  aria-label="움직임 곡선"
                  value={motion.easing}
                  options={EASINGS.map((item) => ({ value: item.value, label: item.label }))}
                  onChange={(event) => {
                    change({ easing: event.target.value as MotionEasing }, '곡선 바꾸기');
                    onSettle();
                  }}
                />
              </InspectorField>
            </>
          )}
        </InspectorSection>
      ) : (
        <EmptyState size="sm" icon={<Icon name="layers" />} title="레이어를 골라 주세요" description="캔버스에서 누르거나 타임라인 · 레이어 목록에서 고르면 움직임을 붙일 수 있어요." />
      )}

      <InspectorSection title="전체">
        <InspectorRange
          label="한 바퀴"
          value={design.total}
          min={TOTAL_RANGE.min}
          max={TOTAL_RANGE.max}
          step={TOTAL_RANGE.step}
          display={seconds(design.total)}
          onChange={(total) => {
            const from = totalFrom.current ?? design;
            totalFrom.current = from;
            onCommit(() => setTotal(from, total), '한 바퀴 길이', 'total');
          }}
          onSettle={() => {
            totalFrom.current = null;
            onSettle();
          }}
        />
        <p className="svg-studio-muted">한 바퀴를 늘이고 줄이면 모든 움직임이 같은 비율로 따라가요.</p>
      </InspectorSection>
    </div>
  );
}

export function CodePanel({ design }: { design: Design }) {
  const [animated, setAnimated] = useState(true);
  const code = toSvg(design, { animated });
  return (
    <div className="svg-studio-panel svg-studio-code-panel">
      <div className="svg-studio-code-head">
        <Join segmented role="group" aria-label="코드 종류">
          <Button size="xs" aria-pressed={animated} onClick={() => setAnimated(true)}>
            움직임 포함
          </Button>
          <Button size="xs" aria-pressed={!animated} onClick={() => setAnimated(false)}>
            멈춘 그림
          </Button>
        </Join>
        <span className="svg-studio-muted">{fileSize(new Blob([code]).size)}</span>
        <CopyButton size="xs" value={code} label="복사" iconOnly={false} />
      </div>
      <pre className="svg-studio-code" tabIndex={0} role="region" aria-label="SVG 코드">
        {code}
      </pre>
    </div>
  );
}
