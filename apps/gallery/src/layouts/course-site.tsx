import './course-site.css';
import { useState, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { Avatar, Badge, Icon } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { durationText } from '../shared/time';
import { layoutPage } from '../shared/hash';
import { ListingCard, ListingPrice, ListingRating, type ListingRatingSize } from './listing-card';
import { ThumbArt } from './thumb-art';
import { SiteFrame } from './site-frame';
import { isFree, levelLabel, type CatalogCourse } from './course-catalog-data';

/*
 * 온라인 강의 사이트 공용 — 강의 목록(NW-L-COURSE-CATALOG) · 강의 상세(NW-L-COURSE-DETAIL) · 강의 수강(NW-L-COURSE) · 내 학습(NW-L-MY-LEARNING)이 같이 쓴다.
 *   CourseSite        사이트 틀(site-frame) — 브랜드 · 메뉴(강의 둘러보기 · 내 학습) · 검색 · 찜
 *   CourseCard        강의 카드 — 목록 카드 틀(listing-card)에 배지 · 강사 · 난이도·시간 · 수강 중/가격을 얹는다
 *   CoursePrice       가격(무료 / 할인율 · 할인가 · 원가) — ListingPrice에 강의 값을 넘긴다. lg는 상세 신청 카드
 *   CourseRating      ★ 4.8 (1,284) [· 수강생 n명] — ListingRating
 *   useCourseStore    찜·수강 신청·수강 취소 — 세 페이지가 같은 값을 본다(예제가 열려 있는 동안만)
 */

export const courseHref = {
  catalog: (params: { field?: string; q?: string; view?: 'wish' } = {}) => layoutPage('NW-L-COURSE-CATALOG', params),
  detail: (id: string) => layoutPage('NW-L-COURSE-DETAIL', { course: id }),
  player: () => layoutPage('NW-L-COURSE'),
  my: (tab?: 'active' | 'done' | 'wish') => layoutPage('NW-L-MY-LEARNING', { tab }),
};

/* ---- 찜 · 수강 신청 --------------------------------------------------------- */

// 수강 중 · 수료한 강의는 내 학습(my-learning-data)이 진도를 갖는다. 기본 상세(design-system)는 결제 예시라 비워 둔다
let state = {
  wish: ['web-a11y', 'color-grading', 'ab-test'] as string[],
  enrolled: ['react-19', 'brand-film', 'ts-patterns', 'figma-auto', 'sql-first', 'ux-writing'] as string[],
};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const set = (next: Partial<typeof state>) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

export function useCourseStore() {
  const current = useSyncExternalStore(subscribe, () => state, () => state);
  return {
    wish: current.wish,
    enrolled: current.enrolled,
    toggleWish: (id: string) => set({ wish: current.wish.includes(id) ? current.wish.filter((x) => x !== id) : [...current.wish, id] }),
    enroll: (id: string) => set({ enrolled: current.enrolled.includes(id) ? current.enrolled : [...current.enrolled, id] }),
    unenroll: (id: string) => set({ enrolled: current.enrolled.filter((x) => x !== id) }),
  };
}

/* ---- 머리줄 + 본문 --------------------------------------------------------- */

export interface CourseSiteProps {
  /** 목록 페이지는 검색어를 직접 다룬다. 없으면 Enter로 목록 페이지에 검색어를 넘긴다 */
  search?: { value: string; onChange: (value: string) => void };
  /** 머리줄 아래 스크롤 상자(상세 페이지의 위치 추적용) */
  bodyRef?: Ref<HTMLDivElement>;
  /** player(강의 수강)는 메뉴에 자기 칸이 없어 아무것도 고르지 않는다 */
  current: 'catalog' | 'detail' | 'player' | 'my';
  children: ReactNode;
}

export function CourseSite({ search, bodyRef, current, children }: CourseSiteProps) {
  const { wish, enrolled } = useCourseStore();
  const [draft, setDraft] = useState('');

  return (
    <SiteFrame
      brand={{ icon: 'book-open', label: 'NEOWAVE CLASS', href: courseHref.catalog() }}
      navLabel="강의 사이트"
      nav={[
        { label: '강의 둘러보기', href: courseHref.catalog(), current: current === 'catalog' },
        { label: '내 학습', href: courseHref.my(), current: current === 'my', count: enrolled.length },
      ]}
      search={{
        label: '강의 검색',
        placeholder: '배우고 싶은 것을 검색하세요',
        value: search ? search.value : draft,
        onChange: search ? search.onChange : setDraft,
        onSubmit: search ? undefined : (value) => (window.location.hash = courseHref.catalog({ q: value.trim() })),
      }}
      actions={
        <a href={courseHref.catalog({ view: 'wish' })} className="course-site-wish" aria-label={`찜한 강의 ${wish.length}개 보기`}>
          <Icon name="heart" size={18} />
          {wish.length > 0 && <Badge count={wish.length} size="xs" color="primary" className="course-site-wish-count" key={wish.length} aria-hidden="true" />}
        </a>
      }
      bodyRef={bodyRef}
    >
      {children}
    </SiteFrame>
  );
}

/* ---- 가격 ---------------------------------------------------------------- */

export function CoursePrice({ course, size = 'md' }: { course: CatalogCourse; size?: 'md' | 'lg' }) {
  return <ListingPrice price={course.price} listPrice={course.listPrice} rate free={isFree(course)} size={size === 'lg' ? 'xl' : 'md'} />;
}

/** 난이도 · 전체 시간 · 수업 수 */
export const courseMeta = (course: CatalogCourse) => `${levelLabel(course.level)} · ${durationText(course.minutes * 60)} · 수업 ${course.lessons}개`;

/** ★ 4.8 (1,284) */
export function CourseRating({ course, students = false, size }: { course: CatalogCourse; students?: boolean; size?: ListingRatingSize }) {
  return <ListingRating value={course.rating} count={course.reviews} size={size} extra={students ? `· 수강생 ${formatNumber(course.students)}명` : undefined} />;
}

/* ---- 카드 ---------------------------------------------------------------- */

export function CourseCard({ course, headingLevel = 'h3' }: { course: CatalogCourse; headingLevel?: 'h2' | 'h3' }) {
  const { wish, enrolled, toggleWish } = useCourseStore();
  const badges = [
    course.badge === 'best' && (
      <Badge key="best" size="sm">
        BEST
      </Badge>
    ),
    course.badge === 'new' && (
      <Badge key="new" size="sm" color="info" variant="soft">
        NEW
      </Badge>
    ),
    isFree(course) && (
      <Badge key="free" size="sm" color="success" variant="soft">
        무료
      </Badge>
    ),
  ].filter(Boolean);
  return (
    <ListingCard
      media={<ThumbArt tone={course.tone} icon={course.icon} ratio="wide" iconSize={34} />}
      badges={badges.length ? badges : undefined}
      wish={{ pressed: wish.includes(course.id), label: `${course.title} 찜하기`, onToggle: () => toggleWish(course.id) }}
      title={course.title}
      href={courseHref.detail(course.id)}
      headingLevel={headingLevel}
      foot={
        enrolled.includes(course.id) ? (
          <Badge size="sm" variant="outline" color="success">
            <Icon name="circle-check" size={12} />
            수강 중
          </Badge>
        ) : (
          <CoursePrice course={course} />
        )
      }
    >
      <span className="course-card-instructor">
        <Avatar size="xs" initials={course.instructor.initials} alt="" />
        {course.instructor.name}
      </span>
      <CourseRating course={course} />
      <span className="course-muted course-card-meta">{courseMeta(course)}</span>
    </ListingCard>
  );
}
