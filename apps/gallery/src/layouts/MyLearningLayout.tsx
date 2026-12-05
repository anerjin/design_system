/**
 * 내 학습(NW-L-MY-LEARNING) — 온라인 강의 사이트의 수강생 화면. owner: 54
 *
 *   인사 · 이번 주(목표 · 연속 학습 · 학습 시간) · 이어서 학습하기
 *   내 강의: 수강 중 / 완료 / 찜한 강의 탭(&tab=), 정렬, 숨긴 강의 보기, 강의마다 더 보기(평가 · 숨기기 · 환불 · 수강 취소)
 *   옆 칸: 수료증 PDF · 최근 노트와 질문
 *
 * 수강 목록·찜은 강의 사이트 공용 useCourseStore — 상세 페이지에서 신청한 강의가 바로 여기에 나온다.
 * 진도·목표·기록은 my-learning-data. 좁으면(@container) 옆 칸이 아래로, 강의 한 줄이 두 줄로.
 */
import './my-learning.css';
import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react';
import { Avatar, Button, Checkbox, EmptyState, Icon, Select, Tabs } from '@neowave/core';
import { useHashParam } from '../shared/hash';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { notify } from '../shared/toast';
import { useNow } from '../shared/time';
import { CourseCard, CourseSite, courseHref, useCourseStore } from './course-site';
import { findCourse, type CatalogCourse } from './course-catalog-data';
import { LEARNER, cancelRefund, courseProgress, forgetCourse, rateCourse, recordOf, requestRefund, setHidden, useLearning, weekSummary } from './my-learning-data';
import { CertificateCard, ContinueCard, CourseRow, GoalCard, RecentCard, StreakCard, WeekTimeCard, type MyCourse } from './my-learning-sections';
import { CancelDialog, RateDialog, RefundDialog } from './my-learning-dialogs';

type TabKey = 'active' | 'done' | 'wish';
type SortKey = 'recent' | 'progress' | 'left' | 'enrolled' | 'title';

const TAB_KEYS: TabKey[] = ['active', 'done', 'wish'];
const isTab = (value: string | null): value is TabKey => TAB_KEYS.includes(value as TabKey);

const SORT_LABEL: Record<TabKey, Partial<Record<SortKey, string>>> = {
  active: { recent: '최근 학습순', progress: '진도 높은순', left: '남은 시간 적은순', enrolled: '최근 신청순', title: '제목순' },
  done: { recent: '최근 수료순', enrolled: '최근 신청순', title: '제목순' },
  wish: {},
};

const SORTERS: Record<SortKey, (a: MyCourse, b: MyCourse) => number> = {
  recent: (a, b) => (b.record.completedAt ?? b.record.lastAt ?? b.record.enrolledAt) - (a.record.completedAt ?? a.record.lastAt ?? a.record.enrolledAt),
  progress: (a, b) => b.progress.percent - a.progress.percent,
  left: (a, b) => a.progress.secondsLeft - b.progress.secondsLeft,
  enrolled: (a, b) => b.record.enrolledAt - a.record.enrolledAt,
  title: (a, b) => a.course.title.localeCompare(b.course.title, 'ko'),
};

type DialogKind = 'rate' | 'refund' | 'cancel';

const greeting = (at: number) => {
  const hour = new Date(at).getHours();
  return hour < 5 ? '늦은 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
};

