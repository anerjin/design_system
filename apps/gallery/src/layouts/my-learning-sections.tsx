/**
 * 내 학습 — 구역. owner: 54
 *   이번 주: GoalCard(목표 · 고치기) · StreakCard(연속 학습) · WeekTimeCard(학습 시간 · 요일 막대)
 *   ContinueCard  이어서 학습하기(마지막으로 공부한 강의의 다음 수업)
 *   CourseRow     내 강의 한 줄(진도 · 다음 수업 · 마지막 학습 · 더 보기 메뉴)
 *   CertificateCard · RecentCard  옆 칸(수료증 PDF · 최근 노트와 질문)
 */
import { useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import { Attachment, Badge, Button, Card, Dropdown, EmptyState, Icon, Label, List, NumberInput, Progress, RadialProgress, Stat, type DropdownItem } from '@neowave/core';
import { durationText, relativeTime, shortDate } from '../shared/time';
import { downloadFile } from '../shared/download';
import { notify } from '../shared/toast';
import { ThumbArt } from './thumb-art';
import { courseHref } from './course-site';
import { courseKindIcon, courseKindLabel } from './course-data';
import { findCourse, isFree, type CatalogCourse } from './course-catalog-data';
import { certificatePdf, certificateSerial } from './my-learning-certificate';
import {
  LEARNER,
  lectureTitle,
  setGoal,
  touchCourse,
  type CourseProgress,
  type LearningRecord,
  type LearningState,
  type WeekSummary,
} from './my-learning-data';

export interface MyCourse {
  course: CatalogCourse;
  record: LearningRecord;
  progress: CourseProgress;
}

const minutesText = (minutes: number) => (minutes ? durationText(minutes * 60) : '0분');
const GOAL_MIN = 30;
const GOAL_MAX = 1200;

/* ---- 이번 주 ---------------------------------------------------------------- */

export function GoalCard({ week, goal, onAnnounce }: { week: WeekSummary; goal: number; onAnnounce: (text: string) => void }) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal);
  const editRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const percent = Math.min(100, Math.round((week.minutes / goal) * 100));
  const left = Math.max(0, goal - week.minutes);

  const open = () => {
    setDraft(goal);
    setEditing(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => editRef.current?.focus());
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    // NumberInput은 입력 중인 글자를 blur·Enter에 확정한다 — 확정 전에 저장해도 보이는 값을 쓴다
    const typed = Number.parseFloat(inputRef.current?.value ?? '');
    const minutes = Math.min(GOAL_MAX, Math.max(GOAL_MIN, Number.isFinite(typed) ? Math.round(typed) : draft));
    setGoal(minutes);
    onAnnounce(`주간 목표를 ${minutesText(minutes)}으로 바꿨어요.`);
    close();
  };
  const onKey = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };

  return (
    <Card className="my-learning-card my-learning-goal" size="sm">
      <Card.Body className="my-learning-card-body">
        <h3 className="my-learning-card-title">이번 주 목표</h3>
        <div className="my-learning-goal-body">
          <RadialProgress value={percent} size="6rem" thickness="9px" color={percent >= 100 ? 'success' : 'primary'} aria-label={`주간 목표 ${percent}% 채움`}>
            <span className="my-learning-goal-percent">
              {percent}
              <small>%</small>
            </span>
          </RadialProgress>
          <div className="my-learning-goal-text">
            <p className="my-learning-goal-figure">
              <strong>{minutesText(week.minutes)}</strong>
              <span className="my-learning-muted"> / {minutesText(goal)}</span>
            </p>
            <p className="my-learning-muted">{left ? `목표까지 ${minutesText(left)} 남았어요.` : '이번 주 목표를 채웠어요!'}</p>
            {!editing && (
              <Button ref={editRef} size="xs" variant="ghost" leftIcon={<Icon name="pencil" size={12} />} className="my-learning-goal-edit" onClick={open}>
                목표 바꾸기
              </Button>
            )}
          </div>
        </div>
        {editing && (
          <form className="my-learning-goal-form" onSubmit={save} onKeyDown={onKey}>
            <Label htmlFor={`${id}-goal`}>주간 목표(분)</Label>
            <div className="my-learning-goal-row">
              <NumberInput
                ref={inputRef}
                id={`${id}-goal`}
                size="sm"
                min={GOAL_MIN}
                max={GOAL_MAX}
                step={30}
                value={draft}
                onChange={setDraft}
                aria-describedby={`${id}-goal-hint`}
              />
              <span id={`${id}-goal-hint`} className="my-learning-muted">
                = {minutesText(draft)}
              </span>
            </div>
            <div className="my-learning-goal-actions">
              <Button size="sm" variant="surface" onClick={close}>
                취소
              </Button>
              <Button size="sm" color="primary" type="submit">
                저장
              </Button>
            </div>
          </form>
        )}
      </Card.Body>
    </Card>
  );
}

