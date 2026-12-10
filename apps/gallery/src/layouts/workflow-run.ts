/* 자동화 워크플로 — 시험 실행. React 없이(workflow-model.test.mjs).
 *
 * 실행은 시작할 때의 흐름을 복사해 들고 있다(실행 중에 고쳐도 안 섞이고, 지난 실행을 그때 모양으로 본다).
 * startRun → beginNext(다음 단계를 진행 중으로) → finishCurrent(그 단계를 끝내고 다음으로) … 화면이 시간에 맞춰 부른다.
 * 승인 단계는 사람이 답할 때까지 waiting에 머문다.
 */
import { edgesTo, nodeOf, reach, structure, triggersOf, samplesOf, type Flow, type FlowEdge, type FlowNode } from './workflow-model.ts';
import { execStep, isTrigger, portsOf, stepDef, type Payload, type Port } from './workflow-steps.ts';

export type StepStatus = 'pending' | 'running' | 'waiting' | 'success' | 'skipped' | 'failed';
export type RunStatus = 'running' | 'waiting' | 'success' | 'failed' | 'stopped';

export interface StepRun {
  id: string;
  status: StepStatus;
  ms: number;
  input: Payload;
  /** 이 단계가 새로 만든 값 */
  added: Payload;
  /** 다음으로 나간 자리. 없으면 여기서 멈춘다 */
  branch: Port | null;
  /** 한 일 · 건너뛴 까닭 · 오류 한 문장 */
  note: string;
  /** 앞 실행의 결과를 그대로 쓴 단계 */
  kept?: boolean;
}

export interface Run {
  id: string;
  at: number;
  /** 시험(사람이 누름) · 자동(트리거) · 다시(실패한 단계부터) */
  by: 'test' | 'auto' | 'retry';
  flow: Flow;
  trigger: string;
  sample: { id: string; label: string; payload: Payload };
  status: RunStatus;
  steps: readonly StepRun[];
}

export interface RunOptions {
  id: string;
  at: number;
  by?: Run['by'];
  trigger?: string;
  sample?: string;
}

const BLANK: Omit<StepRun, 'id'> = { status: 'pending', ms: 0, input: {}, added: {}, branch: null, note: '' };

export const STEP_STATUS: Record<StepStatus, string> = { pending: '기다림', running: '진행 중', waiting: '승인 기다림', success: '성공', skipped: '건너뜀', failed: '실패' };
export const RUN_STATUS: Record<RunStatus, string> = { running: '실행 중', waiting: '승인 기다림', success: '성공', failed: '실패', stopped: '멈춤' };

export const isLive = (run: Run | null | undefined): run is Run => run?.status === 'running' || run?.status === 'waiting';
export const stepOf = (run: Run | null | undefined, id: string) => run?.steps.find((step) => step.id === id);
export const currentStep = (run: Run) => run.steps.find((step) => step.status === 'running' || step.status === 'waiting');
export const failedStep = (run: Run) => (run.status === 'failed' ? run.steps.find((step) => step.status === 'failed' && step.branch === null) : undefined);
export const runMs = (run: Run) => run.steps.reduce((sum, step) => sum + (step.kept ? 0 : step.ms), 0);
export const outputOf = (step: StepRun): Payload => ({ ...step.input, ...step.added });

/** 단계마다 조금씩 다르지만 늘 같은 시간 */
function durationOf(node: FlowNode): number {
  let hash = 0;
  for (const char of node.title) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return Math.round(stepDef(node.type).ms * (0.85 + (hash / 997) * 0.4));
}

const patch = (run: Run, id: string, change: Partial<StepRun>): Run => ({ ...run, steps: run.steps.map((step) => (step.id === id ? { ...step, ...change } : step)) });

/** 시작할 트리거가 없으면 null */
export function startRun(flow: Flow, { id, at, by = 'test', trigger, sample }: RunOptions): Run | null {
  const start = triggersOf(flow).find((node) => node.id === trigger) ?? triggersOf(flow)[0];
  if (!start) return null;
  const samples = samplesOf(start);
  const picked = samples.find((item) => item.id === sample) ?? samples[0] ?? { id: 'none', label: '값 없음', payload: {} };
  return beginNext({
    id,
    at,
    by,
    flow,
    trigger: start.id,
    sample: picked,
    status: 'running',
    steps: structure(flow).order.map((node) => ({ ...BLANK, id: node.id })),
  });
}

/** 이 선으로 값이 흘렀나 */
const carried = (run: Run, edge: FlowEdge) => stepOf(run, edge.from)?.branch === edge.port;

