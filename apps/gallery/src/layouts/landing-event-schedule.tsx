import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Avatar, Badge, Button, EmptyState, Icon, Radio, RadioGroup, Status, Tabs } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { scrollBehavior } from '../shared/motion';
import { DAYS, SESSIONS, SPEAKERS, TRACKS, trackOf, type DayKey, type Session, type TrackKey } from './landing-event-data';

/* 행사 랜딩의 일정: Day 1 · Day 2 · 내 일정 탭, 장소로 거르기, 세션 담기(같은 시간 겹침 표시). */

type Tab = DayKey | 'mine';

const speakerOf = (id?: string) => SPEAKERS.find((speaker) => speaker.id === id);
const dayOf = (key: DayKey) => DAYS.find((day) => day.key === key)!;
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** 담은 세션 중 같은 날 시간이 겹치는 것들 */
function conflicts(saved: string[]) {
  const list = SESSIONS.filter((session) => saved.includes(session.id));
  return new Set(
    list
      .filter((a) =>
        list.some(
          (b) => a !== b && a.day === b.day && minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end),
        ),
      )
      .map((session) => session.id),
  );
}

export interface EventScheduleProps {
  /** 연사 창의 ‘일정에서 보기’ — nonce가 바뀔 때마다 그 세션의 날로 가서 보여 준다 */
  focus: { id: string; nonce: number } | null;
}

