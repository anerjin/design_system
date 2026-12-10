/* 자동화 워크플로(NW-L-WORKFLOW) — 노드 · 연결 · 검사 · 자동 정렬. React 없이(workflow-model.test.mjs).
 *
 * 흐름의 방향(axis)은 둘: down = 위에서 아래로, right = 왼쪽에서 오른쪽으로. 들어오는 자리는 카드의 앞쪽 변 가운데, 나가는 자리는
 * 반대쪽 변(갈래는 둘로 나뉜다). 자리 계산은 x · y 대신 앞으로(ahead) · 옆으로(aside)로 하고 두 방향이 같은 코드를 쓴다.
 * 연결은 되돌아오지 않는다(순환 금지). 한 자리에서 여럿으로, 여럿에서 한 단계로는 이을 수 있다.
 * 모든 함수는 새 Flow를 돌려준다. 단계 종류는 workflow-steps.ts, 시험 실행은 workflow-run.ts.
 */
import { josa } from '../shared/josa.ts';
import { fieldProblem, isTrigger, portsOf, shownFields, stepDef, type Config, type Port, type StepType } from './workflow-steps.ts';

export interface FlowNode {
  id: string;
  type: StepType;
  title: string;
  x: number;
  y: number;
  config: Config;
  /** 꺼 둔 단계 — 실행에서 건너뛰고 들어온 값을 그대로 넘긴다 */
  off?: boolean;
  /** 실패해도 다음 단계로 */
  keepGoing?: boolean;
}

export interface FlowEdge {
  id: string;
  from: string;
  port: Port;
  to: string;
}

/** 흐름의 방향 — down = 위에서 아래로, right = 왼쪽에서 오른쪽으로 */
export type FlowAxis = 'down' | 'right';

export interface Flow {
  axis: FlowAxis;
  nodes: readonly FlowNode[];
  edges: readonly FlowEdge[];
}

export type NewId = (prefix: string) => string;

interface Shape {
  /** 카드 크기 */
  w: number;
  h: number;
  /** 다음 단계까지 */
  ahead: number;
  /** 나란한 갈래까지 */
  aside: number;
  /** 나가는 자리 — 변에서 몇 분의 몇 */
  ports: Record<Port, number>;
}
/** 가로 흐름은 아이콘을 위에 둔 좁은 카드 — 옆으로 긴 카드를 늘어놓으면 화면에 맞췄을 때 글이 안 읽힌다 */
export const SHAPE: Record<FlowAxis, Shape> = {
  down: { w: 240, h: 64, ahead: 120, aside: 280, ports: { out: 0.5, yes: 0.25, no: 0.75 } },
  right: { w: 160, h: 104, ahead: 216, aside: 144, ports: { out: 0.5, yes: 0.2, no: 0.8 } },
};
export const GRID = 8;
const snap = (value: number) => Math.round(value / GRID) * GRID;

export const EMPTY: Flow = { axis: 'down', nodes: [], edges: [] };

export const nodeOf = (flow: Flow, id: string | null | undefined) => flow.nodes.find((node) => node.id === id);
export const rectOf = (node: FlowNode, axis: FlowAxis) => ({ x: node.x, y: node.y, w: SHAPE[axis].w, h: SHAPE[axis].h });
export const portLabel = (type: StepType, port: Port) => portsOf(type).find((item) => item.id === port)?.label ?? '';

/* ---- 자리 ---------------------------------------------------------------------------- */

interface Point {
  x: number;
  y: number;
}
const aheadOf = (axis: FlowAxis, at: Point) => (axis === 'right' ? at.x : at.y);
const asideOf = (axis: FlowAxis, at: Point) => (axis === 'right' ? at.y : at.x);
const pointAt = (axis: FlowAxis, ahead: number, aside: number): Point => (axis === 'right' ? { x: ahead, y: aside } : { x: aside, y: ahead });
const shifted = <T extends Point>(axis: FlowAxis, at: T, ahead: number, aside: number): T => {
  const by = pointAt(axis, ahead, aside);
  return { ...at, x: at.x + by.x, y: at.y + by.y };
};

