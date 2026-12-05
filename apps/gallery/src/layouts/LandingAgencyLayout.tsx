import './landing-agency.css';
import { useId, useState, type CSSProperties } from 'react';
import { Accordion, Avatar, Badge, Button, Icon, Status } from '@neowave/core';
import { TestimonialsModule } from '../modules/TestimonialsModule';
import { LandingSite, LandingSiteSection, LandingStats, useLandingSite } from './landing-site';
import {
  AGENCY_FOOTER,
  AGENCY_PAGE_ID,
  AGENCY_REVIEWS,
  AGENCY_SECTIONS,
  CLIENTS,
  SERVICES,
  TEAM,
  type ServiceId,
} from './landing-agency-data';
import { AgencyContact } from './landing-agency-contact';
import { AgencyWork } from './landing-agency-work';

/*
 * NW-L-LANDING-AGENCY — 에이전시·포트폴리오 랜딩(디자인 스튜디오 ‘결’).
 *
 *   공용 틀(landing-site): 상단 메뉴(섹션 추적) · 섹션 띠 · 드러남 · 푸터
 *   첫 화면: 큰 문구(줄마다 올라옴) + 숫자(CountingNumber) + 함께한 곳
 *   작업: 서비스 칩·업종으로 거르기(없으면 EmptyState) → 사례 창(앞뒤 이동, ‘비슷한 프로젝트 문의’)
 *   후기: TestimonialsModule — 종료 설문 평점, 사례 성과가 붙은 대표 후기, 흐르는 한 줄 후기
 *   서비스: 어두운 띠의 Accordion — 항목마다 ‘이 서비스로 문의’
 *   팀: 구성원 카드 + 채용 카드
 *   문의: 연락처(복사) + 문의 폼(검사 → 보내는 중 → 접수). 사례·서비스에서 오면 서비스를 골라 둔다.
 */

const HERO_LINES = ['브랜드가', '오래 기억되도록', '설계합니다'];

const STATS = [
  { value: 140, suffix: '+', label: '함께한 브랜드' },
  { value: 18, label: '디자인 어워드' },
  { value: 92, suffix: '%', label: '다시 찾는 고객' },
];