export function StreakCard({ week }: { week: WeekSummary }) {
  const message = week.studiedToday
    ? `오늘도 공부했어요. 내일 이어 가면 ${week.streak + 1}일이에요.`
    : week.streak
      ? `오늘 한 수업만 들어도 ${week.streak + 1}일째예요.`
      : '오늘 한 수업으로 다시 시작해 볼까요?';
  return (
    <Card className="my-learning-card" size="sm">
      <Card.Body className="my-learning-card-body">
        <h3 className="my-learning-card-title">연속 학습</h3>
        <Stat
          bare
          size="sm"
          items={[{ id: 'streak', title: <span className="nw-sr-only">연속 학습</span>, value: `${week.streak}일`, description: message, figure: <Icon name="flame" size={22} /> }]}
        />
        <p className="my-learning-card-foot">
          <Icon name="award" size={14} aria-hidden="true" />
          {week.streak > 0 && week.streak >= week.best ? `지금이 최고 기록이에요 (${week.best}일)` : `최고 기록 ${week.best}일`}
        </p>
      </Card.Body>
    </Card>
  );
}

export function WeekTimeCard({ week }: { week: WeekSummary }) {
  const past = week.days.filter((day) => !day.ahead);
  const average = Math.round(week.minutes / Math.max(1, past.length));
  const top = Math.max(30, ...week.days.map((day) => day.minutes));
  const change = week.lastWeek ? ((week.minutes - week.lastWeek) / week.lastWeek) * 100 : 0;
  return (
    <Card className="my-learning-card" size="sm">
      <Card.Body className="my-learning-card-body">
        <h3 className="my-learning-card-title">이번 주 학습 시간</h3>
        <Stat
          bare
          size="sm"
          items={[
            {
              id: 'week',
              title: <span className="nw-sr-only">이번 주 학습 시간</span>,
              value: minutesText(week.minutes),
              description: `하루 평균 ${minutesText(average)}`,
              delta: week.lastWeek ? { value: change, format: 'percent', digits: 0, label: '지난주 같은 요일까지 대비' } : undefined,
            },
          ]}
        />
        <ol className="my-learning-bars" aria-label="요일별 학습 시간">
          {week.days.map((day, index) => (
            <li
              key={day.label}
              className="my-learning-bar"
              data-today={day.today || undefined}
              data-ahead={day.ahead || undefined}
              style={{ '--_h': day.minutes / top, '--i': index } as CSSProperties}
            >
              <span className="my-learning-bar-fill" aria-hidden="true" />
              <span className="my-learning-bar-label" aria-hidden="true">
                {day.label}
              </span>
              <span className="nw-sr-only">
                {day.label}요일{day.today ? '(오늘)' : ''} {day.ahead ? '아직 오지 않음' : minutesText(day.minutes)}
              </span>
            </li>
          ))}
        </ol>
      </Card.Body>
    </Card>
  );
}

/* ---- 이어서 학습하기 ---------------------------------------------------------- */

