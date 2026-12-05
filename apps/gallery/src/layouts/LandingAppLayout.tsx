import './landing-app.css';
import { useId, useState, type CSSProperties } from 'react';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Icon,
  MockupPhone,
  Rating,
  RotatingText,
  Tabs,
} from '@neowave/core';
import { CtaBannerModule } from '../modules/CtaBannerModule';
import { FaqModule } from '../modules/FaqModule';
import { FeaturesModule } from '../modules/FeaturesModule';
import { LandingSite, LandingSiteSection, useLandingSite } from './landing-site';
import {
  APP_FAQ_CATEGORIES,
  APP_FAQS,
  APP_FEATURES,
  APP_FOOTER,
  APP_PAGE_ID,
  APP_SECTIONS,
  HABIT_KINDS,
  HOW_STEPS,
  STREAK_CATEGORY,
  type HowStep,
  type StoreId,
} from './landing-app-data';
import { AppDownloadModal, AppStoreButtons } from './landing-app-download';
import { AppStepScreen, AppTodayScreen } from './landing-app-phone';
import { AppReviews } from './landing-app-reviews';

/*
 * NW-L-LANDING-APP — 앱 소개 랜딩(습관 기록 앱 ‘루티’).
 *
 *   공용 틀(landing-site): 상단 메뉴(섹션 추적) · 섹션 띠 · 드러남 · 푸터
 *   첫 화면: 문구 + 스토어 버튼 + 평점, 오른쪽 휴대폰(core MockupPhone)에서 오늘 루틴을 직접 체크해 본다
 *   기능: FeaturesModule(문구·항목만 바꿈)
 *   사용법: core Tabs 3단계 — 단계마다 휴대폰 화면이 바뀐다
 *   후기: 평점 분포를 누르면 그 점수 후기만(없으면 EmptyState)
 *   자주 묻는 질문: FaqModule · 마지막 띠: CtaBannerModule(스토어 버튼)
 *   앱 받기 창: 스토어 고르기 + QR + 문자로 링크 받기(검사·보내는 중·보냄)
 */

const PROOF = ['김하린', '박도윤', '이서진', '최윤아'];

function AppHero({ onDownload }: { onDownload: (store: StoreId) => void }) {
  const uid = useId();
  return (
    <section className="landing-app-hero" aria-labelledby={`${uid}-title`}>
      <div className="landing-site-container landing-app-hero-grid">
        <div className="landing-app-hero-copy">
          <Badge variant="soft" size="md" className="landing-app-hero-badge">
            <Icon name="sparkles" size={14} />
            3.0 업데이트 · 친구와 함께하기
          </Badge>
          <h1 id={`${uid}-title`} className="landing-app-hero-title" tabIndex={-1}>
            작은 습관이{' '}
            <span className="landing-app-hero-rotate">
              <RotatingText words={['아침을', '한 주를', '한 해를']} interval={2600} />
            </span>{' '}
            바꿔요
          </h1>
          <p className="landing-app-hero-lead">
            하루 한 번 체크하는 것만으로 충분해요. 루티가 알림부터 기록, 리포트까지 챙겨 드릴게요.
          </p>
          <AppStoreButtons onPick={onDownload} />
          <div className="landing-app-proof">
            <span className="landing-app-proof-item">
              <Rating value={4.5} half readOnly size="xs" aria-label="5점 만점에 4.8점" />
              <span>
                <strong>4.8</strong> 리뷰 1.2만 개
              </span>
            </span>
            <span className="landing-app-proof-item">
              <AvatarGroup size="xs" aria-hidden="true">
                {PROOF.map((name) => (
                  <Avatar key={name} name={name} initials={name.slice(1, 2)} />
                ))}
              </AvatarGroup>
              <span>
                <strong>120만 명</strong>이 쓰는 중
              </span>
            </span>
          </div>
        </div>

        <div className="landing-app-hero-visual">
          <span className="landing-app-float landing-app-float--a landing-app-cat" data-cat={STREAK_CATEGORY} aria-hidden="true">
            <Icon name="flame" size={16} />
            21일 연속
          </span>
          <span className="landing-app-float landing-app-float--b landing-app-cat" data-cat={HABIT_KINDS.move.category} aria-hidden="true">
            <Icon name="bell" size={16} />
            스트레칭할 시간이에요
          </span>
          <MockupPhone className="landing-app-phone" aria-label="루티 앱 미리보기 — 눌러서 체크해 보세요">
            <AppTodayScreen />
          </MockupPhone>
        </div>
      </div>
    </section>
  );
}

function AppFeatures() {
  const { sectionHref, demoLink } = useLandingSite();
  return (
    <FeaturesModule
      eyebrow="기능"
      title="꾸준함을 돕는 것만 담았어요"
      description="복잡한 설정 없이 켜자마자 쓰는 기능들이에요. 필요할 때 하나씩 켜 보세요."
      more={null}
      featured={null}
      titleAs="h2"
      headingSize="lg"
      headingAlign="center"
      titleProps={{ 'data-landing-site-heading': '' }}
      items={APP_FEATURES.map((feature) => ({
        ...feature,
        href: sectionHref('features'),
        onClick: (event) => demoLink(event, feature.title),
      }))}
    />
  );
}

