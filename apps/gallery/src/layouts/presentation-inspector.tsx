import { useId } from 'react';
import { Button, Icon, Input, Join, NumberInput, Select, Swatch, SwatchGroup, Toggle, Tooltip, type IconName } from '@neowave/core';
import { newId } from '../shared/ids';
import { InspectorField, InspectorPair, InspectorSection } from './inspector';
import {
  ARTS,
  BACKGROUNDS,
  CHARTS,
  COLORS,
  TRANSITIONS,
  describe,
  hasText,
  type Align,
  type Background,
  type ChartElement,
  type ChartKind,
  type Deck,
  type DeckColor,
  type ElementPatch,
  type Order,
  type Slide,
  type SlideArt,
  type SlideElement,
  type TextAlign,
  type Transition,
} from './presentation-model';

/*
 * 속성 칸 — 고른 것이 없으면 슬라이드(배경 · 전환 · 숨기기)와 문서(밝게 · 어둡게),
 * 하나면 그 개체의 속성, 여럿이면 함께 바꿀 수 있는 것(맞추기 · 순서 · 색)만.
 */

const ALIGNS: { align: Align; label: string; icon: IconName }[] = [
  { align: 'left', label: '왼쪽 맞추기', icon: 'align-start-vertical' },
  { align: 'center', label: '가로 가운데 맞추기', icon: 'align-center-vertical' },
  { align: 'right', label: '오른쪽 맞추기', icon: 'align-end-vertical' },
  { align: 'top', label: '위 맞추기', icon: 'align-start-horizontal' },
  { align: 'middle', label: '세로 가운데 맞추기', icon: 'align-center-horizontal' },
  { align: 'bottom', label: '아래 맞추기', icon: 'align-end-horizontal' },
];

const ORDERS: { order: Order; label: string; icon: IconName }[] = [
  { order: 'front', label: '맨 앞으로', icon: 'bring-to-front' },
  { order: 'forward', label: '한 칸 앞으로', icon: 'chevron-up' },
  { order: 'backward', label: '한 칸 뒤로', icon: 'chevron-down' },
  { order: 'back', label: '맨 뒤로', icon: 'send-to-back' },
];

const TEXT_ALIGNS: { align: TextAlign; label: string; icon: IconName }[] = [
  { align: 'start', label: '왼쪽 정렬', icon: 'text-align-start' },
  { align: 'center', label: '가운데 정렬', icon: 'text-align-center' },
  { align: 'end', label: '오른쪽 정렬', icon: 'text-align-end' },
];