export function outPoint(node: FlowNode, port: Port, axis: FlowAxis): Point {
  const { w, h, ports } = SHAPE[axis];
  return axis === 'right' ? { x: node.x + w, y: node.y + h * ports[port] } : { x: node.x + w * ports[port], y: node.y + h };
}
export const inPoint = (node: FlowNode, axis: FlowAxis): Point =>
  axis === 'right' ? { x: node.x, y: node.y + SHAPE.right.h / 2 } : { x: node.x + SHAPE.down.w / 2, y: node.y };
/** 들어오는 자리가 at에 오게 하는 카드의 왼쪽 위 */
export const cornerFrom = (at: Point, axis: FlowAxis): Point =>
  axis === 'right' ? { x: at.x, y: at.y - SHAPE.right.h / 2 } : { x: at.x - SHAPE.down.w / 2, y: at.y };

/** 흐름 방향으로 나가 흐름 방향으로 들어오는 곡선. 가운데(t = 0.5)는 두 점의 중간이다 */
export function curve(a: Point, b: Point, axis: FlowAxis): string {
  const pull = Math.max(28, Math.abs(aheadOf(axis, b) - aheadOf(axis, a)) / 2);
  const out = shifted(axis, a, pull, 0);
  const into = shifted(axis, b, -pull, 0);
  return `M ${a.x} ${a.y} C ${out.x} ${out.y}, ${into.x} ${into.y}, ${b.x} ${b.y}`;
}

/* ---- 구조 ---------------------------------------------------------------------------- */

const portRank = (type: StepType, port: Port) => portsOf(type).findIndex((item) => item.id === port);

/** 이 단계에서 나가는 연결 — 갈래 순서(예 → 아니요)대로 */
export function edgesFrom(flow: Flow, id: string): FlowEdge[] {
  const node = nodeOf(flow, id);
  if (!node) return [];
  return flow.edges.filter((edge) => edge.from === id).sort((a, b) => portRank(node.type, a.port) - portRank(node.type, b.port));
}
export const edgesTo = (flow: Flow, id: string) => flow.edges.filter((edge) => edge.to === id);

