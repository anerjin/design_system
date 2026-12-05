/**
 * 캘린더(NW-L-CALENDAR) — owner: 54
 *
 * 왼쪽: 새 일정 · 작은 달력(core Calendar — 고른 날로 이동, 주 보기면 그 주를 칠한다, 일정 있는 날 점) · 캘린더 켜고 끄기.
 * 오른쪽: 머리(오늘 · 이전/다음 · 기간 제목 · 월/주/일) → 달 보기 또는 시간 격자(calendar-app-views).
 * 빈 곳을 누르거나 끌면 빠른 만들기 팝오버 → 자세히(Modal). 일정을 끌어 옮기고 늘린다. 반복 일정을 바꾸면
 * "이 일정만 / 모든 반복 일정"을 묻는다. 첫 로딩은 잠깐 기다리고, 공휴일 캘린더는 처음에 못 불러와 다시 시도할 수 있다.
 * 단축키: T 오늘 · M/W/D 보기 · PageUp/PageDown 이전/다음 · N 새 일정 · ? 목록.
 * 900px 아래에서는 왼쪽이 Drawer로.
 */
import './calendar-app.css';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  Button,
  Calendar,
  Checkbox,
  Drawer,
  EmptyState,
  Icon,
  Join,
  Loading,
  Modal,
  ShortcutList,
  Status,
  type CheckboxProps,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { useNow } from '../shared/time';
import {
  SOURCES,
  addDays,
  applyPlacement,
  dateKey,
  dayDiff,
  dayLabel,
  fromTimeValue,
  monthGrid,
  occurrencesIn,
  parseKey,
  periodTitle,
  rangeOf,
  seedEvents,
  shiftAnchor,
  skipOne,
  spanLabel,
  toTimeValue,
  weekday,
  type CalEvent,
  type CalendarSourceId,
  type CalendarTone,
  type CalendarView,
  type Occurrence,
  type Placement,
} from './calendar-app-model';
import { MonthView, TimeGridView, type CalendarViewProps, type Draft } from './calendar-app-views';
import {
  EventEditor,
  EventPeek,
  QuickCreate,
  RepeatChoice,
  type EditorState,
  type EditorValues,
  type RepeatChoiceState,
} from './calendar-app-dialogs';

const VIEWS: { id: CalendarView; label: string; key: string }[] = [
  { id: 'month', label: '월', key: 'M' },
  { id: 'week', label: '주', key: 'W' },
  { id: 'day', label: '일', key: 'D' },
];

