import './testimonials.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  Avatar,
  AvatarLabel,
  Badge,
  Button,
  Carousel,
  CountingNumber,
  Icon,
  Mask,
  Progress,
  Rating,
  SlidingNumber,
  SectionHeading,
  type IconName,
  type SectionHeadingSize,
  type SectionHeadingTitleTag,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber } from '../shared/format';
import { scrollBehavior } from '../shared/motion';

/* ---- Data ------------------------------------------------------------ */

export interface TestimonialVoice {
  name: string;
  role: string;
  company: string;
  /** 5점 만점, 0.5 단위 */
  score: number;
  quote: string;
}

/** 캐러셀의 대표 후기 — 위에 성과 배지가 붙는다 */
export interface TestimonialFeatured extends TestimonialVoice {
  result: string;
}

export interface TestimonialsAward {
  icon: IconName;
  label: string;
}

type Voice = TestimonialVoice;

const DEFAULT_FEATURED: TestimonialFeatured[] = [
  {
    name: '김서연',
    role: '프로덕트 디자이너',
    company: '머니로그',
    score: 5,
    result: '디자인 리뷰 시간 52% 단축',
    quote:
      '시안과 실제 화면이 처음으로 똑같아졌어요. 개발자에게 "이 컴포넌트 쓰세요" 한 줄이면 끝나니, 매주 하던 디자인 리뷰가 절반으로 줄었습니다.',
  },
  {
    name: '박준혁',
    role: '프론트엔드 리드',
    company: '바로장터',
    score: 5,
    result: '다크 모드 출시까지 3일',
    quote:
      '다크 모드를 사흘 만에 붙였어요. 색을 코드에 하나도 직접 쓰지 않았으니 테마 속성만 바꾸면 끝이더라고요. 미뤄 두던 일을 한 스프린트에 해치웠습니다.',
  },
  {
    name: '이도윤',
    role: 'CTO',
    company: '숨결케어',
    score: 5,
    result: '접근성 지적 사항 87% 감소',
    quote:
      '매년 접근성 감사에서 지적받던 항목이 거의 사라졌습니다. 키보드 탐색과 스크린리더 안내가 컴포넌트에 이미 들어 있어서, 저희는 화면만 만들면 됐어요.',
  },
  {
    name: '최하은',
    role: '디자인 시스템 매니저',
    company: '트립노트',
    score: 4.5,
    result: '팀 간 UI 불일치 이슈 0건',
    quote:
      '모션 규칙이 정해져 있으니 팀마다 제각각이던 애니메이션이 하나의 톤으로 정리됐어요. 새로 온 디자이너도 첫 주부터 같은 느낌으로 작업합니다.',
  },
];

const DEFAULT_VOICES: Voice[] = [
  { name: '정민서', role: '1인 개발자', company: '가계부 앱 모아', score: 5, quote: '주말 이틀 만에 랜딩 페이지와 대시보드를 다 만들었어요.' },
  { name: '한지우', role: '그로스 마케터', company: '그린컵', score: 5, quote: '개발팀을 기다리지 않고 이벤트 페이지를 직접 고칠 수 있게 됐어요.' },
  { name: '오세훈', role: '백엔드 개발자', company: '로지스원', score: 4, quote: '프론트를 잘 몰라도 문서만 보고 관리자 화면을 완성했습니다.' },
  { name: '윤채원', role: 'UX 리서처', company: '에듀하이', score: 5, quote: '사용성 테스트에서 "부드럽다"는 말이 가장 많이 나왔어요.' },
  { name: '강태민', role: '대표', company: '파밍랩', score: 5, quote: '디자이너 없이 시작했는데 투자 데모에서 완성도 칭찬을 받았어요.' },
  { name: '송유나', role: '웹 퍼블리셔', company: '에이전시 블룸', score: 4.5, quote: '토큰 체계가 깔끔해서 고객사 브랜드를 입히기가 정말 쉬워요.' },
  { name: '임재현', role: '모바일 개발자', company: '핏데이', score: 5, quote: '360px 화면에서도 깨지는 곳이 없어서 QA 기간이 확 줄었어요.' },
  { name: '배수아', role: '프로덕트 매니저', company: '온기마켓', score: 5, quote: '기획서에 모듈 ID만 적으면 개발자와 바로 이야기가 통해요.' },
];

/** Review counts by star, 5★ → 1★ (1,284 in total, 4.9 average) */
const DEFAULT_HISTOGRAM = [1180, 82, 14, 5, 3];

const DEFAULT_AWARDS: TestimonialsAward[] = [
  { icon: 'star', label: 'G2 2026 가을 리더' },
  { icon: 'refresh-cw', label: '연간 갱신율 94%' },
];

const tone = (index: number) => (index % 3 === 0 ? 'neutral' : index % 3 === 1 ? 'secondary' : 'primary');

/* ---- Module ---------------------------------------------------------- */

