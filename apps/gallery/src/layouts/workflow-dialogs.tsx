/* 자동화 워크플로 — 템플릿 고르기 창과 단축키 목록 */
import { IconTile, List, Modal } from '@neowave/core';
import { TEMPLATES, type Template } from './workflow-templates';

export const WORKFLOW_SHORTCUTS = [
  {
    title: '단계',
    items: [
      { label: '단계 사이 옮겨 다니기', keys: [['↑'], ['↓'], ['←'], ['→']] },
      { label: '자리 옮기기', keys: [['Shift', '화살표']] },
      { label: '설정으로', keys: [['Enter']] },
      { label: '다음 단계 추가', keys: [['A']] },
      { label: '있는 단계로 잇기', keys: [['C']] },
      { label: '복제', keys: [['Ctrl', 'D']] },
      { label: '지우기(고른 선도)', keys: [['Delete'], ['Backspace']] },
      { label: '모두 고르기', keys: [['Ctrl', 'A']] },
      { label: '고르기 풀기', keys: [['Esc']] },
    ],
  },
  {
    title: '실행 · 기록',
    items: [
      { label: '시험 실행 · 멈추기', keys: [['Ctrl', 'Enter']] },
      { label: '되돌리기', keys: [['Ctrl', 'Z']] },
      { label: '다시 하기', keys: [['Ctrl', 'Shift', 'Z'], ['Ctrl', 'Y']] },
    ],
  },
  {
    title: '보기',
    items: [
      { label: '단계 찾기', keys: [['/']] },
      { label: '가지런히 정렬', keys: [['L']] },
      { label: '세로 · 가로 바꿔 정렬', keys: [['Shift', 'L']] },
      { label: '확대 · 축소', keys: [['+'], ['−']] },
      { label: '100%로', keys: [['0']] },
      { label: '모두 보기', keys: [['Shift', '1']] },
      { label: '단축키', keys: [['?']] },
    ],
  },
];

export interface WorkflowTemplatesProps {
  open: boolean;
  onClose: () => void;
  /** null이면 빈 워크플로 */
  onPick: (template: Template | null) => void;
}

export function WorkflowTemplates({ open, onClose, onPick }: WorkflowTemplatesProps) {
  return (
    <Modal open={open} onClose={onClose} size="md" title="템플릿으로 새로 열기">
      <List
        variant="plain"
        items={[
          ...TEMPLATES.map((template) => ({
            id: template.id,
            leading: <IconTile name={template.icon} />,
            content: <span>{template.title}</span>,
            wrapped: <span className="workflow-muted">{template.description}</span>,
            trailing: <span className="workflow-muted">{template.steps.length}단계</span>,
            onClick: () => onPick(template),
          })),
          {
            id: 'blank',
            leading: <IconTile name="plus" variant="outline" />,
            content: <span>빈 워크플로</span>,
            wrapped: <span className="workflow-muted">트리거부터 하나씩 놓아요.</span>,
            onClick: () => onPick(null),
          },
        ]}
      />
    </Modal>
  );
}
