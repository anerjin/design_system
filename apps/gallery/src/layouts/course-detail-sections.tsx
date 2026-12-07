import { useMemo, useRef, useState } from 'react';
import { Accordion, Avatar, Badge, Button, Comment, DescriptionList, EmptyState, Icon, Rating, RatingSummary, Select, type IconName } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { durationText, duration } from '../shared/time';
import { notify } from '../shared/toast';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { FaqModule } from '../modules/FaqModule';
import { CourseCard } from './course-site';
import {
  COURSE_FAQ,
  COURSE_FAQ_CATEGORIES,
  COURSES,
  courseReviews,
  ratingCounts,
  type CatalogCourse,
  type CourseLecture,
  type CourseLectureKind,
  type CourseUnit,
} from './course-catalog-data';

/* 강의 상세의 본문 구역들 — 커리큘럼 · 강사 · 수강평 · 자주 묻는 질문 · 함께 보는 강의 */

const KIND_ICON: Record<CourseLectureKind, IconName> = { video: 'play', reading: 'book-open', quiz: 'circle-help' };
const KIND_LABEL: Record<CourseLectureKind, string> = { video: '동영상', reading: '읽기', quiz: '퀴즈' };

const unitSeconds = (unit: CourseUnit) => unit.lectures.reduce((sum, l) => sum + l.seconds, 0);

/* ---- 커리큘럼 ------------------------------------------------------------- */

export function CourseCurriculum({ units, onPreview }: { units: CourseUnit[]; onPreview: (lecture: CourseLecture) => void }) {
  const [open, setOpen] = useState<string[]>(units.slice(0, 1).map((u) => u.id));
  const lectures = units.flatMap((u) => u.lectures);
  const total = lectures.reduce((sum, l) => sum + l.seconds, 0);
  const allOpen = open.length === units.length;

  return (
    <div className="course-detail-curriculum">
      <div className="course-detail-curriculum-head">
        <p className="course-muted">
          단원 {units.length}개 · 수업 {lectures.length}개 · 총 {durationText(total)} · 미리보기 {lectures.filter((l) => l.preview).length}개
        </p>
        <Button size="xs" variant="ghost" onClick={() => setOpen(allOpen ? [] : units.map((u) => u.id))}>
          {allOpen ? '모두 접기' : '모두 펼치기'}
        </Button>
      </div>
      <Accordion
        variant="bordered"
        headingLevel={3}
        activeIds={open}
        onChange={setOpen}
        items={units.map((unit, index) => ({
          id: unit.id,
          title: (
            <span className="course-detail-unit">
              <span>
                {index + 1}. {unit.title}
              </span>
              <span className="course-muted">
                수업 {unit.lectures.length}개 · {durationText(unitSeconds(unit))}
              </span>
            </span>
          ),
          content: (
            <ul className="course-detail-lectures">
              {unit.lectures.map((lecture) => (
                <li key={lecture.id}>
                  <Icon name={KIND_ICON[lecture.kind]} size={14} />
                  <span className="nw-sr-only">{KIND_LABEL[lecture.kind]}, </span>
                  <span className="course-detail-lecture-title">{lecture.title}</span>
                  {lecture.preview && (
                    <Button size="xs" variant="outline" onClick={() => onPreview(lecture)} aria-label={`${lecture.title} 미리보기`}>
                      미리보기
                    </Button>
                  )}
                  <span className="course-muted course-detail-lecture-time">{duration(lecture.seconds)}</span>
                </li>
              ))}
            </ul>
          ),
        }))}
      />
    </div>
  );
}

/* ---- 강사 ---------------------------------------------------------------- */

export function CourseInstructorCard({ course }: { course: CatalogCourse }) {
  const { instructor } = course;
  const theirs = COURSES.filter((c) => c.instructor.name === instructor.name);
  const rating = theirs.reduce((sum, c) => sum + c.rating * c.reviews, 0) / theirs.reduce((sum, c) => sum + c.reviews, 0);
  return (
    <div className="course-detail-instructor">
      <Avatar size="lg" initials={instructor.initials} name={instructor.name} />
      <div className="course-detail-instructor-body">
        <p className="course-detail-instructor-name">{instructor.name}</p>
        <p className="course-muted">{instructor.title}</p>
        <DescriptionList
          className="course-detail-instructor-stats"
          layout="grid"
          size="sm"
          items={[
            { key: 'students', label: '수강생', value: `${formatNumber(instructor.students)}명` },
            { key: 'courses', label: '강의', value: `${theirs.length}개` },
            { key: 'rating', label: '평균 평점', value: rating.toFixed(1) },
          ]}
        />
        <p>{instructor.bio}</p>
      </div>
    </div>
  );
}

/* ---- 수강평 --------------------------------------------------------------- */

type ReviewSort = 'recent' | 'helpful' | 'high' | 'low';
const REVIEW_SORTS: { value: ReviewSort; label: string }[] = [
  { value: 'recent', label: '최신순' },
  { value: 'helpful', label: '도움 많은 순' },
  { value: 'high', label: '높은 점수순' },
  { value: 'low', label: '낮은 점수순' },
];
const REVIEW_PAGE = 4;