export function EventSchedule({ focus }: EventScheduleProps) {
  const uid = useId();
  const [tab, setTab] = useState<Tab>('day1');
  const [track, setTrack] = useState<'all' | TrackKey>('all');
  const [saved, setSaved] = useState<string[]>(['d1-key']);
  // 연달아 누른 클릭이 같은 렌더의 목록을 덮어쓰지 않도록 가장 최근 목록을 따로 쥔다
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const [highlight, setHighlight] = useState<string | null>(null);
  const [message, announce] = useAnnouncer();
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  const clash = conflicts(saved);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!focus) return;
    const session = SESSIONS.find((item) => item.id === focus.id);
    if (!session) return;
    setTab(session.day);
    setTrack('all');
    setHighlight(session.id);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHighlight(null), 2400);
    // 탭이 바뀌어 그려진 다음 그 줄로 스크롤하고 포커스를 옮긴다
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const row = document.getElementById(`${uid}-${session.id}`);
        row?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
        row?.focus({ preventScroll: true });
      }),
    );
  }, [focus?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (session: Session) => {
    const current = savedRef.current;
    const next = current.includes(session.id) ? current.filter((id) => id !== session.id) : [...current, session.id];
    savedRef.current = next;
    setSaved(next);
    const nowClash = conflicts(next).has(session.id);
    announce(
      next.includes(session.id)
        ? `‘${session.title}’을 내 일정에 담았어요.${nowClash ? ' 같은 시간에 담은 세션이 있어요.' : ''}`
        : `‘${session.title}’을 내 일정에서 뺐어요.`,
    );
  };

  const row = (session: Session, index: number, mine = false) => {
    const speaker = speakerOf(session.speaker);
    const isSaved = saved.includes(session.id);
    return (
      <li
        key={session.id}
        id={mine ? undefined : `${uid}-${session.id}`}
        tabIndex={mine ? undefined : -1}
        className="landing-event-session"
        data-break={session.break || undefined}
        data-highlight={(!mine && highlight === session.id) || undefined}
        style={{ '--i': index } as CSSProperties}
      >
        <span className="landing-event-session-time">
          <time>{session.start}</time>
          <span aria-hidden="true">–</span>
          <span className="nw-sr-only">부터</span>
          <time>{session.end}</time>
        </span>
        <div className="landing-event-session-body">
          {!session.break && (
            <span className="landing-event-session-tags">
              <Badge category={trackOf(session.track).category} variant="soft">
                {trackOf(session.track).label}
              </Badge>
              {session.level && (
                <Badge variant="ghost">
                  {session.level}
                </Badge>
              )}
              {clash.has(session.id) && isSaved && (
                <Badge color="warning" variant="soft">
                  <Icon name="triangle-alert" size={12} />
                  시간 겹침
                </Badge>
              )}
            </span>
          )}
          <p className="landing-event-session-title">{session.title}</p>
          {speaker && (
            <span className="landing-event-session-speaker">
              <Avatar size="2xs" name={speaker.name} initials={speaker.name.slice(1, 2)} />
              {speaker.name} · {speaker.company}
            </span>
          )}
        </div>
        {!session.break && (
          <Button
            size="sm"
            variant={isSaved ? 'soft' : 'ghost'}
            shape="square"
            pressed={isSaved}
            className="landing-event-session-save"
            aria-label={`${session.title} 내 일정에 담기`}
            onClick={() => toggle(session)}
          >
            <Icon name="bookmark" size={16} />
          </Button>
        )}
      </li>
    );
  };

  const dayPanel = (day: DayKey) => {
    const list = SESSIONS.filter((session) => session.day === day && (track === 'all' || session.break || session.track === track));
    return (
      <div className="landing-event-day">
        <RadioGroup
          name={`${uid}-track`}
          value={track}
          onChange={(event) => setTrack(event.target.value as typeof track)}
          aria-label="장소로 거르기"
          inline
        >
          <Radio variant="chip" value="all" label="전체" />
          {TRACKS.map((item) => (
            <Radio
              key={item.key}
              variant="chip"
              value={item.key}
              label={
                <>
                  <Status size="sm" fill={item.tint} aria-hidden="true" />
                  {item.label}
                </>
              }
            />
          ))}
        </RadioGroup>
        <ol className="landing-event-sessions" key={`${day}-${track}`} aria-label={`${dayOf(day).label} 세션`}>
          {list.map((session, index) => row(session, index))}
        </ol>
      </div>
    );
  };

  const minePanel = () => {
    const list = SESSIONS.filter((session) => saved.includes(session.id));
    if (!list.length) {
      return (
        <EmptyState
          variant="dashed"
          icon={<Icon name="bookmark" size={22} />}
          title="아직 담은 세션이 없어요"
          description="세션 오른쪽의 책갈피를 누르면 여기에 모여요. 시간이 겹치면 알려 드릴게요."
          actions={
            <Button
              size="sm"
              variant="surface"
              onClick={() => {
                setTab('day1');
                requestAnimationFrame(() =>
                  rootRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(),
                );
              }}
            >
              Day 1 일정 보기
            </Button>
          }
        />
      );
    }
    return (
      <div className="landing-event-mine">
        {clash.size > 0 && (
          <p className="landing-event-mine-warning" role="note">
            <Icon name="triangle-alert" size={16} />
            같은 시간에 담은 세션이 {clash.size}개 있어요. 하나만 들을 수 있어요.
          </p>
        )}
        {DAYS.map((day) => {
          const ofDay = list.filter((session) => session.day === day.key);
          if (!ofDay.length) return null;
          return (
            <section key={day.key} className="landing-event-mine-day" aria-label={`${day.label} 내 일정`}>
              <h4>
                {day.label} <span>{day.date}</span>
              </h4>
              <ol className="landing-event-sessions">{ofDay.map((session, index) => row(session, index, true))}</ol>
            </section>
          );
        })}
        <Button
          size="sm"
          variant="ghost"
          className="landing-event-mine-clear"
          onClick={() => {
            setSaved([]);
            announce('내 일정을 비웠어요.');
          }}
        >
          모두 비우기
        </Button>
      </div>
    );
  };

  return (
    <div className="landing-event-schedule" ref={rootRef}>
      <Tabs
        variant="box"
        listLabel="행사 날짜"
        activeKey={tab}
        onChange={(key) => setTab(key as Tab)}
        items={[
          ...DAYS.map((day) => ({
            key: day.key,
            label: (
              <span className="landing-event-tab">
                {day.label}
                <span className="landing-event-tab-date">{day.date}</span>
              </span>
            ),
            content: tab === day.key ? dayPanel(day.key) : null,
          })),
          {
            key: 'mine',
            label: '내 일정',
            count: saved.length,
            content: tab === 'mine' ? minePanel() : null,
          },
        ]}
      />
      <LiveRegion message={message} />
    </div>
  );
}
