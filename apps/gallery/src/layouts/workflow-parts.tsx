/* 자동화 워크플로 — 여러 구역이 같이 쓰는 작은 부품: 단계 아이콘 · 상태 표시 · 단계 목록(왼쪽) · 단계 고르기 창 */
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { CommandDialog, EmptyState, Icon, IconTile, Input, List, type IconName, type IconTileSize } from '@neowave/core';
import { STEP_STATUS, type StepStatus } from './workflow-run';
import { CATEGORIES, searchSteps, stepDef, type StepType } from './workflow-steps';

export function StepIcon({ type, size = 'md' }: { type: StepType; size?: IconTileSize }) {
  const def = stepDef(type);
  return <IconTile name={def.icon} size={size} category={CATEGORIES[def.category].cat} aria-hidden="true" />;
}

const MARK: Record<Exclude<StepStatus, 'pending'>, IconName> = {
  running: 'loader-circle',
  waiting: 'hourglass',
  success: 'circle-check',
  skipped: 'minus',
  failed: 'circle-x',
};

/** 단계의 실행 상태 — 모양과 색이 함께 다르다. 아직 차례가 아니면 빈 동그라미 */
export function StatusMark({ status, size = 18 }: { status: StepStatus; size?: number }) {
  return (
    <span key={status} className="workflow-mark" data-status={status} role="img" aria-label={STEP_STATUS[status]}>
      {status === 'pending' ? <Icon name="circle" size={size} /> : <Icon name={MARK[status]} size={size} spin={status === 'running'} />}
    </span>
  );
}

/* ---- 왼쪽 단계 목록 ------------------------------------------------------------------ */

const DRAG_START = 5;

export interface PaletteDrag {
  type: StepType;
  clientX: number;
  clientY: number;
}

export interface WorkflowPaletteProps {
  inputId: string;
  onAdd: (type: StepType) => void;
  /** 끄는 동안 자리, 놓으면 drop = true, 그만두면 null */
  onDrag: (drag: PaletteDrag | null, drop?: boolean) => void;
}

/** 누르면 고른 단계 다음에, 끌면 캔버스의 그 자리(선 위면 사이)에. 손가락으로는 목록이 스크롤돼야 해서 누르기만 */
export function WorkflowPalette({ inputId, onAdd, onDrag }: WorkflowPaletteProps) {
  const [query, setQuery] = useState('');
  const groups = useMemo(() => searchSteps(query), [query]);
  const start = useRef<{ type: StepType; x: number; y: number; moved: boolean } | null>(null);
  /** 끌고 놓은 뒤 따라오는 click을 한 번 무시한다 */
  const dragged = useRef(false);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (event.button !== 0 || event.pointerType === 'touch') return;
    const type = (event.target as Element).closest('li')?.querySelector<HTMLElement>('[data-step]')?.dataset.step as StepType | undefined;
    if (!type) return;
    start.current = { type, x: event.clientX, y: event.clientY, moved: false };
    const move = (next: PointerEvent) => {
      const at = start.current;
      if (!at) return;
      if (!at.moved && Math.hypot(next.clientX - at.x, next.clientY - at.y) < DRAG_START) return;
      at.moved = true;
      dragged.current = true;
      onDrag({ type: at.type, clientX: next.clientX, clientY: next.clientY });
    };
    const finish = (drop: boolean, last?: PointerEvent) => {
      const at = start.current;
      start.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', escape, true);
      if (at?.moved) onDrag(drop && last ? { type: at.type, clientX: last.clientX, clientY: last.clientY } : null, drop);
    };
    const up = (last: PointerEvent) => finish(true, last);
    const cancel = () => finish(false);
    const escape = (key: KeyboardEvent) => {
      if (key.key !== 'Escape') return;
      key.stopPropagation();
      finish(false);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', escape, true);
  };

  return (
    <nav className="workflow-palette" aria-label="단계 추가">
      <Input
        id={inputId}
        size="sm"
        block
        clearable
        leftIcon={<Icon name="search" size={15} />}
        aria-label="단계 찾기"
        placeholder="단계 찾기"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === 'Enter' && groups.length) onAdd(groups[0].steps[0].type);
        }}
      />
      <div className="workflow-palette-groups" onPointerDown={onPointerDown} onDragStart={(event) => event.preventDefault()}>
        {groups.map((group) => (
          <List
            key={group.category}
            variant="plain"
            size="sm"
            title={CATEGORIES[group.category].label}
            items={group.steps.map((step) => ({
              id: step.type,
              leading: (
                <span data-step={step.type}>
                  <StepIcon type={step.type} size="sm" />
                </span>
              ),
              content: <span>{step.label}</span>,
              description: step.hint,
              onClick: () => {
                if (dragged.current) dragged.current = false;
                else onAdd(step.type);
              },
            }))}
          />
        ))}
        {!groups.length && <EmptyState size="sm" icon={<Icon name="search-x" />} title="맞는 단계가 없어요" description="다른 말로 찾아 보세요. 예: 메일, 승인, 계산" />}
      </div>
    </nav>
  );
}

/* ---- 단계 고르기 창 — 선 위 +, 빈 자리에 놓은 연결, 키보드 A, 좁은 화면 ------------------------- */

export interface WorkflowPickerProps {
  open: boolean;
  /** 트리거도 고를 수 있나 — 앞 단계 다음에는 못 온다 */
  triggers: boolean;
  label: string;
  onClose: () => void;
  onPick: (type: StepType) => void;
}

export function WorkflowPicker({ open, triggers, label, onClose, onPick }: WorkflowPickerProps) {
  const groups = useMemo(
    () =>
      searchSteps('')
        .filter((group) => triggers || group.category !== 'trigger')
        .map((group) => ({
          id: group.category,
          heading: CATEGORIES[group.category].label,
          items: group.steps.map((step) => ({ id: step.type, label: step.label, detail: step.hint, keywords: step.keywords, icon: <StepIcon type={step.type} size="xs" /> })),
        })),
    [triggers],
  );
  return <CommandDialog open={open} onClose={onClose} label={label} placeholder="넣을 단계 찾기" groups={groups} onSelect={(type) => onPick(type as StepType)} />;
}
