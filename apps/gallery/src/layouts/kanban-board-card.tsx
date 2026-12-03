import type { CSSProperties } from 'react';
import { Avatar, Badge, Icon } from '@neowave/core';
import { describeDue, labelById, memberById, PRIORITIES, type KanbanTask } from './kanban-board-data';

/** 보드 카드와 끌기 중 떠 있는 카드가 같이 쓰는 카드 앞면 (장식용 — 읽기 문구는 summary로 따로 준다) */
export function KanbanCardFace({ task }: { task: KanbanTask }) {
  const member = memberById(task.assignee);
  const due = describeDue(task);
  const doneCount = task.checklist.filter((item) => item.done).length;
  const total = task.checklist.length;
  const priority = task.priority === 'urgent' || task.priority === 'high' ? task.priority : null;
  return (
    <>
      <div className="kanban-board-card-top">
        <div className="kanban-board-card-labels">
          {task.labels.map((id) => {
            const label = labelById(id);
            if (!label) return null;
            return (
              <Badge key={id} size="xs" variant={label.color ? 'soft' : 'outline'} color={label.color}>
                {label.name}
              </Badge>
            );
          })}
        </div>
        {priority && (
          <span className="kanban-board-card-priority" data-priority={priority}>
            <Icon name="flag" size={12} />
            {PRIORITIES.find((item) => item.value === priority)?.label}
          </span>
        )}
      </div>
      <p className="kanban-board-card-title">{task.title}</p>
      {total > 0 && (
        <span
          className="kanban-board-card-bar"
          data-complete={doneCount === total || undefined}
          style={{ '--kanban-board-pct': doneCount / total } as CSSProperties}
        />
      )}
      <div className="kanban-board-card-meta">
        <span className="kanban-board-card-key">
          {task.status === 'done' && <Icon name="circle-check" size={12} />}
          {task.key}
        </span>
        {due && (
          <span className="kanban-board-card-chip" data-tone={due.tone}>
            <Icon name={due.tone === 'overdue' ? 'triangle-alert' : 'calendar'} size={12} />
            {due.text}
          </span>
        )}
        {total > 0 && (
          <span className="kanban-board-card-chip" data-tone={doneCount === total ? 'complete' : undefined}>
            <Icon name="square-check" size={12} />
            {doneCount}/{total}
          </span>
        )}
        {task.comments.length > 0 && (
          <span className="kanban-board-card-chip">
            <Icon name="message-circle" size={12} />
            {task.comments.length}
          </span>
        )}
        <span className="kanban-board-card-owner">
          {member ? (
            <Avatar size="xs" initials={member.initials} color={member.color} title={member.name} />
          ) : (
            <span className="kanban-board-card-unassigned" title="담당자 없음">
              <Icon name="user-round" size={12} />
            </span>
          )}
        </span>
      </div>
    </>
  );
}

/** 스크린 리더용 카드 요약 (라벨·담당·마감·체크리스트·댓글) */
export function summarizeTask(task: KanbanTask) {
  const parts: string[] = [];
  const labels = task.labels.map((id) => labelById(id)?.name).filter(Boolean);
  if (labels.length) parts.push(`라벨 ${labels.join(', ')}`);
  if (task.priority === 'urgent' || task.priority === 'high') {
    parts.push(`우선순위 ${PRIORITIES.find((item) => item.value === task.priority)?.label}`);
  }
  parts.push(`담당 ${memberById(task.assignee)?.name ?? '없음'}`);
  const due = describeDue(task);
  if (due) parts.push(due.long);
  if (task.checklist.length) {
    parts.push(`체크리스트 ${task.checklist.length}개 중 ${task.checklist.filter((item) => item.done).length}개 완료`);
  }
  if (task.comments.length) parts.push(`댓글 ${task.comments.length}개`);
  return `${task.key}. ${parts.join('. ')}.`;
}