export function ContinueCard({ item, titleId }: { item: MyCourse | null; titleId: string }) {
  if (!item)
    return (
      <section className="my-learning-continue is-empty" aria-labelledby={titleId}>
        <h2 id={titleId} className="nw-sr-only">
          이어서 학습하기
        </h2>
        <EmptyState
          size="sm"
          variant="dashed"
          icon={<Icon name="graduation-cap" />}
          title="이어서 들을 강의가 없어요"
          description="새 강의를 골라 다음 배움을 시작해 보세요."
          actions={
            <Button as="a" href={courseHref.catalog()} color="primary" size="sm">
              강의 둘러보기
            </Button>
          }
        />
      </section>
    );
  const { course, record, progress } = item;
  const next = progress.next;
  const started = progress.done > 0;
  return (
    <section className="my-learning-continue" aria-labelledby={titleId}>
      <a href={courseHref.detail(course.id)} className="my-learning-continue-media" tabIndex={-1} aria-hidden="true">
        <ThumbArt tone={course.tone} icon={course.icon} ratio="wide" iconSize={40} />
      </a>
      <div className="my-learning-continue-body">
        <h2 id={titleId} className="my-learning-eyebrow">
          {started ? '이어서 학습하기' : '학습 시작하기'}
        </h2>
        <h3 className="my-learning-continue-title">
          <a href={courseHref.detail(course.id)}>{course.title}</a>
        </h3>
        {next && (
          <p className="my-learning-continue-next">
            <Icon name={courseKindIcon[next.lecture.kind]} size={14} aria-hidden="true" />
            <span className="my-learning-muted">{started ? '다음 수업' : '첫 수업'}</span>
            <strong>{next.lecture.title}</strong>
            <span className="my-learning-muted">
              {courseKindLabel[next.lecture.kind]} · {durationText(next.lecture.seconds)}
            </span>
          </p>
        )}
        <Progress value={progress.percent} size="sm" layout="inline" showValue label={`진도 ${progress.done}/${progress.total}`} className="my-learning-progress" />
        <p className="my-learning-muted my-learning-continue-meta">
          {record.lastAt ? `마지막 학습 ${relativeTime(record.lastAt)}` : '아직 시작하지 않았어요'} · 남은 시간 {durationText(progress.secondsLeft)}
        </p>
      </div>
      <Button as="a" href={courseHref.player()} color="primary" size="lg" leftIcon={<Icon name="play" size={16} />} className="my-learning-continue-go" onClick={() => touchCourse(course.id)}>
        {started ? '이어서 학습하기' : '첫 수업 듣기'}
      </Button>
    </section>
  );
}

/* ---- 내 강의 한 줄 ------------------------------------------------------------ */

export interface CourseRowActions {
  onRate: () => void;
  onHide: (hidden: boolean) => void;
  onRefund: () => void;
  onCancelRefund: () => void;
  onCancel: () => void;
}

