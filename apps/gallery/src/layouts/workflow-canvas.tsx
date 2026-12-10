/* 자동화 워크플로 캔버스 — 점 격자 위의 단계 카드와 곡선 연결. 흐름은 위 → 아래 또는 왼쪽 → 오른쪽(flow.axis, 모양은 data-axis).
 *
 * 포인터: 빈 곳 끌기 = 화면 이동, Shift + 빈 곳 끌기 = 범위 선택, 카드 끌기 = 옮기기(격자 8px), 나가는 점 끌기 = 잇기
 * (단계 위에 놓으면 연결, 빈 곳에 놓으면 그 자리에 새 단계), 선 누르기 = 선 고르기, 선 위 + = 사이에 넣기.
 * 휠 · 두 손가락 = 이동, Ctrl · ⌘ + 휠 · 벌리기 = 확대/축소. 키보드는 레이아웃이 받는다 — 카드는 탭 하나로 묶이고 화살표로 옮겨 다닌다.
 */
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { Button, Icon } from '@neowave/core';
import { intersects, rectFromPoints, snapTo, toWorld, useCanvasTouch, useCanvasWheel, type Rect, type View } from '../shared/canvas';
import { GRID, SHAPE, connectProblem, cornerFrom, curve, edgesFrom, inPoint, outPoint, rectOf, summaryOf, type Flow, type FlowNode, type Problem } from './workflow-model';
import { StatusMark, StepIcon } from './workflow-parts';
import { STEP_STATUS, edgeState, stepOf, type Run } from './workflow-run';
import { CATEGORIES, isTrigger, portsOf, stepDef, type Port } from './workflow-steps';

type Drag =
  | { kind: 'pan'; sx: number; sy: number; view: View }
  | { kind: 'move'; sx: number; sy: number; ids: string[]; id: string }
  | { kind: 'marquee'; wx: number; wy: number; base: string[] }
  | { kind: 'link'; from: string; port: Port }
  /** 누르기만 — Shift로 고른 것에서 뺐을 때. 이어서 오는 포커스가 다시 고르지 않게 */
  | { kind: 'press' };

type Preview =
  | { kind: 'pan' }
  | { kind: 'move'; dx: number; dy: number; ids: string[] }
  | { kind: 'marquee'; rect: Rect }
  | { kind: 'link'; from: string; port: Port; x: number; y: number; target: string | null; blocked: boolean }
  | null;

/** 단계 목록에서 끌고 온 것이 놓일 곳 */
export type DropTarget = { kind: 'edge'; id: string } | { kind: 'node'; id: string } | { kind: 'canvas'; x: number; y: number };

export const nodeDomId = (prefix: string, id: string) => `${prefix}-node-${id}`;
export const nodeName = (node: FlowNode) => node.title.trim() || stepDef(node.type).label;

export interface WorkflowCanvasProps {
  flow: Flow;
  view: View;
  /** glide: 명령으로 바꾼 보기는 미끄러지고, 손으로 옮긴 것은 바로 */
  glide: boolean;
  onView: (view: View) => void;
  selected: readonly string[];
  selectedEdge: string | null;
  onSelect: (ids: string[]) => void;
  onSelectEdge: (id: string | null) => void;
  /** 끌지 않고 눌렀을 때 — 좁은 화면에서 설정 서랍을 연다 */
  onOpen: (id: string) => void;
  onMove: (ids: string[], dx: number, dy: number) => void;
  onConnect: (from: string, port: Port, to: string) => void;
  onAddOnEdge: (edgeId: string) => void;
  onAddAfter: (id: string, port: Port) => void;
  /** 연결을 빈 곳에 놓았다 — 그 자리에 새 단계 */
  onAddAt: (x: number, y: number, from: string, port: Port) => void;
  onDisconnect: (edgeId: string) => void;
  problems: readonly Problem[];
  run: Run | null;
  /** 단계 목록에서 끌고 온 것이 지금 놓일 곳 */
  drop: DropTarget | null;
  /** Tab으로 들어올 카드 */
  tabStop: string | null;
  viewportRef: RefObject<HTMLDivElement>;
  idPrefix: string;
  hintId: string;
  children?: ReactNode;
}

