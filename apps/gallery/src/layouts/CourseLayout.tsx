import './course.css';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Accordion,
  AutoHeight,
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterBar,
  Icon,
  IconTile,
  Input,
  Progress,
  RadialProgress,
  Select,
  ShortcutList,
  SlidingNumber,
  Tabs,
  Textarea,
  Toggle,
  Tooltip,
} from '@neowave/core';
import type { ShortcutItem } from '@neowave/core';
import { notify } from '../shared/toast';
import {
  courseInfo,
  courseKindIcon,
  courseKindLabel,
  courseResources,
  initialCourseNotes,
  initialCourseQuestions,
  initialCourseSections,
  type CourseNote,
  type CourseQuestion,
  type CourseResource,
  type CourseSection,
} from './course-data';
import { CoursePlayer, type CoursePlayerHandle } from './course-player';
import { CourseSite, courseHref } from './course-site';
import { fieldLabel } from './course-catalog-data';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { downloadFile } from '../shared/download';
import { formatNumber } from '../shared/format';
import { newId } from '../shared/ids';
import { duration, durationText, relativeTime } from '../shared/time';

/* ---- helpers ---------------------------------------------------------------------- */

/** 이 화면이 재생하는 강의 — 강의 목록 · 상세의 'design-system'과 같은 강의(커리큘럼을 그대로 쓴다) */
const PLAYER_COURSE = 'design-system';

/** 자료 종류마다 분류색 — 상태색은 받기 실패에만 남긴다 */
const RESOURCE_CATEGORY: Record<CourseResource['kind'], 1 | 2 | 3 | 4 | 5 | 6> = { pdf: 4, zip: 2, fig: 5, link: 3 };

type Download = { state: 'loading' | 'done' | 'error'; progress: number };

const SHORTCUTS: ShortcutItem[] = [
  { label: '재생 · 일시정지', keys: ['Space', 'K'] },
  { label: '5초 뒤로 · 앞으로', keys: ['←', '→'], between: '·' },
  { label: '10초 뒤로 · 앞으로', keys: ['J', 'L'], between: '·' },
  { label: '자막 켜기 · 끄기', keys: ['C'] },
  { label: '전체 화면', keys: ['F'] },
  { label: '0%–90% 위치로', keys: ['0', '9'], between: '–' },
];

/* ---- layout ------------------------------------------------------------------------ */

