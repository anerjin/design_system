import { useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type Ref } from 'react';
import { Avatar, Badge, Button, Checkbox, Icon, Input, Progress, Select, Textarea } from '@neowave/core';
import {
  COLUMNS,
  describeDue,
  LABELS,
  ME,
  MEMBERS,
  memberById,
  PRIORITIES,
  PROJECT,
  type KanbanPriority,
  type KanbanStatus,
  type KanbanTask,
} from './kanban-board-data';
import { motionReduced } from './kanban-board-motion';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface KanbanDetailProps {
  task: KanbanTask;
  titleId: string;
  closeRef: Ref<HTMLButtonElement>;
  onClose: () => void;
  onUpdate: (id: string, update: (task: KanbanTask) => KanbanTask) => void;
  onAnnounce: (message: string) => void;
}

/** 카드 상세 — Drawer 패널 안의 대화상자. 부모가 카드 id로 key를 줘서 카드가 바뀌면 새로 마운트된다. */
export function KanbanDetail({ task, titleId, closeRef, onClose, onUpdate, onAnnounce }: KanbanDetailProps) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.description);
  const [checkText, setCheckText] = useState('');
  const [comment, setComment] = useState('');
  const commentList = useRef<HTMLUListElement>(null);
  const descriptionField = useRef<HTMLTextAreaElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const done = task.checklist.filter((item) => item.done).length;
  const due = describeDue(task);
  const update = (patch: Partial<KanbanTask>) => onUpdate(task.id, (current) => ({ ...current, ...patch }));

  function trapFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => element.offsetParent !== null || element === document.activeElement,
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function toggleLabel(labelId: string) {
    const on = task.labels.includes(labelId);
    update({ labels: on ? task.labels.filter((value) => value !== labelId) : [...task.labels, labelId] });
    onAnnounce(`라벨 ${LABELS.find((label) => label.id === labelId)?.name}을(를) ${on ? '뺐습니다' : '붙였습니다'}.`);
  }

  function toggleCheck(itemId: string) {
    const next = task.checklist.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item));
    update({ checklist: next });
    onAnnounce(`체크리스트 ${next.length}개 중 ${next.filter((item) => item.done).length}개 완료.`);
  }

  function addCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = checkText.trim();
    if (!text) return;
    update({ checklist: [...task.checklist, { id: crypto.randomUUID(), text, done: false }] });
    setCheckText('');
    onAnnounce(`체크리스트에 “${text}” 항목을 추가했습니다.`);
  }

  function addComment(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const text = comment.trim();
    if (!text) return;
    onUpdate(task.id, (current) => ({
      ...current,
      comments: [...current.comments, { id: crypto.randomUUID(), author: ME, text, time: '방금' }],
    }));
    setComment('');
    onAnnounce('댓글을 등록했습니다.');
    requestAnimationFrame(() =>
      commentList.current?.lastElementChild?.scrollIntoView({
        block: 'nearest',
        behavior: motionReduced() ? 'auto' : 'smooth',
      }),
    );
  }

  function saveDescription() {
    update({ description: draft.trim() });
    setEditing(false);
    onAnnounce('설명을 저장했습니다.');
    requestAnimationFrame(() => editButton.current?.focus());
  }

  const section = (index: number) => ({ '--i': index }) as CSSProperties;

  return (
    <div
      className="kanban-board-detail"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={`${id}-meta`}
      onKeyDown={trapFocus}
    >
      <header className="kanban-board-detail-head">
        <span className="kanban-board-detail-path">
          <Icon name="columns-3" size={14} />
          {PROJECT.name}
          <Icon name="chevron-right" size={12} />
          <strong>{task.key}</strong>
        </span>
        <Button ref={closeRef} variant="ghost" size="sm" shape="square" aria-label="상세 닫기" onClick={onClose}>
          <Icon name="x" size={16} />
        </Button>
      </header>

      <div className="kanban-board-detail-scroll">
        <section className="kanban-board-detail-section" style={section(0)}>
          <h2 id={titleId} className="kanban-board-detail-title">
            {task.title}
          </h2>
          <p id={`${id}-meta`} className="kanban-board-detail-sub">
            {memberById(task.assignee)?.name ?? '담당자 없음'} · {due ? due.long : '마감일 없음'}
          </p>
          <div className="kanban-board-detail-props">
            <label htmlFor={`${id}-status`}>
              <Icon name="circle-dot" size={14} />
              상태
            </label>
            <Select
              id={`${id}-status`}
              size="sm"
              value={task.status}
              options={COLUMNS.map((column) => ({ value: column.id, label: column.title }))}
              onChange={(event) => {
                const status = event.target.value as KanbanStatus;
                update({ status });
                onAnnounce(`상태를 ${COLUMNS.find((column) => column.id === status)?.title}(으)로 바꿨습니다.`);
              }}
            />
            <label htmlFor={`${id}-assignee`}>
              <Icon name="user-round" size={14} />
              담당자
            </label>
            <Select
              id={`${id}-assignee`}
              size="sm"
              value={task.assignee ?? ''}
              options={[
                { value: '', label: '담당자 없음' },
                ...MEMBERS.map((member) => ({ value: member.id, label: `${member.name} · ${member.role}` })),
              ]}
              onChange={(event) => update({ assignee: event.target.value || null })}
            />
            <label htmlFor={`${id}-due`}>
              <Icon name="calendar" size={14} />
              마감일
            </label>
            <div className="kanban-board-detail-due">
              <Input
                id={`${id}-due`}
                type="date"
                size="sm"
                value={task.due ?? ''}
                onChange={(event) => update({ due: event.target.value || null })}
              />
              {due && due.tone !== 'normal' && (
                <Badge
                  size="sm"
                  variant="soft"
                  color={due.tone === 'overdue' ? 'error' : due.tone === 'soon' ? 'warning' : 'success'}
                >
                  {due.tone === 'done' ? '완료' : due.text}
                </Badge>
              )}
            </div>
            <label htmlFor={`${id}-priority`}>
              <Icon name="flag" size={14} />
              우선순위
            </label>
            <Select
              id={`${id}-priority`}
              size="sm"
              value={task.priority}
              options={PRIORITIES}
              onChange={(event) => update({ priority: event.target.value as KanbanPriority })}
            />
            <span id={`${id}-labels`} className="kanban-board-detail-prop-label">
              <Icon name="sticky-note" size={14} />
              라벨
            </span>
            <div className="kanban-board-detail-labels" role="group" aria-labelledby={`${id}-labels`}>
              {LABELS.map((label) => {
                const on = task.labels.includes(label.id);
                return (
                  <Button
                    key={label.id}
                    size="xs"
                    variant={on ? 'soft' : 'outline'}
                    color={on ? (label.color ?? 'neutral') : undefined}
                    aria-pressed={on}
                    onClick={() => toggleLabel(label.id)}
                  >
                    <Icon name={on ? 'check' : 'plus'} size={12} />
                    {label.name}
                  </Button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="kanban-board-detail-section" style={section(1)} aria-labelledby={`${id}-desc`}>
          <div className="kanban-board-detail-section-head">
            <h3 id={`${id}-desc`}>설명</h3>
            {!editing && (
              <Button
                ref={editButton}
                variant="ghost"
                size="xs"
                onClick={() => {
                  setDraft(task.description);
                  setEditing(true);
                  requestAnimationFrame(() => descriptionField.current?.focus());
                }}
              >
                <Icon name="pencil" size={12} />
                편집
              </Button>
            )}
          </div>
          {editing ? (
            <div className="kanban-board-detail-edit">
              <Textarea
                ref={descriptionField}
                aria-labelledby={`${id}-desc`}
                rows={5}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    setEditing(false);
                    requestAnimationFrame(() => editButton.current?.focus());
                  }
                  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) saveDescription();
                }}
              />
              <div className="kanban-board-detail-edit-actions">
                <Button
                  variant="surface"
                  size="sm"
                  onClick={() => {
                    setEditing(false);
                    requestAnimationFrame(() => editButton.current?.focus());
                  }}
                >
                  취소
                </Button>
                <Button color="primary" size="sm" onClick={saveDescription}>
                  저장
                </Button>
              </div>
            </div>
          ) : (
            <p className="kanban-board-detail-text">{task.description || '아직 설명이 없어요.'}</p>
          )}
        </section>

        <section className="kanban-board-detail-section" style={section(2)} aria-labelledby={`${id}-check`}>
          <div className="kanban-board-detail-section-head">
            <h3 id={`${id}-check`}>체크리스트</h3>
            <span className="kanban-board-detail-count">
              {done}/{task.checklist.length}
            </span>
          </div>
          {task.checklist.length > 0 && (
            <Progress
              size="xs"
              color={done === task.checklist.length ? 'success' : undefined}
              value={done}
              max={task.checklist.length}
              aria-label={`체크리스트 진행률 ${task.checklist.length}개 중 ${done}개`}
            />
          )}
          <ul className="kanban-board-detail-checklist">
            {task.checklist.map((item) => (
              <li key={item.id} data-done={item.done || undefined}>
                <Checkbox size="sm" label={item.text} checked={item.done} onChange={() => toggleCheck(item.id)} />
              </li>
            ))}
          </ul>
          <form className="kanban-board-detail-inline" onSubmit={addCheck}>
            <Input
              size="sm"
              aria-label="체크리스트 항목 추가"
              placeholder="항목 추가…"
              value={checkText}
              maxLength={80}
              onChange={(event) => setCheckText(event.target.value)}
            />
            <Button type="submit" size="sm" variant="surface" disabled={!checkText.trim()}>
              추가
            </Button>
          </form>
        </section>

        <section className="kanban-board-detail-section" style={section(3)} aria-labelledby={`${id}-comments`}>
          <div className="kanban-board-detail-section-head">
            <h3 id={`${id}-comments`}>댓글</h3>
            <span className="kanban-board-detail-count">{task.comments.length}</span>
          </div>
          {task.comments.length === 0 ? (
            <p className="kanban-board-detail-text kanban-board-detail-muted">첫 댓글을 남겨 보세요.</p>
          ) : (
            <ul ref={commentList} className="kanban-board-detail-comments">
              {task.comments.map((item) => {
                const author = memberById(item.author);
                return (
                  <li key={item.id}>
                    <Avatar size="xs" initials={author?.initials ?? '?'} color={author?.color} />
                    <div>
                      <p>
                        <strong>{author?.name ?? '알 수 없음'}</strong>
                        <time>{item.time}</time>
                      </p>
                      <p>{item.text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <form className="kanban-board-detail-composer" onSubmit={addComment}>
        <Avatar size="xs" initials={memberById(ME)?.initials} color={memberById(ME)?.color} />
        <Textarea
          aria-label="댓글 입력"
          placeholder="댓글 남기기… (Ctrl+Enter로 등록)"
          rows={2}
          value={comment}
          maxLength={500}
          onChange={(event) => setComment(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              addComment();
            }
          }}
        />
        <Button type="submit" color="primary" size="sm" shape="square" aria-label="댓글 등록" disabled={!comment.trim()}>
          <Icon name="send" size={15} />
        </Button>
      </form>
    </div>
  );
}