export function CourseRow({ item, moreId, headingId, actions }: { item: MyCourse; moreId: string; headingId: string; actions: CourseRowActions }) {
  const { course, record, progress } = item;
  const free = isFree(course);
  const menu: DropdownItem[] = [
    { key: 'detail', label: '강의 소개 보기', icon: <Icon name="book-open" size={14} />, href: courseHref.detail(course.id) },
    { key: 'rate', label: record.rating ? '평가 고치기' : '강의 평가하기', icon: <Icon name="star" size={14} />, onClick: actions.onRate },
    record.hidden
      ? { key: 'show', label: '다시 보이기', icon: <Icon name="eye" size={14} />, onClick: () => actions.onHide(false) }
      : { key: 'hide', label: '목록에서 숨기기', icon: <Icon name="eye-off" size={14} />, onClick: () => actions.onHide(true) },
    { key: 'divider', type: 'divider' },
    free
      ? { key: 'cancel', label: '수강 취소', icon: <Icon name="x" size={14} />, onClick: actions.onCancel }
      : record.refund
        ? { key: 'refund-cancel', label: '환불 요청 취소', icon: <Icon name="undo-2" size={14} />, onClick: actions.onCancelRefund }
        : { key: 'refund', label: '환불 요청', icon: <Icon name="receipt" size={14} />, onClick: actions.onRefund },
  ];
  const certificate = () => downloadCertificate(course, record);

  return (
    <article className="my-learning-course" data-hidden={record.hidden || undefined} aria-labelledby={headingId}>
      <a href={courseHref.detail(course.id)} className="my-learning-course-thumb" tabIndex={-1} aria-hidden="true">
        <ThumbArt tone={course.tone} icon={course.icon} ratio="wide" iconSize={26} />
      </a>
      <div className="my-learning-course-body">
        <div className="my-learning-course-badges">
          {progress.completed && (
            <Badge size="sm" color="success" variant="soft">
              <Icon name="circle-check" size={12} />
              수료
            </Badge>
          )}
          {!progress.completed && progress.done === 0 && (
            <Badge size="sm" variant="outline">
              시작 전
            </Badge>
          )}
          {record.refund && (
            <Badge size="sm" color="warning" variant="soft">
              환불 검토 중
            </Badge>
          )}
          {record.hidden && (
            <Badge size="sm" variant="soft">
              <Icon name="eye-off" size={12} />
              숨김
            </Badge>
          )}
        </div>
        <h3 id={headingId} className="my-learning-course-title">
          <a href={courseHref.detail(course.id)}>{course.title}</a>
        </h3>
        <p className="my-learning-muted my-learning-course-by">{course.instructor.name}</p>
        <Progress
          value={progress.percent}
          size="sm"
          color={progress.completed ? 'success' : 'primary'}
          layout="inline"
          showValue
          label={`진도 ${progress.done}/${progress.total}`}
          className="my-learning-progress"
        />
        {progress.next ? (
          <p className="my-learning-course-next">
            <Icon name={courseKindIcon[progress.next.lecture.kind]} size={12} aria-hidden="true" />
            <span className="my-learning-muted">{progress.done ? '다음' : '첫 수업'}</span>
            <span className="my-learning-course-lecture">{progress.next.lecture.title}</span>
          </p>
        ) : (
          <p className="my-learning-course-next">
            <Icon name="award" size={12} aria-hidden="true" />
            <span className="my-learning-muted">{record.completedAt ? `${shortDate(record.completedAt)} 수료` : '수료'}</span>
            {record.rating ? (
              <span className="my-learning-course-rating">
                <Icon name="star" size={12} fill="currentColor" aria-hidden="true" />내 평점 {record.rating}
              </span>
            ) : null}
          </p>
        )}
        <p className="my-learning-muted my-learning-course-meta">
          {record.lastAt ? `마지막 학습 ${relativeTime(record.lastAt)}` : `${shortDate(record.enrolledAt)} 신청 · 아직 시작 전`}
          {!progress.completed && progress.secondsLeft > 0 && ` · 남은 시간 ${durationText(progress.secondsLeft)}`}
        </p>
      </div>
      <div className="my-learning-course-actions">
        {progress.completed ? (
          <>
            <Button size="sm" variant="surface" leftIcon={<Icon name="download" size={14} />} onClick={certificate} aria-label={`${course.title} 수료증 내려받기`}>
              수료증
            </Button>
            <Button as="a" href={courseHref.player()} size="sm" variant="ghost" onClick={() => touchCourse(course.id)}>
              다시 보기
            </Button>
          </>
        ) : (
          <Button as="a" href={courseHref.player()} size="sm" color="primary" leftIcon={<Icon name="play" size={14} />} onClick={() => touchCourse(course.id)}>
            {progress.done ? '이어서 학습' : '학습 시작'}
          </Button>
        )}
        <Dropdown
          align="end"
          size="sm"
          items={menu}
          trigger={
            <Button as="div" role="button" tabIndex={0} id={moreId} size="sm" variant="ghost" shape="square" aria-label={`${course.title} 더 보기`}>
              <Icon name="ellipsis" size={16} />
            </Button>
          }
        />
      </div>
    </article>
  );
}

/* ---- 옆 칸 ------------------------------------------------------------------ */

