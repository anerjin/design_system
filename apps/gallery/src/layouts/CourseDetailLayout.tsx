import './course-detail.css';
import { useCallback, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Badge, Breadcrumb, Button, CountdownTimer, Icon, Modal, type IconName } from '@neowave/core';
import { formatNumber, won } from '../shared/format';
import { CheckoutModule } from '../modules/CheckoutModule';
import { durationText } from '../shared/time';
import { notify } from '../shared/toast';
import { copyWithToast } from '../shared/clipboard';
import { layoutPage, useHashParam } from '../shared/hash';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { ThumbArt } from './thumb-art';
import { SectionNav, useSectionSpy } from './section-nav';
import { CoursePrice, CourseRating, CourseSite, courseHref, useCourseStore } from './course-site';
import { CourseCurriculum, CourseFaq, CourseInstructorCard, CourseRelated, CourseReviews } from './course-detail-sections';
import { COURSES, courseCurriculum, discountRate, fieldLabel, findCourse, isFree, levelLabel, type CatalogCourse, type CourseLecture } from './course-catalog-data';

/*
 * 강의 상세 (NW-L-COURSE-DETAIL) — &course=<id>(없으면 첫 강의).
 *   머리 띠(경로 · 제목 · 평점 · 강사) | 본문(구역 목차 · 소개 · 커리큘럼 · 강사 · 수강평 · FAQ · 함께 보는 강의)
 *   옆 칸에 붙어 있는 신청 카드(썸네일 미리보기 · 가격 · 할인 마감 · 신청 · 찜 · 공유 · 포함 내용).
 *   좁을 때(컨테이너 1023px 이하) 신청 카드는 머리 띠 아래로, 아래쪽에 가격 + 신청 줄이 붙는다.
 *   신청: 무료는 바로, 유료는 결제 확인 창(결제 수단 · 동의) → 수강 중 → '학습 이어가기'가 강의 플레이어로.
 *   목차는 공용 section-nav — 스크롤 위치를 따라가고, 누르면 그 구역 제목으로 옮긴다(&section= 딥 링크).
 */

