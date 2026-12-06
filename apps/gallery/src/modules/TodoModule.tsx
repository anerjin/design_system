import './todo.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import {
  Badge,
  BottomSheet,
  Button,
  Checkbox,
  DatePicker,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Modal,
  Progress,
  Select,
  SwipeActions,
  Tabs,
  type IconName,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { moveWithin, useReorder } from '../shared/reorder';

export type TodoPriority = 'high' | 'normal' | 'low';

export interface TodoItem {
  id: string;
  title: string;
  /** 마감일 `YYYY-MM-DD`, 없으면 null */
  due: string | null;
  priority: TodoPriority;
  done: boolean;
}

/** 오늘 할 일 요약 — renderSummary에 넘긴다 */
export interface TodoSummary {
  /** 오늘까지 할 일(지난 것 포함) */
  total: number;
  /** 그중 끝낸 것 */
  done: number;
  /** 마감이 지났는데 안 끝낸 것 */
  late: number;
  /** 예정(내일 이후 · 마감 없음) */
  upcoming: number;
}

export interface TodoModuleProps {
  /** 처음 목록 (기본: 데모). []이면 빈 상태부터 */
  initialTodos?: TodoItem[];
  /** 오늘 (기본: 지금) */
  today?: Date;
  /** 목록이 바뀔 때마다 */
  onChange?: (todos: TodoItem[]) => void;
  /** 행을 옆으로 밀어 완료(오른쪽으로) · 지우기(왼쪽으로) — 모바일. 체크 · 지우기 버튼도 그대로 둔다 */
  swipe?: boolean;
  /**
   * 추가 양식 자리. sheet: 목록 위 대신 아래 시트(BottomSheet)에 — 여는 버튼(FAB)은 페이지가 두고 addOpen으로 연다
   * @default 'inline'
   */
  addIn?: 'inline' | 'sheet';
  /** 줄을 상자 하나에 모아 구분선으로 나눈다(모바일 카드 묶음). 기본은 줄마다 떨어진 칸 */
  grouped?: boolean;
  /** 오늘 요약을 직접 그린다 — 주면 탭 위에 이것을 놓고, 오늘 탭의 진행 막대는 그리지 않는다 */
  renderSummary?: (summary: TodoSummary) => ReactNode;
  /** addIn="sheet"일 때 시트가 열려 있나 */
  addOpen?: boolean;
  /** 시트를 닫을 때 · 추가를 마쳤을 때 false */
  onAddOpenChange?: (open: boolean) => void;
}

type Filter = 'today' | 'upcoming' | 'done';

const PRIORITY_OPTIONS: { value: TodoPriority; label: string }[] = [
  { value: 'high', label: '높음' },
  { value: 'normal', label: '보통' },
  { value: 'low', label: '낮음' },
];

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

function demo(today: Date): TodoItem[] {
  const at = (days: number) => keyOf(shift(today, days));
  return [
    { id: 't1', title: '디자인 리뷰 피드백 정리', due: at(0), priority: 'high', done: false },
    { id: 't2', title: '주간 회의 안건 공유', due: at(0), priority: 'normal', done: false },
    { id: 't3', title: '접근성 점검표 업데이트', due: at(-2), priority: 'high', done: false },
    { id: 't4', title: '아이콘 라이선스 확인', due: at(0), priority: 'low', done: true },
    { id: 't5', title: '온보딩 문서 초안 쓰기', due: at(1), priority: 'normal', done: false },
    { id: 't6', title: '분기 회고 자료 모으기', due: at(6), priority: 'normal', done: false },
    { id: 't7', title: '팀 점심 장소 정하기', due: null, priority: 'low', done: false },
    { id: 't8', title: '릴리스 노트 검토', due: at(-1), priority: 'normal', done: true },
  ];
}

/** 오늘 · 예정 · 완료 */
const filterOf = (todo: TodoItem, today: string): Filter =>
  todo.done ? 'done' : todo.due && todo.due <= today ? 'today' : 'upcoming';