/** id에서 화살표를 따라 닿는 모든 단계(자신은 빼고) */
export function reach(flow: Flow, id: string, direction: 'down' | 'up' = 'down'): Set<string> {
  const seen = new Set<string>();
  const queue = [id];
  while (queue.length) {
    const at = queue.pop()!;
    for (const edge of flow.edges) {
      const [here, next] = direction === 'down' ? [edge.from, edge.to] : [edge.to, edge.from];
      if (here === at && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

export interface Structure {
  /** 실행 · 목록 순서 — 앞 단계가 모두 나온 뒤에 나온다. 갈래는 하나를 끝까지 간 다음 다른 하나 */
  order: FlowNode[];
  /** 시작에서 몇 번째 줄인가(가장 긴 길) */
  depth: Map<string, number>;
  /** 이 단계로 오는 모든 길이 꼭 지나는 가장 가까운 앞 단계. 없으면 null */
  gate: Map<string, string | null>;
  /** 갈래 안으로 몇 번 들어와 있나 — 갈래가 다시 합쳐지면 줄어든다 */
  indent: Map<string, number>;
}

export function structure(flow: Flow): Structure {
  const left = new Map(flow.nodes.map((node) => [node.id, edgesTo(flow, node.id).length]));
  const depth = new Map<string, number>();
  const gate = new Map<string, string | null>();
  const indent = new Map<string, number>();
  const gateLevel = new Map<string, number>();
  const order: FlowNode[] = [];
  const level = (id: string | null) => (id === null ? -1 : gateLevel.get(id)!);

  // 트리거 먼저, 그다음 이어지지 않은 단계 — 같으면 옆으로 앞선 것부터(세로 흐름은 왼쪽, 가로 흐름은 위). 스택이라 거꾸로 넣는다
  const roots = flow.nodes
    .filter((node) => left.get(node.id) === 0)
    .sort((a, b) => Number(isTrigger(b.type)) - Number(isTrigger(a.type)) || asideOf(flow.axis, a) - asideOf(flow.axis, b) || aheadOf(flow.axis, a) - aheadOf(flow.axis, b));
  const stack = roots.reverse();

  while (stack.length) {
    const node = stack.pop()!;
    order.push(node);
    const parents = edgesTo(flow, node.id);
    depth.set(node.id, parents.length ? Math.max(...parents.map((edge) => depth.get(edge.from)!)) + 1 : 0);

    let common: string | null = parents.length ? parents[0].from : null;
    for (const edge of parents.slice(1)) {
      let other: string | null = edge.from;
      while (common !== other) {
        if (level(common) >= level(other)) common = common === null ? null : gate.get(common)!;
        else other = gate.get(other!)!;
      }
    }
    gate.set(node.id, common);
    gateLevel.set(node.id, level(common) + 1);
    const inBranch = common !== null && new Set(parents.map((edge) => edge.port)).size === 1 && parents[0].from === common && parents[0].port !== 'out';
    indent.set(node.id, common === null ? 0 : indent.get(common)! + (inBranch ? 1 : 0));

    for (const edge of edgesFrom(flow, node.id).reverse()) {
      const rest = left.get(edge.to)! - 1;
      left.set(edge.to, rest);
      if (rest === 0) stack.push(nodeOf(flow, edge.to)!);
    }
  }
  return { order, depth, gate, indent };
}

/* ---- 잇기 ---------------------------------------------------------------------------- */

/** 이을 수 없는 까닭 한 문장. 이을 수 있으면 null */
export function connectProblem(flow: Flow, from: string, port: Port, to: string): string | null {
  const target = nodeOf(flow, to);
  if (!target || !nodeOf(flow, from)) return '단계를 찾을 수 없어요.';
  if (from === to) return '자기 자신과는 이을 수 없어요.';
  if (isTrigger(target.type)) return '트리거 앞에는 단계를 둘 수 없어요.';
  if (flow.edges.some((edge) => edge.from === from && edge.port === port && edge.to === to)) return '이미 이어져 있어요.';
  if (reach(flow, to).has(from)) return '되돌아오는 연결은 만들 수 없어요.';
  return null;
}

export function connect(flow: Flow, from: string, port: Port, to: string, newId: NewId): Flow {
  if (connectProblem(flow, from, port, to)) return flow;
  return { ...flow, edges: [...flow.edges, { id: newId('edge'), from, port, to }] };
}

export const disconnect = (flow: Flow, edgeId: string): Flow => ({ ...flow, edges: flow.edges.filter((edge) => edge.id !== edgeId) });

/** 이 자리에서 이을 수 있는 단계들 */
export const connectTargets = (flow: Flow, from: string, port: Port) =>
  structure(flow).order.filter((node) => connectProblem(flow, from, port, node.id) === null);

/* ---- 넣기 · 빼기 --------------------------------------------------------------------- */

export function newNode(type: StepType, newId: NewId, x = 0, y = 0): FlowNode {
  const def = stepDef(type);
  return { id: newId('step'), type, title: def.label, x: snap(x), y: snap(y), config: { ...def.initial } };
}

const touches = (a: Point, b: Point, axis: FlowAxis) =>
  Math.abs(a.x - b.x) < SHAPE[axis].w + 16 && Math.abs(a.y - b.y) < SHAPE[axis].h + 16;

/** 겹치지 않는 자리에 놓는다 — 겹치면 옆으로 한 칸씩(세로 흐름은 오른쪽, 가로 흐름은 아래) */
export function addNode(flow: Flow, node: FlowNode): Flow {
  let placed = node;
  while (flow.nodes.some((other) => touches(other, placed, flow.axis))) placed = shifted(flow.axis, placed, 0, SHAPE[flow.axis].aside);
  return { ...flow, nodes: [...flow.nodes, placed] };
}

/** 선 사이에 끼운다 — 자리가 모자라면 다음 단계들을 흐름 방향으로 민다. 갈래 단계는 첫 갈래로 잇는다 */
export function insertOnEdge(flow: Flow, edgeId: string, node: FlowNode, newId: NewId): Flow {
  const edge = flow.edges.find((item) => item.id === edgeId);
  const from = nodeOf(flow, edge?.from);
  const to = nodeOf(flow, edge?.to);
  if (!edge || !from || !to || isTrigger(node.type)) return flow;
  const { axis } = flow;
  const apart = aheadOf(axis, to) - aheadOf(axis, from);
  const push = Math.max(0, 2 * SHAPE[axis].ahead - apart);
  const after = reach(flow, to.id).add(to.id);
  const placed: FlowNode = { ...node, ...pointAt(axis, snap(aheadOf(axis, from) + (apart + push) / 2), asideOf(axis, to)) };
  return {
    ...flow,
    nodes: [...flow.nodes.map((item) => (push && after.has(item.id) ? shifted(axis, item, push, 0) : item)), placed],
    edges: [
      ...flow.edges.map((item) => (item.id === edgeId ? { ...item, to: placed.id } : item)),
      { id: newId('edge'), from: placed.id, port: portsOf(placed.type)[0].id, to: to.id },
    ],
  };
}

/** 한 단계 다음에 넣는다 — 이미 이어진 자리면 그 사이에 끼운다 */
export function addAfter(flow: Flow, fromId: string, port: Port, node: FlowNode, newId: NewId): Flow {
  const from = nodeOf(flow, fromId);
  if (!from || isTrigger(node.type)) return flow;
  const edge = flow.edges.find((item) => item.from === fromId && item.port === port);
  if (edge) return insertOnEdge(flow, edge.id, node, newId);
  const { ahead, aside } = SHAPE[flow.axis];
  const side = port === 'out' ? 0 : port === 'yes' ? -aside / 2 : aside / 2;
  const at = shifted(flow.axis, { x: from.x, y: from.y }, ahead, side);
  const next = addNode(flow, { ...node, x: snap(at.x), y: snap(at.y) });
  return connect(next, fromId, port, node.id, newId);
}

/** 다음 단계를 붙일 자리 — 빈 갈래가 있으면 그쪽, 없으면 첫 자리 */
export const freePort = (flow: Flow, node: FlowNode): Port =>
  (portsOf(node.type).find((port) => !flow.edges.some((edge) => edge.from === node.id && edge.port === port.id)) ?? portsOf(node.type)[0]).id;

/** 지운 자리는 앞뒤를 다시 잇는다(들어오는 선과 나가는 선이 하나씩일 때) */
export function removeNodes(flow: Flow, ids: readonly string[], newId: NewId): Flow {
  return ids.reduce<Flow>((current, id) => {
    const before = edgesTo(current, id);
    const after = edgesFrom(current, id);
    const rest: Flow = { ...current, nodes: current.nodes.filter((node) => node.id !== id), edges: current.edges.filter((edge) => edge.from !== id && edge.to !== id) };
    return before.length === 1 && after.length === 1 ? connect(rest, before[0].from, before[0].port, after[0].to, newId) : rest;
  }, flow);
}

/** 고른 단계와 그 사이의 연결을 옆에 하나 더(세로 흐름은 오른쪽, 가로 흐름은 아래) */
export function duplicateNodes(flow: Flow, ids: readonly string[], newId: NewId): { flow: Flow; ids: string[] } {
  const copies = new Map(flow.nodes.filter((node) => ids.includes(node.id)).map((node) => [node.id, newId('step')]));
  const originals = flow.nodes.filter((node) => copies.has(node.id));
  if (!originals.length) return { flow, ids: [] };
  const taken = flow.nodes.filter((node) => !copies.has(node.id));
  const { axis } = flow;
  const at = originals.map((node) => asideOf(axis, node));
  let by = Math.max(...at) - Math.min(...at) + SHAPE[axis].aside;
  while (originals.some((node) => taken.some((other) => touches(other, shifted(axis, node, 0, by), axis)))) by += SHAPE[axis].aside;
  const nodes = originals.map((node) => ({ ...shifted(axis, node, 0, by), id: copies.get(node.id)!, title: `${node.title} (사본)` }));
  const edges = flow.edges
    .filter((edge) => copies.has(edge.from) && copies.has(edge.to))
    .map((edge) => ({ ...edge, id: newId('edge'), from: copies.get(edge.from)!, to: copies.get(edge.to)! }));
  return { flow: { ...flow, nodes: [...flow.nodes, ...nodes], edges: [...flow.edges, ...edges] }, ids: nodes.map((node) => node.id) };
}

export const moveNodes = (flow: Flow, ids: readonly string[], dx: number, dy: number): Flow => ({
  ...flow,
  nodes: flow.nodes.map((node) => (ids.includes(node.id) ? { ...node, x: node.x + dx, y: node.y + dy } : node)),
});

export const patchNode = (flow: Flow, id: string, patch: Partial<Omit<FlowNode, 'id'>>): Flow => ({
  ...flow,
  nodes: flow.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
});

/* ---- 자동 정렬 ------------------------------------------------------------------------ */

/**
 * 앞으로 = 시작에서 가장 긴 길, 옆으로 = 갈래마다 나란히. 갈라졌다 합쳐지는 단계는 갈라진 곳의 다음 가운데로 온다.
 * 마지막에 나란한 것끼리 겹치면 옆으로 민다. axis를 주면 그 방향으로 바꿔 놓는다(순서는 지금 방향으로 읽는다).
 */
export function arrange(flow: Flow, axis: FlowAxis = flow.axis): Flow {
  const { order, depth, gate } = structure(flow);
  const inside = new Map<string | null, FlowNode[]>();
  for (const node of order) inside.set(gate.get(node.id)!, [...(inside.get(gate.get(node.id)!) ?? []), node]);
  /** 바로 다음 단계(나란히)와 합쳐진 단계(가운데)로 나눈다. 바로 다음은 갈래 순서대로 */
  const split = (id: string | null) => {
    const all = inside.get(id) ?? [];
    if (id === null) return { side: all.filter((node) => !edgesTo(flow, node.id).length), merged: all.filter((node) => edgesTo(flow, node.id).length) };
    const rank = new Map(edgesFrom(flow, id).map((edge, index) => [edge.to, index]));
    const direct = (node: FlowNode) => edgesTo(flow, node.id).every((edge) => edge.from === id);
    return { side: all.filter(direct).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!), merged: all.filter((node) => !direct(node)) };
  };
  const width = new Map<string, number>();
  const spanOf = (id: string | null): number => {
    const { side, merged } = split(id);
    for (const node of [...side, ...merged]) width.set(node.id, spanOf(node.id));
    return Math.max(1, side.reduce((sum, node) => sum + width.get(node.id)!, 0), ...merged.map((node) => width.get(node.id)!));
  };
  const total = spanOf(null);
  const center = new Map<string, number>();
  const place = (id: string | null, middle: number) => {
    if (id !== null) center.set(id, middle);
    const { side, merged } = split(id);
    let at = middle - side.reduce((sum, node) => sum + width.get(node.id)!, 0) / 2;
    for (const node of side) {
      const span = width.get(node.id)!;
      place(node.id, at + span / 2);
      at += span;
    }
    for (const node of merged) place(node.id, middle);
  };
  place(null, total / 2);

  const side = new Map<string, number>();
  for (const row of new Set(depth.values())) {
    let edge = -Infinity;
    for (const node of order.filter((item) => depth.get(item.id) === row).sort((a, b) => center.get(a.id)! - center.get(b.id)!)) {
      const at = Math.max(edge, center.get(node.id)!);
      side.set(node.id, at);
      edge = at + 1;
    }
  }
  const { ahead, aside } = SHAPE[axis];
  return { ...flow, axis, nodes: flow.nodes.map((node) => ({ ...node, ...pointAt(axis, depth.get(node.id)! * ahead, snap((side.get(node.id)! - 0.5) * aside)) })) };
}

/* ---- 앞 단계에서 오는 값 ---------------------------------------------------------------- */

export interface Variable {
  name: string;
  /** 이 값을 만든 단계 */
  from: FlowNode;
}

/** 이 단계에서 쓸 수 있는 값 — 앞 단계 순서대로, 같은 이름은 가까운 것 */
export function variablesAt(flow: Flow, id: string): Variable[] {
  const before = reach(flow, id, 'up');
  const found = new Map<string, Variable>();
  for (const node of structure(flow).order) {
    if (!before.has(node.id) || node.off) continue;
    for (const name of stepDef(node.type).outputs(node.config)) found.set(name, { name, from: node });
  }
  return [...found.values()];
}

/* ---- 검사 ---------------------------------------------------------------------------- */

export interface Problem {
  /** null이면 워크플로 전체의 문제 */
  node: string | null;
  /** 설정 칸. 연결 문제면 'link' */
  field: string;
  message: string;
}

/** 고칠 곳 — 실행 순서대로 */
export function problems(flow: Flow): Problem[] {
  if (!flow.nodes.length) return [];
  const found: Problem[] = [];
  if (!flow.nodes.some((node) => isTrigger(node.type))) found.push({ node: null, field: 'trigger', message: '시작할 트리거가 없어요.' });
  for (const node of structure(flow).order) {
    if (node.off) continue;
    if (!isTrigger(node.type) && !edgesTo(flow, node.id).length) found.push({ node: node.id, field: 'link', message: '앞 단계와 이어지지 않았어요.' });
    const known = new Set(variablesAt(flow, node.id).map((item) => item.name));
    for (const field of shownFields(node.type, node.config)) {
      const message = fieldProblem(field, node.config, known);
      if (message) found.push({ node: node.id, field: field.key, message });
    }
    if (portsOf(node.type).length > 1 && !edgesFrom(flow, node.id).length) found.push({ node: node.id, field: 'link', message: '두 갈래 모두 다음 단계가 없어요.' });
  }
  return found;
}

/* ---- 키보드로 옮겨 다니기 ---------------------------------------------------------------- */

export type Direction = 'up' | 'down' | 'left' | 'right';

/** 흐름을 따라가는 화살표 — 앞 단계로, 다음 단계로 */
export const ALONG: Record<FlowAxis, { back: Direction; next: Direction }> = {
  down: { back: 'up', next: 'down' },
  right: { back: 'left', next: 'right' },
};

/** 흐름 방향의 화살표는 이어진 단계 먼저, 옆 방향은 보이는 자리에서 가장 가까운 단계 */
export function neighbor(flow: Flow, id: string, direction: Direction): FlowNode | null {
  const node = nodeOf(flow, id);
  if (!node) return null;
  const { back, next } = ALONG[flow.axis];
  const linked = direction === next ? edgesFrom(flow, id).map((edge) => edge.to) : direction === back ? edgesTo(flow, id).map((edge) => edge.from) : [];
  if (linked.length) return nodeOf(flow, linked[0])!;
  const vertical = direction === 'up' || direction === 'down';
  const sideways = direction !== back && direction !== next;
  const sign = direction === 'up' || direction === 'left' ? -1 : 1;
  let best: { node: FlowNode; score: number } | null = null;
  for (const other of flow.nodes) {
    const ahead = sign * (vertical ? other.y - node.y : other.x - node.x);
    const aside = Math.abs(vertical ? other.x - node.x : other.y - node.y);
    if (other.id === id || ahead < GRID || (sideways && aside > SHAPE[flow.axis].ahead)) continue;
    const score = ahead + aside * 2;
    if (!best || score < best.score) best = { node: other, score };
  }
  return best?.node ?? null;
}

/* ---- 글 ------------------------------------------------------------------------------ */

export const summaryOf = (node: FlowNode) => stepDef(node.type).summary(node.config);

/** 켜면 언제 시작하는지 한 문장 */
export function startsWhen(flow: Flow): string {
  const trigger = structure(flow).order.find((node) => isTrigger(node.type));
  if (!trigger) return '';
  switch (trigger.type) {
    case 'form':
      return `‘${trigger.config.form}’ 폼이 오면 실행해요.`;
    case 'schedule':
      return `${trigger.config.repeat} ${trigger.config.time}에 실행해요.`;
    case 'mail-in':
      return `${josa(trigger.config.inbox, '으로/로')} 메일이 오면 실행해요.`;
    default:
      return '주소가 불리면 실행해요.';
  }
}

export const triggersOf = (flow: Flow) => structure(flow).order.filter((node) => isTrigger(node.type));

/** 시험 데이터 — 트리거마다 */
export const samplesOf = (node: FlowNode | undefined) => (node && stepDef(node.type).samples?.(node.config)) || [];
