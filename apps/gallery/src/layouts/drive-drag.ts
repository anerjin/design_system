/**
 * 파일 드라이브 — 목록 위의 두 가지 끌기.
 *   칸에서 시작: 고른 것을 폴더로 옮긴다(목록의 폴더 · 사이드바 나무 · 경로 · 휴지통에 놓기)
 *   빈 곳에서 시작: 범위를 그려 여러 개 고른다
 *
 * DOM 약속: 목록의 칸 `[data-drive-id]`(표에서는 이름 칸 — 줄 전체가 그 칸이다), 폴더면 `data-folder`.
 * 놓는 곳은 폴더 칸, 나무 줄(core Tree의 `[data-node-id]`), `[data-drive-drop="<폴더 id>"]`(그것을 품은 li 전체).
 * 지나가는 자리에는 `data-drive-over="yes | no"`를 붙인다 — 모양은 drive.css.
 * 마우스 · 펜만 끈다. 터치로 끌면 스크롤이고, 옮기기는 메뉴와 선택 막대에 있다. Esc로 그만둔다.
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { edgeScroll } from '../shared/board-drag';
import { intersects, rectFromPoints, type Rect } from '../shared/canvas';

const THRESHOLD = 5;
/** 끄는 동안 접힌 폴더 위에 머물면 펼친다 */
const LINGER = 650;

export interface DriveDragOptions {
  rootRef: RefObject<HTMLElement>;
  /** 스크롤하는 목록 */
  scrollerRef: RefObject<HTMLElement>;
  /** 이 칸을 끌 때 함께 움직일 것들. 끌 수 없으면 빈 목록 */
  idsFor: (id: string) => readonly string[];
  /** 놓을 수 없는 까닭. 놓을 수 있으면 '' */
  problem: (ids: readonly string[], target: string) => string;
  onDrop: (ids: readonly string[], target: string) => void;
  /** 놓는 곳 위에 머물렀다 */
  onLinger: (target: string) => void;
  /** 범위에 든 칸들 — 시작할 때 고른 것(Ctrl · Shift)은 쓰는 쪽이 더한다 */
  onRange: (ids: readonly string[], phase: 'start' | 'move' | 'end', additive: boolean) => void;
}

export interface DriveDragging {
  ids: readonly string[];
  /** 지금 가리키는 놓는 곳 */
  target: string | null;
  problem: string;
}

interface Session {
  kind: 'move' | 'range';
  id: string;
  ids: readonly string[];
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** 범위의 시작점 — 스크롤해도 내용에 붙어 있게 내용 좌표로 */
  contentX: number;
  contentY: number;
  additive: boolean;
  active: boolean;
  over: HTMLElement | null;
  target: string | null;
  frame: number;
  linger: number;
}

/** 칸의 사각형이 되는 요소 — 표에서는 줄 */
export const boxOf = (item: HTMLElement): HTMLElement => item.closest('tr') ?? item;

/** 누른 자리의 칸 — 표 줄의 어느 칸을 눌러도 그 줄의 파일 */
export function itemAt(element: Element | null): HTMLElement | null {
  return element?.closest<HTMLElement>('[data-drive-id]') ?? element?.closest('tr')?.querySelector<HTMLElement>('[data-drive-id]') ?? null;
}

/** 칸 안에서 제 일을 하는 컨트롤(체크박스 · 별 · 메뉴) — 이름 버튼은 칸 자신이다 */
export const isControl = (element: Element): boolean => !!element.closest('input, label, select, a, thead, button:not([data-drive-open])');

function dropAt(x: number, y: number): { element: HTMLElement; target: string } | null {
  const element = document.elementFromPoint(x, y);
  if (!element) return null;
  const node = element.closest<HTMLElement>('[role="treeitem"][data-node-id]');
  if (node) return { element: node, target: node.dataset.nodeId! };
  const item = itemAt(element);
  if (item) return item.dataset.folder === undefined ? null : { element: boxOf(item), target: item.dataset.driveId! };
  const row = element.closest<HTMLElement>('li');
  const mark = element.closest<HTMLElement>('[data-drive-drop]') ?? row?.querySelector<HTMLElement>('[data-drive-drop]');
  return mark ? { element: row ?? mark, target: mark.dataset.driveDrop! } : null;
}

