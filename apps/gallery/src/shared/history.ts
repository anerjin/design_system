import { useCallback, useMemo, useRef, useState } from 'react';

/*
 * 되돌리기 — 이름표가 붙은 단계 목록과 지금 자리(index).
 * steps[0]은 처음 상태이고, steps[n].label은 "그 단계에서 한 일"이다. 작업 내역 목록이 그대로 이 배열이다.
 */

export interface HistoryStep<T> {
  value: T;
  /** 이 단계에서 한 일 — "색 바꾸기" */
  label: string;
  /** 같은 열쇠로 이어지는 바꾸기는 이 단계에 합친다 */
  merge?: string;
}

export interface HistoryState<T> {
  steps: HistoryStep<T>[];
  index: number;
}

export interface CommitOptions {
  /** 슬라이더 · 타자처럼 이어지는 바꾸기를 한 단계로 묶는 열쇠 — `size:shape-3` */
  merge?: string;
}

export const HISTORY_LIMIT = 100;

export const startHistory = <T>(value: T, label = '처음 상태'): HistoryState<T> => ({ steps: [{ value, label }], index: 0 });

/** 새 단계를 더한다. 되돌린 상태였으면 앞으로의 단계는 버린다. 값이 같으면 아무 일도 없다 */
export function commitStep<T>(
  state: HistoryState<T>,
  value: T,
  label: string,
  { merge, limit = HISTORY_LIMIT }: CommitOptions & { limit?: number } = {},
): HistoryState<T> {
  const current = state.steps[state.index];
  if (Object.is(current.value, value)) return state;
  const isLast = state.index === state.steps.length - 1;
  if (merge && isLast && current.merge === merge) {
    return { ...state, steps: [...state.steps.slice(0, -1), { value, label, merge }] };
  }
  const steps = [...state.steps.slice(0, state.index + 1), { value, label, merge }].slice(-(limit + 1));
  return { steps, index: steps.length - 1 };
}

/** 그 자리로 간다(범위 밖이면 그대로) */
export const moveToStep = <T>(state: HistoryState<T>, index: number): HistoryState<T> =>
  index === state.index || index < 0 || index >= state.steps.length ? state : { ...state, index };

/** 지금 단계에 더 합치지 않게 닫는다 */
export function sealStep<T>(state: HistoryState<T>): HistoryState<T> {
  const current = state.steps[state.index];
  if (!current.merge) return state;
  return { ...state, steps: state.steps.map((step, index) => (index === state.index ? { value: step.value, label: step.label } : step)) };
}

export interface History<T> {
  /** 지금 값 */
  value: T;
  /** 바꾸기. label은 작업 내역 · 되돌리기 안내에 쓰는 짧은 말("글 고치기") */
  commit: (next: T | ((current: T) => T), label: string, options?: CommitOptions) => void;
  /** 이어지던 묶음을 끝낸다 — 손잡이를 놓았을 때 · 칸을 나갔을 때 */
  seal: () => void;
  /** 되돌린 일의 이름. 되돌릴 것이 없으면 null */
  undo: () => string | null;
  redo: () => string | null;
  /** 작업 내역의 한 줄로 바로 간다 */
  jump: (index: number) => void;
  /** 새 문서로 — 기록을 비운다 */
  reset: (value: T, label?: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
  steps: readonly HistoryStep<T>[];
  index: number;
}

/**
 * 되돌리기 · 다시 하기 · 작업 내역을 가진 상태. 함수들은 늘 같은 참조라 effect · 자식 props에 바로 쓴다.
 *
 * @example
 * const history = useHistory(sampleBoard);
 * history.commit((board) => moveItems(board, ids, dx, dy), '옮기기');
 * history.commit((board) => setOpacity(board, id, 40), '불투명도', { merge: `opacity:${id}` });
 */
export function useHistory<T>(initial: T | (() => T), { limit = HISTORY_LIMIT }: { limit?: number } = {}): History<T> {
  const [state, setState] = useState<HistoryState<T>>(() => startHistory(typeof initial === 'function' ? (initial as () => T)() : initial));
  /** 한 이벤트 안에서 여러 번 바꿔도 앞의 바꾸기 위에 쌓이게 */
  const latest = useRef(state);

  const update = useCallback((next: HistoryState<T>) => {
    if (next === latest.current) return;
    latest.current = next;
    setState(next);
  }, []);

  const commit = useCallback<History<T>['commit']>(
    (next, label, options) => {
      const now = latest.current;
      const value = typeof next === 'function' ? (next as (current: T) => T)(now.steps[now.index].value) : next;
      update(commitStep(now, value, label, { ...options, limit }));
    },
    [limit, update],
  );
  const seal = useCallback(() => update(sealStep(latest.current)), [update]);
  const jump = useCallback((index: number) => update(moveToStep(sealStep(latest.current), index)), [update]);
  const undo = useCallback(() => {
    const { steps, index } = latest.current;
    if (index === 0) return null;
    jump(index - 1);
    return steps[index].label;
  }, [jump]);
  const redo = useCallback(() => {
    const { steps, index } = latest.current;
    if (index === steps.length - 1) return null;
    jump(index + 1);
    return steps[index + 1].label;
  }, [jump]);
  const reset = useCallback((value: T, label?: string) => update(startHistory(value, label)), [update]);

  return useMemo(() => {
    const { steps, index } = state;
    const canUndo = index > 0;
    const canRedo = index < steps.length - 1;
    return {
      value: steps[index].value,
      commit,
      seal,
      undo,
      redo,
      jump,
      reset,
      canUndo,
      canRedo,
      undoLabel: canUndo ? steps[index].label : null,
      redoLabel: canRedo ? steps[index + 1].label : null,
      steps,
      index,
    };
  }, [state, commit, seal, undo, redo, jump, reset]);
}
