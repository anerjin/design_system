import './workflow.css';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  Button,
  CommandDialog,
  Drawer,
  Dropdown,
  EmptyState,
  Icon,
  Join,
  Modal,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  ShortcutList,
  Toggle,
  Tooltip,
  TooltipShortcut,
  ZoomControl,
  type DropdownItem,
  type IconName,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { bounds, fitView, revealView, snapTo, toWorld, zoomAt, type View } from '../shared/canvas';
import { downloadFile } from '../shared/download';
import { useHistory, type CommitOptions } from '../shared/history';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { useElementSize, useElementWidth } from '../shared/size';
import { relativeTime } from '../shared/time';
import { notify } from '../shared/toast';
import { CanvasBar, CanvasBarDivider } from './canvas-bar';
import { EditorBar } from './editor-bar';
import { WorkflowCanvas, nodeDomId, nodeName, type DropTarget } from './workflow-canvas';
import { WORKFLOW_SHORTCUTS, WorkflowTemplates } from './workflow-dialogs';
import { WorkflowList } from './workflow-list';
import {
  ALONG,
  EMPTY,
  GRID,
  SHAPE,
  addAfter,
  addNode,
  arrange,
  connect,
  connectProblem,
  connectTargets,
  disconnect,
  duplicateNodes,
  freePort,
  insertOnEdge,
  moveNodes,
  neighbor,
  newNode,
  nodeOf,
  patchNode,
  portLabel,
  problems as findProblems,
  reach,
  rectOf,
  removeNodes,
  samplesOf,
  startsWhen,
  structure,
  triggersOf,
  type Direction,
  type Flow,
  type FlowAxis,
  type Problem,
} from './workflow-model';
import { StepIcon, WorkflowPalette, WorkflowPicker, type PaletteDrag } from './workflow-parts';
import { RUN_STATUS, completeRun, currentStep, failedStep, finishCurrent, isLive, retryRun, runMs, startRun, stepOf, stopRun, type Run } from './workflow-run';
import { RunBadge, WorkflowRuns, runTime, seconds } from './workflow-runs';
import { WorkflowMulti, WorkflowOverview, WorkflowSettings } from './workflow-settings';
import { isTrigger, stepDef, type Payload, type Port, type StepType } from './workflow-steps';
import { TEMPLATES, buildTemplate, seedRuns, type Template } from './workflow-templates';

/**
 * NW-L-WORKFLOW — 도구. 트리거 → 동작 · 조건 · 대기 · 계산 단계를 이어 만드는 자동화.
 * 단계 목록(끌어 놓기 · 눌러 추가) | 점 격자 캔버스(잇기 · 사이에 끼우기 · 세로 · 가로 정렬) | 고른 단계 설정 / 아래 실행 기록.
 * 시험 실행은 단계마다 진행 중 → 성공 · 건너뜀 · 실패로 바뀌고 선을 따라 흐른다. 실패하면 고친 뒤 그 단계부터 다시.
 * 모델 workflow-model.ts · 단계 종류 workflow-steps.ts · 실행 workflow-run.ts(모두 React 없음, 테스트 있음).
 * 1080px보다 좁으면 설정은 Drawer, 860px보다 좁으면 단계 목록 대신 고르기 창, 640px보다 좁으면 캔버스 대신 세로 목록.
 * 데이터는 메모리에만 있고 아무것도 실제로 보내지 않는다.
 */

interface Doc {
  /** 실행 기록 · 켜짐이 따라가는 이름표 — 템플릿을 새로 열면 바뀐다 */
  key: string;
  title: string;
  flow: Flow;
}

/** 단계 고르기 창이 고른 단계를 어디에 넣을지 */
type Place = { kind: 'free' } | { kind: 'after'; node: string; port: Port } | { kind: 'edge'; edge: string } | { kind: 'at'; x: number; y: number; from?: string; port?: Port };

const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const STEP: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** 접힌 실행 기록의 높이 — 머리줄 하나 */
const RUNS_CLOSED = 45;
const RUNS_KEPT = 20;

/** 정렬 버튼 — 지금 방향은 L, 다른 방향은 Shift+L */
const AXES: { axis: FlowAxis; icon: IconName; label: string; done: string }[] = [
  { axis: 'down', icon: 'move-down', label: '세로로 정렬', done: '위에서 아래로 정렬했어요.' },
  { axis: 'right', icon: 'move-right', label: '가로로 정렬', done: '왼쪽에서 오른쪽으로 정렬했어요.' },
];

const fromTemplate = (template: Template, axis?: FlowAxis): Doc => ({ key: newId('flow'), title: template.title, flow: buildTemplate(template, newId, axis) });