const STUB = 34;

export function WorkflowCanvas({
  flow,
  view,
  glide,
  onView,
  selected,
  selectedEdge,
  onSelect,
  onSelectEdge,
  onOpen,
  onMove,
  onConnect,
  onAddOnEdge,
  onAddAfter,
  onAddAt,
  onDisconnect,
  problems,
  run,
  drop,
  tabStop,
  viewportRef,
  idPrefix,
  hintId,
  children,
}: WorkflowCanvasProps) {
  const { axis } = flow;
  const { w, h } = SHAPE[axis];
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<Preview>(null);
  /** 누르기 전에 고른 단계 · 선 — 두 손가락으로 화면을 잡으면 돌려놓는다 */
  const before = useRef({ selected, selectedEdge });
  useCanvasWheel(viewportRef, view, onView);
  useCanvasTouch(viewportRef, view, onView, () => {
    drag.current = null;
    setPreview(null);
    if (before.current.selectedEdge) onSelectEdge(before.current.selectedEdge);
    else onSelect([...before.current.selected]);
  });

  const local = (event: { clientX: number; clientY: number }) => {
    const box = viewportRef.current!.getBoundingClientRect();
    return { sx: event.clientX - box.left, sy: event.clientY - box.top };
  };
  const finish = (event: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = null;
    setPreview(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    before.current = { selected, selectedEdge };
    if (event.button === 2 || drag.current) return;
    const target = event.target as Element;
    if (target.closest('[data-ui]')) return;
    const { sx, sy } = local(event);
    const world = toWorld(view, sx, sy);
    const id = target.closest<HTMLElement>('[data-node]')?.dataset.node;
    const port = target.closest<HTMLElement>('[data-port]')?.dataset.port as Port | undefined;
    const edge = target.closest<SVGElement>('[data-edge]')?.dataset.edge;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (event.button === 1) {
      event.preventDefault();
      drag.current = { kind: 'pan', sx, sy, view };
    } else if (id && port) {
      event.preventDefault();
      drag.current = { kind: 'link', from: id, port };
      setPreview({ kind: 'link', from: id, port, x: world.x, y: world.y, target: null, blocked: false });
    } else if (id) {
      const next = event.shiftKey ? (selected.includes(id) ? selected.filter((key) => key !== id) : [...selected, id]) : selected.includes(id) ? [...selected] : [id];
      onSelect(next);
      drag.current = next.includes(id) ? { kind: 'move', sx, sy, ids: next, id } : { kind: 'press' };
    } else {
      // 빈 곳 · 선 — 포커스는 캔버스에 둬서 Delete · 단축키가 닿게
      event.preventDefault();
      viewportRef.current?.focus({ preventScroll: true });
      if (edge) {
        onSelectEdge(edge);
      } else if (event.shiftKey) {
        drag.current = { kind: 'marquee', wx: world.x, wy: world.y, base: [...selected] };
      } else {
        onSelect([]);
        drag.current = { kind: 'pan', sx, sy, view };
      }
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const { sx, sy } = local(event);
    const world = toWorld(view, sx, sy);
    switch (current.kind) {
      case 'pan':
        setPreview({ kind: 'pan' });
        onView({ ...current.view, x: current.view.x + sx - current.sx, y: current.view.y + sy - current.sy });
        break;
      case 'move': {
        const dx = snapTo((sx - current.sx) / view.zoom, GRID);
        const dy = snapTo((sy - current.sy) / view.zoom, GRID);
        setPreview((shown) => (dx || dy || shown ? { kind: 'move', dx, dy, ids: current.ids } : null));
        break;
      }
      case 'marquee': {
        const rect = rectFromPoints(current.wx, current.wy, world.x, world.y);
        setPreview({ kind: 'marquee', rect });
        onSelect([...new Set([...current.base, ...flow.nodes.filter((node) => intersects(rect, rectOf(node, axis))).map((node) => node.id)])]);
        break;
      }
      case 'link': {
        const over = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-node]')?.dataset.node ?? null;
        const target = over === current.from ? null : over;
        setPreview({ ...current, x: world.x, y: world.y, target, blocked: target !== null && connectProblem(flow, current.from, current.port, target) !== null });
        break;
      }
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    const shown = preview;
    if (!current) return;
    finish(event);
    if (current.kind === 'move') {
      if (shown?.kind === 'move') {
        if (shown.dx || shown.dy) onMove(current.ids, shown.dx, shown.dy);
      } else if (!event.shiftKey) {
        onSelect([current.id]);
        onOpen(current.id);
      }
    } else if (current.kind === 'link' && shown?.kind === 'link') {
      if (shown.target) onConnect(current.from, current.port, shown.target);
      else {
        const from = flow.nodes.find((node) => node.id === current.from)!;
        const at = outPoint(from, current.port, axis);
        // 점만 눌렀다 놓은 것은 '다음에 추가', 멀리 끌어 놓은 것은 그 자리에 추가
        if (Math.hypot(shown.x - at.x, shown.y - at.y) < STUB) onAddAfter(current.from, current.port);
        else {
          const corner = cornerFrom(shown, axis);
          onAddAt(corner.x, corner.y, current.from, current.port);
        }
      }
    }
  };

  const placed = flow.nodes.map((node) => (preview?.kind === 'move' && preview.ids.includes(node.id) ? { ...node, x: node.x + preview.dx, y: node.y + preview.dy } : node));
  const byId = new Map(placed.map((node) => [node.id, node]));
  const trouble = new Map<string, string[]>();
  for (const problem of problems) if (problem.node) trouble.set(problem.node, [...(trouble.get(problem.node) ?? []), problem.message]);
  const linkFrom = preview?.kind === 'link' ? byId.get(preview.from) : undefined;
  const linkTo = preview?.kind === 'link' && preview.target && !preview.blocked ? byId.get(preview.target) : undefined;

  const style = { '--workflow-x': `${view.x}px`, '--workflow-y': `${view.y}px`, '--workflow-zoom': view.zoom } as CSSProperties;

  return (
    <div
      ref={viewportRef}
      className="workflow-viewport"
      data-axis={axis}
      data-glide={glide || undefined}
      data-drag={preview?.kind}
      data-dropping={drop ? '' : undefined}
      style={style}
      tabIndex={-1}
      role="region"
      aria-roledescription="워크플로 캔버스"
      aria-label={`단계 ${flow.nodes.length}개`}
      aria-describedby={hintId}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={finish}
    >
      <div className="workflow-world">
        <svg className="workflow-edges" width="1" height="1" aria-hidden="true">
          {flow.edges.map((edge) => {
            const from = byId.get(edge.from);
            const to = byId.get(edge.to);
            if (!from || !to) return null;
            const d = curve(outPoint(from, edge.port, axis), inPoint(to, axis), axis);
            // d를 CSS로도 줘서 카드가 미끄러질 때 선이 같이 움직인다(모르는 브라우저는 속성 값으로 바로)
            const path = { d: `path("${d}")` } as CSSProperties;
            return (
              <g key={edge.id} className="workflow-edge" data-state={edgeState(run, edge)} data-selected={selectedEdge === edge.id || undefined} data-drop={(drop?.kind === 'edge' && drop.id === edge.id) || undefined}>
                <path className="workflow-edge-line" d={d} style={path} />
                <path className="workflow-edge-flow" d={d} style={path} pathLength={100} />
                <path className="workflow-edge-hit" data-edge={edge.id} d={d} style={path} />
              </g>
            );
          })}
          {linkFrom && preview?.kind === 'link' && (
            <path className="workflow-edge-draft" data-blocked={preview.blocked || undefined} d={curve(outPoint(linkFrom, preview.port, axis), linkTo ? inPoint(linkTo, axis) : { x: preview.x, y: preview.y }, axis)} />
          )}
        </svg>

        {placed.map((node) => {
          const step = stepOf(run, node.id);
          const messages = trouble.get(node.id);
          const isSelected = selected.includes(node.id);
          const category = CATEGORIES[stepDef(node.type).category].label;
          const summary = summaryOf(node);
          return (
            <div
              key={node.id}
              className="workflow-node"
              data-node={node.id}
              data-status={step?.status}
              data-off={node.off || undefined}
              data-problem={messages ? '' : undefined}
              data-moving={(preview?.kind === 'move' && preview.ids.includes(node.id)) || undefined}
              data-target={preview?.kind === 'link' && preview.target === node.id ? (preview.blocked ? 'blocked' : 'ok') : drop?.kind === 'node' && drop.id === node.id ? 'ok' : undefined}
              style={{ translate: `${node.x}px ${node.y}px`, width: w, height: h }}
            >
              <div
                id={nodeDomId(idPrefix, node.id)}
                className="workflow-node-card"
                role="button"
                tabIndex={tabStop === node.id ? 0 : -1}
                aria-pressed={isSelected}
                aria-describedby={hintId}
                aria-label={[category, nodeName(node), summary, node.off && '꺼 둠', step && STEP_STATUS[step.status], messages && `고칠 곳: ${messages.join(' ')}`].filter(Boolean).join(', ')}
                onFocus={() => {
                  if (!isSelected && !drag.current) onSelect([node.id]);
                }}
              >
                <StepIcon type={node.type} size={axis === 'right' ? 'sm' : 'md'} />
                <span className="workflow-node-text">
                  <span className="workflow-node-title">{nodeName(node)}</span>
                  <span className="workflow-node-summary" data-empty={!summary || undefined}>
                    {node.off ? '꺼 둔 단계' : summary || '설정이 필요해요'}
                  </span>
                </span>
                {step ? <StatusMark status={step.status} /> : messages && <Icon name="triangle-alert" size={18} className="workflow-node-warn" />}
              </div>
              {!isTrigger(node.type) && <span className="workflow-port workflow-port-in" aria-hidden="true" />}
              {portsOf(node.type).map((port) => {
                const open = !edgesFrom(flow, node.id).some((edge) => edge.port === port.id);
                return (
                  <span key={port.id} className="workflow-out" data-side={port.id}>
                    <span className="workflow-port" data-port={port.id} aria-hidden="true" />
                    {port.label && <span className="workflow-port-label">{port.label}</span>}
                    {open && !preview && (
                      <span className="workflow-stub" data-ui="">
                        <Button
                          size="xs"
                          variant="surface"
                          shape="circle"
                          tabIndex={-1}
                          aria-label={`${nodeName(node)}${port.label ? ` — ${port.label}` : ''} 다음에 추가`}
                          onClick={() => onAddAfter(node.id, port.id)}
                        >
                          <Icon name="plus" size={14} />
                        </Button>
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          );
        })}

        {!preview &&
          flow.edges.map((edge) => {
            const from = byId.get(edge.from);
            const to = byId.get(edge.to);
            if (!from || !to) return null;
            const a = outPoint(from, edge.port, axis);
            const b = inPoint(to, axis);
            const names = `${nodeName(from)}에서 ${nodeName(to)}`;
            return (
              <span
                key={edge.id}
                className="workflow-edge-tools"
                data-ui=""
                data-edge={edge.id}
                data-selected={selectedEdge === edge.id || undefined}
                style={{ translate: `${(a.x + b.x) / 2}px ${(a.y + b.y) / 2}px` }}
              >
                <Button size="xs" variant="surface" shape="circle" tabIndex={-1} aria-label={`${names} 사이에 추가`} onClick={() => onAddOnEdge(edge.id)}>
                  <Icon name="plus" size={14} />
                </Button>
                {selectedEdge === edge.id && (
                  <Button size="xs" variant="surface" color="error" shape="circle" tabIndex={-1} aria-label={`${names} 연결 끊기`} onClick={() => onDisconnect(edge.id)}>
                    <Icon name="x" size={14} />
                  </Button>
                )}
              </span>
            );
          })}

        {drop?.kind === 'canvas' && <div className="workflow-ghost" style={{ left: drop.x, top: drop.y, width: w, height: h }} aria-hidden="true" />}
        {preview?.kind === 'marquee' && <div className="workflow-marquee" style={{ left: preview.rect.x, top: preview.rect.y, width: preview.rect.w, height: preview.rect.h }} aria-hidden="true" />}
      </div>
      {children}
    </div>
  );
}
