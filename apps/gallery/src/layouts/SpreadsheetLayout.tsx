/**
 * 스프레드시트 (NW-L-SPREADSHEET) — 셀 격자 · 수식 막대 · 범위 선택 · 끌어 고르기 · 입력 · 간단한 수식(=SUM(A1:A5) …),
 * 열 폭 끌기 · 맞추기, 행/열 넣기 · 지우기, 되돌리기, 복사 · 잘라내기 · 붙여넣기(TSV), 정렬, 첫 행 고정.
 *
 * 키보드는 활성 셀 위에 떠 있는 입력칸 하나가 늘 받는다 — 글자를 치면(한글 조합 포함) 그대로 편집이 시작된다.
 * 계산 · 참조 옮기기는 spreadsheet-model.ts(React 없음, 테스트 있음), 격자 그리기는 spreadsheet-grid.tsx. owner: 54
 */
import './spreadsheet.css';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Dropdown,
  EmptyState,
  Icon,
  Input,
  Modal,
  ShortcutList,
  Tooltip,
  TooltipShortcut,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyText } from '../shared/clipboard';
import { downloadCsv } from '../shared/download';
import { notify } from '../shared/toast';
import { clock } from '../shared/time';
import { HEAD_H, ROW_H, ROWHEAD_W, SpreadsheetGrid, lefts } from './spreadsheet-grid';
import {
  ERROR_TEXT,
  blankSheet,
  clearRange,
  colName as colLetter,
  currentRegion,
  demoSheet,
  display,
  evaluator,
  insert,
  isError,
  key,
  normalize,
  parseRange,
  parseTSV,
  rangeName,
  refName,
  remove,
  setCells,
  shiftFormula,
  sortRange,
  toTSV,
  type Pos,
  type Range,
  type Sheet,
} from './spreadsheet-model';

const MIN_W = 48;
const MAX_W = 480;
const HISTORY = 100;

interface Selection {
  /** 활성 셀(범위의 기준) */
  anchor: Pos;
  /** 범위의 다른 끝 */
  head: Pos;
}
interface Edit {
  draft: string;
  /** enter: 치기 시작한 편집 — 화살표가 확정하고 옮긴다. edit: F2 · Enter · 두 번 누름 — 화살표는 글 안에서 */
  mode: 'enter' | 'edit';
  /** 수식 막대에서 고치는 중 */
  bar: boolean;
}
interface Clip {
  text: string;
  raw: string[][];
  origin: Pos;
}

const rangeOf = (sel: Selection): Range => normalize({ r1: sel.anchor.r, c1: sel.anchor.c, r2: sel.head.r, c2: sel.head.c });
const single = (pos: Pos): Selection => ({ anchor: pos, head: pos });

const SHORTCUTS = [
  {
    title: '이동 · 선택',
    items: [
      { label: '셀 이동', keys: ['↑', '↓', '←', '→'] },
      { label: '범위 넓히기', keys: [['Shift', '화살표']] },
      { label: '데이터 끝으로', keys: [['Ctrl', '화살표']] },
      { label: '오른쪽 · 왼쪽 셀', keys: ['Tab', ['Shift', 'Tab']] },
      { label: '덩어리 · 전체 선택', keys: [['Ctrl', 'A']] },
      { label: '처음 · 끝', keys: [['Ctrl', 'Home'], ['Ctrl', 'End']] },
      { label: '열 폭 줄이기 · 늘리기', keys: [['Alt', '←'], ['Alt', '→']] },
    ],
  },
  {
    title: '편집',
    items: [
      { label: '바로 입력', keys: ['글자 치기'] },
      { label: '셀 고치기', keys: ['Enter', 'F2'] },
      { label: '확정하고 아래 · 오른쪽', keys: ['Enter', 'Tab'] },
      { label: '편집 취소', keys: ['Esc'] },
      { label: '지우기', keys: ['Delete', 'Backspace'] },
      { label: '되돌리기 · 다시', keys: [['Ctrl', 'Z'], ['Ctrl', 'Y']] },
      { label: '복사 · 잘라내기 · 붙여넣기', keys: [['Ctrl', 'C'], ['Ctrl', 'X'], ['Ctrl', 'V']] },
      { label: '이 도움말', keys: [['Ctrl', '/']] },
    ],
  },
];

