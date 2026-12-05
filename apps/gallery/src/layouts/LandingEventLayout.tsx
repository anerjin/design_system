import './landing-event.css';
import { useId, useState, type MouseEvent } from 'react';
import { Badge, Button, CopyButton, CountdownTimer, Icon } from '@neowave/core';
import { FaqModule } from '../modules/FaqModule';
import { LandingSite, LandingSiteSection, useLandingSite } from './landing-site';
import {
  EVENT_FAQ_CATEGORIES,
  EVENT_FAQS,
  EVENT_FOOTER,
  EVENT_PAGE_ID,
  EVENT_SECTIONS,
  OPENING,
  SESSIONS,
  SPEAKERS,
} from './landing-event-data';
import { EventSchedule } from './landing-event-schedule';
import { EventSpeakers } from './landing-event-speakers';
import { EventTickets } from './landing-event-tickets';

/*
 * NW-L-LANDING-EVENT — 행사·컨퍼런스 랜딩(디자인 시스템 컨퍼런스 ‘FORM 27’).
 *
 *   공용 틀(landing-site): 상단 메뉴(섹션 추적) · 섹션 띠 · 드러남 · 푸터
 *   첫 화면: 어두운 범위, 큰 행사 이름, 개막까지 CountdownTimer(낭독은 기본값 그대로 꺼 둠)
 *   연사: 카드 → 소개 창 → ‘일정에서 보기’가 그 날 탭으로 가서 세션을 짚어 준다
 *   일정: Day 1 · Day 2 · 내 일정(담기, 시간 겹침, 비면 EmptyState), 장소로 거르기
 *   장소: 약도 그림 + 주소·교통(복사)
 *   티켓: 종류(매진 포함) · 인원 · 합계 → 구매 창(검사 → 결제 중 → QR 티켓)
 *   자주 묻는 질문: FaqModule
 */

const ADDRESS = '서울 성동구 성수일로 12, 성수 아트홀';
const STAY_CODE = 'FORM27STAY';

function EventHero() {
  const uid = useId();
  const { sectionHref, onSectionLink } = useLandingSite();
  const [opened, setOpened] = useState(false);
  const talks = SESSIONS.filter((session) => !session.break).length;

  return (
    <section className="landing-event-hero" data-nw-mode="dark" aria-labelledby={`${uid}-title`}>
      <div className="landing-event-hero-art" aria-hidden="true">
        <span className="landing-event-hero-orb landing-event-hero-orb--a" />
        <span className="landing-event-hero-orb landing-event-hero-orb--b" />
      </div>
      <div className="landing-site-container landing-event-hero-inner">
        <p className="landing-event-hero-meta">
          <span>
            <Icon name="calendar" size={16} />
            2027. 3. 18 – 19
          </span>
          <span>
            <Icon name="map-pin" size={16} />
            서울 성수 아트홀
          </span>
        </p>
        <h1 id={`${uid}-title`} className="landing-event-hero-title" tabIndex={-1}>
          FORM <span>27</span>
          <span className="nw-sr-only"> — 디자인 시스템 컨퍼런스</span>
        </h1>
        <p className="landing-event-hero-sub">
          디자인 시스템을 만드는 사람들의 이틀. 세션 {talks}개, 연사 {SPEAKERS.length}명, 그리고 같은 고민을 하는 600명.
        </p>
        <div className="landing-event-hero-count">
          <span className="landing-event-hero-count-label">{opened ? '지금 진행 중이에요' : '개막까지'}</span>
          {!opened && <CountdownTimer target={OPENING} aria-label="개막까지 남은 시간" onComplete={() => setOpened(true)} />}
        </div>
        <div className="landing-event-hero-actions">
          <Button
            as="a"
            href={sectionHref('tickets')}
            size="lg"
            color="primary"
            leftIcon={<Icon name="ticket" size={18} />}
            onClick={(event: MouseEvent) => onSectionLink(event, 'tickets')}
          >
            티켓 구매
          </Button>
          <Button
            as="a"
            href={sectionHref('schedule')}
            size="lg"
            variant="outline"
            onClick={(event: MouseEvent) => onSectionLink(event, 'schedule')}
          >
            일정 보기
          </Button>
          <Badge variant="soft" color="warning" className="landing-event-hero-badge">
            <Icon name="flame" size={14} />
            얼리버드 38석 남음
          </Badge>
        </div>
      </div>
    </section>
  );
}

