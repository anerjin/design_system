import './kanban-board.css';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  Icon,
  Input,
  Join,
  Kbd,
  Progress,
  Select,
  Table,
  Toggle,
  type IconName,
  type TableColumn,
} from '@neowave/core';
import {
  COLUMNS,
  INITIAL_TASKS,
  LABELS,
  MEMBERS,
  ME,
  PROJECT,
  columnById,
  daysUntil,
  describeDue,
  labelById,
  memberById,
  type KanbanStatus,
  type KanbanTask,
} from './kanban-board-data';
import { KanbanCardFace, summarizeTask } from './kanban-board-card';
import { KanbanDetail } from './kanban-board-detail';
import { motionReduced, useFlip } from './kanban-board-motion';

/** 레인 키: 담당자 id, 담당자 없음은 'none', 레인을 쓰지 않으면 '*' */
type Lane = string;

interface DragSession {
  id: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  active: boolean;
  origin: KanbanTask[];
  timer: number;
  frame: number;
  lastKey: string;
}

interface Hit {
  status: KanbanStatus;
  lane: Lane;
  beforeId: string | null;
  tab: boolean;
}

const RAIL: { key: string; label: string; icon: IconName }[] = [
  { key: 'home', label: '홈', icon: 'house' },
  { key: 'board', label: '보드', icon: 'columns-3' },
  { key: 'calendar', label: '일정', icon: 'calendar' },
  { key: 'docs', label: '문서', icon: 'file' },
  { key: 'team', label: '팀', icon: 'users' },
];

const STATUS_ORDER: Record<KanbanStatus, number> = { todo: 0, doing: 1, review: 2, done: 3 };
const laneOf = (task: KanbanTask): Lane => task.assignee ?? 'none';
const inCell = (task: KanbanTask, status: KanbanStatus, lane: Lane) =>
  task.status === status && (lane === '*' || laneOf(task) === lane);
const laneName = (lane: Lane) => memberById(lane)?.name ?? '담당자 없음';

function lastIndex<T>(list: T[], test: (item: T) => boolean) {
  for (let index = list.length - 1; index >= 0; index -= 1) if (test(list[index])) return index;
  return -1;
}

/** 카드 하나를 (열, 레인)의 beforeId 앞으로 옮긴 새 배열. beforeId가 없으면 그 칸의 맨 끝 */
function placeTask(list: KanbanTask[], id: string, status: KanbanStatus, lane: Lane, beforeId: string | null) {
  const task = list.find((item) => item.id === id);
  if (!task) return list;
  const rest = list.filter((item) => item.id !== id);
  const moved: KanbanTask =
    lane === '*' ? { ...task, status } : { ...task, status, assignee: lane === 'none' ? null : lane };
  let index = beforeId ? rest.findIndex((item) => item.id === beforeId) : -1;
  if (index < 0) {
    const inLane = lastIndex(rest, (item) => inCell(item, status, lane));
    const inStatus = lastIndex(rest, (item) => item.status === status);
    index = inLane >= 0 ? inLane + 1 : inStatus >= 0 ? inStatus + 1 : rest.length;
  }
  rest.splice(index, 0, moved);
  return rest;
}

const sameBoard = (a: KanbanTask[], b: KanbanTask[]) =>
  a.length === b.length &&
  a.every((task, index) => task.id === b[index].id && task.status === b[index].status && task.assignee === b[index].assignee);

/** 포인터가 칸 가장자리 가까이 있으면 그쪽으로 스크롤한다. 실제로 움직였으면 true */
function edgeScroll(element: HTMLElement, x: number, y: number, axis: 'x' | 'y' | 'both') {
  const rect = element.getBoundingClientRect();
  const edge = Math.min(64, rect.width / 4, rect.height / 4);
  if (x < rect.left - 24 || x > rect.right + 24 || y < rect.top - 24 || y > rect.bottom + 24) return false;
  const speed = (distance: number) => Math.round(Math.min(1, distance / edge) * 14);
  const beforeLeft = element.scrollLeft;
  const beforeTop = element.scrollTop;
  if (axis !== 'y') {
    if (x < rect.left + edge) element.scrollLeft -= speed(rect.left + edge - x);
    else if (x > rect.right - edge) element.scrollLeft += speed(x - (rect.right - edge));
  }
  if (axis !== 'x') {
    if (y < rect.top + edge) element.scrollTop -= speed(rect.top + edge - y);
    else if (y > rect.bottom - edge) element.scrollTop += speed(y - (rect.bottom - edge));
  }
  return element.scrollLeft !== beforeLeft || element.scrollTop !== beforeTop;
}