export function WorkflowLayout() {
  const uid = useId().replace(/:/g, '');
  const history = useHistory<Doc>(() => fromTemplate(TEMPLATES[0]));
  const doc = history.value;
  const flow = doc.flow;
  const [selectedRaw, setSelectedRaw] = useState<string[]>([]);
  const [edgeRaw, setEdge] = useState<string | null>(null);
  const [view, setViewState] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [glide, setGlide] = useState(false);
  const [onKey, setOnKey] = useState<string | null>(null);
  const [runsByDoc, setRunsByDoc] = useState<Record<string, Run[]>>(() => ({ [doc.key]: seedRuns(flow, Date.now(), newId) }));
  const [viewing, setViewing] = useState<string | null>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [runsOpen, setRunsOpen] = useState(false);
  const [sampleKey, setSampleKey] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [linking, setLinking] = useState<{ from: string; port: Port } | null>(null);
  const [drag, setDrag] = useState<(PaletteDrag & { x: number; y: number }) | null>(null);
  const [drop, setDrop] = useState<DropTarget | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [page, setPage] = useState<'steps' | 'runs'>('steps');
  const [dialog, setDialog] = useState<'templates' | 'help' | null>(null);
  const [announcement, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef);
  const compact = width < 1080;
  const slim = width < 860;
  const narrow = width < 640;
  const size = useElementSize(viewportRef, { width: 0, height: 0 });
  /** 손으로 옮기기 전까지는 화면 크기가 바뀔 때마다 다시 맞춘다 */
  const autoFit = useRef(true);

  /* 되돌리기로 사라진 것은 고른 것에서 뺀다 */
  const selected = selectedRaw.filter((id) => nodeOf(flow, id));
  const selectedEdge = flow.edges.some((edge) => edge.id === edgeRaw) ? edgeRaw : null;
  const single = selected.length === 1 ? nodeOf(flow, selected[0])! : null;
  const problems = useMemo(() => findProblems(flow), [flow]);
  const order = useMemo(() => structure(flow).order, [flow]);
  const on = onKey === doc.key;

  const runs = runsByDoc[doc.key] ?? [];
  const live = runs.find(isLive) ?? null;
  const run = runs.find((item) => item.id === viewing) ?? null;

  /* ---- 시험 데이터 · 미리보기 값 ---------------------------------------------------- */
  const samples = useMemo(
    () => triggersOf(flow).flatMap((trigger) => samplesOf(trigger).map((sample) => ({ key: `${trigger.id}:${sample.id}`, trigger, sample }))),
    [flow],
  );
  const picked = samples.find((item) => item.key === sampleKey) ?? samples[0];
  const rehearsal = useMemo(() => {
    const start = startRun(flow, { id: 'rehearsal', at: 0, trigger: picked?.trigger.id, sample: picked?.sample.id });
    return start && completeRun(start);
  }, [flow, picked]);
  const previewOf = (id: string): Payload => {
    const before = reach(flow, id, 'up');
    return (rehearsal?.steps ?? []).filter((step) => before.has(step.id)).reduce<Payload>((all, step) => ({ ...all, ...step.added }), {});
  };

  /* ---- 보기 ------------------------------------------------------------------------ */
  const setView = useCallback((next: View) => {
    autoFit.current = false;
    setGlide(false);
    setViewState(next);
  }, []);
  const glideTo = useCallback((next: View | ((view: View) => View)) => {
    setGlide(true);
    setViewState(next);
  }, []);
  const fitted = useCallback(
    (target: Flow) => {
      const box = bounds(target.nodes.map((node) => rectOf(node, target.axis)));
      // 마지막 단계 다음의 + 자리와 아래에 떠 있는 막대까지
      return fitView(box && { ...box, w: box.w + (target.axis === 'right' ? 56 : 0), h: box.h + 72 }, size.width, size.height, { padding: 32, max: 1 });
    },
    [size.width, size.height],
  );
  const fit = (target = flow) => {
    autoFit.current = true;
    glideTo(fitted(target));
  };
  const latestFlow = useRef(flow);
  latestFlow.current = flow;
  useEffect(() => {
    if (!autoFit.current || size.width <= 0) return;
    setGlide(false);
    setViewState(fitted(latestFlow.current));
  }, [size.width, fitted]);
  /* 방향이 바뀌면(정렬 · 되돌리기) 앞의 보기는 뜻이 없다 → 모두 보이게 */
  const shownAxis = useRef(flow.axis);
  useEffect(() => {
    if (shownAxis.current === flow.axis || size.width <= 0) return;
    shownAxis.current = flow.axis;
    autoFit.current = true;
    glideTo(fitted(latestFlow.current));
  }, [flow.axis, size.width, fitted, glideTo]);
  const reveal = useCallback(
    (id: string, within: Flow = latestFlow.current) => {
      const node = nodeOf(within, id);
      if (node && size.width > 0) glideTo((current) => revealView(current, rectOf(node, within.axis), size.width, size.height, 48));
    },
    [glideTo, size.width, size.height],
  );
  const zoomTo = (zoom: number) => {
    autoFit.current = false;
    const next = zoomAt(view, zoom, size.width / 2, size.height / 2);
    glideTo(next);
    announce(`${Math.round(next.zoom * 100)}%`);
  };

  /* ---- 고르기 · 포커스 --------------------------------------------------------------- */
  const select = (ids: string[]) => {
    setSelectedRaw(ids);
    setEdge(null);
    if (ids.length === 1 && !live && stepOf(run, ids[0])) setStepId(ids[0]);
  };
  const focusNode = (id: string) => requestAnimationFrame(() => document.getElementById(nodeDomId(uid, id))?.focus({ preventScroll: !narrow }));
  const focusCanvas = () => requestAnimationFrame(() => viewportRef.current?.focus({ preventScroll: true }));
  const go = (id: string) => {
    select([id]);
    reveal(id);
    if (!panelOpen) focusNode(id);
  };
  /** 설정 칸으로 — 서랍이면 열린 다음에 */
  const focusField = (field: string) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const box = rootRef.current?.querySelector(`.workflow-settings [data-field="${field}"]`);
        const target = box?.querySelector<HTMLElement>('input, textarea, select') ?? box?.querySelector<HTMLElement>('button');
        target?.focus();
      }),
    );
  const openSettings = (id: string, field?: string) => {
    select([id]);
    reveal(id);
    if (compact) setPanelOpen(true);
    const node = nodeOf(flow, id);
    if (node) focusField(field ?? problems.find((item) => item.node === id)?.field ?? stepDef(node.type).fields[0]?.key ?? 'title');
  };
  const goProblem = (problem: Problem) => {
    setPage('steps');
    if (problem.node) openSettings(problem.node, problem.field);
    else setPlace({ kind: 'free' });
  };

  /* ---- 바꾸기 ----------------------------------------------------------------------- */
  const commit = (change: (flow: Flow) => Flow, label: string, options?: CommitOptions) =>
    history.commit(
      (current) => {
        const next = change(current.flow);
        return next === current.flow ? current : { ...current, flow: next };
      },
      label,
      options,
    );

  const put = (type: StepType, where: Place) => {
    const node = newNode(type, newId);
    const name = josa(stepDef(type).label, '을/를');
    let next: Flow;
    let said = `${name} 놓았어요.`;
    if (where.kind === 'edge' && !isTrigger(type)) {
      next = insertOnEdge(flow, where.edge, node, newId);
      said = `${name} 사이에 넣었어요.`;
    } else if (where.kind === 'after' && !isTrigger(type)) {
      next = addAfter(flow, where.node, where.port, node, newId);
      said = `${nodeName(nodeOf(flow, where.node)!)} 다음에 ${name} 넣었어요.`;
    } else {
      const center = toWorld(view, size.width / 2, size.height / 2);
      const at = where.kind === 'at' ? where : { x: center.x - SHAPE[flow.axis].w / 2, y: flow.nodes.length ? center.y - SHAPE[flow.axis].h / 2 : 0 };
      next = addNode(flow, { ...node, x: snapTo(at.x, GRID), y: snapTo(at.y, GRID) });
      if (where.kind === 'at' && where.from && where.port) next = connect(next, where.from, where.port, node.id, newId);
    }
    commit(() => next, `${stepDef(type).label} 추가`);
    select([node.id]);
    if (flow.nodes.length) reveal(node.id, next);
    else fit(next);
    announce(said);
    if (narrow) setPanelOpen(true);
    else focusNode(node.id);
  };
  /** 단계 목록에서 누르기 — 하나를 골라 두었으면 그다음에 */
  const add = (type: StepType) => put(type, single && !isTrigger(type) ? { kind: 'after', node: single.id, port: freePort(flow, single) } : { kind: 'free' });

  const link = (from: string, port: Port, to: string) => {
    const problem = connectProblem(flow, from, port, to);
    if (problem) {
      announce(problem);
      notify.warning(problem);
      return;
    }
    commit((current) => connect(current, from, port, to, newId), '잇기');
    announce(`${nodeName(nodeOf(flow, from)!)}에서 ${josa(nodeName(nodeOf(flow, to)!), '으로/로')} 이었어요.`);
  };
  const unlink = (edgeId: string) => {
    commit((current) => disconnect(current, edgeId), '연결 끊기');
    setEdge(null);
    announce('연결을 끊었어요. Ctrl+Z로 되돌릴 수 있어요.');
  };
  const remove = (ids: readonly string[]) => {
    if (!ids.length) return;
    const near = ids.length === 1 ? (neighbor(flow, ids[0], ALONG[flow.axis].back) ?? neighbor(flow, ids[0], ALONG[flow.axis].next)) : null;
    commit((current) => removeNodes(current, ids, newId), ids.length === 1 ? '단계 지우기' : `단계 ${ids.length}개 지우기`);
    announce(`${ids.length === 1 ? josa(nodeName(nodeOf(flow, ids[0])!), '을/를') : `단계 ${ids.length}개를`} 지웠어요. Ctrl+Z로 되돌릴 수 있어요.`);
    setPanelOpen(false);
    select(near ? [near.id] : []);
    if (near) focusNode(near.id);
    else focusCanvas();
  };
  const copy = (ids: readonly string[]) => {
    const result = duplicateNodes(flow, ids, newId);
    if (!result.ids.length) return;
    commit(() => result.flow, '복제');
    select(result.ids);
    reveal(result.ids[0], result.flow);
    if (!panelOpen) focusNode(result.ids[0]);
    announce(`${ids.length === 1 ? '단계를' : `단계 ${ids.length}개를`} 복제했어요. 앞 단계와 이어 주세요.`);
  };
  const tidy = (axis = flow.axis) => {
    const next = arrange(flow, axis);
    const { label, done } = AXES.find((item) => item.axis === axis)!;
    commit(() => next, label);
    fit(next);
    announce(done);
  };
  const undo = () => {
    const label = history.undo();
    if (label) announce(`되돌렸어요 — ${label}`);
  };
  const redo = () => {
    const label = history.redo();
    if (label) announce(`다시 했어요 — ${label}`);
  };

  /* ---- 실행 ------------------------------------------------------------------------- */
  const keepRun = useCallback(
    (next: Run) => setRunsByDoc((all) => ({ ...all, [doc.key]: (all[doc.key] ?? []).map((item) => (item.id === next.id ? next : item)) })),
    [doc.key],
  );
  const advance = useCallback(
    (current: Run, decision?: 'yes' | 'no') => {
      const next = finishCurrent(current, decision);
      keepRun(next);
      const failed = failedStep(next);
      if (next.status === 'waiting') announce('승인을 기다려요. 실행 기록에서 승인이나 거절을 골라 주세요.');
      else if (failed) announce(`${nodeName(nodeOf(next.flow, failed.id)!)}에서 실패했어요. ${failed.note}`);
      else if (next.status === 'success')
        announce(`실행을 마쳤어요. ${next.steps.filter((step) => step.status === 'success').length}단계 성공, ${seconds(runMs(next))} 걸렸어요.`);
    },
    [keepRun, announce],
  );
  useEffect(() => {
    if (live?.status !== 'running') return undefined;
    const timer = window.setTimeout(() => advance(live), currentStep(live)?.ms ?? 0);
    return () => window.clearTimeout(timer);
  }, [live, advance]);
  /* 진행 중인 단계가 화면 밖이면 따라간다 */
  const activeStep = live ? currentStep(live)?.id : undefined;
  useEffect(() => {
    if (activeStep && !autoFit.current) reveal(activeStep);
  }, [activeStep, reveal]);

  const begin = (next: Run | null) => {
    if (!next) {
      notify.warning('폼 제출이나 정해진 시간 같은 트리거를 먼저 놓아 주세요.', { title: '시작할 트리거가 없어요' });
      setPlace({ kind: 'free' });
      return;
    }
    setRunsByDoc((all) => ({ ...all, [doc.key]: [next, ...(all[doc.key] ?? [])].slice(0, RUNS_KEPT) }));
    setViewing(next.id);
    setStepId(null);
    setRunsOpen(true);
    announce(next.by === 'retry' ? '실패한 단계부터 다시 실행해요.' : `‘${next.sample.label}’ 값으로 시험 실행을 시작했어요.`);
  };
  const test = () => {
    if (!live) begin(startRun(flow, { id: newId('run'), at: Date.now(), trigger: picked?.trigger.id, sample: picked?.sample.id }));
  };
  const stop = () => {
    if (!live) return;
    keepRun(stopRun(live));
    announce('실행을 멈췄어요.');
  };
  const retry = (previous: Run, from: string) => {
    if (!live) begin(retryRun(previous, flow, from, { id: newId('run'), at: Date.now() }));
  };
  const toggleOn = (next: boolean) => {
    if (next && (problems.length || !flow.nodes.length)) {
      const first = problems[0] ?? { node: null, field: 'trigger', message: '단계를 먼저 놓아 주세요.' };
      notify.warning(first.message, { title: problems.length ? `켜기 전에 고칠 곳이 ${problems.length}개 있어요` : '아직 켤 수 없어요' });
      goProblem(first);
      return;
    }
    setOnKey(next ? doc.key : null);
    announce(next ? `켰어요. ${startsWhen(flow)}` : '껐어요. 더는 저절로 실행하지 않아요.');
  };
  /** 다른 워크플로로 — 앞의 것은 되돌리기로 돌아온다 */
  const openDoc = (next: Doc) => {
    if (live) keepRun(stopRun(live));
    history.commit(next, '새로 열기');
    setViewing(null);
    setStepId(null);
    setRunsOpen(false);
    select([]);
    setDialog(null);
    fit(next.flow);
    announce(`‘${next.title}’ 워크플로를 열었어요. Ctrl+Z로 앞의 워크플로로 돌아가요.`);
  };

  /* ---- 단계 목록에서 끌어 놓기 ---------------------------------------------------------- */
  const targetAt = (next: PaletteDrag): DropTarget | null => {
    const over = document.elementFromPoint(next.clientX, next.clientY);
    const viewport = viewportRef.current;
    if (!over || !viewport?.contains(over)) return null;
    if (!isTrigger(next.type)) {
      const edge = over.closest<HTMLElement | SVGElement>('[data-edge]')?.dataset.edge;
      if (edge) return { kind: 'edge', id: edge };
      const node = over.closest<HTMLElement>('[data-node]')?.dataset.node;
      if (node) return { kind: 'node', id: node };
    }
    const box = viewport.getBoundingClientRect();
    const world = toWorld(view, next.clientX - box.left, next.clientY - box.top);
    return { kind: 'canvas', x: snapTo(world.x - SHAPE[flow.axis].w / 2, GRID), y: snapTo(world.y - SHAPE[flow.axis].h / 2, GRID) };
  };
  const onPaletteDrag = (next: PaletteDrag | null, done = false) => {
    const target = next && targetAt(next);
    if (next && !done) {
      const root = rootRef.current!.getBoundingClientRect();
      setDrag({ ...next, x: next.clientX - root.left, y: next.clientY - root.top });
      setDrop(target);
      return;
    }
    setDrag(null);
    setDrop(null);
    if (!next || !target) return;
    if (target.kind === 'edge') put(next.type, { kind: 'edge', edge: target.id });
    else if (target.kind === 'canvas') put(next.type, { kind: 'at', x: target.x, y: target.y });
    else put(next.type, { kind: 'after', node: target.id, port: freePort(flow, nodeOf(flow, target.id)!) });
  };

  /* ---- 키보드 ----------------------------------------------------------------------- */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (dialog || place || linking) return;
    const mod = event.ctrlKey || event.metaKey;
    const { code } = event; // 글자 키는 자리로 — 한글 자판에서도 같은 키
    const take = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (mod && event.key === 'Enter') return take(live ? stop : test);
    if (isTypingTarget(event.target)) return;
    if (mod && code === 'KeyZ') return take(event.shiftKey ? redo : undo);
    if (mod && code === 'KeyY') return take(redo);

    const target = event.target as HTMLElement;
    const inCanvas = !!viewportRef.current?.contains(target);
    const focused = target.closest('.workflow-node-card')?.parentElement?.dataset.node;
    /** 포커스가 고르지 않은 단계에 있으면 그 단계가 대상 */
    const ids = focused && !selected.includes(focused) ? [focused] : selected;
    if (mod && code === 'KeyD' && ids.length) return take(() => copy(ids));
    if (mod && code === 'KeyA' && inCanvas)
      return take(() => {
        select(flow.nodes.map((node) => node.id));
        announce(`단계 ${flow.nodes.length}개를 모두 골랐어요.`);
      });
    if (mod || event.altKey) return;
    if (event.key === '?') return take(() => setDialog('help'));
    if (event.key === '/') return take(() => (slim ? setPlace({ kind: 'free' }) : document.getElementById(`${uid}-search`)?.focus()));
    if (narrow) return;
    if (code === 'KeyL' && flow.nodes.length) return take(() => tidy(event.shiftKey ? (flow.axis === 'down' ? 'right' : 'down') : flow.axis));
    if (event.key === '+' || event.key === '=') return take(() => zoomTo(view.zoom * 1.25));
    if (event.key === '-' || event.key === '_') return take(() => zoomTo(view.zoom / 1.25));
    if (event.key === '0') return take(() => zoomTo(1));
    if (event.shiftKey && code === 'Digit1') return take(() => fit());
    if (!inCanvas || target.closest('[data-ui]')) return;

    if (event.key === 'Escape' && (selected.length || selectedEdge))
      return take(() => {
        select([]);
        focusCanvas();
        announce('고르기를 풀었어요.');
      });
    if (event.key === 'Delete' || event.key === 'Backspace') return take(() => (selectedEdge ? unlink(selectedEdge) : remove(ids)));

    const direction = ARROWS[event.key];
    if (direction && event.shiftKey && ids.length) {
      const [dx, dy] = STEP[direction];
      return take(() => commit((current) => moveNodes(current, ids, dx * GRID * 2, dy * GRID * 2), '옮기기', { merge: `nudge:${ids.join()}` }));
    }
    const at = nodeOf(flow, focused ?? selected[0]);
    if (direction) {
      const next = at ? neighbor(flow, at.id, direction) : order[0];
      return take(() => next && go(next.id));
    }
    if (!at) return;
    if (event.key === 'Enter' || event.key === ' ') take(() => openSettings(at.id));
    else if (code === 'KeyA') take(() => setPlace({ kind: 'after', node: at.id, port: freePort(flow, at) }));
    else if (code === 'KeyC') take(() => setLinking({ from: at.id, port: freePort(flow, at) }));
  };

  /* ---- 화면 조각 --------------------------------------------------------------------- */
  const last = runs[0] ?? null;
  const shown = run ?? last;

  const panel = single ? (
    <WorkflowSettings
      uid={uid}
      flow={flow}
      node={single}
      problems={problems.filter((item) => item.node === single.id)}
      preview={previewOf(single.id)}
      step={stepOf(run, single.id)}
      onChange={(patch, label, merge) => commit((current) => patchNode(current, single.id, patch), label, { merge })}
      onSeal={history.seal}
      onDuplicate={() => copy([single.id])}
      onDelete={() => remove([single.id])}
      onLink={(port) => setLinking({ from: single.id, port })}
      onAddAfter={(port) => setPlace({ kind: 'after', node: single.id, port })}
      onDisconnect={(edge) => unlink(edge.id)}
      onGo={go}
      onShowStep={() => {
        setStepId(single.id);
        setRunsOpen(true);
        setPanelOpen(false);
        setPage('runs');
      }}
    />
  ) : selected.length ? (
    <WorkflowMulti count={selected.length} onDuplicate={() => copy(selected)} onDelete={() => remove(selected)} />
  ) : (
    <WorkflowOverview
      flow={flow}
      on={on}
      problems={problems}
      lastRun={last ? `${RUN_STATUS[last.status]} · ${last.sample.label} · ${relativeTime(last.at)}` : '아직 없어요.'}
      onProblem={goProblem}
    />
  );

  const runsPanel = (
    <WorkflowRuns
      runs={runs}
      run={shown}
      stepId={stepId}
      narrow={narrow}
      onRun={(id) => {
        setViewing(id);
        setStepId(null);
      }}
      onStep={(id) => {
        if (shown) setViewing(shown.id);
        setStepId(id);
        if (narrow || !nodeOf(flow, id)) return;
        setSelectedRaw([id]);
        setEdge(null);
        reveal(id);
      }}
      onSettings={(id) => {
        setPage('steps');
        openSettings(id);
      }}
      exists={(id) => !!nodeOf(flow, id)}
      onRetry={retry}
      onDecide={(decision) => live?.status === 'waiting' && advance(live, decision)}
      onTest={test}
    />
  );

  const empty = (
    <EmptyState
      variant="card"
      size="sm"
      icon={<Icon name="zap" />}
      title="트리거부터 놓아 보세요"
      description="무엇이 일어나면 시작할지 정하고, 그다음 할 일을 이어 가요."
      actions={
        <>
          <Button size="sm" color="primary" onClick={() => put('form', { kind: 'free' })}>
            폼 제출 놓기
          </Button>
          <Button size="sm" variant="surface" onClick={() => setDialog('templates')}>
            템플릿 고르기
          </Button>
        </>
      }
    />
  );

  const menu: DropdownItem[] = [
    { key: 'templates', label: '템플릿으로 새로 열기', icon: <Icon name="files" size={15} />, onClick: () => setDialog('templates') },
    {
      key: 'export',
      label: 'JSON으로 내보내기',
      icon: <Icon name="download" size={15} />,
      onClick: () => downloadFile('workflow.json', JSON.stringify({ title: doc.title, ...flow }, null, 2), 'application/json'),
    },
    { key: 'help', label: '단축키', icon: <Icon name="command" size={15} />, onClick: () => setDialog('help') },
    { key: 'line', type: 'divider' },
    {
      key: 'clear',
      label: '모두 지우기',
      icon: <Icon name="trash-2" size={15} />,
      disabled: !flow.nodes.length,
      onClick: () => {
        commit((current) => ({ ...EMPTY, axis: current.axis }), '모두 지우기');
        select([]);
        announce('단계를 모두 지웠어요. Ctrl+Z로 되돌릴 수 있어요.');
      },
    },
  ];

  const canvas = (
    <div className="workflow-stage">
      <WorkflowCanvas
        flow={flow}
        view={view}
        glide={glide}
        onView={setView}
        selected={selected}
        selectedEdge={selectedEdge}
        onSelect={select}
        onSelectEdge={(id) => {
          setSelectedRaw([]);
          setEdge(id);
        }}
        onOpen={() => compact && setPanelOpen(true)}
        onMove={(ids, dx, dy) => {
          commit((current) => moveNodes(current, ids, dx, dy), '옮기기');
          announce(ids.length === 1 ? '단계를 옮겼어요.' : `단계 ${ids.length}개를 옮겼어요.`);
        }}
        onConnect={link}
        onAddOnEdge={(edge) => setPlace({ kind: 'edge', edge })}
        onAddAfter={(node, port) => setPlace({ kind: 'after', node, port })}
        onAddAt={(x, y, from, port) => setPlace({ kind: 'at', x, y, from, port })}
        onDisconnect={unlink}
        problems={problems}
        run={run}
        drop={drop}
        tabStop={selected[0] ?? order[0]?.id ?? null}
        viewportRef={viewportRef}
        idPrefix={uid}
        hintId={`${uid}-hint`}
      >
        {!flow.nodes.length && (
          <div className="workflow-empty" data-ui="">
            {empty}
          </div>
        )}
      </WorkflowCanvas>
      <CanvasBar label="캔버스" className="workflow-tools">
        <Button size="sm" variant="ghost" leftIcon={<Icon name="plus" size={16} />} onClick={() => setPlace({ kind: 'free' })}>
          단계
        </Button>
        <CanvasBarDivider />
        {AXES.map(({ axis, icon, label }) => {
          const now = axis === flow.axis;
          return (
            <Tooltip key={axis} placement="top" content={<TooltipShortcut label={label} keys={now ? ['L'] : ['Shift', 'L']} />}>
              <Button size="sm" variant="ghost" shape="square" aria-label={label} aria-keyshortcuts={now ? 'L' : 'Shift+L'} pressed={now} disabled={!flow.nodes.length} onClick={() => tidy(axis)}>
                <Icon name={icon} size={16} />
              </Button>
            </Tooltip>
          );
        })}
      </CanvasBar>
      <ZoomControl className="workflow-zoom" zoom={view.zoom} onZoomChange={zoomTo} onFit={() => fit()} shortcuts />
    </div>
  );

  const runsHead = (
    <header className="workflow-runs-head">
      <Button
        size="sm"
        variant="ghost"
        leftIcon={<Icon name={runsOpen ? 'chevron-down' : 'chevron-up'} size={16} />}
        aria-expanded={runsOpen}
        aria-controls={`${uid}-runs`}
        onClick={() => setRunsOpen(!runsOpen)}
      >
        실행 기록
      </Button>
      {shown && (
        <span className="workflow-runs-now">
          <RunBadge run={shown} />
          <span>
            {shown.sample.label} · {runTime(shown)}
            {!isLive(shown) && ` · ${seconds(runMs(shown))}`}
          </span>
        </span>
      )}
      {run && !live && (
        <Button size="sm" variant="ghost" quiet onClick={() => setViewing(null)}>
          캔버스에서 결과 지우기
        </Button>
      )}
    </header>
  );

  const steps = (
    <>
      {run && (
        <button type="button" className="workflow-result" data-status={run.status} onClick={() => setPage('runs')}>
          <RunBadge run={run} />
          <span>{failedStep(run)?.note ?? (run.status === 'waiting' ? '승인이나 거절을 골라 주세요.' : run.sample.label)}</span>
          <Icon name="chevron-right" size={14} />
        </button>
      )}
      <WorkflowList
        flow={flow}
        selected={selected}
        problems={problems}
        run={run}
        idPrefix={uid}
        onOpen={(id) => {
          select([id]);
          setPanelOpen(true);
        }}
        onAddAfter={(node, port) => setPlace({ kind: 'after', node, port })}
      />
    </>
  );

  const actions = (
    <>
      <Toggle
        size="sm"
        checked={on}
        aria-label="워크플로 켜기"
        label={<span className="editor-bar-label">{on ? '켜짐' : '꺼짐'}</span>}
        onChange={(event) => toggleOn(event.target.checked)}
      />
      {live ? (
        <Button size="sm" variant="surface" leftIcon={<Icon name="square" size={14} />} onClick={stop}>
          <span className="editor-bar-label">멈추기</span>
        </Button>
      ) : (
        <>
          <Button size="sm" color="primary" leftIcon={<Icon name="play" size={14} />} aria-keyshortcuts="Control+Enter" onClick={test}>
            <span className="editor-bar-label">시험 실행</span>
          </Button>
          {samples.length > 1 && (
            <Dropdown
              size="sm"
              align="end"
              items={[
                { key: 'title', type: 'title', label: '시험 데이터' },
                ...samples.map((item) => ({
                  key: item.key,
                  label: triggersOf(flow).length > 1 ? `${nodeName(item.trigger)} — ${item.sample.label}` : item.sample.label,
                  active: item.key === picked?.key,
                  onClick: () => {
                    setSampleKey(item.key);
                    announce(`시험 데이터를 ${josa(`‘${item.sample.label}’`, '으로/로')} 바꿨어요.`);
                  },
                })),
              ]}
              trigger={
                <Button as="div" role="button" tabIndex={0} size="sm" variant="surface" shape="square" aria-label={`시험 데이터 고르기 — 지금 ${picked?.sample.label}`}>
                  <Icon name="chevron-down" size={14} />
                </Button>
              }
            />
          )}
        </>
      )}
      <Dropdown
        size="sm"
        align="end"
        items={menu}
        trigger={
          <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" shape="square" aria-label="워크플로 메뉴">
            <Icon name="ellipsis" size={16} />
          </Button>
        }
      />
    </>
  );

  const linkFrom = nodeOf(flow, linking?.from);
  const linkPort = linkFrom && linking ? portLabel(linkFrom.type, linking.port) : '';

  return (
    <div ref={rootRef} className="workflow" onKeyDown={onKeyDown}>
      <EditorBar
        icon="zap"
        title={doc.title}
        onTitleChange={(title) => history.commit((current) => ({ ...current, title }), '이름 바꾸기', { merge: 'title' })}
        titleLabel="워크플로 이름"
        history={history}
        onUndo={undo}
        onRedo={redo}
        status={
          problems.length > 0 && (
            <Button size="sm" variant="ghost" color="warning" leftIcon={<Icon name="triangle-alert" size={14} />} onClick={() => goProblem(problems[0])}>
              고칠 곳 {problems.length}
            </Button>
          )
        }
        actions={actions}
      />

      <Drawer
        fill
        side="end"
        size="md"
        className="workflow-drawer"
        open={compact && panelOpen && selected.length > 0}
        onOpenChange={(next) => {
          setPanelOpen(next);
          // 방금 넣은 단계는 서랍을 연 버튼이 이미 없다 → 그 단계의 카드로
          if (!next && single) focusNode(single.id);
        }}
        title={compact ? '단계 설정' : undefined}
        sidebar={compact ? panel : null}
      >
        {narrow ? (
          <div className="workflow-narrow">
            <Join segmented fill aria-label="보기">
              <Button size="sm" aria-pressed={page === 'steps'} onClick={() => setPage('steps')}>
                단계 {flow.nodes.length}
              </Button>
              <Button size="sm" aria-pressed={page === 'runs'} onClick={() => setPage('runs')}>
                실행 기록 {runs.length}
              </Button>
            </Join>
            {page === 'runs' ? runsPanel : flow.nodes.length ? steps : empty}
          </div>
        ) : (
          <div className="workflow-body">
            {!slim && <WorkflowPalette inputId={`${uid}-search`} onAdd={add} onDrag={onPaletteDrag} />}
            <ResizablePanelGroup orientation="vertical" className="workflow-split">
              <ResizablePanel id={`${uid}-stage`} minSize={200} className="workflow-slot">
                {canvas}
              </ResizablePanel>
              <ResizableHandle aria-label="실행 기록 높이 조절" />
              <ResizablePanel
                id={`${uid}-runs`}
                defaultSize={RUNS_CLOSED}
                minSize={240}
                maxSize="70%"
                collapsible
                collapsedSize={RUNS_CLOSED}
                groupResizeBehavior="preserve-pixel-size"
                collapsed={!runsOpen}
                onCollapsedChange={(closed) => setRunsOpen(!closed)}
                className="workflow-slot workflow-runs-slot"
              >
                {runsHead}
                {runsOpen && runsPanel}
              </ResizablePanel>
            </ResizablePanelGroup>
            {!compact && (
              <aside className="workflow-side" aria-label="단계 설정">
                {panel}
              </aside>
            )}
          </div>
        )}
      </Drawer>

      {drag && (
        <div className="workflow-drag" style={{ translate: `${drag.x}px ${drag.y}px` }} aria-hidden="true">
          <StepIcon type={drag.type} size="sm" />
          {stepDef(drag.type).label}
        </div>
      )}

      <p id={`${uid}-hint`} className="nw-sr-only">
        화살표로 단계 사이를 옮겨 다니고, Enter로 설정, A로 다음 단계 추가, C로 있는 단계와 잇기, Delete로 지웁니다. 물음표로 단축키 전체를 봅니다.
      </p>

      <WorkflowPicker
        open={place !== null}
        triggers={place?.kind === 'free'}
        label={place?.kind === 'free' ? '단계 추가' : '다음 단계 추가'}
        onClose={() => setPlace(null)}
        onPick={(type) => place && put(type, place)}
      />

      <CommandDialog
        open={linking !== null}
        onClose={() => setLinking(null)}
        label="이을 단계 고르기"
        placeholder={linkFrom ? `${nodeName(linkFrom)}${linkPort && ` — ${linkPort}`} 다음으로 이을 단계` : '이을 단계'}
        groups={[
          {
            id: 'targets',
            items: (linking ? connectTargets(flow, linking.from, linking.port) : []).map((node) => ({
              id: node.id,
              label: nodeName(node),
              detail: stepDef(node.type).label,
              icon: <StepIcon type={node.type} size="xs" />,
            })),
          },
        ]}
        empty="이을 수 있는 단계가 없어요. 트리거와 앞 단계로는 되돌아갈 수 없어요."
        onSelect={(to) => linking && link(linking.from, linking.port, to)}
      />

      <Modal open={dialog === 'help'} onClose={() => setDialog(null)} size="md" title="워크플로 단축키">
        <ShortcutList size="sm" groups={WORKFLOW_SHORTCUTS} />
      </Modal>

      <WorkflowTemplates
        open={dialog === 'templates'}
        onClose={() => setDialog(null)}
        onPick={(template) => openDoc(template ? fromTemplate(template, flow.axis) : { key: newId('flow'), title: '새 워크플로', flow: { ...EMPTY, axis: flow.axis } })}
      />

      <LiveRegion message={announcement} />
    </div>
  );
}
