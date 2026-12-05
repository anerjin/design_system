import './calendar.css';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from 'react';
import { Popover } from '@base-ui/react/popover';
import {
  Alert,
  Badge,
  Button,
  Fieldset,
  EmptyState,
  Icon,
  Input,
  Join,
  Label,
  Modal,
  Radio,
  RadioGroup,
  Select,
  Tabs,
  type Color,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { scrollBehavior } from '../shared/motion';

/* ---- Data ------------------------------------------------------------ */

type CategoryId = 'work' | 'meeting' | 'external' | 'personal' | 'deadline';
const categories: { id: CategoryId; label: string; badge: Color }[] = [
  { id: 'work', label: '업무', badge: 'neutral' },
  { id: 'meeting', label: '회의', badge: 'info' },
  { id: 'external', label: '외부 일정', badge: 'warning' },
  { id: 'personal', label: '개인', badge: 'success' },
  { id: 'deadline', label: '마감', badge: 'error' },
];
const categoryOf = (id: CategoryId) => categories.find((item) => item.id === id)!;

type CalendarEvent = {
  id: string;
  title: string;
  date: string; // yyyy-mm-dd
  start: number; // minutes from midnight
  end: number;
  category: CategoryId;
  place?: string;
  people?: string[];
};

const ROW = 44; // px per hour — keep in sync with --calendar-row
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const pad = (value: number) => String(value).padStart(2, '0');
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};
const mondayOf = (date: Date) => addDays(startOfDay(date), -((date.getDay() + 6) % 7));
const parse = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const weekdayOf = (date: Date) => WEEKDAYS[(date.getDay() + 6) % 7];
const dateLabel = (date: Date) => `${date.getMonth() + 1}월 ${date.getDate()}일 (${weekdayOf(date)})`;
const time = (minutes: number) => {
  if (minutes >= 1440) return '자정';
  const hour = Math.floor(minutes / 60);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour < 12 ? '오전' : '오후'} ${h12}:${pad(minutes % 60)}`;
};
const span = (event: Pick<CalendarEvent, 'start' | 'end'>) => `${time(event.start)} – ${time(event.end)}`;
const hm = (h: number, m = 0) => h * 60 + m;

function sampleEvents(today: Date): CalendarEvent[] {
  const monday = mondayOf(today);
  const at = (week: number, day: number) => iso(addDays(monday, week * 7 + day));
  const rows: Omit<CalendarEvent, 'id'>[] = [
    // last week
    {
      title: '주간 스탠드업',
      date: at(-1, 0),
      start: hm(9, 30),
      end: hm(10),
      category: 'meeting',
      place: '회의실 A',
    },
    {
      title: '분기 OKR 회고',
      date: at(-1, 2),
      start: hm(14),
      end: hm(16),
      category: 'meeting',
      place: '대회의실',
      people: ['김서준', '이하윤', '정민서'],
    },
    {
      title: '파트너사 미팅',
      date: at(-1, 3),
      start: hm(11),
      end: hm(12, 30),
      category: 'external',
      place: '성수 오피스',
    },
    { title: '주간 회고', date: at(-1, 4), start: hm(16), end: hm(17), category: 'meeting', place: '온라인' },
    // this week
    {
      title: '주간 스탠드업',
      date: at(0, 0),
      start: hm(9, 30),
      end: hm(10),
      category: 'meeting',
      place: '회의실 A',
    },
    { title: '디자인 시스템 정리', date: at(0, 0), start: hm(13), end: hm(15), category: 'work' },
    {
      title: '고객 인터뷰',
      date: at(0, 1),
      start: hm(10),
      end: hm(11, 30),
      category: 'external',
      place: '강남 오피스',
      people: ['박지우'],
    },
    {
      title: '1:1 미팅 — 이서연',
      date: at(0, 1),
      start: hm(14),
      end: hm(15),
      category: 'meeting',
      place: '포커스룸 2',
    },
    {
      title: '주간 스탠드업',
      date: at(0, 2),
      start: hm(9, 30),
      end: hm(10),
      category: 'meeting',
      place: '회의실 A',
    },
    {
      title: '스프린트 리뷰',
      date: at(0, 2),
      start: hm(11),
      end: hm(12),
      category: 'meeting',
      place: '대회의실',
      people: ['김서준', '이하윤', '정민서', '박지우'],
    },
    {
      title: '팀 점심',
      date: at(0, 2),
      start: hm(11, 30),
      end: hm(13),
      category: 'personal',
      place: '사내 식당',
    },
    { title: 'QA 점검', date: at(0, 3), start: hm(15), end: hm(16), category: 'work' },
    { title: 'v3.2 릴리스 노트 마감', date: at(0, 3), start: hm(18), end: hm(18, 30), category: 'deadline' },
    { title: '집중 작업 시간', date: at(0, 4), start: hm(10), end: hm(12), category: 'work' },
    { title: '주간 회고', date: at(0, 4), start: hm(16), end: hm(17), category: 'meeting', place: '온라인' },
    { title: '필라테스', date: at(0, 5), start: hm(11), end: hm(12, 30), category: 'personal' },
    // next week
    {
      title: '주간 스탠드업',
      date: at(1, 0),
      start: hm(9, 30),
      end: hm(10),
      category: 'meeting',
      place: '회의실 A',
    },
    {
      title: '연말 워크숍',
      date: at(1, 2),
      start: hm(13),
      end: hm(18),
      category: 'external',
      place: '양평 연수원',
    },
    { title: '예산안 제출', date: at(1, 3), start: hm(17), end: hm(17, 30), category: 'deadline' },
  ];
  return rows.map((row, index) => ({ ...row, id: `seed-${index}` }));
}

/** Side-by-side lanes for overlapping events in one day */
function layoutDay(events: CalendarEvent[]) {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  const placed = new Map<string, { lane: number; lanes: number }>();
  let cluster: CalendarEvent[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    cluster.forEach((event) => (placed.get(event.id)!.lanes = laneEnds.length));
    cluster = [];
    laneEnds = [];
  };
  for (const event of sorted) {
    if (event.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= event.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(event.end);
    } else laneEnds[lane] = event.end;
    placed.set(event.id, { lane, lanes: 1 });
    cluster.push(event);
    clusterEnd = Math.max(clusterEnd, event.end);
  }
  flush();
  return placed;
}

const timeOptions = Array.from({ length: 48 }, (_, index) => ({
  value: String(index * 30),
  label: time(index * 30),
}));
const durationOptions = [
  { value: '30', label: '30분' },
  { value: '60', label: '1시간' },
  { value: '90', label: '1시간 30분' },
  { value: '120', label: '2시간' },
  { value: '180', label: '3시간' },
];

/* ---- Grid ------------------------------------------------------------ */

type GridProps = {
  days: Date[];
  today: Date;
  nowMinutes: number;
  events: CalendarEvent[];
  direction: number;
  scrollTo: { minutes: number; token: number };
  onSlot: (date: Date, minutes: number) => void;
  onOpenDay: (date: Date) => void;
  onDelete: (event: CalendarEvent) => void;
  regionRef: RefObject<HTMLDivElement>;
};

function CalendarGrid({
  days,
  today,
  nowMinutes,
  events,
  direction,
  scrollTo,
  onSlot,
  onOpenDay,
  onDelete,
  regionRef,
}: GridProps) {
  const rangeKey = iso(days[0]) + days.length;
  const todayKey = iso(today);
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) map.set(event.date, [...(map.get(event.date) ?? []), event]);
    return map;
  }, [events]);
  const visibleCount = days.reduce((sum, day) => sum + (byDay.get(iso(day))?.length ?? 0), 0);

  // First paint: show working hours (or the current time). Later requests scroll smoothly.
  const first = useRef(true);
  useLayoutEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    const top = Math.max(0, (scrollTo.minutes / 60) * ROW - ROW * 1.5);
    region.scrollTo({ top, behavior: first.current ? 'auto' : scrollBehavior() });
    first.current = false;
  }, [scrollTo.token, scrollTo.minutes, regionRef]);

  const pointerSlot = (event: ReactMouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const minutes = Math.floor(((event.clientY - box.top) / ROW) * 2) * 30;
    return Math.min(1410, Math.max(0, minutes));
  };

  return (
    <div className="calendar-frame">
      <div
        ref={regionRef}
        className="calendar-scroll"
        tabIndex={0}
        role="region"
        aria-label={days.length > 1 ? '주간 시간표' : '일간 시간표'}
      >
        <div className="calendar-grid" style={{ '--calendar-days': days.length } as CSSProperties}>
          <div className="calendar-head">
            <span className="calendar-corner" aria-hidden="true">
              GMT+9
            </span>
            <div key={rangeKey} className="calendar-days calendar-slide" data-direction={direction}>
              {days.map((day) => {
                const isToday = iso(day) === todayKey;
                const weekend = day.getDay() === 0 || day.getDay() === 6;
                const label = (
                  <>
                    <span className="calendar-day-name">{weekdayOf(day)}</span>
                    <span className="calendar-day-number">{day.getDate()}</span>
                  </>
                );
                return days.length === 1 ? (
                  <div
                    key={iso(day)}
                    className="calendar-day-head"
                    data-weekend={weekend || undefined}
                    aria-current={isToday ? 'date' : undefined}
                  >
                    {label}
                  </div>
                ) : (
                  <button
                    key={iso(day)}
                    type="button"
                    className="calendar-day-head"
                    data-weekend={weekend || undefined}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${dateLabel(day)}${isToday ? ', 오늘' : ''} — 일간 보기`}
                    onClick={() => onOpenDay(day)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="calendar-body">
            <div className="calendar-times" aria-hidden="true">
              {Array.from({ length: 23 }, (_, index) => (
                <span key={index} style={{ '--calendar-hour': index + 1 } as CSSProperties}>
                  {index + 1 < 12
                    ? `오전 ${index + 1}시`
                    : index + 1 === 12
                      ? '오후 12시'
                      : `오후 ${index - 11}시`}
                </span>
              ))}
            </div>
            <div key={rangeKey} className="calendar-days calendar-slide" data-direction={direction}>
              {days.map((day) => {
                const key = iso(day);
                const dayEvents = byDay.get(key) ?? [];
                const lanes = layoutDay(dayEvents);
                const weekend = day.getDay() === 0 || day.getDay() === 6;
                return (
                  <div
                    key={key}
                    className="calendar-day"
                    data-weekend={weekend || undefined}
                    onPointerMove={(event) => {
                      if (event.target !== event.currentTarget) return;
                      event.currentTarget.style.setProperty(
                        '--calendar-hover',
                        `${(pointerSlot(event) / 60) * ROW}px`,
                      );
                    }}
                    onClick={(event) => {
                      if (event.target === event.currentTarget) onSlot(day, pointerSlot(event));
                    }}
                  >
                    {key === todayKey && (
                      <span
                        className="calendar-now"
                        style={{ '--calendar-now': `${(nowMinutes / 60) * ROW}px` } as CSSProperties}
                        aria-hidden="true"
                      />
                    )}
                    {[...dayEvents]
                      .sort((a, b) => a.start - b.start)
                      .map((event, index) => {
                        const place = lanes.get(event.id)!;
                        const category = categoryOf(event.category);
                        const height = ((event.end - event.start) / 60) * ROW;
                        return (
                          <Popover.Root key={event.id}>
                            <Popover.Trigger
                              className="calendar-event"
                              data-category={event.category}
                              data-compact={height < ROW || undefined}
                              aria-label={`${event.title}, ${dateLabel(day)} ${span(event)}, ${category.label}`}
                              style={
                                {
                                  '--i': index,
                                  '--calendar-top': `${(event.start / 60) * ROW}px`,
                                  '--calendar-height': `${height}px`,
                                  '--calendar-lane': place.lane,
                                  '--calendar-lanes': place.lanes,
                                } as CSSProperties
                              }
                            >
                              <span className="calendar-event-title">{event.title}</span>
                              <span className="calendar-event-time">{time(event.start)}</span>
                            </Popover.Trigger>
                            <Popover.Portal>
                              <Popover.Positioner
                                className="calendar-popover-positioner"
                                side="right"
                                align="start"
                                sideOffset={8}
                                collisionPadding={12}
                              >
                                <Popover.Popup className="calendar-popover" data-category={event.category}>
                                  <div className="calendar-popover-head">
                                    <span className="calendar-dot" aria-hidden="true" />
                                    <Popover.Title className="calendar-popover-title">
                                      {event.title}
                                    </Popover.Title>
                                    <Popover.Close
                                      render={<Button size="xs" shape="circle" variant="ghost" />}
                                      aria-label="닫기"
                                    >
                                      <Icon name="x" size={14} />
                                    </Popover.Close>
                                  </div>
                                  <Popover.Description className="calendar-popover-meta">
                                    <Icon name="clock" size={14} />
                                    {dateLabel(day)} · {span(event)}
                                  </Popover.Description>
                                  {event.place && (
                                    <p className="calendar-popover-meta">
                                      <Icon
                                        name={event.place === '온라인' ? 'monitor' : 'compass'}
                                        size={14}
                                      />
                                      {event.place}
                                    </p>
                                  )}
                                  {event.people && (
                                    <p className="calendar-popover-meta">
                                      <Icon name="users" size={14} />
                                      {event.people.join(', ')}
                                    </p>
                                  )}
                                  <div className="calendar-popover-actions">
                                    <Badge size="sm" variant="soft" color={category.badge}>
                                      {category.label}
                                    </Badge>
                                    <Button
                                      size="xs"
                                      variant="ghost"
                                      color="error"
                                      leftIcon={<Icon name="trash-2" size={12} />}
                                      onClick={() => onDelete(event)}
                                    >
                                      삭제
                                    </Button>
                                  </div>
                                </Popover.Popup>
                              </Popover.Positioner>
                            </Popover.Portal>
                          </Popover.Root>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {visibleCount === 0 && (
        <EmptyState
          key={rangeKey}
          size="sm"
          variant="soft"
          className="calendar-empty"
          role="note"
          icon={<Icon name="calendar" size={18} />}
          title={days.length > 1 ? '이번 주에는 일정이 없습니다' : '이 날에는 일정이 없습니다'}
          description="빈 시간을 누르거나 ‘일정 추가’로 만들어 보세요."
        />
      )}
    </div>
  );
}

/* ---- Module ---------------------------------------------------------- */

type Draft = {
  title: string;
  date: string;
  start: string;
  duration: string;
  category: CategoryId;
  place: string;
};

export function CalendarModule() {
  const formId = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  const today = startOfDay(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const [events, setEvents] = useState(() => sampleEvents(new Date()));
  const [view, setView] = useState<'week' | 'day'>('week');
  const [anchor, setAnchor] = useState(today);
  const [direction, setDirection] = useState(0);
  const [scrollTo, setScrollTo] = useState(() => ({
    minutes: nowMinutes >= 7 * 60 && nowMinutes <= 20 * 60 ? nowMinutes : 8 * 60,
    token: 0,
  }));
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    title: '',
    date: iso(today),
    start: '600',
    duration: '60',
    category: 'meeting',
    place: '',
  });
  const [error, setError] = useState('');
  const [announcement, announce] = useAnnouncer();

  // Narrow cards (phones) start on the day view
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if ((rootRef.current?.clientWidth ?? 1000) < 480) setView('day');
  }, []);

  // The "now" line follows the clock
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const monday = mondayOf(anchor);
  const week = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const days = view === 'week' ? week : [anchor];
  const sunday = week[6];
  const weekKeys = new Set(week.map(iso));
  const weekCount = events.filter((event) => weekKeys.has(event.date)).length;

  const move = (step: number) => {
    setDirection(step);
    setAnchor((current) => addDays(current, step * (view === 'week' ? 7 : 1)));
  };
  const goToday = () => {
    setDirection(anchor < today ? 1 : anchor > today ? -1 : 0);
    setAnchor(today);
    setScrollTo((current) => ({ minutes: nowMinutes, token: current.token + 1 }));
  };
  const openForm = (date: Date, minutes: number) => {
    setDraft((current) => ({
      ...current,
      title: '',
      place: '',
      date: iso(date),
      start: String(Math.min(minutes, 1410)),
    }));
    setError('');
    setFormOpen(true);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draft.title.trim();
    const start = Number(draft.start);
    const end = start + Number(draft.duration);
    if (!title) {
      setError('제목을 입력해 주세요.');
      titleRef.current?.focus();
      return;
    }
    if (end > 1440) {
      setError('자정을 넘기는 일정은 추가할 수 없습니다. 시작 시간이나 길이를 줄여 주세요.');
      return;
    }
    const created: CalendarEvent = {
      id: newId('event'),
      title,
      date: draft.date,
      start,
      end,
      category: draft.category,
      place: draft.place.trim() || undefined,
    };
    setEvents((current) => [...current, created]);
    setFormOpen(false);
    setScrollTo((current) => ({ minutes: start, token: current.token + 1 }));
    announce(`${dateLabel(parse(draft.date))} ${span(created)}에 ‘${title}’ 일정을 추가했습니다.`);
  };

  const title =
    view === 'week'
      ? monday.getMonth() === sunday.getMonth()
        ? `${monday.getFullYear()}년 ${monday.getMonth() + 1}월`
        : `${monday.getFullYear()}년 ${monday.getMonth() + 1}월 – ${sunday.getMonth() + 1}월`
      : `${anchor.getFullYear()}년 ${anchor.getMonth() + 1}월 ${anchor.getDate()}일`;
  const subtitle =
    view === 'week'
      ? `${monday.getMonth() + 1}.${monday.getDate()} – ${sunday.getMonth() + 1}.${sunday.getDate()} · 일정 ${weekCount}개`
      : `${weekdayOf(anchor)}요일${iso(anchor) === iso(today) ? ' · 오늘' : ''}`;
  const unit = view === 'week' ? '주' : '날';

  const grid = (
    <CalendarGrid
      days={days}
      today={today}
      nowMinutes={nowMinutes}
      events={events}
      direction={direction}
      scrollTo={scrollTo}
      regionRef={regionRef}
      onSlot={openForm}
      onOpenDay={(date) => {
        setDirection(0);
        setAnchor(date);
        setView('day');
      }}
      onDelete={(target) => {
        setEvents((current) => current.filter((item) => item.id !== target.id));
        announce(`‘${target.title}’ 일정을 삭제했습니다.`);
        requestAnimationFrame(() => regionRef.current?.focus({ preventScroll: true }));
      }}
    />
  );

  return (
    <div ref={rootRef} className="calendar">
      <div className="calendar-toolbar">
        <div className="calendar-nav">
          <Join aria-label="기간 이동">
            <Button
              size="sm"
              variant="outline"
              shape="square"
              aria-label={`이전 ${unit}`}
              onClick={() => move(-1)}
            >
              <Icon name="chevron-left" size={16} />
            </Button>
            <Button
              size="sm"
              variant="outline"
              shape="square"
              aria-label={`다음 ${unit}`}
              onClick={() => move(1)}
            >
              <Icon name="chevron-right" size={16} />
            </Button>
          </Join>
          <Button size="sm" variant="surface" onClick={goToday}>
            오늘
          </Button>
          <div className="calendar-heading" aria-live="polite">
            <h3 className="calendar-title">{title}</h3>
            <span className="module-small">{subtitle}</span>
          </div>
        </div>
        <Button
          size="sm"
          color="primary"
          leftIcon={<Icon name="plus" size={16} />}
          onClick={() =>
            openForm(view === 'day' ? anchor : today < monday || today > sunday ? monday : today, 600)
          }
        >
          일정 추가
        </Button>
      </div>

      <Tabs
        variant="box"
        size="sm"
        activeKey={view}
        onChange={(key) => {
          setDirection(0);
          setView(key as 'week' | 'day');
        }}
        className="calendar-tabs"
        items={[
          {
            key: 'week',
            label: '주간',
            icon: <Icon name="columns-3" size={14} />,
            content: view === 'week' && grid,
          },
          {
            key: 'day',
            label: '일간',
            icon: <Icon name="list" size={14} />,
            content: view === 'day' && grid,
          },
        ]}
      />

      <ul className="calendar-legend" aria-label="일정 분류">
        {categories.map((category) => (
          <li key={category.id} data-category={category.id}>
            <span className="calendar-dot" aria-hidden="true" />
            {category.label}
          </li>
        ))}
      </ul>
      <LiveRegion message={announcement} />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onOpen={() => requestAnimationFrame(() => titleRef.current?.focus())}
        title="일정 추가"
        size="sm"
        footer={
          <>
            <Button variant="surface" onClick={() => setFormOpen(false)}>
              취소
            </Button>
            <Button color="primary" type="submit" form={formId}>
              추가
            </Button>
          </>
        }
      >
        <form id={formId} className="module-form" noValidate onSubmit={submit}>
          <Fieldset>
            <Label htmlFor={`${formId}-title`} required>
              제목
            </Label>
            <Input
              ref={titleRef}
              id={`${formId}-title`}
              value={draft.title}
              maxLength={40}
              placeholder="예: 디자인 리뷰"
              color={error && !draft.title.trim() ? 'error' : undefined}
              aria-invalid={Boolean(error && !draft.title.trim())}
              onChange={(event) => {
                setDraft((current) => ({ ...current, title: event.target.value }));
                setError('');
              }}
            />
            <div className="module-inline-fields">
              <div className="module-field">
                <Label htmlFor={`${formId}-date`}>날짜</Label>
                <Select
                  id={`${formId}-date`}
                  value={draft.date}
                  onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
                  options={(weekKeys.has(draft.date) ? week : [...week, parse(draft.date)]).map((day) => ({
                    value: iso(day),
                    label: dateLabel(day),
                  }))}
                />
              </div>
              <div className="module-field">
                <Label htmlFor={`${formId}-start`}>시작</Label>
                <Select
                  id={`${formId}-start`}
                  value={draft.start}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, start: event.target.value }));
                    setError('');
                  }}
                  options={timeOptions}
                />
              </div>
              <div className="module-field">
                <Label htmlFor={`${formId}-duration`}>길이</Label>
                <Select
                  id={`${formId}-duration`}
                  value={draft.duration}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, duration: event.target.value }));
                    setError('');
                  }}
                  options={durationOptions}
                />
              </div>
            </div>
            <RadioGroup
              label="분류"
              name={`${formId}-category`}
              value={draft.category}
              inline
              onChange={(event) =>
                setDraft((current) => ({ ...current, category: event.target.value as CategoryId }))
              }
            >
              {categories.map((category) => (
                <Radio
                  key={category.id}
                  size="sm"
                  value={category.id}
                  label={
                    <span className="calendar-legend-item" data-category={category.id}>
                      <span className="calendar-dot" aria-hidden="true" />
                      {category.label}
                    </span>
                  }
                />
              ))}
            </RadioGroup>
            <Label htmlFor={`${formId}-place`}>장소</Label>
            <Input
              id={`${formId}-place`}
              value={draft.place}
              maxLength={30}
              placeholder="선택 사항"
              onChange={(event) => setDraft((current) => ({ ...current, place: event.target.value }))}
            />
          </Fieldset>
          {error && <Alert color="error" description={error} />}
        </form>
      </Modal>
    </div>
  );
}