export interface InspectorProps {
  deck: Deck;
  slide: Slide;
  selected: SlideElement[];
  onDeckMode: (mode: Deck['mode']) => void;
  onSlide: (change: Partial<Slide>, label: string) => void;
  /** merge를 주면 이어지는 바꾸기(숫자 올리기 · 타자)를 한 단계로 */
  onElements: (change: (element: SlideElement) => ElementPatch, label: string, merge?: string) => void;
  onSettle: () => void;
  onAlign: (align: Align) => void;
  onDistribute: (axis: 'x' | 'y') => void;
  onOrder: (order: Order) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function PresentationInspector(props: InspectorProps) {
  const { selected } = props;
  return (
    <div className="presentation-inspector" onBlur={props.onSettle}>
      {selected.length === 0 ? <SlideProps {...props} /> : <ElementProps {...props} />}
    </div>
  );
}

function SlideProps({ deck, slide, onDeckMode, onSlide }: InspectorProps) {
  const transitionId = useId();
  return (
    <>
      {/* 서랍 안에서 개체를 지우면 여기로 포커스가 온다 */}
      <h2 className="presentation-inspector-title" tabIndex={-1}>
        슬라이드
      </h2>
      <InspectorSection title="배경">
        {/* 견본이 문서와 같은 모드의 색으로 보이게 */}
        <div data-nw-mode={deck.mode} className="presentation-swatches">
          <SwatchGroup aria-label="배경" size="sm" shape="square" value={slide.background} onChange={(event) => onSlide({ background: event.target.value as Background }, '배경 바꾸기')}>
            {BACKGROUNDS.map((item) => (
              <Swatch key={item.value} value={item.value} color={item.color} label={item.label} />
            ))}
          </SwatchGroup>
        </div>
      </InspectorSection>
      <InspectorSection title="발표">
        <div className="inspector-field">
          <label htmlFor={transitionId} className="inspector-field-head">
            이 장이 나타날 때
          </label>
          <Select id={transitionId} size="sm" block value={slide.transition} onChange={(event) => onSlide({ transition: event.target.value as Transition }, '전환 바꾸기')}>
            {TRANSITIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <Toggle size="sm" label="발표할 때 숨기기" checked={slide.hidden} onChange={(event) => onSlide({ hidden: event.target.checked }, event.target.checked ? '슬라이드 숨기기' : '슬라이드 보이기')} />
      </InspectorSection>
      <InspectorSection title="문서 전체">
        <InspectorField label="종이 색">
          <Join segmented fill aria-label="종이 색">
            <Button size="sm" aria-pressed={deck.mode === 'light'} leftIcon={<Icon name="sun" size={14} />} onClick={() => onDeckMode('light')}>
              밝게
            </Button>
            <Button size="sm" aria-pressed={deck.mode === 'dark'} leftIcon={<Icon name="moon" size={14} />} onClick={() => onDeckMode('dark')}>
              어둡게
            </Button>
          </Join>
        </InspectorField>
        <p className="presentation-muted">개체를 고르면 글자 · 색 · 자리를 바꿀 수 있어요.</p>
      </InspectorSection>
    </>
  );
}

function ElementProps(props: InspectorProps) {
  const { deck, selected, onElements, onAlign, onDistribute, onOrder, onDuplicate, onDelete } = props;
  const one = selected.length === 1 ? selected[0] : null;
  const colors = selected.filter((element): element is Exclude<SlideElement, { kind: 'image' }> => element.kind !== 'image');
  const color = colors.length && colors.every((element) => element.color === colors[0].color) ? colors[0].color : '';
  const usesColor = colors.length > 0 && !(one?.kind === 'chart' && one.chart === 'donut');
  return (
    <>
      <div className="presentation-inspector-head">
        <h2 className="presentation-inspector-title">{one ? describe(one) : `${selected.length}개 고름`}</h2>
        <Tooltip placement="bottom" content="복제">
          <Button size="xs" variant="ghost" shape="square" aria-label="복제" onClick={onDuplicate}>
            <Icon name="copy" size={14} />
          </Button>
        </Tooltip>
        <Tooltip placement="bottom" content="지우기">
          <Button size="xs" variant="ghost" shape="square" color="error" aria-label="지우기" onClick={onDelete}>
            <Icon name="trash-2" size={14} />
          </Button>
        </Tooltip>
      </div>

      {one && hasText(one) && <TextProps element={one} onElements={onElements} />}
      {one?.kind === 'image' && <ImageProps element={one} onElements={onElements} />}
      {one?.kind === 'chart' && <ChartProps element={one} onElements={onElements} />}

      {usesColor && (
        <InspectorSection title="색">
          <div data-nw-mode={deck.mode} className="presentation-swatches">
            <SwatchGroup aria-label="색" size="sm" value={color} onChange={(event) => onElements(() => ({ color: event.target.value as DeckColor }), '색 바꾸기')}>
              {COLORS.map((item) => (
                <Swatch key={item.value} value={item.value} color={item.color} label={item.label} />
              ))}
            </SwatchGroup>
          </div>
        </InspectorSection>
      )}

      <InspectorSection title={one ? '자리와 크기' : '맞추기'}>
        <div className="presentation-tools" role="group" aria-label={one ? '슬라이드에 맞추기' : '서로 맞추기'}>
          {ALIGNS.map((item) => (
            <Tooltip key={item.align} placement="top" content={item.label}>
              <Button size="xs" variant="ghost" shape="square" aria-label={item.label} onClick={() => onAlign(item.align)}>
                <Icon name={item.icon} size={15} />
              </Button>
            </Tooltip>
          ))}
        </div>
        {selected.length > 2 && (
          <InspectorPair>
            <Button size="xs" variant="outline" onClick={() => onDistribute('x')}>
              가로 간격 같게
            </Button>
            <Button size="xs" variant="outline" onClick={() => onDistribute('y')}>
              세로 간격 같게
            </Button>
          </InspectorPair>
        )}
        {one && <BoxProps element={one} onElements={onElements} />}
      </InspectorSection>

      <InspectorSection title="순서">
        <div className="presentation-tools" role="group" aria-label="겹치는 순서">
          {ORDERS.map((item) => (
            <Tooltip key={item.order} placement="top" content={item.label}>
              <Button size="xs" variant="ghost" shape="square" aria-label={item.label} onClick={() => onOrder(item.order)}>
                <Icon name={item.icon} size={15} />
              </Button>
            </Tooltip>
          ))}
        </div>
      </InspectorSection>
    </>
  );
}

type OnElements = InspectorProps['onElements'];

function BoxProps({ element, onElements }: { element: SlideElement; onElements: OnElements }) {
  const field = (key: 'x' | 'y' | 'w' | 'h', label: string) => (
    <InspectorField label={label}>
      <NumberInput
        size="sm"
        block
        controls="end"
        aria-label={label}
        value={element[key]}
        min={key === 'w' || key === 'h' ? 16 : -1280}
        max={2560}
        onChange={(value) => onElements(() => ({ [key]: Math.round(value) }), key === 'x' || key === 'y' ? '옮기기' : '크기 바꾸기', `${key}:${element.id}`)}
      />
    </InspectorField>
  );
  return (
    <InspectorPair>
      {field('x', '가로 자리')}
      {field('y', '세로 자리')}
      {field('w', '폭')}
      {field('h', '높이')}
    </InspectorPair>
  );
}

function TextProps({ element, onElements }: { element: Extract<SlideElement, { text: string }>; onElements: OnElements }) {
  return (
    <InspectorSection title="글자">
      <InspectorPair>
        <InspectorField label="크기">
          <NumberInput
            size="sm"
            block
            controls="end"
            aria-label="글자 크기"
            min={12}
            max={240}
            step={2}
            value={element.size}
            onChange={(size) => onElements(() => ({ size }), '글자 크기', `size:${element.id}`)}
          />
        </InspectorField>
        <InspectorField label="정렬">
          <Join segmented fill aria-label="글자 정렬">
            {TEXT_ALIGNS.map((item) => (
              <Button key={item.align} size="sm" shape="square" aria-label={item.label} aria-pressed={element.align === item.align} onClick={() => onElements(() => ({ align: item.align }), '글자 정렬')}>
                <Icon name={item.icon} size={15} />
              </Button>
            ))}
          </Join>
        </InspectorField>
      </InspectorPair>
      <Toggle size="sm" label="굵게" checked={element.bold} onChange={(event) => onElements(() => ({ bold: event.target.checked }), '굵게')} />
      {element.kind === 'text' && <Toggle size="sm" label="줄마다 점 붙이기" checked={element.list} onChange={(event) => onElements(() => ({ list: event.target.checked }), '목록')} />}
    </InspectorSection>
  );
}

function ImageProps({ element, onElements }: { element: Extract<SlideElement, { kind: 'image' }>; onElements: OnElements }) {
  const id = useId();
  return (
    <InspectorSection title="그림">
      <div className="inspector-field">
        <label htmlFor={id} className="inspector-field-head">
          장면
        </label>
        <Select id={id} size="sm" block value={element.art} onChange={(event) => onElements(() => ({ art: event.target.value as SlideArt }), '그림 바꾸기')}>
          {ARTS.map((item) => (
            <option key={item.art} value={item.art}>
              {item.label}
            </option>
          ))}
        </Select>
      </div>
      <Toggle size="sm" label="모서리 둥글게" checked={element.rounded} onChange={(event) => onElements(() => ({ rounded: event.target.checked }), '모서리')} />
    </InspectorSection>
  );
}

const MAX_ROWS = 8;

function ChartProps({ element, onElements }: { element: ChartElement; onElements: OnElements }) {
  const patchRow = (id: string, change: { label?: string; value?: number }, merge: string) =>
    onElements((item) => (item.kind === 'chart' ? { rows: item.rows.map((row) => (row.id === id ? { ...row, ...change } : row)) } : {}), '차트 값', `${merge}:${id}`);
  return (
    <InspectorSection title="차트">
      <Join segmented fill aria-label="차트 종류">
        {CHARTS.map((item) => (
          <Button key={item.chart} size="sm" aria-pressed={element.chart === item.chart} leftIcon={<Icon name={item.icon} size={14} />} onClick={() => onElements(() => ({ chart: item.chart as ChartKind }), '차트 종류')}>
            {item.label}
          </Button>
        ))}
      </Join>
      <ul className="presentation-rows" aria-label="차트 값">
        {element.rows.map((row, index) => (
          <li key={row.id} className="presentation-row">
            <Input size="sm" block aria-label={`${index + 1}번째 이름`} value={row.label} maxLength={16} onChange={(event) => patchRow(row.id, { label: event.target.value }, 'label')} />
            <NumberInput size="sm" block controls="none" aria-label={`${row.label || `${index + 1}번째`} 값`} min={0} max={999999} value={row.value} onChange={(value) => patchRow(row.id, { value }, 'value')} />
            <Button
              size="xs"
              variant="ghost"
              shape="square"
              aria-label={`${row.label || `${index + 1}번째`} 빼기`}
              disabled={element.rows.length === 1}
              onClick={() => onElements((item) => (item.kind === 'chart' ? { rows: item.rows.filter((entry) => entry.id !== row.id) } : {}), '차트 값 빼기')}
            >
              <Icon name="x" size={14} />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        size="xs"
        variant="outline"
        leftIcon={<Icon name="plus" size={14} />}
        disabled={element.rows.length >= MAX_ROWS}
        onClick={() => onElements((item) => (item.kind === 'chart' ? { rows: [...item.rows, { id: newId('row'), label: `항목 ${item.rows.length + 1}`, value: 10 }] } : {}), '차트 값 더하기')}
      >
        {element.rows.length >= MAX_ROWS ? `${MAX_ROWS}개까지 넣을 수 있어요` : '값 더하기'}
      </Button>
    </InspectorSection>
  );
}