export function CourseLayout() {
  const baseId = useId();
  const player = useRef<CoursePlayerHandle>(null);
  const [sections, setSections] = useState<CourseSection[]>(initialCourseSections);
  const [lessonId, setLessonId] = useState('2-3');
  const [resume, setResume] = useState<Record<string, number>>({ '2-3': 312 });
  const [second, setSecond] = useState(312);
  const [playing, setPlaying] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [tab, setTab] = useState('overview');
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(['s2']));
  const [celebrate, setCelebrate] = useState(0);
  const [rate, setRate] = useState('1');
  const [captions, setCaptions] = useState(true);
  const [retried, setRetried] = useState<Set<string>>(() => new Set());
  const [announcement, announce] = useAnnouncer();

  const [notes, setNotes] = useState<CourseNote[]>(initialCourseNotes);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteScope, setNoteScope] = useState('lesson');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [freshNote, setFreshNote] = useState<string | null>(null);

  const [questions, setQuestions] = useState<CourseQuestion[]>(initialCourseQuestions);
  const [qQuery, setQQuery] = useState('');
  const [qSort, setQSort] = useState('votes');
  const [qScope, setQScope] = useState('lesson');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['q2']));
  const [askOpen, setAskOpen] = useState(false);
  const [askTitle, setAskTitle] = useState('');
  const [askBody, setAskBody] = useState('');
  const [askError, setAskError] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});

  const [downloads, setDownloads] = useState<Record<string, Download>>({});
  const failed = useRef(new Set<string>());
  const timers = useRef(new Set<number>());
  const noteInput = useRef<HTMLTextAreaElement>(null);

  /* ---- derived ---- */
  const flat = useMemo(
    () =>
      sections.flatMap((section, sectionIndex) =>
        section.lessons.map((lesson, lessonIndex) => ({ lesson, section, sectionIndex, lessonIndex })),
      ),
    [sections],
  );
  const position = flat.findIndex((item) => item.lesson.id === lessonId);
  const current = flat[position];
  const lesson = current.lesson;
  const next = flat[position + 1]?.lesson;
  const previous = flat[position - 1]?.lesson;
  const total = flat.length;
  const done = flat.filter((item) => item.lesson.completed).length;
  const percent = Math.round((done / total) * 100);
  const totalTime = flat.reduce((sum, item) => sum + item.lesson.duration, 0);
  const sectionLabel = `${current.sectionIndex + 1}장 · ${current.section.title}`;
  const lessonNumber = `${current.sectionIndex + 1}-${current.lessonIndex + 1}`;

  const lessonTitle = (id: string) => flat.find((item) => item.lesson.id === id)?.lesson.title ?? '';
  const visibleNotes = notes
    .filter((note) => noteScope === 'all' || note.lessonId === lessonId)
    .sort((a, b) => (a.lessonId === b.lessonId ? a.at - b.at : a.lessonId.localeCompare(b.lessonId)));
  const lessonNotes = notes.filter((note) => note.lessonId === lessonId).length;

  const needle = qQuery.trim().toLowerCase();
  const visibleQuestions = questions
    .filter((question) => qScope === 'all' || question.lessonId === lessonId)
    .filter((question) => !needle || `${question.title} ${question.body}`.toLowerCase().includes(needle))
    .filter((question) => qSort !== 'unanswered' || question.answers.length === 0)
    .sort((a, b) => (qSort === 'votes' ? b.votes - a.votes : b.at - a.at));
  const lessonQuestions = questions.filter((question) => question.lessonId === lessonId).length;

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearInterval(timer));
  }, []);

  /* ---- progress ---- */
  function setCompleted(id: string, completed: boolean, auto = false) {
    const target = flat.find((item) => item.lesson.id === id)?.lesson;
    if (!target || target.completed === completed) return;
    setSections((currentSections) =>
      currentSections.map((section) => ({
        ...section,
        lessons: section.lessons.map((item) => (item.id === id ? { ...item, completed } : item)),
      })),
    );
    const nextDone = done + (completed ? 1 : -1);
    const nextPercent = Math.round((nextDone / total) * 100);
    if (completed) {
      if (id === lessonId) setCelebrate((value) => value + 1);
      notify.success(`‘${target.title}’ 완료 · 진도 ${nextPercent}%`, { autoClose: 2600 });
      announce(`${auto ? '끝까지 시청해 ' : ''}‘${target.title}’ 강의를 완료했습니다. 전체 진도 ${nextPercent}%.`);
    } else announce(`‘${target.title}’ 강의를 완료하지 않은 상태로 바꿨습니다. 전체 진도 ${nextPercent}%.`);
  }

  const openLesson = useCallback(
    (id: string) => {
      setResume((currentResume) => ({ ...currentResume, [lessonId]: player.current?.time() ?? 0 }));
      setLessonId(id);
      const section = initialCourseSections.find((item) => item.lessons.some((entry) => entry.id === id));
      if (section) setOpenSections((currentOpen) => new Set(currentOpen).add(section.id));
      setEditing(null);
      announce(`강의를 열었습니다: ${initialCourseSections.flatMap((item) => item.lessons).find((entry) => entry.id === id)?.title}`);
    },
    [lessonId],
  );

  const onEnded = useCallback(() => {
    setResume((currentResume) => ({ ...currentResume, [lessonId]: 0 }));
    setCompleted(lessonId, true, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, done]);

  /* ---- notes ---- */
  function addNote() {
    const text = noteDraft.trim();
    if (!text) return;
    const note: CourseNote = { id: newId('note'), lessonId, at: second, text, created: Date.now() };
    setNotes((currentNotes) => [...currentNotes, note]);
    setNoteDraft('');
    setFreshNote(note.id);
    announce(`${duration(second)}에 노트를 남겼습니다.`);
  }

  /* ---- Q&A ---- */
  function vote(id: string) {
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) =>
        question.id === id
          ? { ...question, voted: !question.voted, votes: question.votes + (question.voted ? -1 : 1) }
          : question,
      ),
    );
  }
  function toggleQuestion(id: string) {
    setExpanded((currentExpanded) => {
      const nextExpanded = new Set(currentExpanded);
      if (nextExpanded.has(id)) nextExpanded.delete(id);
      else nextExpanded.add(id);
      return nextExpanded;
    });
  }
  function ask() {
    if (askTitle.trim().length < 5) {
      setAskError('제목을 5자 이상 입력하세요.');
      return;
    }
    const question: CourseQuestion = {
      id: newId('q'),
      lessonId,
      author: '나',
      initials: 'ME',
      title: askTitle.trim(),
      body: askBody.trim(),
      at: Date.now(),
      votes: 0,
      voted: false,
      answers: [],
    };
    setQuestions((currentQuestions) => [question, ...currentQuestions]);
    setQSort('recent');
    setQQuery('');
    setAskOpen(false);
    setAskTitle('');
    setAskBody('');
    setAskError('');
    announce('질문을 올렸습니다. 강사가 답하면 알려 드립니다.');
  }
  function answer(id: string) {
    const text = (answerDrafts[id] ?? '').trim();
    if (!text) return;
    setQuestions((currentQuestions) =>
      currentQuestions.map((question) =>
        question.id === id
          ? { ...question, answers: [...question.answers, { id: newId('a'), author: '나', initials: 'ME', text, at: Date.now() }] }
          : question,
      ),
    );
    setAnswerDrafts((currentDrafts) => ({ ...currentDrafts, [id]: '' }));
    announce('답변을 남겼습니다.');
  }

  /* ---- resources ---- */
  function download(resource: CourseResource) {
    setDownloads((current) => ({ ...current, [resource.id]: { state: 'loading', progress: 0 } }));
    const fail = resource.failsOnce && !failed.current.has(resource.id);
    const timer = window.setInterval(() => {
      setDownloads((current) => {
        const entry = current[resource.id];
        if (!entry || entry.state !== 'loading') {
          window.clearInterval(timer);
          return current;
        }
        const progress = Math.min(100, entry.progress + 18);
        if (fail && progress >= 54) {
          window.clearInterval(timer);
          return { ...current, [resource.id]: { state: 'error', progress } };
        }
        if (progress >= 100) {
          window.clearInterval(timer);
          return { ...current, [resource.id]: { state: 'done', progress } };
        }
        return { ...current, [resource.id]: { state: 'loading', progress } };
      });
    }, 120);
    timers.current.add(timer);
    if (fail) failed.current.add(resource.id);
  }
  // 상태가 바뀐 뒤 실제 파일을 내려주거나 링크를 복사하고 알린다
  const finished = useRef(new Set<string>());
  useEffect(() => {
    Object.entries(downloads).forEach(([id, entry]) => {
      const key = `${id}:${entry.state}`;
      if (entry.state === 'loading' || finished.current.has(key)) return;
      finished.current.add(key);
      const resource = courseResources.find((item) => item.id === id);
      if (!resource) return;
      if (entry.state === 'error') {
        announce(`${resource.name}: 연결하지 못했습니다. 다시 시도하세요.`);
        finished.current.delete(`${id}:done`);
        return;
      }
      if (resource.kind === 'link') {
        void copyWithToast('https://github.com/neowave/course-tokens', { ok: '저장소 주소를 복사했습니다.' }).then((ok) => {
          if (ok) {
            announce(`${resource.name} 주소를 복사했습니다.`);
            return;
          }
          // 복사하지 못했으면 '복사됨'을 거두고 버튼으로 돌려 다시 누를 수 있게 한다
          finished.current.delete(`${id}:done`);
          setDownloads((current) => {
            const next = { ...current };
            delete next[id];
            return next;
          });
        });
      } else {
        downloadFile(`${resource.name}.txt`, `${resource.name}\n${courseInfo.title} 강의 자료 (예제 파일)`, 'text/plain');
        announce(`${resource.name} 내려받기를 마쳤습니다.`);
      }
      finished.current.delete(`${id}:error`);
    });
  }, [downloads]);

  /* ---- render: tabs ---- */
  const overview = (
    <div className="course-overview">
      <p className="course-summary">{lesson.summary}</p>
      <div className="course-overview-grid">
        <section aria-labelledby={`${baseId}-goals`}>
          <h3 id={`${baseId}-goals`} className="course-h3">
            이 강의에서 배우는 것
          </h3>
          <ul className="course-goals">
            {lesson.goals.map((goal) => (
              <li key={goal}>
                <Icon name="check" size={16} aria-hidden="true" />
                {goal}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby={`${baseId}-chapters`}>
          <h3 id={`${baseId}-chapters`} className="course-h3">
            챕터
          </h3>
          <ol className="course-chapters">
            {lesson.chapters.map((chapter) => {
              const active = second >= chapter.at && !lesson.chapters.some((other) => other.at > chapter.at && second >= other.at);
              return (
                <li key={chapter.at}>
                  <button
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => player.current?.seek(chapter.at)}
                  >
                    <span className="course-stamp">{duration(chapter.at)}</span>
                    {chapter.title}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
      <section className="course-instructor" aria-labelledby={`${baseId}-instructor`}>
        <Avatar size="sm" initials={courseInfo.instructor.initials} color="primary" aria-hidden="true" />
        <div>
          <h3 id={`${baseId}-instructor`}>{courseInfo.instructor.name}</h3>
          <p>{courseInfo.instructor.title}</p>
          <ul className="course-stats">
            <li>
              <Icon name="star" size={14} aria-hidden="true" />
              평점 {courseInfo.rating} ({formatNumber(courseInfo.reviews)})
            </li>
            <li>
              <Icon name="users" size={14} aria-hidden="true" />
              수강생 {formatNumber(courseInfo.students)}명
            </li>
            <li>
              <Icon name="clock" size={14} aria-hidden="true" />총 {total}강 · {durationText(totalTime)}
            </li>
          </ul>
        </div>
      </section>
      <section aria-labelledby={`${baseId}-keys`}>
        <h3 id={`${baseId}-keys`} className="course-h3">
          플레이어 단축키
        </h3>
        <ShortcutList items={SHORTCUTS} size="sm" />
      </section>
    </div>
  );

  const notesPanel = (
    <div className="course-notes">
      <form
        className="course-note-form"
        onSubmit={(event) => {
          event.preventDefault();
          addNote();
        }}
      >
        <label htmlFor={`${baseId}-note`} className="course-note-label">
          <Icon name="clock" size={14} aria-hidden="true" />
          <span>
            <strong>{duration(second)}</strong>에 노트 추가
          </span>
        </label>
        <Textarea
          ref={noteInput}
          id={`${baseId}-note`}
          block
          rows={2}
          size="sm"
          value={noteDraft}
          placeholder="이 장면에서 기억할 내용을 적어 두세요 · Ctrl+Enter로 저장"
          onChange={(event) => setNoteDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              addNote();
            }
          }}
        />
        <div className="course-note-actions">
          <Select
            size="sm"
            fit
            aria-label="노트 범위"
            value={noteScope}
            onChange={(event) => setNoteScope(event.target.value)}
            options={[
              { value: 'lesson', label: '이 강의 노트' },
              { value: 'all', label: '모든 강의 노트' },
            ]}
          />
          <Button type="submit" size="sm" color="primary" disabled={!noteDraft.trim()}>
            노트 저장
          </Button>
        </div>
      </form>
      {visibleNotes.length ? (
        <ol className="course-note-list">
          {visibleNotes.map((note) => (
            <li key={note.id} className="course-note" data-fresh={freshNote === note.id || undefined}>
              <button
                type="button"
                className="course-stamp-button"
                aria-label={`${note.lessonId === lessonId ? '' : `${lessonTitle(note.lessonId)} 강의의 `}${duration(note.at)}로 이동`}
                onClick={() => {
                  if (note.lessonId !== lessonId) {
                    openLesson(note.lessonId);
                    setResume((currentResume) => ({ ...currentResume, [note.lessonId]: note.at }));
                  } else player.current?.seek(note.at);
                }}
              >
                <Icon name="play" size={12} aria-hidden="true" />
                {duration(note.at)}
              </button>
              <div className="course-note-body">
                {noteScope === 'all' && <span className="course-note-lesson">{lessonTitle(note.lessonId)}</span>}
                {editing?.id === note.id ? (
                  <form
                    className="course-note-edit"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const text = editing.text.trim();
                      if (text) setNotes((currentNotes) => currentNotes.map((item) => (item.id === note.id ? { ...item, text } : item)));
                      setEditing(null);
                      announce('노트를 고쳤습니다.');
                    }}
                  >
                    <Input
                      size="sm"
                      autoFocus
                      value={editing.text}
                      aria-label="노트 고치기"
                      onChange={(event) => setEditing({ id: note.id, text: event.target.value })}
                      onKeyDown={(event) => event.key === 'Escape' && setEditing(null)}
                    />
                    <Button type="submit" size="sm" variant="soft">
                      저장
                    </Button>
                  </form>
                ) : (
                  <p>{note.text}</p>
                )}
                <small>{relativeTime(note.created)}</small>
              </div>
              {editing?.id !== note.id && (
                <div className="course-note-tools">
                  <Button
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label="노트 고치기"
                    onClick={() => setEditing({ id: note.id, text: note.text })}
                  >
                    <Icon name="pencil" size={14} />
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    shape="square"
                    aria-label="노트 삭제"
                    onClick={() => {
                      setNotes((currentNotes) => currentNotes.filter((item) => item.id !== note.id));
                      announce('노트를 삭제했습니다.');
                      noteInput.current?.focus();
                    }}
                  >
                    <Icon name="trash-2" size={14} />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          variant="dashed"
          icon={<Icon name="sticky-note" />}
          title="아직 노트가 없습니다"
          description="중요한 장면에서 노트를 남기면 시간과 함께 저장되어 언제든 그 장면으로 돌아갈 수 있어요."
        />
      )}
    </div>
  );

  const qaPanel = (
    <div className="course-qa">
      <FilterBar
        search={
          <Input
            size="sm"
            type="search"
            value={qQuery}
            aria-label="질문 검색"
            placeholder="질문 검색"
            leftIcon={<Icon name="search" size={16} />}
            onChange={(event) => setQQuery(event.target.value)}
          />
        }
        actions={
          <Button
            size="sm"
            color="primary"
            leftIcon={<Icon name="plus" size={14} />}
            aria-expanded={askOpen}
            onClick={() => setAskOpen(!askOpen)}
          >
            질문하기
          </Button>
        }
      >
        <Select
          size="sm"
          aria-label="질문 범위"
          value={qScope}
          onChange={(event) => setQScope(event.target.value)}
          options={[
            { value: 'lesson', label: '이 강의' },
            { value: 'all', label: '전체 강의' },
          ]}
        />
        <Select
          size="sm"
          aria-label="정렬"
          value={qSort}
          onChange={(event) => setQSort(event.target.value)}
          options={[
            { value: 'votes', label: '추천순' },
            { value: 'recent', label: '최신순' },
            { value: 'unanswered', label: '답변 없는 질문' },
          ]}
        />
      </FilterBar>
      <AutoHeight>
        {askOpen && (
          <form
            className="course-ask"
            onSubmit={(event) => {
              event.preventDefault();
              ask();
            }}
          >
            <label htmlFor={`${baseId}-ask-title`}>제목</label>
            <Input
              id={`${baseId}-ask-title`}
              size="sm"
              autoFocus
              value={askTitle}
              placeholder="무엇이 궁금한가요?"
              color={askError ? 'error' : undefined}
              aria-invalid={Boolean(askError)}
              aria-describedby={askError ? `${baseId}-ask-error` : undefined}
              onChange={(event) => {
                setAskTitle(event.target.value);
                setAskError('');
              }}
            />
            {askError && (
              <p id={`${baseId}-ask-error`} className="course-error" role="alert">
                {askError}
              </p>
            )}
            <label htmlFor={`${baseId}-ask-body`}>자세한 내용 (선택)</label>
            <Textarea
              id={`${baseId}-ask-body`}
              size="sm"
              block
              rows={3}
              value={askBody}
              placeholder={`${duration(second)} 장면에서 궁금한 점, 시도해 본 방법을 적어 주세요.`}
              onChange={(event) => setAskBody(event.target.value)}
            />
            <div className="course-ask-actions">
              <Button size="sm" variant="ghost" onClick={() => setAskOpen(false)}>
                취소
              </Button>
              <Button type="submit" size="sm" color="primary">
                질문 올리기
              </Button>
            </div>
          </form>
        )}
      </AutoHeight>
      <p className="course-qa-count" role="status">
        질문 {visibleQuestions.length}개
      </p>
      {visibleQuestions.length ? (
        <ul className="course-questions">
          {visibleQuestions.map((question) => {
            const open = expanded.has(question.id);
            const instructorAnswered = question.answers.some((item) => item.instructor);
            return (
              <li key={question.id} className="course-question">
                <Button
                  variant="surface"
                  size="sm"
                  stacked
                  className="course-vote"
                  pressed={question.voted}
                  aria-label={`추천 ${question.votes}개${question.voted ? ', 내가 추천함' : ''}`}
                  onClick={() => vote(question.id)}
                >
                  <Icon name="thumbs-up" size={16} aria-hidden="true" />
                  <SlidingNumber value={question.votes} />
                </Button>
                <div className="course-question-body">
                  <button
                    type="button"
                    className="course-question-toggle"
                    aria-expanded={open}
                    aria-controls={`${baseId}-answers-${question.id}`}
                    onClick={() => toggleQuestion(question.id)}
                  >
                    <strong>{question.title}</strong>
                    <Icon name="chevron-down" size={16} aria-hidden="true" />
                  </button>
                  {question.body && <p>{question.body}</p>}
                  <div className="course-question-meta">
                    <Avatar size="2xs" initials={question.initials} color="neutral" aria-hidden="true" />
                    <span>{question.author}</span>
                    <span aria-hidden="true">·</span>
                    <span>{relativeTime(question.at)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lessonTitle(question.lessonId)}</span>
                    <span className="course-answer-count" data-empty={question.answers.length === 0 || undefined}>
                      <Icon name="message-circle" size={13} aria-hidden="true" />
                      답변 {question.answers.length}
                    </span>
                    {instructorAnswered && (
                      <Badge size="xs" color="primary">
                        강사 답변
                      </Badge>
                    )}
                  </div>
                  <AutoHeight>
                    <div
                      id={`${baseId}-answers-${question.id}`}
                      className="course-answers"
                      hidden={!open}
                    >
                      {question.answers.length === 0 && (
                        <EmptyState size="sm" align="start" className="course-answers-empty" description="아직 답변이 없습니다. 먼저 답해 보세요." />
                      )}
                      {question.answers.map((item) => (
                        <div key={item.id} className="course-answer" data-instructor={item.instructor || undefined}>
                          <Avatar
                            size="2xs"
                            initials={item.initials}
                            color={item.instructor ? 'primary' : 'neutral'}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="course-answer-head">
                              <strong>{item.author}</strong>
                              {item.instructor && (
                                <Badge size="xs" color="primary">
                                  강사
                                </Badge>
                              )}
                              <span>{relativeTime(item.at)}</span>
                            </p>
                            <p>{item.text}</p>
                          </div>
                        </div>
                      ))}
                      <form
                        className="course-answer-form"
                        onSubmit={(event) => {
                          event.preventDefault();
                          answer(question.id);
                        }}
                      >
                        <Input
                          size="sm"
                          value={answerDrafts[question.id] ?? ''}
                          aria-label={`‘${question.title}’에 답변`}
                          placeholder="답변 쓰기"
                          onChange={(event) => setAnswerDrafts((current) => ({ ...current, [question.id]: event.target.value }))}
                        />
                        <Button type="submit" size="sm" variant="soft" disabled={!(answerDrafts[question.id] ?? '').trim()}>
                          답변
                        </Button>
                      </form>
                    </div>
                  </AutoHeight>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          role="status"
          variant="dashed"
          icon={<Icon name="circle-help" />}
          title="조건에 맞는 질문이 없습니다"
          description="검색어나 정렬을 바꾸거나, 궁금한 점을 직접 질문해 보세요."
        />
      )}
    </div>
  );

  const resourcesPanel = (
    <ul className="course-resources">
      {courseResources.map((resource) => {
        const entry = downloads[resource.id];
        const icon = resource.kind === 'pdf' ? 'file' : resource.kind === 'fig' ? 'pen-tool' : resource.kind === 'zip' ? 'package' : 'link';
        return (
          <li key={resource.id} className="course-resource" data-state={entry?.state}>
            <IconTile
              name={entry?.state === 'error' ? 'triangle-alert' : icon}
              size="md"
              tone={entry?.state === 'error' ? 'error' : undefined}
              category={entry?.state === 'error' ? undefined : RESOURCE_CATEGORY[resource.kind]}
            />
            <span className="course-resource-meta">
              <strong>{resource.name}</strong>
              {entry?.state === 'loading' ? (
                <Progress size="xs" value={entry.progress} max={100} color="primary" aria-label={`${resource.name} ${entry.progress}%`} />
              ) : entry?.state === 'error' ? (
                <small role="alert">연결하지 못했습니다. 잠시 후 다시 시도하세요.</small>
              ) : (
                <small>
                  {resource.kind === 'link' ? '외부 링크' : resource.kind.toUpperCase()} · {resource.size}
                </small>
              )}
            </span>
            {entry?.state === 'done' ? (
              <span className="course-resource-done">
                <Icon name="circle-check" size={16} aria-hidden="true" />
                {resource.kind === 'link' ? '복사됨' : '받음'}
              </span>
            ) : (
              <Button
                size="sm"
                variant={entry?.state === 'error' ? 'soft' : 'outline'}
                color={entry?.state === 'error' ? 'error' : undefined}
                loading={entry?.state === 'loading'}
                leftIcon={<Icon name={entry?.state === 'error' ? 'refresh-cw' : resource.kind === 'link' ? 'copy' : 'download'} size={14} />}
                aria-label={`${resource.name} ${entry?.state === 'error' ? '다시 시도' : resource.kind === 'link' ? '주소 복사' : '내려받기'}`}
                onClick={() => download(resource)}
              >
                {entry?.state === 'error' ? '다시 시도' : resource.kind === 'link' ? '주소 복사' : '받기'}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );

  /* ---- render ---- */
  return (
    <CourseSite current="player">
      <div className="course">
        <header className="course-top">
          <Tooltip content="강의 상세로" placement="bottom">
            <Button as="a" href={courseHref.detail(PLAYER_COURSE)} variant="ghost" size="sm" shape="square" aria-label="강의 상세로">
              <Icon name="chevron-left" size={18} />
            </Button>
          </Tooltip>
          <div className="course-top-title">
            <small>
              {fieldLabel('design')} · 강사 {courseInfo.instructor.name}
            </small>
            <h1>
              <a href={courseHref.detail(PLAYER_COURSE)}>{courseInfo.title}</a>
            </h1>
          </div>
          <div className="course-top-progress">
            <RadialProgress value={percent} size="2.75rem" thickness="4px" color="primary" aria-label={`전체 진도 ${percent}%`}>
              <span className="course-top-percent">
                <SlidingNumber value={percent} />%
              </span>
            </RadialProgress>
            <span>
              <strong>
                {done}/{total}
              </strong>{' '}
              강의 완료
            </span>
          </div>
          <Tooltip content={percent === 100 ? '수료증을 내려받을 수 있습니다' : '모든 강의를 마치면 받을 수 있습니다'} placement="left">
            <Button
              size="sm"
              variant={percent === 100 ? 'solid' : 'outline'}
              color={percent === 100 ? 'primary' : undefined}
              leftIcon={<Icon name="badge" size={14} />}
              aria-disabled={percent < 100}
              className="course-certificate"
              onClick={() => {
                if (percent === 100) notify.success('수료증을 발급했습니다.');
                else announce(`수료까지 ${total - done}개 강의가 남았습니다.`);
              }}
            >
              수료증
            </Button>
          </Tooltip>
        </header>

        <div className="course-body">
          <section className="course-player-area" aria-label="강의 영상">
            <CoursePlayer
              key={lesson.id}
              ref={player}
              rate={rate}
              onRate={setRate}
              captions={captions}
              onCaptions={setCaptions}
              retried={retried.has(lesson.id)}
              onRetry={() => setRetried((current) => new Set(current).add(lesson.id))}
              lesson={lesson}
              sectionLabel={sectionLabel}
              next={next ? { id: next.id, title: next.title } : undefined}
              previous={previous ? { id: previous.id, title: previous.title } : undefined}
              autoplay={autoplay}
              startAt={resume[lesson.id] ?? 0}
              onSecond={setSecond}
              onEnded={onEnded}
              onNavigate={openLesson}
              onAnnounce={announce}
              onPlaying={setPlaying}
            />
          </section>

          <aside className="course-curriculum" aria-labelledby={`${baseId}-curriculum`}>
            <header className="course-curriculum-head">
              <div className="course-curriculum-title">
                <h2 id={`${baseId}-curriculum`}>강의 목차</h2>
                <Toggle size="xs" label="자동 재생" checked={autoplay} onChange={(event) => setAutoplay(event.target.checked)} />
              </div>
              <Progress value={done} max={total} size="sm" color="primary" aria-label={`전체 진도 ${percent}%`} />
              <p>
                {total}개 중 <strong>{done}개</strong> 완료 · {durationText(totalTime)}
              </p>
            </header>
            <Accordion
              variant="flush"
              headingLevel={3}
              className="course-sections"
              activeIds={[...openSections]}
              onChange={(ids) => setOpenSections(new Set(ids))}
              items={sections.map((section, sectionIndex) => {
                const sectionDone = section.lessons.filter((item) => item.completed).length;
                const sectionTime = section.lessons.reduce((sum, item) => sum + item.duration, 0);
                return {
                  id: section.id,
                  title: (
                    <span className="course-section-title">
                      <strong>
                        {sectionIndex + 1}장 · {section.title}
                      </strong>
                      <small>
                        {sectionDone}/{section.lessons.length} · {durationText(sectionTime)}
                        {sectionDone === section.lessons.length && <Icon name="circle-check" size={12} aria-label="모두 완료" />}
                      </small>
                    </span>
                  ),
                  content: (
                    <ol className="course-section-lessons">
                            {section.lessons.map((item, lessonIndex) => {
                              const isCurrent = item.id === lessonId;
                              return (
                                <li
                                  key={item.id}
                                  className="course-lesson"
                                  data-current={isCurrent || undefined}
                                  data-done={item.completed || undefined}
                                >
                                  <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={item.completed}
                                    className="course-lesson-check"
                                    aria-label={`${item.title} 완료 표시`}
                                    onClick={() => setCompleted(item.id, !item.completed)}
                                  >
                                    <Icon name="check" size={12} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="course-lesson-main"
                                    aria-current={isCurrent ? 'true' : undefined}
                                    onClick={() => openLesson(item.id)}
                                  >
                                    <span className="course-lesson-title">
                                      {sectionIndex + 1}-{lessonIndex + 1}. {item.title}
                                    </span>
                                    <span className="course-lesson-meta">
                                      <Icon name={courseKindIcon[item.kind]} size={12} aria-hidden="true" />
                                      {courseKindLabel[item.kind]} · {duration(item.duration)}
                                      {isCurrent && (
                                        <span className="course-now" data-playing={playing || undefined}>
                                          <span className="course-eq" aria-hidden="true">
                                            <i />
                                            <i />
                                            <i />
                                          </span>
                                          {playing ? '재생 중' : '지금 강의'}
                                        </span>
                                      )}
                                    </span>
                                    {isCurrent && (
                                      <Progress
                                        size="xs"
                                        value={Math.min(100, (second / item.duration) * 100)}
                                        className="course-lesson-progress"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </button>
                                </li>
                              );
                            })}
                    </ol>
                  ),
                };
              })}
            />
          </aside>

          <section className="course-info" aria-labelledby={`${baseId}-lesson`}>
            <div className="course-lesson-head">
              <div className="course-lesson-heading">
                <p className="course-kicker">
                  {sectionLabel} · {lessonNumber}강
                </p>
                <h2 id={`${baseId}-lesson`} key={lesson.id}>
                  {lesson.title}
                </h2>
                <div className="course-lesson-byline">
                  <Avatar size="2xs" initials={courseInfo.instructor.initials} color="primary" aria-hidden="true" />
                  {courseInfo.instructor.name} · {courseKindLabel[lesson.kind]} {duration(lesson.duration)} · {courseInfo.updated} 업데이트
                </div>
              </div>
              <div className="course-complete-wrap">
                <Button
                  key={lesson.completed ? `done-${celebrate}` : 'todo'}
                  size="sm"
                  variant={lesson.completed ? 'soft' : 'outline'}
                  color={lesson.completed ? 'success' : undefined}
                  className="course-complete"
                  data-done={lesson.completed || undefined}
                  data-celebrate={lesson.completed && celebrate > 0 ? true : undefined}
                  aria-pressed={lesson.completed}
                  onClick={() => setCompleted(lesson.id, !lesson.completed)}
                >
                  <span className="course-complete-icon" aria-hidden="true">
                    <Icon name={lesson.completed ? 'circle-check-big' : 'circle-check'} size={16} />
                    {lesson.completed && celebrate > 0 && (
                      <span className="course-burst">
                        {Array.from({ length: 8 }, (_, index) => (
                          <i key={index} style={{ '--a': `${index * 45}deg` } as CSSProperties} />
                        ))}
                      </span>
                    )}
                  </span>
                  {lesson.completed ? '완료됨' : '완료로 표시'}
                </Button>
                {next && (
                  <Button
                    size="sm"
                    variant="ghost"
                    rightIcon={<Icon name="arrow-right" size={14} />}
                    onClick={() => openLesson(next.id)}
                    className="course-next-button"
                  >
                    다음 강의
                  </Button>
                )}
              </div>
            </div>
            <Tabs
              activeKey={tab}
              onChange={setTab}
              className="course-tabs"
              panelSpacing="lg"
              items={[
                { key: 'overview', label: '개요', content: overview },
                { key: 'notes', label: '노트', count: lessonNotes, content: notesPanel },
                { key: 'qa', label: 'Q&A', count: lessonQuestions, content: qaPanel },
                { key: 'resources', label: '자료', count: courseResources.length, content: resourcesPanel },
              ]}
            />
          </section>
        </div>

        <LiveRegion message={announcement} />
      </div>
    </CourseSite>
  );
}