export function MyLearningLayout() {
  const uid = useId();
  const learning = useLearning();
  const { enrolled, wish, unenroll } = useCourseStore();
  const now = useNow();
  const tabParam = useHashParam('tab');
  const [tab, setTab] = useState<TabKey>(isTab(tabParam) ? tabParam : 'active');
  const [sort, setSort] = useState<SortKey>('recent');
  const [showHidden, setShowHidden] = useState(false);
  const [dialog, setDialog] = useState<{ kind: DialogKind; courseId: string; key: number } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  // 찜 탭에서 하트를 끈 강의는 탭을 떠날 때까지 자리에 둔다 — 누른 버튼이 사라지지 않고, 다시 켤 수 있다
  const [wishShown, setWishShown] = useState<string[]>(wish);
  const [message, announce] = useAnnouncer();

  useEffect(() => {
    if (isTab(tabParam)) setTab(tabParam);
  }, [tabParam]);
  useEffect(() => {
    setWishShown((shown) => [...shown, ...wish.filter((id) => !shown.includes(id))]);
  }, [wish]);

  const mine = useMemo<MyCourse[]>(
    () =>
      enrolled
        .map((id) => findCourse(id))
        .filter((course): course is CatalogCourse => !!course)
        .map((course) => {
          const record = recordOf(learning, course.id);
          return { course, record, progress: courseProgress(course, record) };
        }),
    [enrolled, learning],
  );
  const active = mine.filter((item) => !item.progress.completed);
  const done = mine.filter((item) => item.progress.completed);
  const week = weekSummary(learning.days, now);
  // 이어서 학습: 마지막으로 공부한 강의. 공부한 강의가 없으면 가장 최근에 신청한 강의(첫 수업 듣기)
  const open = active.filter((item) => !item.record.hidden);
  const continueItem =
    [...open].filter((item) => item.record.lastAt).sort((a, b) => b.record.lastAt! - a.record.lastAt!)[0] ??
    [...open].sort((a, b) => b.record.enrolledAt - a.record.enrolledAt)[0] ??
    null;

  const list = tab === 'done' ? done : active;
  const hiddenCount = list.filter((item) => item.record.hidden).length;
  const sortKey: SortKey = SORT_LABEL[tab][sort] ? sort : 'recent';
  const shown = list.filter((item) => showHidden || !item.record.hidden).sort(SORTERS[sortKey]);
  const wishCourses = wishShown.map((id) => findCourse(id)).filter((course): course is CatalogCourse => !!course);

  const tabsId = `${uid}-tabs`;
  const panelId = `${uid}-panel`;
  const moreId = (courseId: string) => `${uid}-more-${courseId}`;
  const focusLater = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

  const pickTab = (key: string) => {
    if (!isTab(key)) return;
    setTab(key);
    setShowHidden(false);
    setWishShown(wish);
    history.replaceState(history.state, '', courseHref.my(key === 'active' ? undefined : key));
  };

  /** 줄이 빠진 뒤 — 다음 줄(없으면 앞 줄)의 더 보기, 그것도 없으면 지금 탭 */
  const focusAfterRemoval = (courseId: string) => {
    const ids = shown.map((item) => item.course.id);
    const index = ids.indexOf(courseId);
    const next = ids[index + 1] ?? ids[index - 1];
    focusLater(next ? moreId(next) : `${tabsId}-tab-${tab}`);
  };

  const openDialog = (kind: DialogKind, courseId: string) => {
    setDialog((current) => ({ kind, courseId, key: (current?.key ?? 0) + 1 }));
    setDialogOpen(true);
  };
  const closeDialog = (focus = true) => {
    setDialogOpen(false);
    if (focus && dialog) focusLater(moreId(dialog.courseId));
  };

  const hide = (item: MyCourse, hidden: boolean) => {
    setHidden(item.course.id, hidden);
    if (hidden) {
      if (!showHidden) focusAfterRemoval(item.course.id);
      announce(`‘${item.course.title}’을 목록에서 숨겼어요. 숨긴 강의 보기에서 다시 꺼낼 수 있어요.`);
    } else {
      announce(`‘${item.course.title}’을 다시 보이게 했어요.`);
    }
  };

  const current = dialog ? mine.find((item) => item.course.id === dialog.courseId) : undefined;

  const tabCounts = { active: active.filter((item) => !item.record.hidden).length, done: done.filter((item) => !item.record.hidden).length, wish: wish.length };

  const emptyState = () => {
    if (tab === 'wish')
      return (
        <EmptyState
          icon={<Icon name="heart" />}
          title="찜한 강의가 없어요"
          description="강의 카드의 하트를 누르면 여기에 모아 둘 수 있어요."
          actions={
            <Button as="a" href={courseHref.catalog()} color="primary" size="sm">
              강의 둘러보기
            </Button>
          }
        />
      );
    if (hiddenCount > 0)
      return (
        <EmptyState
          icon={<Icon name="eye-off" />}
          title="숨긴 강의만 있어요"
          description={`이 탭의 강의 ${hiddenCount}개를 모두 숨겼어요.`}
          actions={
            <Button size="sm" variant="surface" onClick={() => setShowHidden(true)}>
              숨긴 강의 보기
            </Button>
          }
        />
      );
    if (tab === 'done')
      return <EmptyState icon={<Icon name="award" />} title="아직 수료한 강의가 없어요" description="강의의 모든 수업을 들으면 수료 강의와 수료증이 생겨요." />;
    return (
      <EmptyState
        icon={<Icon name="graduation-cap" />}
        title={mine.length ? '수강 중인 강의를 모두 마쳤어요' : '아직 수강 중인 강의가 없어요'}
        description={mine.length ? '다음에 배울 강의를 찾아볼까요?' : '관심 있는 분야의 강의를 골라 첫 수업을 시작해 보세요. 무료 강의도 있어요.'}
        actions={
          <Button as="a" href={courseHref.catalog()} color="primary" size="sm">
            강의 둘러보기
          </Button>
        }
      />
    );
  };

  return (
    <CourseSite current="my">
      <div className="my-learning">
        <header className="my-learning-head">
          <Avatar size="lg" name={LEARNER.name} alt="" />
          <div className="my-learning-head-text">
            <p className="my-learning-muted my-learning-date">
              {new Date(now).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}
            </p>
            <h1 className="my-learning-hello">
              {LEARNER.short} 님, {greeting(now)}
            </h1>
            <p className="my-learning-muted">
              {week.studiedToday ? `오늘 ${(learning.days[0] ?? 0)}분 공부했어요.` : '오늘 한 수업만 들어도 연속 학습이 이어져요.'} 수강 중 {active.length}개 · 수료 {done.length}개
            </p>
          </div>
        </header>

        <section className="my-learning-week" aria-labelledby={`${uid}-week`}>
          <h2 id={`${uid}-week`} className="nw-sr-only">
            이번 주 학습
          </h2>
          <GoalCard key={learning.goal} week={week} goal={learning.goal} onAnnounce={announce} />
          <StreakCard week={week} />
          <WeekTimeCard week={week} />
        </section>

        <ContinueCard item={continueItem} titleId={`${uid}-continue`} />

        <div className="my-learning-main">
          <section className="my-learning-courses" aria-labelledby={`${uid}-courses`}>
            <h2 id={`${uid}-courses`} className="my-learning-section-title">
              내 강의
            </h2>
            <Tabs
              id={tabsId}
              variant="border"
              listLabel="내 강의"
              panels={false}
              controls={panelId}
              activeKey={tab}
              onChange={pickTab}
              countLabel={(count) => `강의 ${count}개`}
              items={[
                { key: 'active', label: '수강 중', count: tabCounts.active },
                { key: 'done', label: '완료', count: tabCounts.done },
                { key: 'wish', label: '찜한 강의', count: tabCounts.wish },
              ]}
            />
            <div id={panelId} role="tabpanel" aria-labelledby={`${tabsId}-tab-${tab}`} className="my-learning-panel">
              {tab !== 'wish' && list.length > 0 && (
                <div className="my-learning-toolbar">
                  <p className="my-learning-muted my-learning-count">강의 {shown.length}개</p>
                  {hiddenCount > 0 && (
                    <Checkbox size="sm" label={`숨긴 강의 보기 (${hiddenCount})`} checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)} />
                  )}
                  <Select
                    size="sm"
                    aria-label="정렬"
                    className="my-learning-sort"
                    value={sortKey}
                    options={Object.entries(SORT_LABEL[tab]).map(([value, label]) => ({ value, label: label! }))}
                    onChange={(event) => {
                      setSort(event.target.value as SortKey);
                      announce(`${SORT_LABEL[tab][event.target.value as SortKey]}으로 정렬했어요.`);
                    }}
                  />
                </div>
              )}
              {tab === 'wish' ? (
                wishCourses.length ? (
                  <ul className="my-learning-wish">
                    {wishCourses.map((course, index) => (
                      <li key={course.id} style={{ '--i': index } as CSSProperties}>
                        <CourseCard course={course} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  emptyState()
                )
              ) : shown.length ? (
                <ul className="my-learning-list">
                  {shown.map((item, index) => (
                    <li key={item.course.id} style={{ '--i': index } as CSSProperties}>
                      <CourseRow
                        item={item}
                        moreId={moreId(item.course.id)}
                        headingId={`${uid}-course-${item.course.id}`}
                        actions={{
                          onRate: () => openDialog('rate', item.course.id),
                          onHide: (hidden) => hide(item, hidden),
                          onRefund: () => openDialog('refund', item.course.id),
                          onCancelRefund: () => {
                            cancelRefund(item.course.id);
                            notify.info('환불 요청을 취소했어요. 계속 들을 수 있어요.', { autoClose: 2400 });
                            focusLater(moreId(item.course.id));
                          },
                          onCancel: () => openDialog('cancel', item.course.id),
                        }}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                emptyState()
              )}
            </div>
          </section>

          <aside className="my-learning-side" aria-label="수료증과 학습 기록">
            <CertificateCard items={done} titleId={`${uid}-certs`} />
            <RecentCard learning={learning} titleId={`${uid}-recent`} now={now} />
          </aside>
        </div>
      </div>

      {dialog && current && dialog.kind === 'rate' && (
        <RateDialog
          key={dialog.key}
          course={current.course}
          record={current.record}
          open={dialogOpen}
          onClose={() => closeDialog()}
          onSave={(rating, review) => {
            rateCourse(current.course.id, rating, review);
            notify.success(current.record.rating ? '평가를 고쳤어요.' : '평가를 남겼어요. 고마워요!', { autoClose: 2400 });
            closeDialog();
          }}
        />
      )}
      {dialog && current && dialog.kind === 'refund' && (
        <RefundDialog
          key={dialog.key}
          course={current.course}
          record={current.record}
          progress={current.progress}
          open={dialogOpen}
          onClose={() => closeDialog()}
          onSubmit={(reason) => {
            requestRefund(current.course.id, reason);
            notify.success('환불을 요청했어요. 영업일 기준 3일 안에 결과를 알려 드려요.', { autoClose: 3200 });
            closeDialog();
          }}
        />
      )}
      {dialog && current && dialog.kind === 'cancel' && (
        <CancelDialog
          key={dialog.key}
          course={current.course}
          record={current.record}
          progress={current.progress}
          open={dialogOpen}
          onClose={() => closeDialog()}
          onConfirm={() => {
            const id = current.course.id;
            closeDialog(false);
            focusAfterRemoval(id);
            unenroll(id);
            forgetCourse(id);
            notify.info(`‘${current.course.title}’ 수강을 취소했어요.`, { autoClose: 2400 });
          }}
        />
      )}
      <LiveRegion message={message} />
    </CourseSite>
  );
}