export function SpreadsheetLayout() {
  const uid = useId().replace(/:/g, '');
  const [doc, setDoc] = useState<{ sheet: Sheet; past: Sheet[]; future: Sheet[] }>(() => ({ sheet: demoSheet(), past: [], future: [] }));
  const [sel, setSel] = useState<Selection>(single({ r: 1, c: 2 }));
  const [edit, setEdit] = useState<Edit | null>(null);
  const [freeze, setFreeze] = useState(true);
  const [title, setTitle] = useState('1분기 매출');
  const [saved, setSaved] = useState<{ state: 'saved' | 'saving'; at: number }>(() => ({ state: 'saved', at: Date.now() }));
  const [flash, setFlash] = useState<Range | null>(null);
  const [pointing, setPointing] = useState<Range | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const scroller = useRef<HTMLDivElement>(null);
  const sink = useRef<HTMLInputElement>(null);
  const clip = useRef<Clip | null>(null);
  const drag = useRef<{ kind: 'select' | 'point'; pointerId: number; start: Pos; insertAt: number } | null>(null);
  const saveTimer = useRef(0);

  const sheet = doc.sheet;
  const calc = useMemo(() => evaluator(sheet), [sheet]);
  const range = rangeOf(sel);
  const active = sel.anchor;
  const raw = sheet.cells[key(active.r, active.c)] ?? '';
  const activeValue = calc.at(active.r, active.c);
  const xs = useMemo(() => lefts(sheet.widths), [sheet.widths]);
  const empty = Object.keys(sheet.cells).length === 0;

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  /* ---- 바꾸기 · 되돌리기 ---- */
  const change = (next: Sheet, message?: string) => {
    if (next === sheet) return;
    setDoc((current) => ({ sheet: next, past: [...current.past.slice(-HISTORY + 1), current.sheet], future: [] }));
    setSaved((current) => ({ ...current, state: 'saving' }));
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSaved({ state: 'saved', at: Date.now() }), 700);
    if (message) announce(message);
  };
  const undo = () => {
    if (!doc.past.length) return;
    setDoc((current) => ({ sheet: current.past[current.past.length - 1], past: current.past.slice(0, -1), future: [current.sheet, ...current.future] }));
    announce('되돌렸어요.');
  };
  const redo = () => {
    if (!doc.future.length) return;
    setDoc((current) => ({ sheet: current.future[0], past: [...current.past, current.sheet], future: current.future.slice(1) }));
    announce('다시 했어요.');
  };
  // 되돌린 뒤 선택이 시트 밖이면 안으로
  useEffect(() => {
    if (sel.anchor.r >= sheet.rows || sel.anchor.c >= sheet.cols || sel.head.r >= sheet.rows || sel.head.c >= sheet.cols) {
      setSel(single({ r: Math.min(sel.anchor.r, sheet.rows - 1), c: Math.min(sel.anchor.c, sheet.cols - 1) }));
    }
  }, [sheet.rows, sheet.cols, sel]);

  const flashRange = (target: Range) => {
    setFlash(target);
    window.setTimeout(() => setFlash((current) => (current === target ? null : current)), 1000);
  };

  /* ---- 보이게 · 포커스 ---- */
  const reveal = (pos: Pos) => {
    const el = scroller.current;
    if (!el) return;
    const frozen = freeze && pos.r > 0 ? ROW_H : 0;
    const top = HEAD_H + pos.r * ROW_H;
    if (top < el.scrollTop + HEAD_H + frozen) el.scrollTop = top - HEAD_H - frozen;
    else if (top + ROW_H > el.scrollTop + el.clientHeight) el.scrollTop = top + ROW_H - el.clientHeight;
    const left = ROWHEAD_W + xs[pos.c];
    const right = left + sheet.widths[pos.c];
    if (left < el.scrollLeft + ROWHEAD_W) el.scrollLeft = left - ROWHEAD_W;
    else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth;
  };
  const focusSink = () => requestAnimationFrame(() => sink.current?.focus({ preventScroll: true }));

  const say = (pos: Pos) => {
    const v = calc.at(pos.r, pos.c);
    const text = display(v);
    announce(`${refName(pos)} ${text || '빈 셀'}${isError(v) ? `, 오류: ${ERROR_TEXT[v.error]}` : ''}`);
  };

  const select = (next: Selection, speak = true) => {
    const clamp = (p: Pos) => ({ r: Math.max(0, Math.min(sheet.rows - 1, p.r)), c: Math.max(0, Math.min(sheet.cols - 1, p.c)) });
    const clamped = { anchor: clamp(next.anchor), head: clamp(next.head) };
    setSel(clamped);
    reveal(clamped.head);
    if (speak) {
      const r = rangeOf(clamped);
      if (r.r1 === r.r2 && r.c1 === r.c2) say(clamped.anchor);
      else announce(`${rangeName(r)} 선택, ${(r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1)}칸`);
    }
  };

  /* ---- 편집 ---- */
  const begin = (draft: string, mode: Edit['mode'], bar = false) => {
    setEdit({ draft, mode, bar });
    setPointing(null);
  };
  const commit = (move?: { dr: number; dc: number }) => {
    if (!edit) return;
    const text = edit.draft;
    setEdit(null);
    setPointing(null);
    if (text !== raw) change(setCells(sheet, { [key(active.r, active.c)]: text.trim() === '' ? '' : text }));
    if (move) select(single({ r: active.r + move.dr, c: active.c + move.dc }), false);
    focusSink();
  };
  const cancel = () => {
    setEdit(null);
    setPointing(null);
    announce('편집을 취소했어요.');
    focusSink();
  };

  /** 수식 편집 중 끝이 참조를 받을 자리인가(= ( , 연산자 뒤) */
  const canPoint = (draft: string) => draft.startsWith('=') && /[=(,+\-*/^&<>:]\s*$/.test(draft);

  /* ---- 이동 ---- */
  const filled = (r: number, c: number) => !!sheet.cells[key(r, c)];
  /** Ctrl+화살표 — 데이터 덩어리의 끝 · 다음 덩어리의 시작 · 시트 끝 */
  const jump = (from: Pos, dr: number, dc: number): Pos => {
    const inside = (p: Pos) => p.r >= 0 && p.c >= 0 && p.r < sheet.rows && p.c < sheet.cols;
    let p = { ...from };
    const next = (q: Pos) => ({ r: q.r + dr, c: q.c + dc });
    if (!inside(next(p))) return p;
    if (filled(p.r, p.c) && filled(next(p).r, next(p).c)) {
      while (inside(next(p)) && filled(next(p).r, next(p).c)) p = next(p);
      return p;
    }
    p = next(p);
    while (inside(next(p)) && !filled(p.r, p.c)) p = next(p);
    return p;
  };
  const lastUsed = (): Pos => {
    let r = 0;
    let c = 0;
    for (const k of Object.keys(sheet.cells)) {
      const [rr, cc] = k.split(',').map(Number);
      r = Math.max(r, rr);
      c = Math.max(c, cc);
    }
    return { r, c };
  };

  /* ---- 행 · 열 ---- */
  const insertAt = (axis: 'row' | 'col', where: 'before' | 'after') => {
    const count = axis === 'row' ? range.r2 - range.r1 + 1 : range.c2 - range.c1 + 1;
    const at = axis === 'row' ? (where === 'before' ? range.r1 : range.r2 + 1) : where === 'before' ? range.c1 : range.c2 + 1;
    let next = sheet;
    for (let i = 0; i < count; i++) next = insert(next, axis, at);
    const name = axis === 'row' ? `${at + 1}행` : `${colLetter(at)}열`;
    change(next, `${name}${count > 1 ? `부터 ${count}개` : ''}를 넣었어요.`);
    if (where === 'before') {
      const shift = (p: Pos) => (axis === 'row' ? { ...p, r: p.r + count } : { ...p, c: p.c + count });
      setSel({ anchor: shift(sel.anchor), head: shift(sel.head) });
    }
    focusSink();
  };
  const removeSelected = (axis: 'row' | 'col') => {
    const from = axis === 'row' ? range.r1 : range.c1;
    const to = axis === 'row' ? range.r2 : range.c2;
    const total = axis === 'row' ? sheet.rows : sheet.cols;
    if (to - from + 1 >= total) {
      notify.warning(axis === 'row' ? '행을 모두 지울 수는 없어요.' : '열을 모두 지울 수는 없어요.');
      return;
    }
    let next = sheet;
    for (let i = to; i >= from; i--) next = remove(next, axis, i);
    change(next, `${axis === 'row' ? `${from + 1}–${to + 1}행` : `${colLetter(from)}–${colLetter(to)}열`}을 지웠어요.`);
    select(single(axis === 'row' ? { r: Math.min(from, next.rows - 1), c: active.c } : { r: active.r, c: Math.min(from, next.cols - 1) }), false);
    focusSink();
  };

  /* ---- 정렬 ---- */
  const sort = (dir: 'asc' | 'desc') => {
    const multi = range.r2 > range.r1;
    const target = multi ? range : currentRegion(sheet, active.r, active.c);
    if (target.r2 - target.r1 < (freeze ? 2 : 1)) {
      notify.info('정렬할 행이 두 줄 이상이어야 해요.');
      return;
    }
    const next = sortRange(sheet, target, active.c, dir, freeze && target.r1 === 0);
    const body = { ...target, r1: target.r1 + (freeze && target.r1 === 0 ? 1 : 0) };
    change(next, `${rangeName(body)}을(를) ${colLetter(active.c)}열 ${dir === 'asc' ? '오름차순' : '내림차순'}으로 정렬했어요.`);
    flashRange(body);
    focusSink();
  };

  /* ---- 복사 · 붙여넣기 ---- */
  const copyRange = (cut: boolean) => {
    const grid: string[][] = [];
    const rawGrid: string[][] = [];
    for (let r = range.r1; r <= range.r2; r++) {
      grid.push([]);
      rawGrid.push([]);
      for (let c = range.c1; c <= range.c2; c++) {
        grid[grid.length - 1].push(display(calc.at(r, c)));
        rawGrid[rawGrid.length - 1].push(sheet.cells[key(r, c)] ?? '');
      }
    }
    const text = toTSV(grid);
    clip.current = { text, raw: rawGrid, origin: { r: range.r1, c: range.c1 } };
    if (cut) change(clearRange(sheet, range), `${rangeName(range)}을(를) 잘라냈어요.`);
    else announce(`${rangeName(range)}을(를) 복사했어요.`);
    return text;
  };
  const onCopy = (event: ClipboardEvent<HTMLInputElement>, cut = false) => {
    if (edit) return; // 편집 중에는 글자 복사
    event.preventDefault();
    event.clipboardData.setData('text/plain', copyRange(cut));
  };
  const pasteText = (text: string) => {
    const internal = clip.current && clip.current.text === text.replace(/\r\n/g, '\n').replace(/\n$/, '') ? clip.current : null;
    const grid = internal ? internal.raw : parseTSV(text);
    if (!grid.length) return;
    const h = grid.length;
    const w = Math.max(...grid.map((row) => row.length));
    // 값 하나를 범위에 붙이면 범위 전체를 채운다
    const fill = h === 1 && w === 1 && (range.r2 > range.r1 || range.c2 > range.c1);
    const target: Range = fill ? range : { r1: active.r, c1: active.c, r2: active.r + h - 1, c2: active.c + w - 1 };
    let next = sheet;
    let grew = '';
    while (next.rows <= target.r2) next = insert(next, 'row', next.rows);
    while (next.cols <= target.c2) next = insert(next, 'col', next.cols);
    if (next.rows > sheet.rows || next.cols > sheet.cols) grew = ` 시트를 ${next.rows}행 × ${next.cols}열로 넓혔어요.`;
    const changes: Record<string, string> = {};
    for (let r = target.r1; r <= target.r2; r++) {
      for (let c = target.c1; c <= target.c2; c++) {
        const cell = fill ? grid[0][0] : grid[r - target.r1]?.[c - target.c1] ?? '';
        const from = internal ? { r: internal.origin.r + (fill ? 0 : r - target.r1), c: internal.origin.c + (fill ? 0 : c - target.c1) } : null;
        changes[key(r, c)] = from && cell.startsWith('=') ? shiftFormula(cell, r - from.r, c - from.c) : cell;
      }
    }
    change(setCells(next, changes), `${rangeName(target)}에 붙여넣었어요.${grew}`);
    setSel({ anchor: { r: target.r1, c: target.c1 }, head: { r: target.r2, c: target.c2 } });
    flashRange(target);
  };
  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (edit) return;
    event.preventDefault();
    pasteText(event.clipboardData.getData('text/plain'));
  };
  /** 메뉴의 붙여넣기 — 시스템 클립보드를 읽을 수 없으면 안에서 복사한 것 */
  const pasteFromMenu = async () => {
    let text = clip.current?.text ?? '';
    try {
      text = (await navigator.clipboard.readText()) || text;
    } catch {
      /* 권한이 없으면 안쪽 클립보드 */
    }
    if (text) pasteText(text);
    else notify.info('붙여넣을 내용이 없어요. Ctrl+V로 붙여넣어 보세요.');
    focusSink();
  };

  /* ---- 키 ---- */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const composing = event.nativeEvent.isComposing || event.keyCode === 229;
    const mod = event.ctrlKey || event.metaKey;
    if (composing) return;

    if (edit) {
      if (event.key === 'Enter') {
        event.preventDefault();
        commit({ dr: event.shiftKey ? -1 : 1, dc: 0 });
      } else if (event.key === 'Tab') {
        event.preventDefault();
        commit({ dr: 0, dc: event.shiftKey ? -1 : 1 });
      } else if (event.key === 'Escape') {
        event.preventDefault();
        cancel();
      } else if (event.key === 'F2') {
        event.preventDefault();
        setEdit({ ...edit, mode: edit.mode === 'enter' ? 'edit' : 'enter' });
      } else if (edit.mode === 'enter' && event.key.startsWith('Arrow') && !canPoint(edit.draft)) {
        event.preventDefault();
        const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key] as [number, number];
        commit({ dr: d[0], dc: d[1] });
      }
      return;
    }

    const go = (next: Pos, extend = event.shiftKey) => {
      event.preventDefault();
      select(extend ? { anchor: sel.anchor, head: next } : single(next));
    };
    const from = event.shiftKey ? sel.head : sel.anchor;
    const arrows: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      // Alt+←/→ — 열 폭 8px씩(Shift 32px)
      event.preventDefault();
      const step = (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 32 : 8);
      const w = Math.max(MIN_W, Math.min(MAX_W, sheet.widths[active.c] + step));
      if (w !== sheet.widths[active.c]) {
        setWidth(active.c, w, true);
        announce(`${colLetter(active.c)}열 폭 ${w}px`);
      }
      return;
    }
    if (arrows[event.key]) {
      const [dr, dc] = arrows[event.key];
      go(mod ? jump(from, dr, dc) : { r: from.r + dr, c: from.c + dc });
      return;
    }
    if (mod) {
      const k = event.key.toLowerCase();
      if (k === 'z' && !event.shiftKey) return (event.preventDefault(), undo());
      if (k === 'y' || (k === 'z' && event.shiftKey)) return (event.preventDefault(), redo());
      if (k === '/') return (event.preventDefault(), setHelpOpen(true));
      if (k === 'a') {
        event.preventDefault();
        const region = currentRegion(sheet, active.r, active.c);
        const same = region.r1 === range.r1 && region.r2 === range.r2 && region.c1 === range.c1 && region.c2 === range.c2;
        const all = same ? { r1: 0, c1: 0, r2: sheet.rows - 1, c2: sheet.cols - 1 } : region;
        setSel({ anchor: { r: all.r1, c: all.c1 }, head: { r: all.r2, c: all.c2 } });
        announce(`${rangeName(all)} 선택`);
        return;
      }
      if (event.key === 'Home') return go({ r: 0, c: 0 });
      if (event.key === 'End') return go(lastUsed());
      return;
    }
    switch (event.key) {
      case 'Tab': {
        const c = active.c + (event.shiftKey ? -1 : 1);
        if (c < 0 || c >= sheet.cols) return; // 끝에서는 시트 밖으로
        return go({ r: active.r, c }, false);
      }
      case 'Home':
        return go({ r: from.r, c: 0 });
      case 'End':
        return go({ r: from.r, c: sheet.cols - 1 });
      case 'PageUp':
        return go({ r: from.r - 10, c: from.c });
      case 'PageDown':
        return go({ r: from.r + 10, c: from.c });
      case 'Enter':
      case 'F2':
        event.preventDefault();
        begin(raw, 'edit');
        return;
      case 'Escape':
        if (range.r1 !== range.r2 || range.c1 !== range.c2) go(sel.anchor, false);
        return;
      case 'Delete':
      case 'Backspace': {
        event.preventDefault();
        const next = clearRange(sheet, range);
        if (Object.keys(next.cells).length !== Object.keys(sheet.cells).length) change(next, `${rangeName(range)}을(를) 지웠어요.`);
        return;
      }
      default:
    }
  };

  /** 편집이 아닐 때 친 글자 → 그 글자로 편집 시작(덮어쓰기) */
  const onSinkChange = (text: string) => {
    if (edit) setEdit({ ...edit, draft: text });
    else begin(text, 'enter');
  };

  /* ---- 포인터 ---- */
  const cellFromPoint = (x: number, y: number): Pos | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell]');
    if (!el) return null;
    const [r, c] = el.dataset.cell!.split(',').map(Number);
    return { r, c };
  };
  const onCellPointerDown = (event: ReactPointerEvent<HTMLElement>, r: number, c: number) => {
    if (event.button !== 0) {
      // 오른쪽 버튼: 범위 밖이면 그 셀로
      if (!(range.r1 <= r && r <= range.r2 && range.c1 <= c && c <= range.c2)) select(single({ r, c }), false);
      return;
    }
    event.preventDefault();
    // 수식을 고치는 중이면 누른 셀을 참조로 넣는다
    if (edit && canPoint(edit.draft)) {
      const ref = refName({ r, c });
      setEdit({ ...edit, draft: edit.draft + ref, mode: 'enter' });
      setPointing({ r1: r, c1: c, r2: r, c2: c });
      drag.current = { kind: 'point', pointerId: event.pointerId, start: { r, c }, insertAt: edit.draft.length };
      if (!edit.bar) sink.current?.focus({ preventScroll: true });
      return;
    }
    if (edit) commit();
    drag.current = { kind: 'select', pointerId: event.pointerId, start: { r, c }, insertAt: 0 };
    select(event.shiftKey ? { anchor: sel.anchor, head: { r, c } } : single({ r, c }), !event.shiftKey);
    sink.current?.focus({ preventScroll: true });
  };
  const onCellDoubleClick = (r: number, c: number) => {
    select(single({ r, c }), false);
    begin(sheet.cells[key(r, c)] ?? '', 'edit');
    focusSink();
  };
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const d = drag.current;
      if (!d || event.pointerId !== d.pointerId) return;
      const pos = cellFromPoint(event.clientX, event.clientY);
      if (!pos) return;
      if (d.kind === 'select') {
        setSel((current) => (current.head.r === pos.r && current.head.c === pos.c ? current : { anchor: current.anchor, head: pos }));
      } else {
        const span = normalize({ r1: d.start.r, c1: d.start.c, r2: pos.r, c2: pos.c });
        setPointing(span);
        setEdit((current) => (current ? { ...current, draft: current.draft.slice(0, d.insertAt) + rangeName(span) } : current));
      }
    };
    const up = (event: PointerEvent) => {
      const d = drag.current;
      if (!d || event.pointerId !== d.pointerId) return;
      drag.current = null;
      if (d.kind === 'select') setSel((current) => {
        const r = rangeOf(current);
        if (r.r1 !== r.r2 || r.c1 !== r.c2) announce(`${rangeName(r)} 선택, ${(r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1)}칸`);
        return current;
      });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [announce]);

  const onHeaderPointerDown = (event: ReactPointerEvent<HTMLElement>, axis: 'row' | 'col', index: number) => {
    if (event.button !== 0) return;
    event.preventDefault();
    if (edit) commit();
    if (index < 0) {
      setSel({ anchor: { r: 0, c: 0 }, head: { r: sheet.rows - 1, c: sheet.cols - 1 } });
      announce('시트 전체 선택');
    } else if (axis === 'col') {
      const anchor = event.shiftKey ? sel.anchor : { r: 0, c: index };
      setSel({ anchor: { r: 0, c: anchor.c }, head: { r: sheet.rows - 1, c: index } });
      announce(`${colLetter(index)}열 선택`);
    } else {
      const anchor = event.shiftKey ? sel.anchor : { r: index, c: 0 };
      setSel({ anchor: { r: anchor.r, c: 0 }, head: { r: index, c: sheet.cols - 1 } });
      announce(`${index + 1}행 선택`);
    }
    sink.current?.focus({ preventScroll: true });
  };

  /* ---- 열 폭 ---- */
  const setWidth = (c: number, w: number, record: boolean) => {
    const widths = sheet.widths.map((value, i) => (i === c ? Math.round(Math.max(MIN_W, Math.min(MAX_W, w))) : value));
    if (record) change({ ...sheet, widths });
    else setDoc((current) => ({ ...current, sheet: { ...current.sheet, widths } }));
  };
  const onResizeStart = (event: ReactPointerEvent<HTMLElement>, c: number) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const startX = event.clientX;
    const startW = sheet.widths[c];
    const before = sheet;
    const target = event.currentTarget;
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      /* 합성 이벤트 */
    }
    const move = (e: PointerEvent) => {
      const w = Math.round(Math.max(MIN_W, Math.min(MAX_W, startW + e.clientX - startX)));
      setDoc((current) => ({ ...current, sheet: { ...current.sheet, widths: current.sheet.widths.map((value, i) => (i === c ? w : value)) } }));
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      // 한 번의 끌기 = 되돌리기 한 번
      setDoc((current) =>
        current.sheet.widths[c] === startW ? current : { sheet: current.sheet, past: [...current.past.slice(-HISTORY + 1), before], future: [] },
      );
      announce(`${colLetter(c)}열 폭을 바꿨어요.`);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };
  const autofit = (c: number) => {
    const ctx = document.createElement('canvas').getContext('2d');
    const font = scroller.current ? getComputedStyle(scroller.current).font : '14px sans-serif';
    if (!ctx) return;
    ctx.font = font;
    let w = ctx.measureText(refName({ r: 0, c })).width;
    for (let r = 0; r < sheet.rows; r++) w = Math.max(w, ctx.measureText(display(calc.at(r, c))).width);
    setWidth(c, w + 24, true);
    announce(`${colLetter(c)}열 폭을 내용에 맞췄어요.`);
  };

  /* ---- 이름 상자 ---- */
  const goToName = () => {
    const text = (nameDraft ?? '').trim();
    setNameDraft(null);
    if (!text) {
      focusSink();
      return;
    }
    const target = parseRange(text);
    if (!target || target.r2 >= sheet.rows || target.c2 >= sheet.cols) {
      notify.error(`‘${text}’은(는) 이 시트에 없는 셀이에요. 예: B3, A1:C5`);
      return;
    }
    select({ anchor: { r: target.r1, c: target.c1 }, head: { r: target.r2, c: target.c2 } });
    focusSink();
  };

  /* ---- 시트 ---- */
  const newSheet = () => {
    change(blankSheet(), '새 빈 시트를 열었어요. 되돌리기로 돌아갈 수 있어요.');
    setTitle('제목 없는 시트');
    setSel(single({ r: 0, c: 0 }));
    focusSink();
  };
  const reloadDemo = () => {
    change(demoSheet(), '예시 데이터를 다시 불러왔어요.');
    setTitle('1분기 매출');
    focusSink();
  };
  const exportCsv = () => {
    const last = Object.keys(sheet.cells).reduce(
      (acc, k) => {
        const [r, c] = k.split(',').map(Number);
        return { r: Math.max(acc.r, r), c: Math.max(acc.c, c) };
      },
      { r: 0, c: 0 },
    );
    const rows = Array.from({ length: last.r + 1 }, (_, r) => Array.from({ length: last.c + 1 }, (_, c) => display(calc.at(r, c))));
    downloadCsv(`${title || '시트'}.csv`, rows);
    notify.success('CSV로 내려받았어요.');
  };

  /* ---- 상태 줄 ---- */
  const stats = useMemo(() => {
    if (range.r1 === range.r2 && range.c1 === range.c2) return null;
    const nums: number[] = [];
    let count = 0;
    for (let r = range.r1; r <= range.r2; r++)
      for (let c = range.c1; c <= range.c2; c++) {
        const v = calc.at(r, c);
        if (v !== null && v !== '') count++;
        if (typeof v === 'number') nums.push(v);
      }
    const sum = nums.reduce((a, b) => a + b, 0);
    return { count, sum, avg: nums.length ? sum / nums.length : null, nums: nums.length };
  }, [calc, range.r1, range.r2, range.c1, range.c2]);

  // 처음 열면 활성 셀로 포커스(페이지가 스크롤되지 않게)
  useLayoutEffect(() => {
    sink.current?.focus({ preventScroll: true });
  }, []);

  const editorLeft = ROWHEAD_W + xs[active.c];
  const editorTop = HEAD_H + active.r * ROW_H;
  const editorWidth = edit ? Math.max(sheet.widths[active.c], Math.min(420, edit.draft.length * 8 + 24)) : sheet.widths[active.c];
  const barValue = edit ? edit.draft : raw;

  const moreItems = [
    { key: 'csv', label: 'CSV로 내려받기', icon: <Icon name="download" size={14} />, onClick: exportCsv },
    { key: 'new', label: '새 빈 시트', icon: <Icon name="plus" size={14} />, onClick: newSheet },
    { key: 'demo', label: '예시 다시 불러오기', icon: <Icon name="rotate-ccw" size={14} />, onClick: reloadDemo },
  ];
  const rowColItems = [
    { key: 'row-above', label: '위에 행 넣기', onClick: () => insertAt('row', 'before') },
    { key: 'row-below', label: '아래에 행 넣기', onClick: () => insertAt('row', 'after') },
    { key: 'col-left', label: '왼쪽에 열 넣기', onClick: () => insertAt('col', 'before') },
    { key: 'col-right', label: '오른쪽에 열 넣기', onClick: () => insertAt('col', 'after') },
    { key: 'fit', label: '열 폭 내용에 맞추기', onClick: () => (autofit(active.c), focusSink()) },
    { key: 'd1', type: 'divider' as const },
    { key: 'row-del', label: '행 지우기', icon: <Icon name="trash-2" size={14} />, onClick: () => removeSelected('row') },
    { key: 'col-del', label: '열 지우기', icon: <Icon name="trash-2" size={14} />, onClick: () => removeSelected('col') },
  ];

  return (
    <div className="spreadsheet">
      <header className="spreadsheet-top">
        <div className="spreadsheet-title">
          <Icon name="table" size={18} className="spreadsheet-title-icon" />
          <Input
            id={`${uid}-title`}
            size="sm"
            className="spreadsheet-name"
            aria-label="시트 이름"
            value={title}
            maxLength={40}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && focusSink()}
          />
          <span className="spreadsheet-saved" data-state={saved.state} aria-live="polite">
            {saved.state === 'saving' ? (
              '저장 중…'
            ) : (
              <>
                <Icon name="check" size={12} />
                {clock(saved.at)} 저장됨
              </>
            )}
          </span>
        </div>
        <div className="spreadsheet-tools" role="toolbar" aria-label="시트 도구">
          <Tooltip content={<TooltipShortcut label="되돌리기" keys={['Ctrl', 'Z']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="되돌리기" disabled={!doc.past.length} onClick={() => (undo(), focusSink())}>
              <Icon name="undo-2" size={16} />
            </Button>
          </Tooltip>
          <Tooltip content={<TooltipShortcut label="다시 하기" keys={['Ctrl', 'Y']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="다시 하기" disabled={!doc.future.length} onClick={() => (redo(), focusSink())}>
              <Icon name="redo-2" size={16} />
            </Button>
          </Tooltip>
          <span className="spreadsheet-sep" aria-hidden="true" />
          <Dropdown
            size="sm"
            items={rowColItems}
            trigger={
              <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" leftIcon={<Icon name="columns-3" size={16} />}>
                <span className="spreadsheet-tool-label">행 · 열</span>
              </Button>
            }
          />
          <Tooltip content="이 열 기준 오름차순">
            <Button size="sm" variant="ghost" shape="square" aria-label="오름차순 정렬" onClick={() => sort('asc')}>
              <Icon name="arrow-down-a-z" size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="이 열 기준 내림차순">
            <Button size="sm" variant="ghost" shape="square" aria-label="내림차순 정렬" onClick={() => sort('desc')}>
              <Icon name="arrow-down-z-a" size={16} />
            </Button>
          </Tooltip>
          <Button
            size="sm"
            variant="ghost"
            pressed={freeze}
            leftIcon={<Icon name="pin" size={16} />}
            onClick={() => {
              setFreeze(!freeze);
              announce(freeze ? '첫 행 고정을 풀었어요.' : '첫 행을 고정했어요. 정렬할 때 머리 행으로 남아요.');
            }}
          >
            <span className="spreadsheet-tool-label">첫 행 고정</span>
          </Button>
          <span className="spreadsheet-sep" aria-hidden="true" />
          <Tooltip content={<TooltipShortcut label="단축키" keys={['Ctrl', '/']} />}>
            <Button size="sm" variant="ghost" shape="square" aria-label="단축키" onClick={() => setHelpOpen(true)}>
              <Icon name="command" size={16} />
            </Button>
          </Tooltip>
          <Dropdown
            size="sm"
            align="end"
            items={moreItems}
            trigger={
              <Button as="div" role="button" tabIndex={0} size="sm" variant="ghost" shape="square" aria-label="시트 메뉴">
                <Icon name="ellipsis" size={16} />
              </Button>
            }
          />
        </div>
      </header>

      <div className="spreadsheet-bar">
        <input
          className="spreadsheet-namebox"
          aria-label="셀 이동 (예: B3, A1:C5)"
          value={nameDraft ?? rangeName(range)}
          onFocus={(event) => {
            setNameDraft(rangeName(range));
            requestAnimationFrame(() => event.target.select());
          }}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={() => setNameDraft(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') goToName();
            if (event.key === 'Escape') {
              setNameDraft(null);
              focusSink();
            }
          }}
        />
        <span className="spreadsheet-fx" aria-hidden="true">
          fx
        </span>
        <input
          className="spreadsheet-formula"
          aria-label={`${refName(active)} 내용 (수식은 =로 시작)`}
          value={barValue}
          placeholder={edit ? '' : '값이나 =SUM(A1:A5) 같은 수식'}
          spellCheck={false}
          onFocus={() => !edit && begin(raw, 'edit', true)}
          onChange={(event) => setEdit((current) => ({ draft: event.target.value, mode: current?.mode ?? 'edit', bar: true }))}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              commit({ dr: event.shiftKey ? -1 : 1, dc: 0 });
            } else if (event.key === 'Escape') {
              event.preventDefault();
              cancel();
            } else if (event.key === 'Tab') {
              event.preventDefault();
              commit({ dr: 0, dc: event.shiftKey ? -1 : 1 });
            }
          }}
          onBlur={(event) => {
            // 셀을 눌러 참조를 넣는 중이면 편집을 이어 간다
            if (edit?.bar && !scroller.current?.contains(event.relatedTarget as Node) && !drag.current) commit();
          }}
        />
      </div>

      <ContextMenu>
        <ContextMenuTrigger className="spreadsheet-scroller" ref={scroller} tabIndex={-1}>
          <SpreadsheetGrid
            uid={uid}
            sheet={sheet}
            value={calc.at}
            active={active}
            range={range}
            freeze={freeze}
            flash={flash}
            pointing={pointing}
            onCellPointerDown={onCellPointerDown}
            onCellDoubleClick={onCellDoubleClick}
            onHeaderPointerDown={onHeaderPointerDown}
            onResizeStart={onResizeStart}
            onAutofit={autofit}
          >
            <input
              ref={sink}
              className="spreadsheet-editor"
              data-editing={edit ? '' : undefined}
              aria-label={edit ? `${refName(active)} 편집 — Enter 확정, Esc 취소` : `${refName(active)} ${display(activeValue) || '빈 셀'}`}
              aria-describedby={`${uid}-status`}
              aria-keyshortcuts="Enter F2 Delete Control+Z Control+C Control+V"
              autoComplete="off"
              spellCheck={false}
              value={edit ? edit.draft : ''}
              readOnly={!!edit?.bar}
              style={{ left: editorLeft, top: editorTop, width: editorWidth, height: ROW_H }}
              onChange={(event) => onSinkChange(event.target.value)}
              onCompositionStart={() => !edit && begin('', 'enter')}
              onKeyDown={onKeyDown}
              onCopy={(event) => onCopy(event)}
              onCut={(event) => onCopy(event, true)}
              onPaste={onPaste}
            />
          </SpreadsheetGrid>
          {empty && (
            <div className="spreadsheet-overlay">
              <EmptyState
                size="sm"
                variant="soft"
                icon={<Icon name="table" />}
                title="빈 시트예요"
                description="셀을 골라 입력하거나, 다른 표를 복사해 Ctrl+V로 붙여넣어 보세요."
              />
            </div>
          )}
        </ContextMenuTrigger>
        <ContextMenuContent className="spreadsheet-menu">
          <ContextMenuItem onClick={() => (void copyText(copyRange(false)), focusSink())}>복사</ContextMenuItem>
          <ContextMenuItem onClick={() => (void copyText(copyRange(true)), focusSink())}>잘라내기</ContextMenuItem>
          <ContextMenuItem onClick={() => void pasteFromMenu()}>붙여넣기</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => insertAt('row', 'before')}>위에 행 넣기</ContextMenuItem>
          <ContextMenuItem onClick={() => insertAt('row', 'after')}>아래에 행 넣기</ContextMenuItem>
          <ContextMenuItem onClick={() => insertAt('col', 'before')}>왼쪽에 열 넣기</ContextMenuItem>
          <ContextMenuItem onClick={() => insertAt('col', 'after')}>오른쪽에 열 넣기</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => autofit(active.c)}>열 폭 내용에 맞추기</ContextMenuItem>
          <ContextMenuItem onClick={() => (sort('asc'), focusSink())}>오름차순 정렬</ContextMenuItem>
          <ContextMenuItem onClick={() => (sort('desc'), focusSink())}>내림차순 정렬</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => (change(clearRange(sheet, range), `${rangeName(range)}을(를) 지웠어요.`), focusSink())}>내용 지우기</ContextMenuItem>
          <ContextMenuItem onClick={() => removeSelected('row')}>행 지우기</ContextMenuItem>
          <ContextMenuItem onClick={() => removeSelected('col')}>열 지우기</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <footer className="spreadsheet-status" id={`${uid}-status`}>
        <span className="spreadsheet-status-ref">
          {rangeName(range)}
          {isError(activeValue) && (
            <span className="spreadsheet-status-error">
              <Icon name="triangle-alert" size={12} />
              {activeValue.error} · {ERROR_TEXT[activeValue.error]}
            </span>
          )}
        </span>
        {stats && (
          <span className="spreadsheet-status-stats">
            {stats.nums > 0 && (
              <>
                <span>합계 {display(stats.sum)}</span>
                {stats.avg !== null && <span>평균 {display(Math.round(stats.avg * 100) / 100)}</span>}
              </>
            )}
            <span>개수 {stats.count}</span>
          </span>
        )}
        <span className="spreadsheet-status-size">
          {sheet.rows}행 × {sheet.cols}열
        </span>
      </footer>

      <Modal open={helpOpen} onClose={() => (setHelpOpen(false), focusSink())} title="스프레드시트 단축키" size="md">
        <ShortcutList size="sm" groups={SHORTCUTS} />
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