export function CourseReviews({ course }: { course: CatalogCourse }) {
  const all = useMemo(() => courseReviews(course), [course]);
  const [score, setScore] = useState<number | null>(null);
  const [sort, setSort] = useState<ReviewSort>('recent');
  const [shown, setShown] = useState(REVIEW_PAGE);
  const [helped, setHelped] = useState<string[]>([]);
  const listRef = useRef<HTMLParagraphElement>(null);
  const [message, announce] = useAnnouncer();

  const list = useMemo(() => {
    const picked = score ? all.filter((r) => r.rating === score) : all;
    const by: Record<ReviewSort, (a: (typeof all)[number], b: (typeof all)[number]) => number> = {
      recent: (a, b) => a.daysAgo - b.daysAgo,
      helpful: (a, b) => b.helpful - a.helpful,
      high: (a, b) => b.rating - a.rating || a.daysAgo - b.daysAgo,
      low: (a, b) => a.rating - b.rating || a.daysAgo - b.daysAgo,
    };
    return [...picked].sort(by[sort]);
  }, [all, score, sort]);

  return (
    <div className="course-detail-reviews">
      <RatingSummary
        className="course-detail-score"
        counts={ratingCounts(course)}
        average={course.rating}
        countLabel={(n) => `수강평 ${n}개`}
        selected={score}
        onSelect={(next) => {
          setScore(next);
          setShown(REVIEW_PAGE);
          const count = next ? all.filter((r) => r.rating === next).length : all.length;
          announce(next ? `${next}점 수강평 ${count}개를 보여 드려요.` : `수강평 ${count}개를 모두 보여 드려요.`);
        }}
        allLabel="전체 수강평"
      />
      <div className="course-detail-review-list">
        <div className="course-detail-review-bar">
          <p ref={listRef} tabIndex={-1} className="course-muted">
            {score ? `${score}점 수강평 ${list.length}개` : `수강평 ${list.length}개 중 최근 글`}
          </p>
          <Select size="sm" fit aria-label="수강평 정렬" value={sort} onChange={(event) => setSort(event.target.value as ReviewSort)} options={REVIEW_SORTS} />
        </div>
        {list.length ? (
          <>
            <ul className="course-detail-review-items">
              {list.slice(0, shown).map((review) => {
                const mine = helped.includes(review.id);
                return (
                  <li key={review.id}>
                    <Comment
                      avatar={<Avatar size="sm" initials={review.initials} name={review.author} />}
                      author={review.author}
                      badges={
                        review.progress === 100 ? (
                          <Badge size="xs" variant="soft" color="success">
                            완강
                          </Badge>
                        ) : (
                          <Badge size="xs" variant="outline">
                            진도 {review.progress}%
                          </Badge>
                        )
                      }
                      time={`${review.daysAgo}일 전`}
                      extra={<Rating value={review.rating} readOnly size="xs" aria-label={`5점 만점에 ${review.rating}점`} />}
                      actions={
                        <Button
                          size="xs"
                          variant="ghost"
                          pressed={mine}
                          leftIcon={<Icon name="thumbs-up" size={14} />}
                          onClick={() => {
                            setHelped((ids) => (mine ? ids.filter((x) => x !== review.id) : [...ids, review.id]));
                            if (!mine) notify.success('도움이 됐다고 표시했어요.', { autoClose: 1800 });
                          }}
                        >
                          도움돼요 {review.helpful + (mine ? 1 : 0)}
                        </Button>
                      }
                    >
                      {review.text}
                    </Comment>
                  </li>
                );
              })}
            </ul>
            {shown < list.length && (
              <Button variant="surface" className="course-detail-more" onClick={() => setShown((n) => n + REVIEW_PAGE)}>
                수강평 더 보기 ({list.length - shown})
              </Button>
            )}
          </>
        ) : (
          <EmptyState
            size="sm"
            role="status"
            icon={<Icon name="star" />}
            title={`${score}점 수강평이 아직 없어요`}
            actions={
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  setScore(null);
                  requestAnimationFrame(() => listRef.current?.focus());
                }}
              >
                전체 수강평 보기
              </Button>
            }
          />
        )}
      </div>
      <LiveRegion message={message} />
    </div>
  );
}

/* ---- 자주 묻는 질문 · 함께 보는 강의 -------------------------------------- */

export function CourseFaq() {
  return <FaqModule categories={COURSE_FAQ_CATEGORIES} items={COURSE_FAQ} suggestions={['환불', '수료증', '질문']} defaultOpen={['access']} placeholder="궁금한 내용을 검색하세요 (예: 환불)" />;
}

export function CourseRelated({ course }: { course: CatalogCourse }) {
  const related = COURSES.filter((c) => c.id !== course.id && (c.field === course.field || c.instructor.name === course.instructor.name)).slice(0, 3);
  if (!related.length) return null;
  return (
    <ul className="course-detail-related">
      {related.map((c) => (
        <li key={c.id}>
          <CourseCard course={c} />
        </li>
      ))}
    </ul>
  );
}