async function downloadCertificate(course: CatalogCourse, record: LearningRecord) {
  const completedAt = record.completedAt ?? Date.now();
  try {
    const pdf = await certificatePdf({ name: LEARNER.name, course, completedAt, serial: certificateSerial(course, completedAt) });
    downloadFile(`수료증-${course.id}.pdf`, pdf, 'application/pdf');
    notify.success('수료증을 내려받았어요.', { autoClose: 2400 });
  } catch {
    notify.error('수료증을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }
}

export function CertificateCard({ items, titleId }: { items: MyCourse[]; titleId: string }) {
  const sorted = [...items].sort((a, b) => (b.record.completedAt ?? 0) - (a.record.completedAt ?? 0));
  return (
    <Card className="my-learning-card my-learning-side-card" size="sm">
      <Card.Body className="my-learning-card-body">
        <h2 id={titleId} className="my-learning-side-title">
          수료증
          {sorted.length > 0 && <span className="my-learning-muted">{sorted.length}</span>}
        </h2>
        {sorted.length ? (
          <ul className="my-learning-certs" aria-labelledby={titleId}>
            {sorted.map(({ course, record }) => (
              <li key={course.id}>
                <Attachment
                  size="md"
                  tone="success"
                  name={course.title}
                  meta={`${record.completedAt ? `${shortDate(record.completedAt)} 수료` : '수료'} · PDF`}
                  icon={<Icon name="award" size={18} />}
                  action={
                    <Button size="xs" variant="ghost" shape="square" aria-label={`${course.title} 수료증 내려받기`} onClick={() => downloadCertificate(course, record)}>
                      <Icon name="download" size={14} />
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState size="sm" variant="soft" icon={<Icon name="award" />} title="아직 수료증이 없어요" description="강의의 모든 수업을 들으면 수료증이 여기에 생겨요." />
        )}
      </Card.Body>
    </Card>
  );
}

export function RecentCard({ learning, titleId, now }: { learning: LearningState; titleId: string; now: number }) {
  const entries = [
    ...learning.notes.map((note) => ({ kind: 'note' as const, id: note.id, courseId: note.courseId, lectureId: note.lectureId, text: note.text, at: note.at, answers: 0 })),
    ...learning.questions.map((question) => ({ kind: 'question' as const, id: question.id, courseId: question.courseId, lectureId: question.lectureId, text: question.title, at: question.at, answers: question.answers })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 4);
  return (
    <Card className="my-learning-card my-learning-side-card" size="sm">
      <Card.Body className="my-learning-card-body">
        <h2 id={titleId} className="my-learning-side-title">
          최근 노트 · 질문
        </h2>
        {entries.length ? (
          <List
            aria-labelledby={titleId}
            className="my-learning-recent"
            items={entries.map((entry) => ({
              id: entry.id,
              leading: <Icon name={entry.kind === 'note' ? 'sticky-note' : 'circle-help'} size={16} aria-hidden="true" />,
              content: (
                <a href={courseHref.player()} className="my-learning-recent-link">
                  <span className="nw-sr-only">{entry.kind === 'note' ? '노트: ' : '질문: '}</span>
                  {entry.text}
                </a>
              ),
              wrapped: (
                <span className="my-learning-muted">
                  {findCourse(entry.courseId)?.title} · {lectureTitle(entry.courseId, entry.lectureId).split(' — ')[0]} · {relativeTime(entry.at, now)}
                </span>
              ),
              trailing:
                entry.kind === 'question' ? (
                  entry.answers ? (
                    <Badge size="sm" color="success" variant="soft">
                      답변 {entry.answers}
                    </Badge>
                  ) : (
                    <Badge size="sm" variant="outline">
                      답변 대기
                    </Badge>
                  )
                ) : undefined,
            }))}
          />
        ) : (
          <EmptyState size="sm" variant="soft" icon={<Icon name="sticky-note" />} title="노트와 질문이 없어요" description="수업을 들으며 남긴 노트와 질문이 여기에 모여요." />
        )}
      </Card.Body>
    </Card>
  );
}
