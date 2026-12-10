/* 자동화 워크플로 — 좁은 화면의 단계 목록. 캔버스와 같은 흐름을 실행 순서대로 세로로, 갈래 안은 들여 쓴다. */
import type { CSSProperties } from 'react';
import { Badge, Button, Icon } from '@neowave/core';
import { nodeDomId, nodeName } from './workflow-canvas';
import { edgesTo, freePort, nodeOf, portLabel, structure, summaryOf, type Flow, type Problem } from './workflow-model';
import { StatusMark, StepIcon } from './workflow-parts';
import { stepOf, type Run } from './workflow-run';
import type { Port } from './workflow-steps';

export interface WorkflowListProps {
  flow: Flow;
  selected: readonly string[];
  problems: readonly Problem[];
  run: Run | null;
  idPrefix: string;
  onOpen: (id: string) => void;
  onAddAfter: (id: string, port: Port) => void;
}

export function WorkflowList({ flow, selected, problems, run, idPrefix, onOpen, onAddAfter }: WorkflowListProps) {
  const { order, indent } = structure(flow);
  return (
    <ol className="workflow-list" aria-label={`단계 ${flow.nodes.length}개`}>
      {order.map((node) => {
        const parents = edgesTo(flow, node.id);
        const branch = parents.length === 1 ? portLabel(nodeOf(flow, parents[0].from)!.type, parents[0].port) : '';
        const problem = problems.find((item) => item.node === node.id);
        const step = stepOf(run, node.id);
        return (
          <li key={node.id} style={{ '--workflow-indent': Math.min(indent.get(node.id)!, 3) } as CSSProperties} data-status={step?.status}>
            {branch && (
              <Badge size="sm" variant="soft" className="workflow-list-branch">
                {nodeName(nodeOf(flow, parents[0].from)!)} · {branch}
              </Badge>
            )}
            {parents.length > 1 && <span className="workflow-muted workflow-list-branch">갈래가 다시 만나요</span>}
            <div className="workflow-list-row">
              <button
                type="button"
                id={nodeDomId(idPrefix, node.id)}
                className="workflow-list-card"
                data-status={step?.status}
                data-off={node.off || undefined}
                aria-pressed={selected.includes(node.id)}
                onClick={() => onOpen(node.id)}
              >
                <StepIcon type={node.type} />
                <span className="workflow-node-text">
                  <span className="workflow-node-title">{nodeName(node)}</span>
                  {problem ? (
                    <span className="workflow-list-problem">{problem.message}</span>
                  ) : (
                    <span className="workflow-node-summary">{node.off ? '꺼 둔 단계' : summaryOf(node)}</span>
                  )}
                </span>
                {step ? <StatusMark status={step.status} /> : problem && <Icon name="triangle-alert" size={18} className="workflow-node-warn" />}
              </button>
              <Button size="sm" variant="ghost" shape="square" aria-label={`${nodeName(node)} 다음에 추가`} onClick={() => onAddAfter(node.id, freePort(flow, node))}>
                <Icon name="plus" size={16} />
              </Button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