/** 프로젝트 보드 — 칸반. 포인터 끌기·키보드 이동(FLIP 스프링), 카드 상세 Drawer, 담당자별 레인, 목록 보기. */
export function KanbanBoardLayout() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const cardEls = useRef(new Map<string, HTMLDivElement>());
  const pendingFocus = useRef<string | null>(null);
  const pendingReveal = useRef<string | null>(null);
  const moving = useRef(false);
  const suppressClick = useRef(false);
  const dragRef = useRef<DragSession | null>(null);
  const seenIds = useRef<Set<string> | null>(null);
  const announceToggle = useRef(false);
  const movedTimer = useRef(0);
  const opener = useRef<HTMLElement | null>(null);

  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const [query, setQuery] = useState('');
  const [assignee, setAssignee] = useState<Lane | null>(null);
  const [label, setLabel] = useState('all');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [swimlanes, setSwimlanes] = useState(false);
  const [collapsed, setCollapsed] = useState<Lane[]>([]);
  const [activeColumn, setActiveColumn] = useState<KanbanStatus>('todo');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [lifted, setLifted] = useState<{ id: string; origin: KanbanTask[] } | null>(null);
  const [dragging, setDragging] = useState<{ id: string; width: number } | null>(null);
  const [dropZone, setDropZone] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [adding, setAdding] = useState<KanbanStatus | null>(null);
  const [draft, setDraft] = useState('');
  const [moved, setMoved] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [statusLine, setStatusLine] = useState('');
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  const flip = useFlip(boardRef);

  // ---- 파생 상태 ------------------------------------------------------------
  const q = query.trim().toLowerCase();
  const filtered = assignee !== null || label !== 'all' || q !== '';
  const matches = (task: KanbanTask) =>
    (assignee === null || laneOf(task) === assignee) &&
    (label === 'all' || task.labels.includes(label)) &&
    (!q || `${task.key} ${task.title} ${task.description}`.toLowerCase().includes(q));
  const visible = tasks.filter(matches);
  const lanes: Lane[] = swimlanes
    ? [...MEMBERS.map((member) => member.id), 'none'].filter((lane) => assignee === null || lane === assignee)
    : ['*'];
  const cellOf = (lane: Lane, status: KanbanStatus, list: KanbanTask[] = visible) =>
    list.filter((task) => inCell(task, status, lane));
  const countOf = (status: KanbanStatus) => tasks.filter((task) => task.status === status).length;
  const doneCount = countOf('done');
  const detailTask = tasks.find((task) => task.id === detailId) ?? null;
  const daysLeft = daysUntil(PROJECT.sprintEnd);

  // 로빙 탭 순서: 보드에 Tab으로 들어오면 마지막으로 다룬 카드(없으면 보이는 열의 첫 카드)로 간다
  const reachable = visible.filter((task) => !swimlanes || !collapsed.includes(laneOf(task)));
  const focusTask = reachable.find((task) => task.id === focusId);
  const rovingId =
    focusTask && focusTask.status === activeColumn
      ? focusTask.id
      : (reachable.find((task) => task.status === activeColumn) ?? reachable[0])?.id;

  // ---- 공지 ---------------------------------------------------------------
  function announce(message: string) {
    announceToggle.current = !announceToggle.current;
    // 같은 문장도 다시 읽히도록 끝에 보이지 않는 공백을 번갈아 붙인다
    setAnnouncement(message + (announceToggle.current ? ' ' : ''));
    setStatusLine(message);
  }

  function positionText(list: KanbanTask[], id: string) {
    const task = list.find((item) => item.id === id);
    if (!task) return '';
    const lane = swimlanes ? laneOf(task) : '*';
    const cards = list.filter(matches).filter((item) => inCell(item, task.status, lane));
    const column = columnById(task.status);
    const count = list.filter((item) => item.status === task.status).length;
    const where = swimlanes ? `${column.title} 열, ${laneName(lane)} 레인` : `${column.title} 열`;
    const over =
      column.limit !== undefined && count > column.limit ? ` WIP 한도 ${column.limit}개를 넘었습니다.` : '';
    return `${where} ${cards.length}개 중 ${cards.findIndex((item) => item.id === id) + 1}번째.${over}`;
  }

  function flashMoved(id: string) {
    setMoved(null);
    requestAnimationFrame(() => setMoved(id));
    window.clearTimeout(movedTimer.current);
    movedTimer.current = window.setTimeout(() => setMoved(null), 1400);
  }

  /** 카드를 옮겨 상태에 반영한다. FLIP 위치를 먼저 재 둔다. 바뀐 게 없으면 false */
  function commitMove(
    id: string,
    status: KanbanStatus,
    lane: Lane,
    beforeId: string | null,
    options: { sync?: boolean; skipFlip?: boolean } = {},
  ) {
    const list = tasksRef.current;
    const next = placeTask(list, id, status, lane, beforeId);
    if (sameBoard(next, list)) return null;
    moving.current = true;
    flip(options.skipFlip ? { skip: id } : undefined);
    tasksRef.current = next;
    if (options.sync) flushSync(() => setTasks(next));
    else setTasks(next);
    return next;
  }

  // ---- 키보드 -------------------------------------------------------------
  function focusCard(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    pendingFocus.current = id;
    setFocusId(id);
    setActiveColumn(task.status);
    rerender();
  }

  function locate(task: KanbanTask) {
    const lane = swimlanes ? laneOf(task) : '*';
    const column = STATUS_ORDER[task.status];
    const cards = cellOf(lane, task.status);
    return { lane, column, cards, index: cards.findIndex((item) => item.id === task.id) };
  }

  function moveFocus(task: KanbanTask, key: string) {
    const { lane, column, cards, index } = locate(task);
    const navLanes = lanes.filter((item) => !collapsed.includes(item));
    const laneIndex = navLanes.indexOf(lane);
    let target: KanbanTask | undefined;
    if (key === 'ArrowDown') {
      target = cards[index + 1];
      for (let next = laneIndex + 1; !target && swimlanes && next < navLanes.length; next += 1) {
        target = cellOf(navLanes[next], task.status)[0];
      }
    } else if (key === 'ArrowUp') {
      target = cards[index - 1];
      for (let next = laneIndex - 1; !target && swimlanes && next >= 0; next -= 1) {
        const cells = cellOf(navLanes[next], task.status);
        target = cells[cells.length - 1];
      }
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const step = key === 'ArrowRight' ? 1 : -1;
      for (let next = column + step; !target && next >= 0 && next < COLUMNS.length; next += step) {
        const other = cellOf(lane, COLUMNS[next].id);
        target = other[Math.min(index, other.length - 1)];
      }
    } else if (key === 'Home') target = cards[0];
    else if (key === 'End') target = cards[cards.length - 1];
    if (target && target.id !== task.id) focusCard(target.id);
  }

  function pickUp(task: KanbanTask) {
    setLifted({ id: task.id, origin: tasks });
    announce(
      `‘${task.title}’ 카드를 들었습니다. ${positionText(tasks, task.id)} 화살표 키로 옮기고 Space나 Enter로 놓으세요. Esc를 누르면 취소합니다.`,
    );
  }

  function drop(task: KanbanTask) {
    setLifted(null);
    flashMoved(task.id);
    announce(`‘${task.title}’ 카드를 놓았습니다. ${positionText(tasks, task.id)}`);
  }

  function cancelLift() {
    if (!lifted) return;
    const { id, origin } = lifted;
    moving.current = true;
    flip();
    tasksRef.current = origin;
    setTasks(origin);
    setLifted(null);
    pendingFocus.current = id;
    const task = origin.find((item) => item.id === id);
    if (task) setActiveColumn(task.status);
    announce(`이동을 취소했습니다. 원래 자리: ${positionText(origin, id)}`);
  }

  function moveLifted(task: KanbanTask, key: string) {
    const { lane, column, index } = locate(task);
    const others = (cellLane: Lane, status: KanbanStatus) =>
      cellOf(cellLane, status).filter((item) => item.id !== task.id);
    const laneIndex = lanes.indexOf(lane);
    const length = others(lane, task.status).length;
    let target: { lane: Lane; status: KanbanStatus; index: number } | null = null;
    if (key === 'ArrowUp') {
      if (index > 0) target = { lane, status: task.status, index: index - 1 };
      else if (swimlanes && laneIndex > 0) {
        const up = lanes[laneIndex - 1];
        target = { lane: up, status: task.status, index: others(up, task.status).length };
      }
    } else if (key === 'ArrowDown') {
      if (index < length) target = { lane, status: task.status, index: index + 1 };
      else if (swimlanes && laneIndex < lanes.length - 1) target = { lane: lanes[laneIndex + 1], status: task.status, index: 0 };
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const next = column + (key === 'ArrowRight' ? 1 : -1);
      if (next >= 0 && next < COLUMNS.length) {
        const status = COLUMNS[next].id;
        target = { lane, status, index: Math.min(index, others(lane, status).length) };
      }
    } else if (key === 'Home' && index > 0) target = { lane, status: task.status, index: 0 };
    else if (key === 'End' && index < length) target = { lane, status: task.status, index: length };
    if (!target) {
      announce(`더 옮길 수 없습니다. ${positionText(tasks, task.id)}`);
      return;
    }
    const beforeId = others(target.lane, target.status)[target.index]?.id ?? null;
    const next = commitMove(task.id, target.status, target.lane, beforeId);
    if (!next) return;
    pendingFocus.current = task.id;
    setActiveColumn(target.status);
    if (collapsed.includes(target.lane)) setCollapsed((current) => current.filter((item) => item !== target!.lane));
    announce(positionText(next, task.id));
  }

  function onCardKeyDown(event: ReactKeyboardEvent<HTMLDivElement>, task: KanbanTask) {
    const key = event.key;
    const arrow = key.startsWith('Arrow') || key === 'Home' || key === 'End';
    if (lifted?.id === task.id) {
      if (arrow) {
        event.preventDefault();
        moveLifted(task, key);
      } else if (key === ' ' || key === 'Enter') {
        event.preventDefault();
        drop(task);
      } else if (key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        cancelLift();
      }
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      pickUp(task);
    } else if (key === 'Enter') {
      event.preventDefault();
      openDetail(task.id);
    } else if (arrow) {
      event.preventDefault();
      moveFocus(task, key);
    }
  }

  // ---- 포인터 끌기 ----------------------------------------------------------
  function hitTest(x: number, y: number, id: string): Hit | null {
    const zone = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-status]');
    if (!zone || !rootRef.current?.contains(zone)) return null;
    const status = zone.dataset.dropStatus as KanbanStatus;
    const lane = zone.dataset.dropLane ?? '*';
    if (zone.dataset.dropTab !== undefined) return { status, lane, beforeId: null, tab: true };
    const list = zone.matches('[data-drop-list]') ? zone : zone.querySelector<HTMLElement>('[data-drop-list]');
    if (!list) return null;
    const rect = list.getBoundingClientRect();
    // offsetTop은 FLIP의 translate와 무관한 실제 자리라 카드가 미끄러지는 동안에도 흔들리지 않는다
    const pointer = y - rect.top - list.clientTop + list.scrollTop;
    const items = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-card-id]')).filter(
      (item) => item.dataset.cardId !== id,
    );
    const before = items.find((item) => item.offsetTop + item.offsetHeight / 2 > pointer);
    return { status, lane, beforeId: before?.dataset.cardId ?? null, tab: false };
  }

  function retarget() {
    const session = dragRef.current;
    if (!session?.active) return;
    const hit = hitTest(session.x, session.y, session.id);
    if (!hit) return;
    const key = `${hit.lane}|${hit.status}|${hit.beforeId}`;
    if (key === session.lastKey) return;
    session.lastKey = key;
    if (hit.tab) setActiveColumn(hit.status);
    setDropZone(`${hit.lane}|${hit.status}`);
    commitMove(session.id, hit.status, hit.lane, hit.beforeId, { sync: true, skipFlip: true });
  }

  function placeOverlay() {
    const session = dragRef.current;
    if (!session || !overlayRef.current) return;
    overlayRef.current.style.translate = `${session.x - session.offsetX}px ${session.y - session.offsetY}px`;
  }

  function tick() {
    const session = dragRef.current;
    if (!session?.active) return;
    let scrolled = false;
    const scroller = scrollerRef.current;
    if (scroller) scrolled = edgeScroll(scroller, session.x, session.y, swimlanes ? 'both' : 'x');
    if (!swimlanes) {
      const list = document
        .elementFromPoint(session.x, session.y)
        ?.closest('[data-drop-status]')
        ?.querySelector<HTMLElement>('[data-drop-list]');
      if (list && edgeScroll(list, session.x, session.y, 'y')) scrolled = true;
    }
    if (scrolled) retarget();
    session.frame = requestAnimationFrame(() => handlers.current.tick());
  }

  function activate() {
    const session = dragRef.current;
    if (!session || session.active) return;
    const item = boardRef.current?.querySelector<HTMLElement>(`[data-flip-id="${session.id}"]`);
    if (!item) return endSession();
    const rect = item.getBoundingClientRect();
    session.width = rect.width;
    session.height = rect.height;
    session.active = true;
    session.origin = tasksRef.current;
    session.lastKey = '';
    window.getSelection()?.removeAllRanges();
    const task = tasksRef.current.find((entry) => entry.id === session.id);
    flushSync(() => {
      setDragging({ id: session.id, width: rect.width });
      setActiveColumn(task?.status ?? activeColumn);
    });
    placeOverlay();
    if (task) announce(`‘${task.title}’ 카드를 끌고 있습니다. ${positionText(tasksRef.current, task.id)}`);
    session.frame = requestAnimationFrame(() => handlers.current.tick());
  }

  function endSession() {
    const session = dragRef.current;
    if (session) {
      window.clearTimeout(session.timer);
      cancelAnimationFrame(session.frame);
    }
    dragRef.current = null;
    window.removeEventListener('pointermove', stable.move);
    window.removeEventListener('pointerup', stable.up);
    window.removeEventListener('pointercancel', stable.cancel);
    window.removeEventListener('keydown', stable.key, true);
    window.removeEventListener('touchmove', stable.touch);
  }

  function onWindowMove(event: PointerEvent) {
    const session = dragRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    session.x = event.clientX;
    session.y = event.clientY;
    if (!session.active) {
      const distance = Math.hypot(session.x - session.startX, session.y - session.startY);
      // 터치는 길게 누른 뒤에만 끈다. 그 전에 움직이면 스크롤로 넘긴다
      if (session.pointerType === 'touch') {
        if (distance > 10) endSession();
        return;
      }
      if (distance < 5) return;
      activate();
    }
    placeOverlay();
    retarget();
  }

  function onWindowUp(event: PointerEvent) {
    const session = dragRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    if (!session.active) return endSession();
    const id = session.id;
    const from = new DOMRect(session.x - session.offsetX, session.y - session.offsetY, session.width, session.height);
    endSession();
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
    // 다른 열로 옮기면 카드 요소가 새로 그려져 포커스가 빠진다 — 놓은 카드로 돌려준다
    pendingFocus.current = id;
    flip({ from: [id, from] });
    const task = tasksRef.current.find((entry) => entry.id === id);
    setDragging(null);
    setDropZone(null);
    setFocusId(id);
    if (task) {
      setActiveColumn(task.status);
      announce(`‘${task.title}’ 카드를 놓았습니다. ${positionText(tasksRef.current, id)}`);
    }
    flashMoved(id);
  }

  function cancelDrag() {
    const session = dragRef.current;
    if (!session) return;
    const wasActive = session.active;
    const { id, origin, x, y, offsetX, offsetY, width, height } = session;
    endSession();
    if (!wasActive) return;
    flip({ from: [id, new DOMRect(x - offsetX, y - offsetY, width, height)] });
    tasksRef.current = origin;
    setTasks(origin);
    setDragging(null);
    setDropZone(null);
    announce(`이동을 취소했습니다. 원래 자리: ${positionText(origin, id)}`);
  }

  function onWindowKey(event: KeyboardEvent) {
    if (event.key === 'Escape' && dragRef.current?.active) {
      event.preventDefault();
      event.stopPropagation();
      cancelDrag();
    }
  }

  function onTouchMove(event: TouchEvent) {
    if (dragRef.current?.active && event.cancelable) event.preventDefault();
  }

  // 창에 붙이는 리스너는 한 번 만든 함수로 두고, 매 렌더의 최신 처리기를 부른다
  const handlers = useRef({ onWindowMove, onWindowUp, cancelDrag, onWindowKey, onTouchMove, tick });
  handlers.current = { onWindowMove, onWindowUp, cancelDrag, onWindowKey, onTouchMove, tick };
  const stable = useMemo(
    () => ({
      move: (event: PointerEvent) => handlers.current.onWindowMove(event),
      up: (event: PointerEvent) => handlers.current.onWindowUp(event),
      cancel: () => handlers.current.cancelDrag(),
      key: (event: KeyboardEvent) => handlers.current.onWindowKey(event),
      touch: (event: TouchEvent) => handlers.current.onTouchMove(event),
    }),
    [],
  );

  function startPointer(event: ReactPointerEvent<HTMLElement>, task: KanbanTask) {
    if (event.button !== 0 || lifted || dragRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const session: DragSession = {
      id: task.id,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      active: false,
      origin: tasksRef.current,
      timer: 0,
      frame: 0,
      lastKey: '',
    };
    dragRef.current = session;
    if (event.pointerType === 'touch') session.timer = window.setTimeout(activate, 320);
    window.addEventListener('pointermove', stable.move);
    window.addEventListener('pointerup', stable.up);
    window.addEventListener('pointercancel', stable.cancel);
    window.addEventListener('keydown', stable.key, true);
    window.addEventListener('touchmove', stable.touch, { passive: false });
  }

  useEffect(
    () => () => {
      endSession();
      window.clearTimeout(movedTimer.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // ---- 상세 ---------------------------------------------------------------
  function openDetail(id: string) {
    if (suppressClick.current) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDetailId(id);
    setDetailOpen(true);
    setFocusId(id);
  }

  function closeDetail() {
    setDetailOpen(false);
    // 상세에서 상태·담당자를 바꿨다면 카드가 숨은 열(좁은 화면)이나 접힌 레인에 있을 수 있다 — 보이게 한 뒤 돌려준다
    const task = tasksRef.current.find((entry) => entry.id === detailId);
    if (task) {
      setActiveColumn(task.status);
      setCollapsed((current) => current.filter((item) => item !== laneOf(task)));
    }
    pendingFocus.current = detailId;
    rerender();
  }

  function updateTask(id: string, update: (task: KanbanTask) => KanbanTask) {
    setTasks((current) => {
      const next = current.map((task) => (task.id === id ? update(task) : task));
      tasksRef.current = next;
      return next;
    });
  }

  // ---- 필터·보기 -------------------------------------------------------------
  function withFlip(change: () => void) {
    if (view === 'board') flip();
    change();
  }

  function resetFilters() {
    withFlip(() => {
      setQuery('');
      setAssignee(null);
      setLabel('all');
    });
    announce(`필터를 초기화했습니다. 카드 ${tasks.length}개를 모두 표시합니다.`);
  }

  function startAdding(status: KanbanStatus) {
    setView('board');
    setAdding(status);
    setActiveColumn(status);
    setDraft('');
    requestAnimationFrame(() => addInputRef.current?.focus());
  }

  function addCard(event: FormEvent<HTMLFormElement>, status: KanbanStatus) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    const number = Math.max(...tasks.map((task) => Number(task.key.split('-')[1]) || 0)) + 1;
    const task: KanbanTask = {
      id: `t${number}-${Date.now()}`,
      key: `${PROJECT.key}-${number}`,
      title,
      status,
      assignee: assignee === 'none' ? null : assignee,
      labels: label === 'all' ? [] : [label],
      due: null,
      priority: 'medium',
      description: '',
      checklist: [],
      comments: [],
    };
    if (q && !title.toLowerCase().includes(q)) setQuery('');
    setTasks((current) => {
      const next = [...current, task];
      tasksRef.current = next;
      return next;
    });
    setDraft('');
    pendingReveal.current = task.id;
    announce(`‘${title}’ 카드를 ${columnById(status).title} 열 맨 아래에 추가했습니다.`);
  }

  function cancelAdding() {
    const status = adding;
    setAdding(null);
    setDraft('');
    requestAnimationFrame(() =>
      rootRef.current
        ?.querySelector<HTMLButtonElement>(`[data-add-trigger="${status}"]`)
        ?.focus(),
    );
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      announce('보드 링크를 클립보드에 복사했습니다.');
    } catch {
      announce('링크를 복사하지 못했습니다. 주소 표시줄의 링크를 사용해 주세요.');
    }
  }

  // ---- 레이아웃 효과 (선언 순서대로 돈다: FLIP → inert → 본 카드 기록 → 포커스) ----------
  useLayoutEffect(() => {
    if (appRef.current) appRef.current.inert = detailOpen;
  }, [detailOpen]);

  useLayoutEffect(() => {
    seenIds.current = new Set(view === 'board' ? visible.map((task) => task.id) : []);
  });

  useLayoutEffect(() => {
    const focusTarget = pendingFocus.current;
    const revealTarget = pendingReveal.current;
    pendingFocus.current = null;
    pendingReveal.current = null;
    if (focusTarget) {
      const element = cardEls.current.get(focusTarget);
      if (element?.isConnected) {
        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else if (opener.current?.isConnected) {
        // 목록 보기에서 연 상세는 연 버튼으로 돌아간다
        opener.current.focus();
      }
      // 카드가 필터에 걸려 사라졌거나 여전히 포커스를 받을 수 없으면, 보이는 첫 카드로 보낸다(포커스가 body로 빠지지 않게)
      if (!element?.contains(document.activeElement) && !opener.current?.contains(document.activeElement)) {
        const fallback = reachable.map((task) => cardEls.current.get(task.id)).find((card) => card?.isConnected);
        fallback?.focus({ preventScroll: true });
      }
      opener.current = null;
    }
    if (revealTarget) {
      cardEls.current.get(revealTarget)?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: motionReduced() ? 'auto' : 'smooth',
      });
    }
    moving.current = false;
  });

  useEffect(() => {
    if (!detailOpen) return;
    const frame = requestAnimationFrame(() => closeRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [detailOpen]);

  // ---- 그리기 ---------------------------------------------------------------
  const seen = seenIds.current;
  const helpId = `${uid}-help`;

  function renderCard(task: KanbanTask, index: number, columnIndex: number) {
    const isLifted = lifted?.id === task.id;
    const entering = !seen || !seen.has(task.id);
    return (
      <li
        key={task.id}
        className="kanban-board-item"
        data-flip-id={task.id}
        data-card-id={task.id}
        data-placeholder={dragging?.id === task.id || undefined}
        data-enter={entering || undefined}
        style={{ '--i': index, '--col': columnIndex } as CSSProperties}
        onPointerDown={(event) => startPointer(event, task)}
        onContextMenu={(event) => {
          if (dragRef.current) event.preventDefault();
        }}
      >
        <div
          ref={(element) => {
            // React는 커밋마다 옛 ref(null)를 먼저, 새 ref를 나중에 부른다 — 다른 열로 옮겨 다시 마운트돼도 새 요소가 남는다
            if (element) cardEls.current.set(task.id, element);
            else cardEls.current.delete(task.id);
          }}
          role="button"
          tabIndex={task.id === rovingId ? 0 : -1}
          className="kanban-board-card"
          aria-roledescription="이동 가능한 카드"
          aria-label={task.title}
          aria-describedby={`${uid}-s-${task.id} ${helpId}`}
          aria-pressed={isLifted || undefined}
          data-lifted={isLifted || undefined}
          data-moved={moved === task.id || undefined}
          data-done={task.status === 'done' || undefined}
          onKeyDown={(event) => onCardKeyDown(event, task)}
          onClick={() => openDetail(task.id)}
          onFocus={() => {
            if (focusId !== task.id) setFocusId(task.id);
            if (activeColumn !== task.status) setActiveColumn(task.status);
          }}
          onBlur={() => {
            if (isLifted && !moving.current) drop(task);
          }}
        >
          <KanbanCardFace task={task} />
          <span id={`${uid}-s-${task.id}`} hidden>
            {summarizeTask(task)}
          </span>
        </div>
      </li>
    );
  }

  function renderEmpty(status: KanbanStatus, compact = false) {
    return (
      <li className="kanban-board-empty" data-compact={compact || undefined}>
        <Icon name={filtered ? 'search' : 'sticky-note'} size={compact ? 14 : 18} />
        {compact ? (
          <span>{filtered ? '조건에 맞는 카드 없음' : '카드 없음'}</span>
        ) : (
          <>
            <strong>{filtered ? '조건에 맞는 카드가 없어요' : '카드가 없어요'}</strong>
            <span>{filtered ? '필터를 바꾸거나 초기화해 보세요.' : columnById(status).empty}</span>
          </>
        )}
      </li>
    );
  }

  function renderColumnHead(status: KanbanStatus) {
    const column = columnById(status);
    const count = countOf(status);
    const over = column.limit !== undefined && count > column.limit;
    const full = column.limit !== undefined && count === column.limit;
    const shown = cellOf('*', status).length;
    return (
      <div className="kanban-board-column-head">
        <span className="kanban-board-column-glyph" data-status={status} aria-hidden="true">
          {status === 'done' && <Icon name="check" size={10} strokeWidth={3} />}
        </span>
        <h3 id={`${uid}-col-${status}`}>{column.title}</h3>
        <Badge
          size="sm"
          variant={over ? 'soft' : 'outline'}
          color={over ? 'error' : full ? 'warning' : undefined}
          aria-hidden="true"
        >
          {column.limit !== undefined ? `${count}/${column.limit}` : String(count)}
        </Badge>
        <span className="nw-sr-only">
          카드 {count}개{column.limit !== undefined ? `, WIP 한도 ${column.limit}개${over ? ' 초과' : ''}` : ''}
          {filtered ? `, ${shown}개 표시` : ''}
        </span>
        {filtered && shown !== count && (
          <span className="kanban-board-column-shown" aria-hidden="true">
            {shown}개 표시
          </span>
        )}
        <Button
          variant="ghost"
          size="xs"
          shape="square"
          className="kanban-board-column-add"
          aria-label={`${column.title} 열에 카드 추가`}
          data-add-trigger={swimlanes ? status : undefined}
          onClick={() => startAdding(status)}
        >
          <Icon name="plus" size={14} />
        </Button>
        {over && (
          <p className="kanban-board-wip-note">
            <Icon name="triangle-alert" size={13} />
            WIP 한도 {column.limit}개 초과 · {count - column.limit!}개를 먼저 마무리하세요
          </p>
        )}
      </div>
    );
  }

  function renderAddForm(status: KanbanStatus) {
    const column = columnById(status);
    if (adding !== status) {
      return swimlanes ? null : (
        <Button
          variant="ghost"
          size="sm"
          className="kanban-board-add-trigger"
          data-add-trigger={status}
          onClick={() => startAdding(status)}
        >
          <Icon name="plus" size={14} />
          카드 추가
        </Button>
      );
    }
    return (
      <form className="kanban-board-add" onSubmit={(event) => addCard(event, status)}>
        <Input
          ref={addInputRef}
          size="sm"
          aria-label={`${column.title} 열에 추가할 카드 제목`}
          placeholder="카드 제목을 입력하고 Enter"
          value={draft}
          maxLength={80}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              cancelAdding();
            }
          }}
        />
        <div className="kanban-board-add-actions">
          <Button variant="ghost" size="xs" onClick={cancelAdding}>
            취소
          </Button>
          <Button type="submit" color="primary" size="xs" disabled={!draft.trim()}>
            추가
          </Button>
        </div>
      </form>
    );
  }

  function renderColumns() {
    return (
      <div ref={scrollerRef} className="kanban-board-columns">
        {COLUMNS.map((column, columnIndex) => {
          const cards = cellOf('*', column.id);
          const count = countOf(column.id);
          return (
            <section
              key={column.id}
              className="kanban-board-column"
              aria-labelledby={`${uid}-col-${column.id}`}
              data-drop-status={column.id}
              data-drop-lane="*"
              data-active={activeColumn === column.id}
              data-over={(column.limit !== undefined && count > column.limit) || undefined}
              data-drop-target={dropZone === `*|${column.id}` || undefined}
            >
              {renderColumnHead(column.id)}
              <ul className="kanban-board-list" data-drop-list="">
                {cards.length === 0 ? renderEmpty(column.id) : cards.map((task, index) => renderCard(task, index, columnIndex))}
              </ul>
              <div className="kanban-board-column-foot">{renderAddForm(column.id)}</div>
            </section>
          );
        })}
      </div>
    );
  }

  function renderSwimlanes() {
    return (
      <div ref={scrollerRef} className="kanban-board-swim">
        <div className="kanban-board-swim-head">
          {COLUMNS.map((column) => {
            const count = countOf(column.id);
            return (
              <div
                key={column.id}
                className="kanban-board-swim-col"
                data-active={activeColumn === column.id}
                data-over={(column.limit !== undefined && count > column.limit) || undefined}
              >
                {renderColumnHead(column.id)}
                {adding === column.id && renderAddForm(column.id)}
              </div>
            );
          })}
        </div>
        {lanes.map((lane) => {
          const member = memberById(lane);
          const open = !collapsed.includes(lane);
          const total = visible.filter((task) => laneOf(task) === lane).length;
          return (
            <section key={lane} className="kanban-board-lane" aria-labelledby={`${uid}-lane-${lane}`} data-open={open}>
              <h3 className="kanban-board-lane-title" id={`${uid}-lane-${lane}`}>
                <button
                  type="button"
                  className="kanban-board-lane-toggle"
                  aria-expanded={open}
                  aria-controls={`${uid}-lane-body-${lane}`}
                  onClick={() =>
                    setCollapsed((current) =>
                      current.includes(lane) ? current.filter((item) => item !== lane) : [...current, lane],
                    )
                  }
                >
                  <Icon name="chevron-down" size={14} className="kanban-board-lane-chevron" />
                  {member ? (
                    <Avatar size="xs" initials={member.initials} color={member.color} />
                  ) : (
                    <span className="kanban-board-card-unassigned">
                      <Icon name="user-round" size={12} />
                    </span>
                  )}
                  <span className="kanban-board-lane-name">{member?.name ?? '담당자 없음'}</span>
                  {member && <span className="kanban-board-lane-role">{member.role}</span>}
                  <span className="kanban-board-lane-count">카드 {total}개</span>
                </button>
              </h3>
              <div className="kanban-board-lane-body" id={`${uid}-lane-body-${lane}`}>
                <div
                  className="kanban-board-lane-inner"
                  ref={(element) => {
                    // 접힌 레인의 카드는 Tab 순서와 끌어 놓기 대상에서 뺀다
                    if (element) element.inert = !open;
                  }}
                >
                  <div className="kanban-board-lane-cells">
                    {COLUMNS.map((column, columnIndex) => {
                      const cards = cellOf(lane, column.id);
                      return (
                        <div
                          key={column.id}
                          className="kanban-board-cell"
                          role="group"
                          aria-label={`${member?.name ?? '담당자 없음'} · ${column.title}`}
                          data-drop-status={column.id}
                          data-drop-lane={lane}
                          data-active={activeColumn === column.id}
                          data-drop-target={dropZone === `${lane}|${column.id}` || undefined}
                        >
                          <ul className="kanban-board-list" data-drop-list="">
                            {cards.length === 0
                              ? renderEmpty(column.id, true)
                              : cards.map((task, index) => renderCard(task, index, columnIndex))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  const listColumns: TableColumn<KanbanTask>[] = [
    {
      key: 'title',
      label: '작업',
      sortable: true,
      sortFn: (a, b) => a.title.localeCompare(b.title, 'ko'),
      render: (_, task) => (
        <div className="kanban-board-table-title">
          <Button variant="link" size="sm" onClick={() => openDetail(task.id)}>
            {task.title}
          </Button>
          <span>{task.key}</span>
        </div>
      ),
    },
    {
      key: 'status',
      label: '상태',
      sortable: true,
      sortFn: (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status],
      render: (_, task) => (
        <span className="kanban-board-table-status">
          <span className="kanban-board-column-glyph" data-status={task.status} aria-hidden="true">
            {task.status === 'done' && <Icon name="check" size={10} strokeWidth={3} />}
          </span>
          {columnById(task.status).title}
        </span>
      ),
    },
    {
      key: 'assignee',
      label: '담당자',
      render: (_, task) => {
        const member = memberById(task.assignee);
        return (
          <span className="kanban-board-table-person">
            {member ? (
              <Avatar size="xs" initials={member.initials} color={member.color} />
            ) : (
              <span className="kanban-board-card-unassigned">
                <Icon name="user-round" size={12} />
              </span>
            )}
            {member?.name ?? '없음'}
          </span>
        );
      },
    },
    {
      key: 'labels',
      label: '라벨',
      render: (_, task) => (
        <span className="kanban-board-card-labels">
          {task.labels.map((id) => {
            const item = labelById(id);
            return item ? (
              <Badge key={id} size="xs" variant={item.color ? 'soft' : 'outline'} color={item.color}>
                {item.name}
              </Badge>
            ) : null;
          })}
        </span>
      ),
    },
    {
      key: 'due',
      label: '마감일',
      sortable: true,
      sortFn: (a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'),
      render: (_, task) => {
        const due = describeDue(task);
        return due ? (
          <span className="kanban-board-card-chip" data-tone={due.tone}>
            {due.text}
          </span>
        ) : (
          <span className="kanban-board-muted">—</span>
        );
      },
    },
    {
      key: 'checklist',
      label: '체크리스트',
      render: (_, task) =>
        task.checklist.length ? (
          <span className="kanban-board-muted">
            {task.checklist.filter((item) => item.done).length}/{task.checklist.length}
          </span>
        ) : (
          <span className="kanban-board-muted">—</span>
        ),
    },
  ];

  const overlayTask = dragging ? tasks.find((task) => task.id === dragging.id) : undefined;
  const session = dragRef.current;

  return (
    <div
      ref={rootRef}
      className="kanban-board-layout"
      data-dragging={dragging ? '' : undefined}
      data-swimlanes={swimlanes || undefined}
    >
      <Drawer
        side="end"
        open={detailOpen}
        onOpenChange={(open) => {
          if (!open) closeDetail();
        }}
        className="kanban-board-drawer"
        sidebarClassName="kanban-board-drawer-panel"
        sidebar={
          detailTask ? (
            <KanbanDetail
              key={detailTask.id}
              task={detailTask}
              titleId={`${uid}-detail-title`}
              closeRef={closeRef}
              onClose={closeDetail}
              onUpdate={updateTask}
              onAnnounce={announce}
            />
          ) : null
        }
      >
        <div ref={appRef} className="kanban-board-app">
          <nav className="kanban-board-rail" aria-label="워크스페이스">
            <span className="kanban-board-brand" aria-hidden="true">
              <Icon name="blocks" size={18} />
            </span>
            <ul className="kanban-board-rail-list">
              {RAIL.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    className="kanban-board-rail-item"
                    aria-current={item.key === 'board' ? 'page' : undefined}
                    onClick={() =>
                      item.key === 'board'
                        ? searchRef.current?.focus()
                        : announce(`‘${item.label}’ 화면은 이 예제에 포함되어 있지 않습니다.`)
                    }
                  >
                    <Icon name={item.icon} size={18} />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="kanban-board-rail-foot">
              <button
                type="button"
                className="kanban-board-rail-item"
                onClick={() => announce('‘설정’ 화면은 이 예제에 포함되어 있지 않습니다.')}
              >
                <Icon name="settings" size={18} />
                <span>설정</span>
              </button>
              <Avatar
                size="xs"
                initials={memberById(ME)?.initials}
                color={memberById(ME)?.color}
                status="online"
                title={`${memberById(ME)?.name} (나)`}
              />
            </div>
          </nav>

          <main className="kanban-board-main" aria-labelledby={`${uid}-title`}>
            <header className="kanban-board-header">
              <div className="kanban-board-titlebar">
                <span className="kanban-board-project-mark" aria-hidden="true">
                  <Icon name="smartphone" size={18} />
                </span>
                <div className="kanban-board-project">
                  <p className="kanban-board-crumbs">
                    프로덕트팀 <Icon name="chevron-right" size={11} /> 프로젝트
                  </p>
                  <h2 id={`${uid}-title`}>{PROJECT.name}</h2>
                </div>
                <div className="kanban-board-sprint">
                  <Badge size="sm" variant="outline">
                    {PROJECT.sprint}
                  </Badge>
                  <span className="kanban-board-sprint-period">{PROJECT.period}</span>
                  <span className="kanban-board-sprint-left">{daysLeft}일 남음</span>
                  <span className="kanban-board-sprint-progress">
                    <Progress
                      size="xs"
                      value={doneCount}
                      max={tasks.length}
                      aria-label={`스프린트 진행률: 카드 ${tasks.length}개 중 ${doneCount}개 완료`}
                    />
                    <span aria-hidden="true">
                      {doneCount}/{tasks.length}
                    </span>
                  </span>
                </div>
                <div className="kanban-board-actions">
                  <Button variant="surface" size="sm" onClick={share} aria-label="공유: 보드 링크 복사">
                    <Icon name="share-2" size={14} />
                    <span className="kanban-board-hide-sm">공유</span>
                  </Button>
                  <Button color="primary" size="sm" onClick={() => startAdding('todo')} aria-label="새 카드: 할 일 열에 추가">
                    <Icon name="plus" size={15} />
                    <span className="kanban-board-hide-sm">새 카드</span>
                  </Button>
                </div>
              </div>

              <div className="kanban-board-toolbar" role="group" aria-label="카드 필터와 보기 방식">
                <Input
                  ref={searchRef}
                  className="kanban-board-search"
                  size="sm"
                  type="search"
                  aria-label="카드 검색"
                  placeholder="제목·번호·설명 검색"
                  leftIcon={<Icon name="search" size={14} />}
                  value={query}
                  onChange={(event) => {
                    const value = event.target.value;
                    withFlip(() => setQuery(value));
                  }}
                />
                <div className="kanban-board-filter-row">
                  <div className="kanban-board-members" role="group" aria-label="담당자로 거르기">
                    {MEMBERS.map((member) => {
                      const on = assignee === member.id;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          className="kanban-board-member"
                          aria-pressed={on}
                          aria-label={`${member.name} 담당 카드만 보기`}
                          title={member.name}
                          data-dim={(assignee !== null && !on) || undefined}
                          onClick={() => {
                            withFlip(() => setAssignee(on ? null : member.id));
                            announce(
                              on
                                ? '담당자 필터를 해제했습니다.'
                                : `${member.name} 담당 카드 ${tasks.filter((task) => task.assignee === member.id).length}개를 표시합니다.`,
                            );
                          }}
                        >
                          <Avatar size="xs" initials={member.initials} color={member.color} />
                        </button>
                      );
                    })}
                  </div>
                  <Select
                    className="kanban-board-label-filter"
                    size="sm"
                    aria-label="라벨로 거르기"
                    value={label}
                    options={[
                      { value: 'all', label: '모든 라벨' },
                      ...LABELS.map((item) => ({ value: item.id, label: item.name })),
                    ]}
                    onChange={(event) => {
                      const value = event.target.value;
                      withFlip(() => setLabel(value));
                    }}
                  />
                  {filtered && (
                    <Button variant="ghost" size="sm" className="kanban-board-reset" onClick={resetFilters}>
                      <Icon name="x" size={13} />
                      초기화
                    </Button>
                  )}
                  <span className="kanban-board-result" role="status">
                    {filtered ? `${tasks.length}개 중 ${visible.length}개` : ''}
                  </span>
                  <span className="kanban-board-toolbar-spacer" />
                  <Toggle
                    size="sm"
                    label="담당자별 레인"
                    checked={swimlanes}
                    disabled={view !== 'board'}
                    onChange={(event) => {
                      const next = event.target.checked;
                      withFlip(() => setSwimlanes(next));
                      announce(next ? '담당자별 레인으로 묶었습니다.' : '레인을 해제했습니다.');
                    }}
                  />
                </div>
                <Join role="group" aria-label="보기 방식" className="kanban-board-view">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-pressed={view === 'board'}
                    onClick={() => setView('board')}
                  >
                    <Icon name="columns-3" size={14} />
                    <span className="kanban-board-hide-sm">보드</span>
                    <span className="nw-sr-only kanban-board-show-sm">보드</span>
                  </Button>
                  <Button size="sm" variant="outline" aria-pressed={view === 'list'} onClick={() => setView('list')}>
                    <Icon name="list" size={14} />
                    <span className="kanban-board-hide-sm">목록</span>
                    <span className="nw-sr-only kanban-board-show-sm">목록</span>
                  </Button>
                </Join>
              </div>
            </header>

            {view === 'board' ? (
              <div ref={boardRef} className="kanban-board-board" aria-label="칸반 보드" role="region">
                <Join role="group" className="kanban-board-tabs" aria-label="표시할 열">
                  {COLUMNS.map((column) => {
                    const count = countOf(column.id);
                    const over = column.limit !== undefined && count > column.limit;
                    return (
                      <Button
                        key={column.id}
                        size="sm"
                        variant="outline"
                        aria-pressed={activeColumn === column.id}
                        data-drop-status={column.id}
                        data-drop-lane="*"
                        data-drop-tab=""
                        data-drop-target={dragging && activeColumn === column.id ? '' : undefined}
                        onClick={() => setActiveColumn(column.id)}
                      >
                        {column.title}
                        <span className="kanban-board-tab-count" data-over={over || undefined}>
                          {column.limit !== undefined ? `${count}/${column.limit}` : count}
                        </span>
                      </Button>
                    );
                  })}
                </Join>
                {swimlanes ? renderSwimlanes() : renderColumns()}
              </div>
            ) : (
              <div className="kanban-board-listview" role="region" aria-label="작업 목록">
                <Table
                  aria-label={`${PROJECT.name} 작업 목록`}
                  columns={listColumns}
                  data={visible}
                  rowKey={(task) => task.id}
                  size="sm"
                  hoverable
                  emptyText="조건에 맞는 카드가 없습니다."
                />
              </div>
            )}

            <footer className="kanban-board-footer">
              <span className="kanban-board-status-line">
                {statusLine || '카드를 끌어 옮기거나, 카드에 포커스를 두고 키보드로 옮겨 보세요.'}
              </span>
              <span className="kanban-board-keys" aria-hidden="true">
                <Kbd size="xs">Space</Kbd> 들기·놓기
                <Kbd size="xs">←↑↓→</Kbd> 옮기기
                <Kbd size="xs">Enter</Kbd> 상세
                <Kbd size="xs">Esc</Kbd> 취소
              </span>
            </footer>
          </main>
        </div>
      </Drawer>

      <p id={helpId} hidden>
        Space로 카드를 들고 화살표 키로 열과 순서를 옮긴 뒤 Space나 Enter로 놓습니다. Esc는 이동을 취소합니다. 들지
        않은 상태에서 화살표 키는 카드 사이를 이동하고, Enter는 카드 상세를 엽니다.
      </p>
      <div className="nw-sr-only" aria-live="assertive" aria-atomic="true">
        {announcement}
      </div>

      {overlayTask &&
        dragging &&
        createPortal(
          <div
            ref={overlayRef}
            className="kanban-board-overlay"
            aria-hidden="true"
            style={{
              width: dragging.width,
              translate: session ? `${session.x - session.offsetX}px ${session.y - session.offsetY}px` : undefined,
            }}
          >
            <div className="kanban-board-card" data-overlay="">
              <KanbanCardFace task={overlayTask} />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