function AppHow() {
  const [step, setStep] = useState<HowStep>('pick');
  const index = HOW_STEPS.findIndex((item) => item.key === step);
  // 이전·다음 버튼은 패널과 함께 다시 그려지므로 같은 자리의 버튼으로 포커스를 되돌린다
  const go = (next: number, button: HTMLElement) => {
    const which = button.dataset.go;
    setStep(HOW_STEPS[next].key);
    requestAnimationFrame(() => {
      const panel = button.ownerDocument.querySelector<HTMLElement>('.landing-app-how-panel');
      const again = panel?.querySelector<HTMLButtonElement>(`[data-go="${which}"]:not(:disabled)`);
      (again ?? panel?.querySelector<HTMLButtonElement>('[data-go]:not(:disabled)'))?.focus();
    });
  };

  return (
    <Tabs
      className="landing-app-how"
      variant="box"
      justified
      listLabel="사용 단계"
      activeKey={step}
      onChange={(key) => setStep(key as HowStep)}
      items={HOW_STEPS.map((item, i) => ({
        key: item.key,
        label: (
          <span className="landing-app-how-tab">
            <span className="landing-app-how-num" aria-hidden="true">
              {i + 1}
            </span>
            {item.label}
          </span>
        ),
        content:
          item.key === step ? (
            <div className="landing-app-how-panel">
              <div className="landing-app-how-copy">
                <p className="landing-app-how-step">
                  {i + 1}단계 / {HOW_STEPS.length}
                </p>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <div className="landing-app-how-nav">
                  <Button
                    variant="surface"
                    size="sm"
                    disabled={index === 0}
                    leftIcon={<Icon name="arrow-left" size={16} />}
                    data-go="prev"
                    onClick={(event) => go(index - 1, event.currentTarget)}
                  >
                    이전
                  </Button>
                  <Button
                    color="primary"
                    size="sm"
                    disabled={index === HOW_STEPS.length - 1}
                    rightIcon={<Icon name="arrow-right" size={16} />}
                    data-go="next"
                    onClick={(event) => go(index + 1, event.currentTarget)}
                  >
                    다음 단계
                  </Button>
                </div>
              </div>
              <div className="landing-app-how-visual" style={{ '--landing-app-tilt': i - 1 } as CSSProperties}>
                <MockupPhone className="landing-app-phone landing-app-phone--small" role="img" aria-label={`${item.title} 화면`}>
                  <AppStepScreen step={item.key} />
                </MockupPhone>
              </div>
            </div>
          ) : null,
      }))}
    />
  );
}

function AppCta({ onDownload }: { onDownload: (store: StoreId) => void }) {
  return (
    <section className="landing-app-cta" data-landing-site-section="download">
      <div className="landing-site-container">
        <CtaBannerModule
          titleAs="h2"
          eyebrow="오늘 시작하면 루티 플러스 한 달 무료"
          lines={['내일의 나에게', '작은 선물을 하세요']}
          lead="설치하고 습관 하나만 골라 보세요. 1분이면 첫 기록을 남길 수 있어요."
          actions={<AppStoreButtons onPick={onDownload} />}
          trust={['기본 기능 평생 무료', '광고 없음', 'iOS 16 · Android 10 이상']}
          promo={false}
        />
      </div>
    </section>
  );
}

export function LandingAppLayout() {
  const [download, setDownload] = useState<StoreId | null>(null);

  return (
    <LandingSite
      pageId={APP_PAGE_ID}
      className="landing-app"
      brand={{ name: '루티', mark: <Icon name="circle-check" size={18} /> }}
      sections={APP_SECTIONS}
      actions={
        <Button size="sm" color="primary" aria-haspopup="dialog" onClick={() => setDownload('ios')}>
          앱 받기
        </Button>
      }
      footer={{
        description: '작은 습관을 매일 기록하는 앱. 120만 명이 루티와 함께 하루를 시작해요.',
        columns: APP_FOOTER,
        legal: '© 2026 루티. 갤러리 데모 페이지이며 실제 서비스가 아닙니다.',
      }}
    >
      <AppHero onDownload={setDownload} />

      <LandingSiteSection id="features" tone="muted">
        <AppFeatures />
      </LandingSiteSection>

      <LandingSiteSection
        id="how"
        eyebrow="사용법"
        eyebrowIcon="smartphone"
        title="세 단계면 충분해요"
        description="고르고, 알림을 맞추고, 돌아보세요. 나머지는 루티가 할게요."
      >
        <AppHow />
      </LandingSiteSection>

      <LandingSiteSection
        id="reviews"
        tone="muted"
        eyebrow="후기"
        eyebrowIcon="message-circle"
        title="매일 쓰는 사람들의 이야기"
        description="스토어에 남겨진 후기를 그대로 옮겼어요. 점수를 눌러 골라 보세요."
      >
        <AppReviews />
      </LandingSiteSection>

      <LandingSiteSection
        id="faq"
        eyebrow="자주 묻는 질문"
        eyebrowIcon="circle-help"
        title="궁금한 점이 있으신가요?"
      >
        <div className="landing-app-faq-body">
          <FaqModule
            categories={APP_FAQ_CATEGORIES}
            items={APP_FAQS}
            suggestions={['백업', '환불', '위젯']}
            defaultOpen={['free']}
            placeholder="궁금한 내용을 검색하세요 (예: 백업)"
          />
        </div>
      </LandingSiteSection>

      <AppCta onDownload={setDownload} />

      <AppDownloadModal store={download} onStore={setDownload} onClose={() => setDownload(null)} />
    </LandingSite>
  );
}