function EventVenue() {
  return (
    <div className="landing-event-venue">
      <div className="landing-event-map" role="img" aria-label={`약도: 성수역 3번 출구에서 ${ADDRESS}까지 걸어서 5분`} data-reveal>
        <span className="landing-event-map-river" />
        <span className="landing-event-map-road landing-event-map-road--h" />
        <span className="landing-event-map-road landing-event-map-road--v" />
        <span className="landing-event-map-station">
          <Icon name="train-front" size={14} />
          성수역
        </span>
        <span className="landing-event-map-route" />
        <span className="landing-event-map-pin">
          <Icon name="map-pin" size={20} />
        </span>
      </div>
      <dl className="landing-event-venue-info" data-reveal>
        <div>
          <dt>
            <Icon name="map-pin" size={16} />
            주소
          </dt>
          <dd>
            {ADDRESS}
            <CopyButton value={ADDRESS} size="xs" label="주소 복사" copiedLabel="복사됨" />
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="train-front" size={16} />
            지하철
          </dt>
          <dd>2호선 성수역 3번 출구에서 걸어서 5분</dd>
        </div>
        <div>
          <dt>
            <Icon name="clock" size={16} />
            입장
          </dt>
          <dd>두 날 모두 오전 9시부터 등록 — 신분증을 챙겨 주세요</dd>
        </div>
        <div>
          <dt>
            <Icon name="triangle-alert" size={16} />
            주차
          </dt>
          <dd>주차 지원이 없어요. 대중교통을 이용해 주세요.</dd>
        </div>
        <div>
          <dt>
            <Icon name="coffee" size={16} />
            숙소 할인
          </dt>
          <dd>
            제휴 호텔 15% 할인 코드 <code>{STAY_CODE}</code>
            <CopyButton value={STAY_CODE} size="xs" label="코드 복사" copiedLabel="복사됨" />
          </dd>
        </div>
      </dl>
    </div>
  );
}

function EventPage() {
  const [focus, setFocus] = useState<{ id: string; nonce: number } | null>(null);
  return (
    <>
      <EventHero />

      <LandingSiteSection
        id="speakers"
        eyebrow="연사"
        eyebrowIcon="mic"
        title="현장에서 시스템을 만드는 사람들"
        description="이름을 누르면 소개와 세션 시간을 볼 수 있어요."
      >
        <EventSpeakers onShowSession={(id) => setFocus({ id, nonce: Date.now() })} />
      </LandingSiteSection>

      <LandingSiteSection
        id="schedule"
        tone="muted"
        eyebrow="일정"
        eyebrowIcon="calendar"
        title="이틀의 시간표"
        description="듣고 싶은 세션을 담아 나만의 일정을 만드세요. 같은 시간에 두 개를 담으면 알려 드려요."
      >
        <EventSchedule focus={focus} />
      </LandingSiteSection>

      <LandingSiteSection id="venue" eyebrow="장소" eyebrowIcon="map-pin" title="성수 아트홀에서 만나요" align="start">
        <EventVenue />
      </LandingSiteSection>

      <LandingSiteSection
        id="tickets"
        tone="muted"
        eyebrow="티켓"
        eyebrowIcon="ticket"
        title="자리를 잡아 두세요"
        description="얼리버드는 1월 31일까지, 좌석이 다 팔리면 일찍 마감돼요."
      >
        <EventTickets />
      </LandingSiteSection>

      <LandingSiteSection id="faq" eyebrow="자주 묻는 질문" eyebrowIcon="circle-help" title="궁금한 점이 있으신가요?">
        <div className="landing-event-faq">
          <FaqModule
            categories={EVENT_FAQ_CATEGORIES}
            items={EVENT_FAQS}
            suggestions={['환불', '주차', '영상']}
            defaultOpen={['refund']}
            placeholder="궁금한 내용을 검색하세요 (예: 환불)"
          />
        </div>
      </LandingSiteSection>
    </>
  );
}

function EventHeaderAction() {
  const { sectionHref, onSectionLink } = useLandingSite();
  return (
    <Button
      as="a"
      href={sectionHref('tickets')}
      size="sm"
      color="primary"
      onClick={(event: MouseEvent) => onSectionLink(event, 'tickets')}
    >
      티켓 구매
    </Button>
  );
}

export function LandingEventLayout() {
  return (
    <LandingSite
      pageId={EVENT_PAGE_ID}
      className="landing-event"
      brand={{ name: 'FORM 27', mark: <Icon name="presentation" size={18} /> }}
      sections={EVENT_SECTIONS}
      actions={<EventHeaderAction />}
      footer={{
        description: '디자인 시스템을 만드는 사람들의 연례 컨퍼런스. 2027년 3월 18–19일, 서울 성수.',
        columns: EVENT_FOOTER,
        legal: '© 2026 FORM 운영위원회. 갤러리 데모 페이지이며 실제 행사가 아닙니다.',
      }}
    >
      <EventPage />
    </LandingSite>
  );
}
