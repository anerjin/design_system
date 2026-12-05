import type { CSSProperties } from 'react';
import { Badge, Button, EmptyState, Icon, Swatch, SwatchGroup, Tooltip, TooltipShortcut } from '@neowave/core';
import { KIND, TONES, TOOLS, describe, isShapeTool, type BoardItem, type ShapeKind, type Tone, type Tool } from './whiteboard-model';

/*
 * 화이트보드의 떠 있는 막대들 — 도구(아래 가운데), 확대/축소(아래 오른쪽), 선택 막대(고른 것 위), 개체 목록(옆 칸).
 * 모두 data-ui라서 캔버스의 포인터 처리(선택·끌기)가 닿지 않는다.
 */

export function WhiteboardToolbar({
  tool,
  onTool,
  onPlace,
}: {
  tool: Tool;
  onTool: (tool: Tool) => void;
  /** 키보드로 도형 도구를 누르면 화면 가운데에 바로 놓는다(포인터가 없으니) */
  onPlace: (shape: ShapeKind) => void;
}) {
  return (
    <div className="whiteboard-toolbar" data-ui role="group" aria-label="도구">
      {TOOLS.map((item, index) => (
        <Tooltip key={item.tool} placement="top" content={<TooltipShortcut label={item.label} keys={[item.key]} />}>
          <Button
            size="sm"
            variant="ghost"
            shape="square"
            className={index === 2 ? 'whiteboard-toolbar-split' : undefined}
            pressed={tool === item.tool}
            aria-label={item.label}
            aria-keyshortcuts={item.key}
            onClick={(event) => {
              if (event.detail === 0 && isShapeTool(item.tool)) onPlace(item.tool);
              else onTool(item.tool);
            }}
          >
            <Icon name={item.icon} size={17} />
          </Button>
        </Tooltip>
      ))}
    </div>
  );
}

export function WhiteboardZoom({
  zoom,
  onZoom,
  onReset,
  onFit,
}: {
  zoom: number;
  onZoom: (factor: number) => void;
  onReset: () => void;
  onFit: () => void;
}) {
  return (
    <div className="whiteboard-zoom" data-ui role="group" aria-label="확대/축소">
      <Tooltip placement="top" content={<TooltipShortcut label="축소" keys={['−']} />}>
        <Button size="sm" variant="ghost" shape="square" aria-label="축소" aria-keyshortcuts="-" onClick={() => onZoom(1 / 1.25)}>
          <Icon name="zoom-out" size={16} />
        </Button>
      </Tooltip>
      <Tooltip placement="top" content={<TooltipShortcut label="100%로" keys={['0']} />}>
        <Button size="sm" variant="ghost" className="whiteboard-zoom-value" aria-label={`지금 ${Math.round(zoom * 100)}% — 100%로`} onClick={onReset}>
          {Math.round(zoom * 100)}%
        </Button>
      </Tooltip>
      <Tooltip placement="top" content={<TooltipShortcut label="확대" keys={['+']} />}>
        <Button size="sm" variant="ghost" shape="square" aria-label="확대" aria-keyshortcuts="+" onClick={() => onZoom(1.25)}>
          <Icon name="zoom-in" size={16} />
        </Button>
      </Tooltip>
      <Tooltip placement="top" content={<TooltipShortcut label="모두 보기" keys={['Shift', '1']} />}>
        <Button size="sm" variant="ghost" shape="square" aria-label="모두 보기" aria-keyshortcuts="Shift+1" onClick={onFit}>
          <Icon name="maximize" size={16} />
        </Button>
      </Tooltip>
    </div>
  );
}

/** 고른 것 위에 뜨는 막대 — 색, 잇기(둘), 복제, 맨 앞으로, 지우기 */
export function WhiteboardSelectionBar({
  items,
  position,
  onTone,
  onLink,
  onDuplicate,
  onFront,
  onDelete,
}: {
  items: BoardItem[];
  /** 막대 아래 끝 가운데(뷰포트 좌표) */
  position: { x: number; y: number };
  onTone: (tone: Tone) => void;
  onLink: () => void;
  onDuplicate: () => void;
  onFront: () => void;
  onDelete: () => void;
}) {
  const tones = new Set(items.map((item) => item.tone));
  const tone = tones.size === 1 ? String(items[0].tone) : '';
  const label = items.length === 1 ? describe(items[0]) : `${items.length}개`;
  return (
    <div
      className="whiteboard-selection-bar"
      data-ui
      role="group"
      aria-label={`고른 것: ${label}`}
      style={{ '--whiteboard-bar-x': `${position.x}px`, '--whiteboard-bar-y': `${position.y}px` } as CSSProperties}
    >
      {items.length > 1 && (
        <Badge size="sm" variant="soft" className="whiteboard-selection-count">
          {items.length}개
        </Badge>
      )}
      <SwatchGroup aria-label="색" size="xs" value={tone} onChange={(event) => onTone(Number(event.target.value) as Tone)}>
        {TONES.map((item) => (
          <Swatch key={item.value} value={String(item.value)} color={item.color} label={item.label} />
        ))}
      </SwatchGroup>
      <span className="whiteboard-selection-divider" aria-hidden="true" />
      {items.length === 2 && (
        <Tooltip placement="top" content="화살표로 잇기(먼저 고른 것 → 나중 것)">
          <Button size="xs" variant="ghost" shape="square" aria-label="둘을 화살표로 잇기" onClick={onLink}>
            <Icon name="spline" size={15} />
          </Button>
        </Tooltip>
      )}
      <Tooltip placement="top" content={<TooltipShortcut label="복제" keys={['Ctrl', 'D']} />}>
        <Button size="xs" variant="ghost" shape="square" aria-label="복제" aria-keyshortcuts="Control+D" onClick={onDuplicate}>
          <Icon name="copy" size={15} />
        </Button>
      </Tooltip>
      <Tooltip placement="top" content="맨 앞으로">
        <Button size="xs" variant="ghost" shape="square" aria-label="맨 앞으로" onClick={onFront}>
          <Icon name="layers" size={15} />
        </Button>
      </Tooltip>
      <Tooltip placement="top" content={<TooltipShortcut label="지우기" keys={['Del']} />}>
        <Button size="xs" variant="ghost" shape="square" color="error" aria-label="지우기" aria-keyshortcuts="Delete" onClick={onDelete}>
          <Icon name="trash-2" size={15} />
        </Button>
      </Tooltip>
    </div>
  );
}

/** 개체 목록 — 위에 있는 것부터. 누르면 그 개체를 골라 화면에 보이게 하고 포커스를 옮긴다 */
export function WhiteboardLayers({
  items,
  selected,
  onPick,
  headingId,
}: {
  items: BoardItem[];
  selected: string[];
  onPick: (id: string) => void;
  headingId: string;
}) {
  return (
    <section className="whiteboard-layers" aria-labelledby={headingId}>
      <h2 id={headingId} className="whiteboard-layers-title">
        개체 목록 <span className="whiteboard-layers-count">{items.length}</span>
      </h2>
      {items.length ? (
        <ol className="whiteboard-layers-list">
          {[...items].reverse().map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="whiteboard-layers-row"
                aria-current={selected.includes(item.id) ? 'true' : undefined}
                onClick={() => onPick(item.id)}
              >
                <Icon name={KIND[item.kind].icon} size={15} />
                <span className="whiteboard-layers-name">{item.text.trim() || `빈 ${KIND[item.kind].label}`}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState size="sm" variant="dashed" title="아직 개체가 없어요" description="아래 도구로 포스트잇이나 도형을 놓아 보세요." />
      )}
    </section>
  );
}