const CHECK_COLOR: Record<CalendarTone, CheckboxProps['color']> = {
  neutral: 'neutral',
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

const PERIOD_WORD: Record<CalendarView, string> = { month: '달', week: '주', day: '날' };

type HolidayState = 'loading' | 'error' | 'ready';

const firstOfMonth = (key: string) => parseKey(`${key.slice(0, 8)}01`);

export function CalendarLayout() {
  const titleId = useId();
  const root = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root);
  const compact = width < 900;
  const now = useNow(60_000);
  const nowDate = new Date(now);
  const today = dateKey(nowDate);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const [events, setEvents] = useState<CalEvent[]>(() => seedEvents(dateKey(new Date())));
  const [view, setView] = useState<CalendarView>('week');
  const [anchor, setAnchor] = useState(() => dateKey(new Date()));
  const [dir, setDir] = useState(0);
  const [hidden, setHidden] = useState<Set<CalendarSourceId>>(() => new Set());
  const [holiday, setHoliday] = useState<HolidayState>('loading');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [peek, setPeek] = useState<{ occ: Occurrence; element: HTMLElement } | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [choice, setChoice] = useState<RepeatChoiceState | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  const [miniMonth, setMiniMonth] = useState(() => firstOfMonth(dateKey(new Date())));
  const [drawer, setDrawer] = useState(false);
  const [help, setHelp] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const timers = useRef<number[]>([]);
  const returnFocus = useRef<HTMLElement | null>(null);
  const savedDraft = useRef(false);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // 첫 로딩 — 일정은 잠깐 뒤에, 공휴일은 처음에 실패한다(다시 시도로 불러옴)
  useEffect(() => {
    const list = timers.current;
    later(() => setLoading(false), 450);
    later(() => setHoliday('error'), 900);
    return () => list.forEach((timer) => window.clearTimeout(timer));
  }, []);

  // 작은 달력은 고른 날의 달을 따라간다
  const anchorMonth = anchor.slice(0, 7);
  useEffect(() => {
    setMiniMonth(firstOfMonth(`${anchorMonth}-01`));
  }, [anchorMonth]);

  // 방금 만든 · 옮긴 일정은 잠깐 튄다
  useEffect(() => {
    if (!fresh) return undefined;
    const timer = window.setTimeout(() => setFresh(null), 900);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  // 바꾼 뒤 포커스 — Modal이 포커스를 돌려준 다음에
  useEffect(() => {
    if (!focusTarget) return undefined;
    const frame = requestAnimationFrame(() => {
      root.current?.querySelector<HTMLElement>(focusTarget)?.focus();
      setFocusTarget(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [focusTarget, events, anchor, view]);

  const visible = useMemo(
    () => new Set(SOURCES.map((source) => source.id).filter((id) => !hidden.has(id) && (id !== 'holiday' || holiday === 'ready'))),
    [hidden, holiday],
  );
  const days = useMemo(() => rangeOf(view, anchor), [view, anchor]);
  const byDay = useMemo(() => occurrencesIn(events, days, visible), [events, days, visible]);
  const busyDays = useMemo(() => {
    const map = occurrencesIn(events, monthGrid(dateKey(miniMonth)), visible);
    return new Set([...map].filter(([, list]) => list.length).map(([day]) => day));
  }, [events, miniMonth, visible]);
  const count = days.reduce((sum, day) => sum + (byDay.get(day)?.length ?? 0), 0);

  /* ---- 이동 ----------------------------------------------------------------------- */

  const go = (next: string, nextView: CalendarView = view) => {
    setDir(nextView !== view ? 0 : next > anchor ? 1 : next < anchor ? -1 : 0);
    setAnchor(next);
    setView(nextView);
    setDraft(null);
    setPeek(null);
  };
  const step = (by: -1 | 1) => {
    const next = shiftAnchor(view, anchor, by);
    go(next);
    announce(periodTitle(view, next));
  };
  const switchView = (next: CalendarView) => {
    if (next === view) return;
    go(anchor, next);
    announce(`${VIEWS.find((v) => v.id === next)!.label} 보기, ${periodTitle(next, anchor)}`);
  };
  /** 바뀐 일정이 지금 기간 밖이면 따라간다 */
  const follow = (day: string) => {
    if (!days.includes(day) || (view === 'month' && day.slice(0, 7) !== anchor.slice(0, 7))) go(day);
    else if (view === 'month') setAnchor(day);
  };

  /* ---- 만들기 ---------------------------------------------------------------------- */

  const onDraft = (next: Draft) => {
    setPeek(null);
    if (next.phase === 'edit') {
      returnFocus.current = document.activeElement as HTMLElement | null;
      savedDraft.current = false;
    }
    setDraft(next);
  };

  const add = (event: CalEvent) => {
    setEvents((list) => [...list, event]);
    setHidden((current) => {
      if (!current.has(event.source)) return current;
      const next = new Set(current);
      next.delete(event.source);
      return next;
    });
    setFresh(event.id);
    setFocusTarget(`[data-occ="${event.id}@${event.date}"]`);
    follow(event.date);
    announce(`‘${event.title || '(제목 없음)'}’ 일정을 ${dayLabel(event.date)}에 만들었어요.`);
  };

  const fromDraft = (from: Draft, title: string, source: CalendarSourceId): CalEvent => ({
    id: newId('event'),
    title,
    source,
    date: from.date,
    allDay: from.allDay,
    days: from.allDay ? from.days : 1,
    start: from.allDay ? 9 * 60 : from.start,
    end: from.allDay ? 10 * 60 : from.end,
    repeat: 'none',
    until: null,
    skip: [],
    place: '',
    note: '',
  });

  const valuesFrom = (event: Omit<CalEvent, 'id'>, date: string): EditorValues => ({
    title: event.title,
    source: event.source === 'holiday' ? 'mine' : event.source,
    date,
    endDate: addDays(date, Math.max(1, event.days) - 1),
    allDay: event.allDay,
    start: toTimeValue(event.start),
    end: toTimeValue(event.end),
    repeat: event.repeat,
    until: event.until,
    place: event.place,
    note: event.note,
  });

  /** 키보드 · 버튼으로 새 일정 — 바로 자세히(Modal) */
  const newEvent = (day = anchor) => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    const start = day === today ? Math.min(23 * 60, (Math.floor(nowMinutes / 60) + 1) * 60) : 9 * 60;
    const base = fromDraft({ date: day, allDay: false, days: 1, start, end: start + 60, phase: 'edit' }, '', 'mine');
    setDraft(null);
    setDrawer(false);
    setEditor({ mode: 'new', values: valuesFrom(base, day) });
  };

  const saveEditor = (values: EditorValues) => {
    const state = editor;
    if (!state) return;
    const start = fromTimeValue(values.start) ?? 9 * 60;
    const end = fromTimeValue(values.end) ?? start + 60;
    const shape = {
      title: values.title,
      source: values.source,
      allDay: values.allDay,
      days: values.allDay ? dayDiff(values.date, values.endDate) + 1 : 1,
      start,
      end,
      repeat: values.repeat,
      until: values.repeat === 'none' ? null : values.until,
      place: values.place.trim(),
      note: values.note.trim(),
    };
    setEditor(null);
    if (state.mode === 'new') {
      add({ ...shape, id: newId('event'), date: values.date, skip: [] });
      return;
    }
    const base = state.occ.event;
    const shift = dayDiff(state.occ.origin, values.date);
    const series = base.repeat !== 'none' && values.repeat !== 'none';
    const updated: CalEvent = {
      ...base,
      ...shape,
      date: series ? addDays(base.date, shift) : values.date,
      skip: series ? base.skip.map((day) => addDays(day, shift)) : [],
    };
    setEvents((list) => list.map((event) => (event.id === base.id ? updated : event)));
    setFresh(base.id);
    setFocusTarget(`[data-occ="${base.id}@${values.date}"]`);
    follow(values.date);
    announce(`‘${updated.title || '(제목 없음)'}’ 일정을 저장했어요.`);
  };

  /* ---- 옮기기 · 지우기 ------------------------------------------------------------- */

  const placeNow = (occ: Occurrence, to: Placement, scope: 'one' | 'all') => {
    const result = applyPlacement(occ.event, occ.origin, to, scope, () => newId('event'));
    setEvents((list) => [
      ...list.map((event) => (event.id === result.update.id ? result.update : event)),
      ...(result.add ? [result.add] : []),
    ]);
    const id = result.add?.id ?? result.update.id;
    setFresh(id);
    setFocusTarget(`[data-occ="${id}@${to.date}"]`);
    follow(to.date);
    const when = occ.event.allDay ? dayLabel(to.date) : `${dayLabel(to.date)} ${spanLabel({ ...occ.event, start: to.start, end: to.end })}`;
    announce(
      `‘${occ.event.title || '(제목 없음)'}’을(를) ${when}(으)로 바꿨어요.${scope === 'all' && occ.event.repeat !== 'none' ? ' 반복 일정 전체에 적용했어요.' : ''}`,
    );
  };

  const place = (occ: Occurrence, to: Placement) => {
    setPeek(null);
    if (occ.event.repeat !== 'none') setChoice({ kind: 'move', occ, to });
    else placeNow(occ, to, 'one');
  };

  /** 지운 일정 다음(없으면 앞) 일정으로 포커스 — 없으면 기간 제목 */
  const focusAfterRemoval = (occ: Occurrence) => {
    const all = [...(root.current?.querySelectorAll<HTMLElement>('[data-occ]') ?? [])];
    const index = all.findIndex((element) => element.dataset.occ === occ.key);
    const others = (list: HTMLElement[]) =>
      list.find((element) => element.dataset.occ !== occ.key && !element.dataset.occ?.startsWith(`${occ.event.id}@`));
    const next = others(all.slice(index + 1)) ?? others(all.slice(0, Math.max(0, index)).reverse());
    setFocusTarget(next ? `[data-occ="${next.dataset.occ}"]` : `#${CSS.escape(titleId)}`);
  };

  const removeNow = (occ: Occurrence, scope: 'one' | 'all') => {
    focusAfterRemoval(occ);
    const kept = scope === 'one' ? skipOne(occ.event, occ.origin) : null;
    setEvents((list) =>
      kept ? list.map((event) => (event.id === kept.id ? kept : event)) : list.filter((event) => event.id !== occ.event.id),
    );
    announce(`‘${occ.event.title || '(제목 없음)'}’ ${kept ? '일정 하나를' : '일정을'} 지웠어요.`);
  };

  const remove = (occ: Occurrence) => {
    setPeek(null);
    setEditor(null);
    if (occ.event.repeat !== 'none') setChoice({ kind: 'delete', occ });
    else removeNow(occ, 'all');
  };

  const pick = (scope: 'one' | 'all') => {
    const current = choice;
    setChoice(null);
    if (!current) return;
    if (current.kind === 'move') placeNow(current.occ, current.to, scope);
    else removeNow(current.occ, scope);
  };

  /* ---- 키보드 --------------------------------------------------------------------- */

  const onMonthKey = (event: ReactKeyboardEvent<HTMLElement>, day: string) => {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday(day)),
      End: () => addDays(day, 6 - weekday(day)),
      PageUp: () => shiftAnchor('month', day, -1),
      PageDown: () => shiftAnchor('month', day, 1),
    };
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      go(day, 'day');
      announce(`일 보기, ${periodTitle('day', day)}`);
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = move();
    setDir(next > day ? 1 : -1);
    setAnchor(next);
    setFocusTarget(`.calendar-app-cell[data-date="${next}"]`);
    if (next.slice(0, 7) !== day.slice(0, 7)) announce(periodTitle('month', next));
  };

  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (editor || choice || help || isTypingTarget(event.target)) return;
      const key = event.key.toLowerCase();
      const run = (fn: () => void) => {
        event.preventDefault();
        fn();
      };
      if (key === 't' || key === 'ㅅ')
        run(() => {
          go(today);
          announce(`오늘, ${periodTitle(view, today)}`);
        });
      else if (key === 'm' || key === 'ㅡ') run(() => switchView('month'));
      else if (key === 'w' || key === 'ㅈ') run(() => switchView('week'));
      else if (key === 'd' || key === 'ㅇ') run(() => switchView('day'));
      else if (key === 'n' || key === 'ㅜ') run(() => newEvent());
      else if (event.key === 'PageUp') run(() => step(-1));
      else if (event.key === 'PageDown') run(() => step(1));
      else if (event.key === '?') run(() => setHelp(true));
    };
    element.addEventListener('keydown', onKey);
    return () => element.removeEventListener('keydown', onKey);
  });

  /* ---- 그리기 --------------------------------------------------------------------- */

  const toggleSource = (id: CalendarSourceId, on: boolean) => {
    setHidden((current) => {
      const next = new Set(current);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });
    announce(`${SOURCES.find((source) => source.id === id)!.name} ${on ? '보이기' : '숨기기'}`);
  };

  const retryHoliday = () => {
    setHoliday('loading');
    later(() => {
      setHoliday('ready');
      announce('공휴일을 불러왔어요.');
    }, 700);
  };

  const sidebar = (
    <aside className="calendar-app-side" aria-label="캘린더 고르기">
      <Button color="primary" className="calendar-app-new" leftIcon={<Icon name="plus" size={15} />} onClick={() => newEvent()}>
        새 일정
      </Button>
      <Calendar
        size="sm"
        className="calendar-app-mini"
        value={parseKey(anchor)}
        onChange={(date) => {
          const next = dateKey(date);
          go(next);
          setDrawer(false);
          announce(periodTitle(view, next));
        }}
        month={miniMonth}
        onMonthChange={setMiniMonth}
        highlight={view === 'week' ? { start: parseKey(days[0]), end: parseKey(days[6]) } : undefined}
        renderDay={(date) =>
          busyDays.has(dateKey(date)) ? (
            <>
              <Status size="xs" fill="var(--nw-ink-muted)" className="calendar-app-mini-dot" aria-hidden="true" />
              <span className="nw-sr-only">, 일정 있음</span>
            </>
          ) : (
            // 빈 날도 같은 높이 — 보이지 않는 점
            <Status size="xs" className="calendar-app-mini-dot" data-empty="" aria-hidden="true" />
          )
        }
      />
      <section className="calendar-app-sources" aria-labelledby={`${titleId}-sources`}>
        <h3 id={`${titleId}-sources`} className="calendar-app-side-title">
          내 캘린더
        </h3>
        <ul className="calendar-app-source-list">
          {SOURCES.map((source) => {
            const pending = source.id === 'holiday' && holiday !== 'ready';
            return (
              <li key={source.id} className="calendar-app-source" data-tone={source.tone}>
                <Checkbox
                  size="sm"
                  color={CHECK_COLOR[source.tone]}
                  checked={!hidden.has(source.id) && !pending}
                  disabled={pending}
                  label={source.name}
                  onChange={(event) => toggleSource(source.id, event.target.checked)}
                />
                {source.id === 'holiday' && holiday === 'loading' && <Loading size="xs" aria-label="공휴일 불러오는 중" />}
                {source.id === 'holiday' && holiday === 'error' && (
                  <span className="calendar-app-source-error" role="alert">
                    <Icon name="triangle-alert" size={13} />
                    불러오지 못했어요
                    <Button size="xs" variant="ghost" onClick={retryHoliday}>
                      다시 시도
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <Button
        size="xs"
        variant="ghost"
        className="calendar-app-help"
        leftIcon={<Icon name="circle-help" size={13} />}
        onClick={() => setHelp(true)}
      >
        단축키 <kbd className="calendar-app-kbd">?</kbd>
      </Button>
    </aside>
  );

  const viewProps: CalendarViewProps = {
    titleId,
    dir,
    view,
    days,
    anchor,
    today,
    nowMinutes,
    byDay,
    loading,
    draft,
    fresh,
    onOpenDay: (day) => {
      go(day, 'day');
      announce(`일 보기, ${periodTitle('day', day)}`);
    },
    onDraft,
    onPeek: (occ, element) => {
      setDraft(null);
      setPeek({ occ, element });
    },
    onPlace: place,
    onDelete: remove,
    onMonthKey,
  };

  const nothingShown = visible.size === 0;
  const emptyDay = !loading && !nothingShown && view === 'day' && count === 0 && !draft;

  return (
    <div ref={root} className="calendar-app" data-compact={compact || undefined}>
      <Drawer
        fill
        className="calendar-app-drawer"
        open={compact && drawer}
        onOpenChange={setDrawer}
        sidebar={compact ? sidebar : null}
        sidebarClassName="calendar-app-drawer-panel"
        sidebarProps={{ 'aria-label': '캘린더 고르기' }}
      >
        <div className="calendar-app-shell">
          {!compact && sidebar}
          <section className="calendar-app-main" aria-labelledby={titleId}>
            <header className="calendar-app-bar">
              {compact && (
                <Button size="sm" variant="ghost" shape="square" aria-label="캘린더 고르기 열기" onClick={() => setDrawer(true)}>
                  <Icon name="menu" size={16} />
                </Button>
              )}
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  go(today);
                  announce(`오늘, ${periodTitle(view, today)}`);
                }}
              >
                오늘
              </Button>
              <Join aria-label="기간 이동">
                <Button
                  size="sm"
                  variant="ghost"
                  shape="square"
                  aria-label={`이전 ${PERIOD_WORD[view]}`}
                  aria-keyshortcuts="PageUp"
                  onClick={() => step(-1)}
                >
                  <Icon name="chevron-left" size={16} />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  shape="square"
                  aria-label={`다음 ${PERIOD_WORD[view]}`}
                  aria-keyshortcuts="PageDown"
                  onClick={() => step(1)}
                >
                  <Icon name="chevron-right" size={16} />
                </Button>
              </Join>
              <h2 id={titleId} className="calendar-app-title" tabIndex={-1} key={`${view}-${days[0]}`} data-dir={dir}>
                {periodTitle(view, anchor)}
              </h2>
              <span role="status" className="calendar-app-status">
                {loading && (
                  <>
                    <Loading variant="dots" size="xs" aria-hidden="true" /> 불러오는 중
                  </>
                )}
              </span>
              <Join segmented aria-label="보기" className="calendar-app-views">
                {VIEWS.map((item) => (
                  <Button
                    key={item.id}
                    size="sm"
                    aria-pressed={view === item.id}
                    aria-keyshortcuts={item.key}
                    onClick={() => switchView(item.id)}
                  >
                    {item.label}
                  </Button>
                ))}
              </Join>
              {compact && (
                <Button size="sm" color="primary" shape="square" aria-label="새 일정" onClick={() => newEvent()}>
                  <Icon name="plus" size={16} />
                </Button>
              )}
            </header>
            <div className="calendar-app-stage">
              {view === 'month' ? <MonthView key={anchor.slice(0, 7)} {...viewProps} /> : <TimeGridView key={view} {...viewProps} />}
              {nothingShown && (
                <div className="calendar-app-overlay">
                  <EmptyState
                    size="sm"
                    icon={<Icon name="eye-off" size={24} />}
                    title="표시할 캘린더가 없어요"
                    description="왼쪽에서 캘린더를 켜면 일정이 보여요."
                    actions={
                      <Button size="sm" variant="surface" onClick={() => setHidden(new Set())}>
                        모두 보기
                      </Button>
                    }
                  />
                </div>
              )}
              {emptyDay && (
                <div className="calendar-app-overlay" data-passive="">
                  <div className="calendar-app-overlay-card">
                    <EmptyState
                      size="sm"
                      icon={<Icon name="calendar" size={24} />}
                      title="이날은 일정이 없어요"
                      description="빈 시간을 누르거나 끌어서 만들어요."
                    />
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </Drawer>

      <QuickCreate
        draft={draft}
        anchor={() => root.current?.querySelector('[data-draft]') ?? null}
        finalFocus={() => (savedDraft.current || !returnFocus.current?.isConnected ? false : returnFocus.current)}
        onClose={() => setDraft(null)}
        onSave={(title, source) => {
          if (!draft) return;
          savedDraft.current = true;
          setDraft(null);
          add(fromDraft(draft, title, source));
        }}
        onMore={(title, source) => {
          if (!draft) return;
          savedDraft.current = true;
          const base = fromDraft(draft, title, source);
          setDraft(null);
          setEditor({ mode: 'new', values: valuesFrom(base, draft.date) });
        }}
      />
      <EventPeek
        peek={peek}
        onClose={() => setPeek(null)}
        onEdit={(occ) => {
          setPeek(null);
          setEditor({ mode: 'edit', occ, values: valuesFrom(occ.event, occ.origin) });
        }}
        onDelete={remove}
      />
      <EventEditor state={editor} onClose={() => setEditor(null)} onSave={saveEditor} onDelete={remove} />
      <RepeatChoice choice={choice} onClose={() => setChoice(null)} onPick={pick} />

      <Modal open={help} onClose={() => setHelp(false)} size="sm" title="단축키">
        <ShortcutList
          groups={[
            {
              title: '이동',
              items: [
                { label: '오늘로', keys: ['T'] },
                { label: '이전 · 다음 기간', keys: [['PageUp'], ['PageDown']], between: '/' },
                { label: '월 · 주 · 일 보기', keys: [['M'], ['W'], ['D']] },
                { label: '새 일정', keys: ['N'] },
              ],
            },
            {
              title: '달 보기의 날짜 칸',
              items: [
                { label: '날짜 옮기기', keys: [['←'], ['→'], ['↑'], ['↓']] },
                { label: '그날 보기', keys: ['Enter'] },
              ],
            },
            {
              title: '일정',
              items: [
                { label: '자세히', keys: ['Enter'] },
                { label: '15분 옮기기(Shift: 1시간)', keys: [['↑'], ['↓']], between: '/' },
                { label: '하루 옮기기', keys: [['←'], ['→']], between: '/' },
                {
                  label: '길이 바꾸기',
                  keys: [
                    ['Alt', '↑'],
                    ['Alt', '↓'],
                  ],
                },
                { label: '지우기', keys: ['Delete'] },
              ],
            },
          ]}
        />
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