export interface TestimonialsModuleProps {
  /** 제목 위 알약 글자 */
  eyebrow?: string;
  eyebrowIcon?: IconName;
  title?: string;
  /** 캐러셀로 넘기는 대표 후기 */
  featured?: TestimonialFeatured[];
  /** 아래로 흐르는 한 줄 후기 */
  voices?: TestimonialVoice[];
  /** 별점 분포 5점 → 1점 순 개수. 평균과 총 개수를 여기서 계산한다 */
  histogram?: number[];
  /** 리뷰 개수 뒤 기간·출처 한마디 */
  countNote?: string;
  /** 요약 카드 아래 수상·지표 배지 */
  awards?: TestimonialsAward[];
  /** 요약 카드 맨 아래 출처 */
  source?: string;
  /** 페이지 안 섹션으로 쓸 때 h2·lg */
  titleAs?: SectionHeadingTitleTag;
  headingSize?: SectionHeadingSize;
  /** 제목 요소에 더할 속성(페이지의 섹션 이동이 포커스를 옮길 표시 등) */
  titleProps?: Record<`data-${string}`, string>;
}

export function TestimonialsModule({
  eyebrow = '고객 후기',
  eyebrowIcon = 'heart',
  title = '3,200개 팀이 매일 NEOWAVE로 만들어요',
  featured = DEFAULT_FEATURED,
  voices = DEFAULT_VOICES,
  histogram = DEFAULT_HISTOGRAM,
  countNote = '최근 12개월',
  awards = DEFAULT_AWARDS,
  source = 'G2 · 스토어 리뷰 · 고객 설문 합산 (2025년 10월~2026년 9월)',
  titleAs = 'h3',
  headingSize,
  titleProps,
}: TestimonialsModuleProps = {}) {
  const total = histogram.reduce((sum, count) => sum + count, 0);
  const average = histogram.reduce((sum, count, index) => sum + count * (5 - index), 0) / Math.max(1, total);
  const averageText = average.toFixed(1);
  const uid = useId();
  const rootRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [announcement, announce] = useAnnouncer();
  const [paused, setPaused] = useState(false);

  // The rating bars fill the first time the section scrolls into view
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Swipes and arrow-key scrolling also move the counter and the dots
  useEffect(() => {
    const node = carouselRef.current;
    if (!node) return;
    const onScroll = () => setSlide(Math.round(node.scrollLeft / Math.max(1, node.clientWidth)));
    node.addEventListener('scroll', onScroll, { passive: true });
    return () => node.removeEventListener('scroll', onScroll);
  }, []);

  const goTo = (index: number) => {
    const node = carouselRef.current;
    const next = (index + featured.length) % featured.length;
    const target = node?.children[next];
    if (!node || !(target instanceof HTMLElement)) return;
    node.scrollTo({
      left: node.scrollLeft + target.getBoundingClientRect().left - node.getBoundingClientRect().left,
      behavior: scrollBehavior(),
    });
    setSlide(next);
    announce(`후기 ${next + 1} / ${featured.length}: ${featured[next].name}, ${featured[next].company}`);
  };

  return (
    <section ref={rootRef} className="testimonials" aria-labelledby={`${uid}-title`}>
      <div className="testimonials-main">
        <SectionHeading
          className="testimonials-head"
          eyebrow={
            <Badge variant="outline" size="sm">
              <Icon name={eyebrowIcon} size={14} />
              {eyebrow}
            </Badge>
          }
          title={title}
          titleAs={titleAs}
          size={headingSize}
          titleProps={{ ...titleProps, id: `${uid}-title`, tabIndex: -1 }}
        />

        {/* ---- Aggregate rating ---- */}
        <div className="testimonials-summary" role="group" aria-labelledby={`${uid}-summary`}>
          <div className="testimonials-score">
            <strong className="testimonials-average">
              <CountingNumber
                value={Number(averageText)}
                format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                start="visible"
              />
            </strong>
            <div className="testimonials-score-meta">
              <Rating
                readOnly
                half
                size="sm"
                value={Math.round(average * 2) / 2}
                aria-label={`평균 평점 5점 만점에 ${averageText}점`}
              />
              <span id={`${uid}-summary`} className="testimonials-count">
                리뷰 <CountingNumber value={total} locale="ko-KR" start="visible" />개 · {countNote}
              </span>
            </div>
          </div>
          <ul className="testimonials-bars" aria-label="별점 분포">
            {histogram.map((count, index) => {
              const stars = 5 - index;
              const percent = Math.round((count / total) * 100);
              return (
                <li key={stars}>
                  <Progress
                    layout="inline"
                    size="xs"
                    showValue
                    value={seen ? (count / total) * 100 : 0}
                    label={
                      <span className="testimonials-bar-label" aria-hidden="true">
                        {stars}
                        <Icon name="star" size={11} />
                      </span>
                    }
                    aria-label={`${stars}점 리뷰`}
                    aria-valuetext={`${formatNumber(count)}개, ${percent}%`}
                  />
                </li>
              );
            })}
          </ul>
          <div className="testimonials-sources">
            {awards.length > 0 && (
              <ul className="testimonials-awards" aria-label="수상과 지표">
                {awards.map((award) => (
                  <li key={award.label}>
                    <Badge size="sm" variant="outline">
                      <Icon name={award.icon} size={12} />
                      {award.label}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            {source && <p className="module-small">{source}</p>}
          </div>
        </div>

        {/* ---- Featured testimonial carousel ---- */}
        <div className="testimonials-feature">
          <Carousel
            ref={carouselRef}
            id={`${uid}-carousel`}
            snap="center"
            effect="focus"
            tabIndex={0}
            aria-label="대표 고객 후기"
            className="testimonials-carousel"
            itemClassName="testimonials-slide"
            items={featured.map((voice, index) => ({
              id: `${uid}-slide-${index}`,
              content: (
                <figure className="testimonials-quote" data-current={slide === index || undefined}>
                  <Badge size="sm" variant="outline" className="testimonials-result">
                    <Icon name="trending-up" size={12} />
                    {voice.result}
                  </Badge>
                  <blockquote className="testimonials-quote-text">
                    <p>{voice.quote}</p>
                  </blockquote>
                  <figcaption className="testimonials-person">
                    <AvatarLabel
                      avatar={<Avatar size="sm" name={voice.name} color={tone(index)} aria-hidden="true" />}
                      title={voice.name}
                      description={`${voice.role} · ${voice.company}`}
                    />
                    <Rating
                      readOnly
                      half
                      size="xs"
                      value={voice.score}
                      className="testimonials-stars"
                      aria-label={`평점 5점 만점에 ${voice.score}점`}
                    />
                  </figcaption>
                </figure>
              ),
            }))}
          />
          <div className="testimonials-controls">
            <Button
              variant="outline"
              size="sm"
              shape="circle"
              aria-label="이전 후기"
              aria-controls={`${uid}-carousel`}
              onClick={() => goTo(slide - 1)}
            >
              <Icon name="chevron-left" size={16} />
            </Button>
            <span className="testimonials-position" aria-hidden="true">
              <SlidingNumber value={slide + 1} />
              <span className="testimonials-position-total">/ {featured.length}</span>
            </span>
            <Button
              variant="outline"
              size="sm"
              shape="circle"
              aria-label="다음 후기"
              aria-controls={`${uid}-carousel`}
              onClick={() => goTo(slide + 1)}
            >
              <Icon name="chevron-right" size={16} />
            </Button>
            <div className="testimonials-dots" role="group" aria-label="후기 선택">
              {featured.map((voice, index) => (
                <button
                  key={voice.name}
                  type="button"
                  className="testimonials-dot"
                  aria-label={`${index + 1}번째 후기: ${voice.name}`}
                  aria-current={slide === index || undefined}
                  onClick={() => goTo(index)}
                />
              ))}
            </div>
          </div>
          <LiveRegion message={announcement} />
        </div>
      </div>

      {/* ---- Marquee ---- */}
      <div
        className="testimonials-marquee"
        role="region"
        aria-label="고객 한 줄 후기"
        data-paused={paused || undefined}
      >
        <div className="testimonials-marquee-bar">
          <span className="module-small">한 줄 후기 {voices.length}개</span>
          <Button
            size="xs"
            variant="ghost"
            className="testimonials-marquee-toggle"
            leftIcon={
              paused ? (
                <Icon name="play" size={12} />
              ) : (
                <Icon name="pause" size={12} />
              )
            }
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? '자동 넘김 재생' : '자동 넘김 일시정지'}
          </Button>
        </div>
        <Mask fade="x" fadeSize="sm" className="testimonials-marquee-viewport">
          <div
            className="testimonials-marquee-track"
            style={{ '--testimonials-count': voices.length } as CSSProperties}
          >
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                className="testimonials-marquee-list"
                data-copy={copy || undefined}
                aria-hidden={copy ? true : undefined}
              >
                {voices.map((voice, index) => (
                  <li key={voice.name} className="testimonials-card">
                    <figure className="testimonials-card-figure">
                      <Rating
                        readOnly
                        half
                        size="xs"
                        value={voice.score}
                        className="testimonials-stars"
                        aria-label={`평점 5점 만점에 ${voice.score}점`}
                      />
                      <blockquote className="testimonials-card-quote">
                        <p>{voice.quote}</p>
                      </blockquote>
                      <figcaption className="testimonials-person testimonials-person-sm">
                        <AvatarLabel
                          avatar={<Avatar size="xs" name={voice.name} color={tone(index + 1)} aria-hidden="true" />}
                          title={voice.name}
                          description={`${voice.role} · ${voice.company}`}
                        />
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </Mask>
      </div>
    </section>
  );
}