export function useDriveDrag(options: DriveDragOptions) {
  const [dragging, setDragging] = useState<DriveDragging | null>(null);
  const [range, setRange] = useState<Rect | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  const suppress = useRef(false);
  const latest = useRef(options);
  latest.current = options;
  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const scroller = latest.current.scrollerRef.current;
    const origin = event.target as Element;
    if (event.button !== 0 || event.pointerType === 'touch' || session.current || !scroller || isControl(origin)) return;
    // 스크롤 막대를 잡은 것
    const frame = scroller.getBoundingClientRect();
    if (origin === scroller && event.clientX > frame.left + scroller.clientWidth) return;

    const item = itemAt(origin);
    const s: Session = {
      kind: item ? 'move' : 'range',
      id: item?.dataset.driveId ?? '',
      ids: [],
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      contentX: event.clientX - frame.left + scroller.scrollLeft,
      contentY: event.clientY - frame.top + scroller.scrollTop,
      additive: event.ctrlKey || event.metaKey || event.shiftKey,
      active: false,
      over: null,
      target: null,
      frame: 0,
      linger: 0,
    };
    session.current = s;

    const point = (target: string | null, over: HTMLElement | null) => {
      if (s.over === over && s.target === target) return;
      s.over?.removeAttribute('data-drive-over');
      window.clearTimeout(s.linger);
      s.over = over;
      s.target = target;
      const problem = target === null ? '' : latest.current.problem(s.ids, target);
      over?.setAttribute('data-drive-over', problem ? 'no' : 'yes');
      if (target !== null) s.linger = window.setTimeout(() => latest.current.onLinger(target), LINGER);
      setDragging({ ids: s.ids, target, problem });
    };

    const update = () => {
      if (s.kind === 'move') {
        if (ghostRef.current) ghostRef.current.style.translate = `${s.x + 14}px ${s.y + 12}px`;
        const hit = dropAt(s.x, s.y);
        const inside = hit && latest.current.rootRef.current?.contains(hit.element);
        point(inside ? hit.target : null, inside ? hit.element : null);
        return;
      }
      const box = scroller.getBoundingClientRect();
      const rect = rectFromPoints(
        s.contentX,
        s.contentY,
        Math.max(0, Math.min(scroller.scrollWidth, s.x - box.left + scroller.scrollLeft)),
        Math.max(0, Math.min(scroller.scrollHeight, s.y - box.top + scroller.scrollTop)),
      );
      setRange(rect);
      const ids = [...scroller.querySelectorAll<HTMLElement>('[data-drive-id]')].flatMap((element) => {
        const { left, top, width, height } = boxOf(element).getBoundingClientRect();
        const at = { x: left - box.left + scroller.scrollLeft, y: top - box.top + scroller.scrollTop, w: width, h: height };
        return intersects(rect, at) ? [element.dataset.driveId!] : [];
      });
      latest.current.onRange(ids, 'move', s.additive);
    };

    const tick = () => {
      if (edgeScroll(scroller, s.x, s.y, 'y')) update();
      s.frame = requestAnimationFrame(tick);
    };

    const onMove = (move: PointerEvent) => {
      s.x = move.clientX;
      s.y = move.clientY;
      if (!s.active) {
        if (Math.hypot(s.x - s.startX, s.y - s.startY) < THRESHOLD) return;
        if (s.kind === 'move') {
          s.ids = latest.current.idsFor(s.id);
          if (!s.ids.length) return finish(false);
          setDragging({ ids: s.ids, target: null, problem: '' });
        } else latest.current.onRange([], 'start', s.additive);
        s.active = true;
        window.getSelection()?.removeAllRanges();
        s.frame = requestAnimationFrame(tick);
      }
      update();
    };

    const finish = (drop: boolean) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      cancelAnimationFrame(s.frame);
      window.clearTimeout(s.linger);
      s.over?.removeAttribute('data-drive-over');
      session.current = null;
      stop.current = () => undefined;
      setDragging(null);
      setRange(null);
      if (s.active) {
        // 놓은 자리에 이어지는 click은 고르기가 아니다
        suppress.current = true;
        window.setTimeout(() => {
          suppress.current = false;
        }, 0);
        if (s.kind === 'range') latest.current.onRange([], 'end', s.additive);
        else if (drop && s.target !== null && !latest.current.problem(s.ids, s.target)) latest.current.onDrop(s.ids, s.target);
      }
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    const onKey = (key: KeyboardEvent) => {
      if (key.key !== 'Escape' || !s.active) return;
      key.preventDefault();
      key.stopPropagation();
      finish(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey, true);
    stop.current = () => finish(false);
  };

  return {
    onPointerDown,
    dragging,
    /** 범위 상자 — 스크롤하는 내용 안의 자리 */
    range,
    /** 손끝을 따라다니는 안내. `position: fixed; inset: 0 auto auto 0` */
    ghostRef,
    /** 방금 끌기가 끝났으면 true — 이어지는 click을 거른다 */
    consumeClick: () => suppress.current,
  };
}
