/* 자동화 워크플로 — 실행 기록: 지난 실행 | 단계별 결과 · 시간 | 고른 단계의 들어온 값 · 나간 값 · 오류.
 * 넓으면 아래 패널(세 칸), 좁으면 화면 하나(실행 고르기 → 단계 → 상세가 세로로). */
import { Alert, Badge, Button, DescriptionList, EmptyState, Icon, List, Select } from '@neowave/core';
import { clock, dayLabel, durationText } from '../shared/time';
import { nodeName } from './workflow-canvas';
import { nodeOf } from './workflow-model';
import { StatusMark, StepIcon } from './workflow-parts';
import { RUN_STATUS, STEP_STATUS, currentStep, failedStep, outputOf, stepOf, type Run, type RunStatus, type StepRun } from './workflow-run';
import { show } from './workflow-script';
import type { Payload } from './workflow-steps';

const BY: Record<Run['by'], string> = { test: '시험', auto: '자동', retry: '다시 실행' };
const COLOR: Record<RunStatus, 'info' | 'success' | 'error' | 'neutral' | 'warning'> = { running: 'info', waiting: 'warning', success: 'success', failed: 'error', stopped: 'neutral' };
const MARK: Record<RunStatus, StepRun['status']> = { running: 'running', waiting: 'waiting', success: 'success', failed: 'failed', stopped: 'skipped' };

export const seconds = (ms: number) => durationText(Math.round(ms / 10) / 100);
/** 오늘이면 시각만 */
export const runTime = (run: Run) => {
  const day = dayLabel(run.at, undefined, { weekday: false });
  return day === '오늘' ? clock(run.at) : `${day} ${clock(run.at)}`;
};

export const RunBadge = ({ run }: { run: Run }) => (
  <Badge key={run.status} size="sm" variant="soft" color={COLOR[run.status]}>
    {RUN_STATUS[run.status]}
  </Badge>
);

const values = (payload: Payload, fresh: Payload = {}) =>
  Object.entries(payload).map(([name, value]) => ({
    key: name,
    label: name,
    value: show(value) === '' ? <span className="workflow-muted">비어 있음</span> : show(value),
    emphasis: name in fresh,
  }));

export interface WorkflowRunsProps {
  runs: readonly Run[];
  run: Run | null;
  stepId: string | null;
  narrow: boolean;
  onRun: (id: string) => void;
  onStep: (id: string) => void;
  /** 이 단계의 설정으로 */
  onSettings: (id: string) => void;
  /** 흐름에서 지워진 단계면 설정 · 다시 실행이 없다 */
  exists: (id: string) => boolean;
  onRetry: (run: Run, stepId: string) => void;
  onDecide: (decision: 'yes' | 'no') => void;
  onTest: () => void;
}

export function WorkflowRuns({ runs, run, stepId, narrow, onRun, onStep, onSettings, exists, onRetry, onDecide, onTest }: WorkflowRunsProps) {
  if (!run)
    return (
      <div className="workflow-runs-empty">
        <EmptyState
          size="sm"
          icon={<Icon name="play" />}
          title="아직 실행한 적이 없어요"
          description="시험 실행을 누르면 단계마다 걸린 시간과 값이 여기 남아요."
          actions={
            <Button size="sm" variant="surface" leftIcon={<Icon name="play" size={15} />} onClick={onTest}>
              시험 실행
            </Button>
          }
        />
      </div>
    );

  const ran = run.steps.filter((item) => item.status === 'success');
  const step = stepOf(run, stepId ?? '') ?? currentStep(run) ?? failedStep(run) ?? ran[ran.length - 1] ?? run.steps[0];
  const node = step && nodeOf(run.flow, step.id);
  const longest = Math.max(1, ...run.steps.map((item) => item.ms));

  return (
    <div className="workflow-runs" data-narrow={narrow || undefined}>
      {narrow ? (
        <Select block size="sm" aria-label="볼 실행" value={run.id} options={runs.map((item) => ({ value: item.id, label: `${RUN_STATUS[item.status]} · ${item.sample.label} · ${runTime(item)}` }))} onChange={(event) => onRun(event.target.value)} />
      ) : (
        <div className="workflow-runs-list">
          <List
            variant="plain"
            size="sm"
            aria-label="지난 실행"
            items={runs.map((item) => ({
              id: item.id,
              leading: <StatusMark status={MARK[item.status]} size={16} />,
              content: <span>{item.sample.label}</span>,
              description: `${BY[item.by]} · ${runTime(item)}`,
              selected: item.id === run.id,
              onClick: () => onRun(item.id),
            }))}
          />
        </div>
      )}

      <ol className="workflow-runs-steps" aria-label="단계별 결과">
        {run.steps.map((item) => {
          const target = nodeOf(run.flow, item.id)!;
          return (
            <li key={item.id}>
              <button type="button" className="workflow-runs-step" data-status={item.status} aria-current={item.id === step?.id || undefined} onClick={() => onStep(item.id)}>
                <StatusMark status={item.status} size={16} />
                <span className="workflow-runs-step-name">{nodeName(target)}</span>
                <span className="workflow-runs-bar" aria-hidden="true">
                  {item.status !== 'pending' && item.ms > 0 && <span data-status={item.status} style={{ width: `${(item.ms / longest) * 100}%`, animationDuration: item.status === 'running' ? `${item.ms}ms` : undefined }} />}
                </span>
                <span className="workflow-ms">{item.kept ? '앞 결과' : item.status === 'success' || item.status === 'failed' ? seconds(item.ms) : STEP_STATUS[item.status]}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {step && node && (
        <section className="workflow-runs-detail" aria-label={`${nodeName(node)} 결과`} key={`${run.id}-${step.id}`}>
          <header>
            <StepIcon type={node.type} size="sm" />
            <h3>{nodeName(node)}</h3>
            {exists(node.id) && (
              <Button size="xs" variant="ghost" leftIcon={<Icon name="settings" size={14} />} onClick={() => onSettings(node.id)}>
                설정
              </Button>
            )}
          </header>
          {step.status === 'failed' ? (
            <Alert
              color="error"
              variant="soft"
              title={step.note}
              actions={
                run.status === 'failed' &&
                step.branch === null &&
                exists(node.id) && (
                  <Button size="xs" variant="surface" leftIcon={<Icon name="rotate-ccw" size={14} />} onClick={() => onRetry(run, node.id)}>
                    이 단계부터 다시 실행
                  </Button>
                )
              }
            />
          ) : step.status === 'waiting' ? (
            <div className="workflow-decide">
              <p>{node.config.who} 님의 답을 기다려요. 시험 실행이니 직접 골라 보세요.</p>
              <Button size="sm" color="primary" onClick={() => onDecide('yes')}>
                승인
              </Button>
              <Button size="sm" variant="surface" onClick={() => onDecide('no')}>
                거절
              </Button>
            </div>
          ) : (
            <p className="workflow-muted">{step.note || (step.status === 'running' ? '진행하고 있어요.' : '아직 차례가 아니에요.')}</p>
          )}
          <div className="workflow-values">
            <div>
              <h4>들어온 값</h4>
              {Object.keys(step.input).length ? <DescriptionList size="sm" layout="side" items={values(step.input)} /> : <p className="workflow-muted">없음</p>}
            </div>
            <div>
              <h4>나간 값</h4>
              {step.branch !== null && Object.keys(outputOf(step)).length ? (
                <DescriptionList size="sm" layout="side" items={values(outputOf(step), step.added)} />
              ) : (
                <p className="workflow-muted">없음</p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