const SECTIONS = [
  { id: 'intro', label: '소개' },
  { id: 'curriculum', label: '커리큘럼' },
  { id: 'instructor', label: '강사' },
  { id: 'reviews', label: '수강평' },
  { id: 'faq', label: '자주 묻는 질문' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];
const SECTION_IDS = SECTIONS.map((s) => s.id);

/** 할인 마감 — 데모가 열린 시각부터 2일 7시간 뒤 */
const SALE_ENDS = new Date(Date.now() + (2 * 24 + 7) * 3600_000);

export function CourseDetailLayout() {
  const courseParam = useHashParam('course');
  const course = findCourse(courseParam) ?? COURSES[0];
  // 다른 강의로 옮기면 상태를 모두 새로 — key로 다시 그린다
  return <CourseDetail key={course.id} course={course} />;
}

function CourseDetail({ course }: { course: CatalogCourse }) {
  const uid = useId();
  const { wish, enrolled, toggleWish, enroll } = useCourseStore();
  const units = useMemo(() => courseCurriculum(course), [course]);
  const previews = units.flatMap((u) => u.lectures).filter((l) => l.preview);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<CourseLecture | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  // 결제 창을 열 때마다 처음 단계부터 — key로 새로 그린다
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [saleOver, setSaleOver] = useState(false);
  const [message, announce] = useAnnouncer();
  const ctaRef = useRef<HTMLButtonElement>(null);

  const isEnrolled = enrolled.includes(course.id);
  const wished = wish.includes(course.id);
  const rate = discountRate(course);
  const lectures = units.flatMap((u) => u.lectures);
  const totalSeconds = lectures.reduce((sum, l) => sum + l.seconds, 0);
  const sectionId = useCallback((id: SectionId) => `${uid}-${id}`, [uid]);
  const { active, jump } = useSectionSpy(bodyRef, SECTION_IDS, sectionId);

  const openPreview = (lecture: CourseLecture) => {
    setPreview(lecture);
    setPreviewOpen(true);
  };

  const startEnroll = () => {
    if (isEnrolled) {
      window.location.hash = courseHref.player();
      return;
    }
    if (isFree(course)) {
      enroll(course.id);
      notify.success(`‘${course.title}’ 수강을 시작했어요.`, { autoClose: 2600 });
      announce('수강 신청을 마쳤습니다. 학습 이어가기 버튼으로 강의를 볼 수 있어요.');
      return;
    }
    setCheckoutKey((k) => k + 1);
    setCheckout(true);
  };

  const closeCheckout = () => {
    setCheckout(false);
    requestAnimationFrame(() => ctaRef.current?.focus());
  };

  const share = () => copyWithToast(`${window.location.origin}${window.location.pathname}${courseHref.detail(course.id)}`, { ok: '강의 링크를 복사했어요.' });

  const cta = (where: 'card' | 'bar') => (
    <Button
      ref={where === 'card' ? ctaRef : undefined}
      color="primary"
      size={where === 'card' ? 'lg' : 'md'}
      className="course-detail-cta"
      leftIcon={isEnrolled ? <Icon name="play" size={16} /> : undefined}
      onClick={startEnroll}
    >
      {isEnrolled ? '학습 이어가기' : isFree(course) ? '무료로 수강하기' : '수강 신청하기'}
    </Button>
  );

  const includes: { icon: IconName; text: string }[] = [
    { icon: 'play', text: `동영상 ${durationText(totalSeconds)}` },
    { icon: 'list', text: `수업 ${lectures.length}개 · 퀴즈 ${lectures.filter((l) => l.kind === 'quiz').length}개` },
    { icon: 'download', text: '실습 파일과 정리 노트' },
    { icon: 'messages-square', text: '질문 답변(보통 하루 안에)' },
    { icon: 'award', text: '수료증' },
    { icon: 'clock', text: '기간 제한 없이 수강' },
  ];

  const section = (id: SectionId, title: ReactNode, children: ReactNode, extra?: ReactNode) => (
    <section id={sectionId(id)} className="course-detail-section" aria-labelledby={`${sectionId(id)}-h`}>
      <div className="course-detail-section-head">
        <h2 id={`${sectionId(id)}-h`} tabIndex={-1}>
          {title}
        </h2>
        {extra}
      </div>
      {children}
    </section>
  );

  return (
    <CourseSite current="detail" bodyRef={bodyRef}>
      <div className="course-detail">
        <div className="course-detail-body">
        <header className="course-detail-hero">
            <Breadcrumb
              size="sm"
              className="course-detail-crumbs"
              items={[
                { id: 'all', label: '강의', href: courseHref.catalog() },
                { id: 'field', label: fieldLabel(course.field), href: courseHref.catalog({ field: course.field }) },
                { id: 'here', label: course.title },
              ]}
            />
            <div className="course-detail-badges">
              {course.badge === 'best' && <Badge size="sm">BEST</Badge>}
              {course.badge === 'new' && (
                <Badge size="sm" color="info" variant="soft">
                  NEW
                </Badge>
              )}
              <Badge size="sm" variant="outline">
                {levelLabel(course.level)}
              </Badge>
            </div>
            <h1>{course.title}</h1>
            <p className="course-detail-subtitle">{course.subtitle}</p>
            <div className="course-detail-facts">
              <CourseRating course={course} students />
              <span>
                강사 <strong>{course.instructor.name}</strong>
              </span>
              <span className="course-muted">{course.updated} 업데이트</span>
            </div>
        </header>

          <aside className="course-detail-buy" aria-label="수강 신청">
            <div className="course-detail-buy-card">
              <button type="button" className="course-detail-buy-art" onClick={() => previews[0] && openPreview(previews[0])} aria-label={`미리보기 ${previews.length}개 보기`}>
                <ThumbArt tone={course.tone} icon={course.icon} ratio="wide" iconSize={44}>
                  <span className="course-detail-play">
                    <Icon name="play" size={20} fill="currentColor" />
                  </span>
                </ThumbArt>
                <span className="course-detail-buy-art-label">미리보기</span>
              </button>
              <div className="course-detail-buy-body">
                {isEnrolled ? (
                  <p className="course-detail-enrolled">
                    <Icon name="circle-check" size={16} />
                    수강 중인 강의예요
                  </p>
                ) : (
                  <CoursePrice course={course} size="lg" />
                )}
                {!isEnrolled && rate > 0 && !saleOver && (
                  <div className="course-detail-sale">
                    <span>{rate}% 할인 마감까지</span>
                    <CountdownTimer target={SALE_ENDS} onComplete={() => setSaleOver(true)} className="course-detail-countdown" />
                  </div>
                )}
                {cta('card')}
                <div className="course-detail-buy-actions">
                  <Button variant="surface" size="sm" pressed={wished} leftIcon={<Icon name="heart" size={14} />} onClick={() => toggleWish(course.id)}>
                    {wished ? '찜함' : '찜하기'}
                  </Button>
                  <Button variant="surface" size="sm" leftIcon={<Icon name="share-2" size={14} />} onClick={share}>
                    공유
                  </Button>
                </div>
                <p className="course-detail-includes-title">이 강의에 포함된 것</p>
                <ul className="course-detail-includes">
                  {includes.map((item) => (
                    <li key={item.text}>
                      <Icon name={item.icon} size={14} />
                      {item.text}
                    </li>
                  ))}
                </ul>
                {!isFree(course) && !isEnrolled && <p className="course-muted course-detail-refund">7일 안에, 진도 20% 미만이면 전액 환불</p>}
              </div>
            </div>
          </aside>

          <div className="course-detail-main">
            <SectionNav
              label="강의 정보"
              items={SECTIONS.map((s) => ({ id: s.id, label: s.label, extra: s.id === 'reviews' ? formatNumber(course.reviews) : undefined }))}
              active={active}
              href={(id) => layoutPage('NW-L-COURSE-DETAIL', { course: course.id, section: id })}
              onJump={jump}
            />

            {section(
              'intro',
              '이런 걸 배워요',
              <>
                <ul className="course-detail-outcomes">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome}>
                      <Icon name="check" size={16} />
                      {outcome}
                    </li>
                  ))}
                </ul>
                <div className="course-detail-fit">
                  <h3>이런 분께 추천해요</h3>
                  <p>
                    {levelLabel(course.level)} 수준에서 {fieldLabel(course.field)}을(를) 실무에 바로 쓰고 싶은 분, 혼자 공부하다 막혀 순서를 다시 잡고 싶은 분께 맞춰 만들었어요.
                  </p>
                </div>
              </>,
            )}

            {section('curriculum', '커리큘럼', <CourseCurriculum units={units} onPreview={openPreview} />)}
            {section('instructor', '강사 소개', <CourseInstructorCard course={course} />)}
            {section('reviews', '수강평', <CourseReviews course={course} />)}
            {section('faq', '자주 묻는 질문', <CourseFaq />)}

            <section className="course-detail-section" aria-labelledby={`${uid}-related`}>
              <div className="course-detail-section-head">
                <h2 id={`${uid}-related`}>함께 보는 강의</h2>
                <a className="course-detail-link" href={courseHref.catalog({ field: course.field })}>
                  {fieldLabel(course.field)} 강의 모두 보기
                  <Icon name="arrow-right" size={14} />
                </a>
              </div>
              <CourseRelated course={course} />
            </section>
          </div>
        </div>

        {/* 좁을 때만 보이는 아래 신청 줄 */}
        <div className="course-detail-bar">
          {isEnrolled ? <span className="course-detail-enrolled">수강 중</span> : <CoursePrice course={course} />}
          {cta('bar')}
        </div>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} size="lg" title={preview ? `미리보기 — ${preview.title}` : '미리보기'}>
        {preview && (
          <div className="course-detail-preview">
            <ThumbArt tone={course.tone} icon={course.icon} ratio="wide" iconSize={56} rounded>
              <span className="course-detail-play course-detail-play--lg">
                <Icon name="play" size={26} fill="currentColor" />
              </span>
            </ThumbArt>
            <p className="course-muted">데모라서 영상 대신 그림을 보여 드려요. 전체 수업은 수강 신청 뒤 강의 플레이어에서 볼 수 있어요.</p>
            {previews.length > 1 && (
              <ul className="course-detail-preview-list" aria-label="다른 미리보기">
                {previews.map((lecture) => (
                  <li key={lecture.id}>
                    <Button size="sm" variant={lecture.id === preview.id ? 'soft' : 'ghost'} aria-current={lecture.id === preview.id ? 'true' : undefined} leftIcon={<Icon name="play" size={12} />} onClick={() => setPreview(lecture)}>
                      {lecture.title}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      <Modal open={checkout} onClose={closeCheckout} size="lg" title="수강 신청">
        <CheckoutModule
          key={checkoutKey}
          shipping={false}
          subtotalLabel="강의 금액"
          items={[
            {
              id: course.id,
              name: course.title,
              detail: `${course.instructor.name} · 기간 제한 없음${course.listPrice ? ` · 정가 ${won(course.listPrice)}에서 ${rate}% 할인` : ''}`,
              price: course.price,
              icon: course.icon,
            },
          ]}
          coupons={{ CLASS10: 0.1 }}
          couponHint="CLASS10"
          doneTitle="수강 신청을 마쳤어요"
          doneActions={
            <div className="course-detail-done">
              <Button variant="surface" size="sm" onClick={closeCheckout}>
                닫기
              </Button>
              <Button color="primary" size="sm" leftIcon={<Icon name="play" size={14} />} onClick={() => (window.location.hash = courseHref.player())}>
                강의 보러 가기
              </Button>
            </div>
          }
          onComplete={() => {
            enroll(course.id);
            notify.success(`결제를 마쳤어요. ‘${course.title}’ 수강을 시작할 수 있어요.`, { autoClose: 3000 });
            announce('결제를 마쳤습니다. 이제 학습 이어가기로 강의를 볼 수 있어요.');
          }}
        />
      </Modal>
      <LiveRegion message={message} />
    </CourseSite>
  );
}