/** 다음 차례를 진행 중으로. 값이 오지 않는 단계와 꺼 둔 단계는 지나간다. 더 없으면 실행을 끝낸다 */
export function beginNext(run: Run): Run {
  let next = run;
  for (const step of run.steps) {
    if (step.status !== 'pending') continue;
    const node = nodeOf(next.flow, step.id)!;
    if (isTrigger(node.type)) {
      if (node.id === next.trigger) return patch(next, node.id, { status: 'running', ms: durationOf(node) });
      next = patch(next, node.id, { status: 'skipped', note: '다른 트리거로 시작했어요.' });
      continue;
    }
    const incoming = edgesTo(next.flow, node.id).filter((edge) => carried(next, edge));
    if (!incoming.length) {
      next = patch(next, node.id, { status: 'skipped', note: edgesTo(next.flow, node.id).length ? '이쪽 갈래로 오지 않았어요.' : '앞 단계와 이어지지 않았어요.' });
      continue;
    }
    const input = incoming.reduce<Payload>((all, edge) => ({ ...all, ...outputOf(stepOf(next, edge.from)!) }), {});
    if (node.off) {
      next = patch(next, node.id, { status: 'skipped', input, branch: portsOf(node.type)[0].id, note: '꺼 둔 단계라 값만 넘겼어요.' });
      continue;
    }
    const waits = node.type === 'approval' && execStep(node.type, node.config, input).ok;
    return { ...patch(next, node.id, { status: waits ? 'waiting' : 'running', input, ms: durationOf(node) }), status: waits ? 'waiting' : 'running' };
  }
  return { ...next, status: 'success' };
}

/** 진행 중인 단계를 끝내고 다음으로. 승인 단계에는 decision */
export function finishCurrent(run: Run, decision: 'yes' | 'no' = 'yes'): Run {
  const step = currentStep(run);
  if (!step) return run;
  const node = nodeOf(run.flow, step.id)!;
  if (isTrigger(node.type)) return beginNext(patch(run, node.id, { status: 'success', added: run.sample.payload, branch: 'out', note: `‘${run.sample.label}’ 값으로 시작했어요.` }));

  const result = execStep(node.type, node.config, step.input);
  if (result.ok) {
    const approval = node.type === 'approval';
    const note = approval ? `${node.config.who} 님이 ${decision === 'yes' ? '승인' : '거절'}했어요.` : result.note;
    return beginNext({ ...patch(run, node.id, { status: 'success', added: result.added, branch: approval ? decision : (result.branch ?? 'out'), note }), status: 'running' });
  }
  if (node.keepGoing && portsOf(node.type).length === 1) return beginNext(patch(run, node.id, { status: 'failed', branch: 'out', note: result.error }));
  const failed = patch(run, node.id, { status: 'failed', note: result.error });
  return { ...failed, status: 'failed', steps: failed.steps.map((item) => (item.status === 'pending' ? { ...item, status: 'skipped', note: '앞 단계가 실패해 실행하지 않았어요.' } : item)) };
}

/** 사람이 멈춤 */
export const stopRun = (run: Run): Run =>
  isLive(run)
    ? { ...run, status: 'stopped', steps: run.steps.map((step) => (['pending', 'running', 'waiting'].includes(step.status) ? { ...step, status: 'skipped', ms: 0, note: '실행을 멈췄어요.' } : step)) }
    : run;

/** 끝까지 한 번에 — 지난 실행 예시, 설정 칸의 미리보기 값 */
export function completeRun(run: Run, decision: 'yes' | 'no' = 'yes'): Run {
  let next = run;
  while (isLive(next)) next = finishCurrent(next, decision);
  return next;
}

/** 실패한 단계부터 — 지금 흐름(고친 설정)으로, 그 앞에서 성공한 결과는 그대로 쓴다 */
export function retryRun(previous: Run, flow: Flow, from: string, { id, at }: Pick<RunOptions, 'id' | 'at'>): Run | null {
  if (!nodeOf(flow, from) || !nodeOf(flow, previous.trigger)) return startRun(flow, { id, at, by: 'retry', sample: previous.sample.id });
  const again = reach(flow, from).add(from);
  const steps = structure(flow).order.map((node): StepRun => {
    const before = stepOf(previous, node.id);
    const keep = before && !again.has(node.id) && before.branch !== null;
    return keep ? { ...before, kept: true } : { ...BLANK, id: node.id };
  });
  return beginNext({ ...previous, id, at, by: 'retry', flow, status: 'running', steps });
}

/* ---- 캔버스의 선 ------------------------------------------------------------------------ */

export type EdgeState = 'idle' | 'flowing' | 'done' | 'off';

export function edgeState(run: Run | null, edge: FlowEdge): EdgeState {
  const from = stepOf(run, edge.from);
  const to = stepOf(run, edge.to);
  if (!run || !from || !to || ['pending', 'running', 'waiting'].includes(from.status)) return 'idle';
  if (from.branch !== edge.port) return 'off';
  if (to.status === 'running' || to.status === 'waiting') return 'flowing';
  return to.status === 'pending' ? 'idle' : 'done';
}