function AgencyHero() {
  const uid = useId();
  const { sectionHref, onSectionLink } = useLandingSite();
  return (
    <section className="landing-agency-hero" aria-labelledby={`${uid}-title`}>
      <div className="landing-site-container">
        <p className="landing-agency-hero-status">
          <Status color="success" pulse aria-hidden="true" />
          2027년 2월부터 새 프로젝트를 받아요
        </p>
        <h1 id={`${uid}-title`} className="landing-agency-hero-title" tabIndex={-1}>
          {HERO_LINES.map((line, index) => (
            <span key={line} className="landing-agency-hero-line">
              <span style={{ '--i': index } as CSSProperties}>{line}</span>
            </span>
          ))}
        </h1>
        <div className="landing-agency-hero-foot">
          <p className="landing-agency-hero-lead">
            결은 브랜딩·제품·모션·공간을 한 팀에서 다루는 디자인 스튜디오예요. 2014년부터 140개가 넘는 브랜드와
            일했어요.
          </p>
          <div className="landing-agency-hero-actions">
            <Button
              as="a"
              href={sectionHref('contact')}
              size="lg"
              color="primary"
              rightIcon={<Icon name="arrow-right" size={16} />}
              onClick={(event: React.MouseEvent) => onSectionLink(event, 'contact')}
            >
              프로젝트 문의
            </Button>
            <Button
              as="a"
              href={sectionHref('work')}
              size="lg"
              variant="outline"
              onClick={(event: React.MouseEvent) => onSectionLink(event, 'work')}
            >
              작업 보기
            </Button>
          </div>
        </div>
        <LandingStats variant="rule" className="landing-agency-stats" items={STATS} />
        <div className="landing-agency-clients">
          <p>함께한 곳</p>
          <ul>
            {CLIENTS.map((client) => (
              <li key={client}>{client}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function AgencyServices({ onInquire }: { onInquire: (service: ServiceId) => void }) {
  return (
    <Accordion
      className="landing-agency-services"
      variant="flush"
      icon="plus"
      headingLevel={3}
      defaultActiveIds={['brand']}
      items={SERVICES.map((service, index) => ({
        id: service.id,
        title: (
          <span className="landing-agency-service-title">
            <span className="landing-agency-service-num" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            {service.title}
          </span>
        ),
        content: (
          <div className="landing-agency-service">
            <p className="landing-agency-service-text">{service.text}</p>
            <ul className="landing-agency-service-list" aria-label={`${service.title} 산출물`}>
              {service.deliverables.map((item) => (
                <li key={item}>
                  <Icon name="check" size={14} />
                  {item}
                </li>
              ))}
            </ul>
            <div className="landing-agency-service-foot">
              <span>
                <Icon name="clock" size={14} />
                {service.weeks}
              </span>
              <span>{service.from}</span>
              <Button
                size="sm"
                variant="outline"
                rightIcon={<Icon name="arrow-right" size={14} />}
                onClick={() => onInquire(service.id)}
              >
                이 서비스로 문의
              </Button>
            </div>
          </div>
        ),
      }))}
    />
  );
}

function AgencyTeam() {
  const { demoLink, sectionHref } = useLandingSite();
  return (
    <ul className="landing-agency-team">
      {TEAM.map((member, index) => (
        <li key={member.name} className="landing-agency-member" data-reveal style={{ '--i': index } as CSSProperties}>
          <Avatar size="xl" shape="squircle" name={member.name} initials={member.name.slice(1)} />
          <p className="landing-agency-member-name">{member.name}</p>
          <p className="landing-agency-member-role">{member.role}</p>
          <p className="landing-agency-member-line">“{member.line}”</p>
        </li>
      ))}
      <li className="landing-agency-member landing-agency-hiring" data-reveal style={{ '--i': TEAM.length } as CSSProperties}>
        <span className="landing-agency-hiring-icon" aria-hidden="true">
          <Icon name="users" size={22} />
        </span>
        <p className="landing-agency-member-name">함께할 사람을 찾아요</p>
        <p className="landing-agency-member-role">프로덕트 디자이너 · 모션 디자이너</p>
        <Button
          as="a"
          href={sectionHref('team')}
          size="sm"
          variant="outline"
          onClick={(event: React.MouseEvent) => demoLink(event, '채용 공고')}
        >
          채용 공고 보기
        </Button>
      </li>
    </ul>
  );
}

function AgencyPage() {
  const { jump } = useLandingSite();
  const [preset, setPreset] = useState<{ service: ServiceId; nonce: number } | null>(null);
  const inquire = (service: ServiceId) => {
    setPreset({ service, nonce: Date.now() });
    // 창이 닫힌 뒤 문의 섹션으로 — 제목으로 포커스가 가고, 폼은 바로 아래에 있다
    requestAnimationFrame(() => jump('contact'));
  };

  return (
    <>
      <AgencyHero />

      <LandingSiteSection
        id="work"
        eyebrow="작업"
        eyebrowIcon="layout-grid"
        title="최근에 만든 것들"
        description="문제를 어떻게 풀었는지까지 보여 드려요. 카드를 누르면 사례를 볼 수 있어요."
        align="start"
      >
        <AgencyWork onInquire={inquire} />
      </LandingSiteSection>

      <LandingSiteSection id="voices" tone="muted">
        <TestimonialsModule
          eyebrow="고객 후기"
          eyebrowIcon="message-circle"
          title="함께한 팀이 다시 결을 찾는 이유"
          titleAs="h2"
          headingSize="lg"
          titleProps={{ 'data-landing-site-heading': '' }}
          {...AGENCY_REVIEWS}
        />
      </LandingSiteSection>

      <LandingSiteSection
        id="services"
        tone="inverse"
        eyebrow="서비스"
        eyebrowIcon="pen-tool"
        title="한 팀이 처음부터 끝까지"
        description="전략에서 출시까지 같은 사람들이 맡아요. 필요한 것만 골라 시작할 수도 있어요."
        align="start"
      >
        <AgencyServices onInquire={inquire} />
      </LandingSiteSection>

      <LandingSiteSection
        id="team"
        eyebrow="팀"
        eyebrowIcon="users"
        title="작은 팀, 깊은 대화"
        description="다섯 명이 한 번에 세 프로젝트만 맡아요. 그래서 모든 회의에 디렉터가 들어가요."
      >
        <AgencyTeam />
      </LandingSiteSection>

      <LandingSiteSection
        id="contact"
        tone="muted"
        eyebrow="문의"
        eyebrowIcon="mail"
        title="프로젝트를 이야기해 주세요"
        align="start"
      >
        <AgencyContact preset={preset} />
      </LandingSiteSection>
    </>
  );
}

function AgencyHeaderAction() {
  const { sectionHref, onSectionLink } = useLandingSite();
  return (
    <Button
      as="a"
      href={sectionHref('contact')}
      size="sm"
      color="primary"
      onClick={(event: React.MouseEvent) => onSectionLink(event, 'contact')}
    >
      문의하기
    </Button>
  );
}

export function LandingAgencyLayout() {
  return (
    <LandingSite
      pageId={AGENCY_PAGE_ID}
      className="landing-agency"
      brand={{ name: '결 스튜디오', mark: <Icon name="pen-tool" size={18} /> }}
      sections={AGENCY_SECTIONS}
      actions={<AgencyHeaderAction />}
      footer={{
        description: '브랜드가 오래 기억되도록 설계하는 디자인 스튜디오. 서울 성수에서 일해요.',
        columns: AGENCY_FOOTER,
        legal: '© 2026 결 스튜디오. 갤러리 데모 페이지이며 실제 회사가 아닙니다.',
        extra: (
          <Badge variant="outline" size="sm">
            <Icon name="award" size={14} />
            2025 공공디자인 대상
          </Badge>
        ),
      }}
    >
      <AgencyPage />
    </LandingSite>
  );
}