const EMPTY: Record<Filter, { title: string; description: string; icon: IconName }> = {
  today: { title: '오늘 할 일을 모두 끝냈어요', description: '예정 탭에서 다음 일을 미리 볼 수 있어요.', icon: 'circle-check' },
  upcoming: { title: '예정된 할 일이 없어요', description: '위에서 마감일을 정해 추가해 보세요.', icon: 'calendar' },
  done: { title: '아직 끝낸 일이 없어요', description: '체크하면 여기로 모여요.', icon: 'square-check' },
};

export function TodoModule({
  initialTodos,
  today: todayProp,
  onChange,
  swipe = false,
  addIn = 'inline',
  addOpen = false,
  onAddOpenChange,
  grouped = false,
  renderSummary,
}: TodoModuleProps) {
  const inSheet = addIn === 'sheet';
  const control = inSheet ? 'md' : 'sm';
  const today = useMemo(() => todayProp ?? new Date(), [todayProp]);
  const todayKey = keyOf(today);
  const id = useId();
  const [todos, setTodosState] = useState<TodoItem[]>(() => initialTodos ?? demo(today));
  const [filter, setFilter] = useState<Filter>('today');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<Date | null>(today);
  const [priority, setPriority] = useState<TodoPriority>('normal');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // 방금 체크한 줄은 잠깐 남겨 둔다 — 체크가 보이고 나서 다른 탭으로 간다
  const [lingering, setLingering] = useState<Set<string>>(new Set());
  const [announcement, announce] = useAnnouncer();
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (!inSheet || !addOpen) return;
    const frame = requestAnimationFrame(() => input.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [inSheet, addOpen]);

  const setTodos = (next: TodoItem[] | ((current: TodoItem[]) => TodoItem[])) =>
    setTodosState((current) => {
      const value = typeof next === 'function' ? next(current) : next;
      onChange?.(value);
      return value;
    });

  const counts = { today: 0, upcoming: 0, done: 0 };
  for (const todo of todos) counts[filterOf(todo, todayKey)] += 1;
  const visible = todos.filter((todo) => filterOf(todo, todayKey) === filter || lingering.has(todo.id));
  const ids = visible.map((todo) => todo.id);
  const dueToday = todos.filter((todo) => todo.due === todayKey || (todo.due && todo.due < todayKey && !todo.done));
  const doneToday = dueToday.filter((todo) => todo.done).length;

  const reorder = useReorder({
    ids,
    onMove: (moved, to) => setTodos((current) => moveWithin(current, ids, moved, to)),
    name: (key) => todos.find((todo) => todo.id === key)?.title ?? '',
    announce,
  });

  /** 줄이 사라질 때 포커스를 옆 줄의 같은 자리로 — 없으면 추가 칸 */
  const focusNear = (gone: string, selector: string) => {
    const index = ids.indexOf(gone);
    const next = ids[index + 1] ?? ids[index - 1];
    requestAnimationFrame(() => {
      const target = next ? listRef.current?.querySelector<HTMLElement>(`[data-reorder-id="${next}"] ${selector}`) : null;
      (target ?? input.current)?.focus();
    });
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const text = title.trim();
    if (!text) {
      setError('할 일을 입력해 주세요.');
      input.current?.focus();
      return;
    }
    setError('');
    setAdding(true);
    // 저장하는 척 — 진행 중 상태
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      const item: TodoItem = { id: newId('todo'), title: text, due: due ? keyOf(due) : null, priority, done: false };
      setTodos((current) => [item, ...current]);
      const lands = filterOf(item, todayKey);
      setFilter(lands);
      setFresh(item.id);
      setTitle('');
      setAdding(false);
      announce(`‘${text}’을(를) ${lands === 'today' ? '오늘' : '예정'}에 추가했어요.`);
      if (inSheet) onAddOpenChange?.(false);
      else input.current?.focus();
    }, 380);
    timers.current.add(timer);
  };

  const toggle = (todo: TodoItem) => {
    const done = !todo.done;
    setTodos((current) => current.map((item) => (item.id === todo.id ? { ...item, done } : item)));
    announce(done ? `‘${todo.title}’ 끝냈어요.` : `‘${todo.title}’을(를) 다시 할 일로 돌렸어요.`);
    setLingering((current) => new Set(current).add(todo.id));
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      // 포커스가 이 줄에 있으면 옆 줄로
      const row = listRef.current?.querySelector(`[data-reorder-id="${todo.id}"]`);
      if (row?.contains(document.activeElement)) focusNear(todo.id, 'input[type="checkbox"]');
      setLingering((current) => {
        const next = new Set(current);
        next.delete(todo.id);
        return next;
      });
    }, 900);
    timers.current.add(timer);
  };

  const remove = (todo: TodoItem) => {
    focusNear(todo.id, '.todo-remove');
    setTodos((current) => current.filter((item) => item.id !== todo.id));
    announce(`‘${todo.title}’을(를) 지웠어요.`);
  };

  const clearDone = () => {
    const n = counts.done;
    setTodos((current) => current.filter((item) => !item.done));
    setConfirmClear(false);
    announce(`끝낸 일 ${n}개를 지웠어요.`);
    requestAnimationFrame(() => input.current?.focus());
  };

  const dueLabel = (key: string, done: boolean) => {
    const days = Math.round((dateOf(key).getTime() - dateOf(todayKey).getTime()) / 86_400_000);
    if (days === 0) return { text: '오늘', late: false };
    if (days === 1) return { text: '내일', late: false };
    if (days < 0) return { text: done ? `${-days}일 전` : `${-days}일 지남`, late: !done };
    const d = dateOf(key);
    return { text: d.getFullYear() === today.getFullYear() ? `${d.getMonth() + 1}월 ${d.getDate()}일` : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`, late: false };
  };

  const errorId = `${id}-error`;
  const panelId = `${id}-panel`;

  const form = (
      <form className="todo-add" onSubmit={add} noValidate>
        <Input
          ref={input}
          size={control}
          block
          aria-label="할 일"
          placeholder={inSheet ? '무엇을 할까요?' : '할 일을 입력하고 Enter'}
          enterKeyHint="done"
          value={title}
          maxLength={80}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setTitle(event.target.value);
            if (error) setError('');
          }}
        />
        <div className="todo-add-options">
          <DatePicker size={control} className="todo-add-due" aria-label="마감일" value={due} onChange={setDue} clearable placeholder="마감 없음" />
          <Select
            size={control}
            className="todo-add-priority"
            aria-label="중요도"
            value={priority}
            onChange={(event) => setPriority(event.target.value as TodoPriority)}
            options={PRIORITY_OPTIONS}
          />
          <Button
            type="submit"
            size={inSheet ? 'lg' : 'sm'}
            block={inSheet}
            color="primary"
            className="todo-add-submit"
            loading={adding}
            leftIcon={<Icon name="plus" size={inSheet ? 18 : 14} />}
          >
            추가
          </Button>
        </div>
        {error && (
          <FieldsetHint key={error} id={errorId} color="error" role="alert">
            {error}
          </FieldsetHint>
        )}
      </form>
  );

  return (
    <div className="todo">
      {inSheet ? (
        <BottomSheet
          open={addOpen}
          onClose={() => {
            setError('');
            onAddOpenChange?.(false);
          }}
          title="할 일 추가"
        >
          {form}
        </BottomSheet>
      ) : (
        form
      )}

      {renderSummary?.({
        total: dueToday.length,
        done: doneToday,
        late: todos.filter((todo) => !todo.done && todo.due !== null && todo.due < todayKey).length,
        upcoming: counts.upcoming,
      })}
      <Tabs
        id={`${id}-tabs`}
        size="sm"
        items={[
          { key: 'today', label: '오늘', count: counts.today },
          { key: 'upcoming', label: '예정', count: counts.upcoming },
          { key: 'done', label: '완료', count: counts.done },
        ]}
        activeKey={filter}
        onChange={(key) => {
          setFilter(key as Filter);
          setLingering(new Set());
        }}
        panels={false}
        controls={panelId}
        countLabel={(n) => `${n}개`}
      />

      <div id={panelId} role="tabpanel" aria-labelledby={`${id}-tabs-tab-${filter}`} className="todo-panel">
        {filter === 'today' && dueToday.length > 0 && !renderSummary && (
          <Progress
            size="xs"
            layout="inline"
            label={`오늘 할 일 ${dueToday.length}개 중 ${doneToday}개 끝냄`}
            value={Math.round((doneToday / dueToday.length) * 100)}
            showValue
            color={doneToday === dueToday.length ? 'success' : 'primary'}
          />
        )}
        {filter === 'done' && counts.done > 0 && (
          <div className="todo-done-bar">
            <span className="module-muted module-small">끝낸 일 {counts.done}개</span>
            <Button size="xs" variant="ghost" onClick={() => setConfirmClear(true)}>
              완료 지우기
            </Button>
          </div>
        )}
        {visible.length ? (
          <ul ref={listRef} className="todo-list" data-grouped={grouped || undefined} aria-label={`${filter === 'today' ? '오늘' : filter === 'upcoming' ? '예정' : '완료'} 할 일`}>
            {visible.map((todo, index) => {
              const row = reorder.rowProps(todo.id);
              const handle = reorder.handleProps(todo.id);
              const label = todo.due ? dueLabel(todo.due, todo.done) : null;
              const cells = (
                <>
                  <button
                    type="button"
                    className="todo-grip"
                    aria-label={`‘${todo.title}’ 순서 바꾸기 — 위아래 화살표`}
                    {...handle}
                    // 손잡이를 끌면 순서 바꾸기 — 행 밀기(swipe)가 시작되지 않게
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      handle.onPointerDown(event);
                    }}
                  >
                    <Icon name="grip-vertical" size={14} />
                  </button>
                  <Checkbox size={swipe ? 'md' : 'sm'} className="todo-check" checked={todo.done} onChange={() => toggle(todo)} label={<span className="todo-title">{todo.title}</span>} />
                  <span className="todo-meta">
                    {todo.priority === 'high' && (
                      <Badge size="sm" variant="soft" color="warning">
                        높음
                      </Badge>
                    )}
                    {todo.priority === 'low' && <span className="todo-low">낮음</span>}
                    {label && (
                      <span className="todo-due" data-late={label.late || undefined}>
                        <Icon name={label.late ? 'triangle-alert' : 'calendar'} size={12} />
                        {label.text}
                      </span>
                    )}
                  </span>
                  <Button size="xs" shape="square" variant="ghost" className="todo-remove" aria-label={`‘${todo.title}’ 지우기`} onClick={() => remove(todo)}>
                    <Icon name="trash-2" size={14} />
                  </Button>
                </>
              );
              return (
                <li
                  key={todo.id}
                  {...row}
                  className="todo-item"
                  data-swipe={swipe || undefined}
                  data-done={todo.done || undefined}
                  data-fresh={fresh === todo.id || undefined}
                  data-leaving={lingering.has(todo.id) || undefined}
                  style={{ ...row.style, '--i': index } as CSSProperties}
                >
                  {swipe ? (
                    <SwipeActions
                      className="todo-swipe"
                      contentClassName="todo-row"
                      startActions={[
                        {
                          id: 'done',
                          label: todo.done ? '되돌리기' : '완료',
                          icon: <Icon name={todo.done ? 'undo-2' : 'check'} size={18} />,
                          color: 'success',
                          onAction: () => toggle(todo),
                        },
                      ]}
                      actions={[{ id: 'remove', label: '지우기', icon: <Icon name="trash-2" size={18} />, color: 'error', onAction: () => remove(todo) }]}
                    >
                      {cells}
                    </SwipeActions>
                  ) : (
                    cells
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            size="sm"
            variant="dashed"
            icon={<Icon name={EMPTY[filter].icon} size={24} />}
            title={EMPTY[filter].title}
            description={EMPTY[filter].description}
          />
        )}
      </div>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="끝낸 일을 지울까요?"
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirmClear(false)}>
              취소
            </Button>
            <Button color="error" onClick={clearDone}>
              {counts.done}개 지우기
            </Button>
          </>
        }
      >
        <p className="module-muted">지운 할 일은 되돌릴 수 없어요.</p>
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
