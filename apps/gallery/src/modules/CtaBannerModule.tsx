import './cta-banner.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Badge, Button, Icon, ShimmeringText, Shine } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';

const trust = ['신용카드 등록 없이', '14일 무료 체험', '언제든 해지 가능'];

export function CtaBannerModule() {
  const uid = useId();
  const bannerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const [promoOpen, setPromoOpen] = useState(true);
  const [announcement, announce] = useAnnouncer();

  // The headline and actions rise in the first time the banner scrolls into view
  useEffect(() => {
    const node = bannerRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      node.setAttribute('data-shown', '');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.setAttribute('data-shown', '');
        observer.disconnect();
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const dismiss = () => {
    setPromoOpen(false);
    announce('프로모션 배너를 닫았습니다.');
    requestAnimationFrame(() => restoreRef.current?.focus());
  };
  const restore = () => {
    setPromoOpen(true);
    announce('프로모션 배너를 다시 표시했습니다.');
    requestAnimationFrame(() => closeRef.current?.focus());
  };

  return (
    <div className="cta-banner">
      {/* ---- Main banner: always the dark theme scope, in both page themes ---- */}
      <section
        ref={bannerRef}
        className="cta-banner-main"
        data-theme="neowave-dark"
        aria-labelledby={`${uid}-title`}
      >
        <div className="cta-banner-bg" aria-hidden="true">
          <span className="cta-banner-aurora" />
          <span className="cta-banner-glow cta-banner-glow-a" />
          <span className="cta-banner-glow cta-banner-glow-b" />
          <span className="cta-banner-grain" />
        </div>

        <div className="cta-banner-content">
          <p className="cta-banner-eyebrow cta-banner-rise" style={{ '--cta-banner-i': 0 } as CSSProperties}>
            <span className="cta-banner-live" aria-hidden="true" />
            <ShimmeringText duration={2800}>지금 시작하면 Pro 기능을 14일 동안 무료로</ShimmeringText>
          </p>
          <h3 id={`${uid}-title`} className="cta-banner-title">
            <span className="cta-banner-line">
              <span style={{ '--cta-banner-i': 1 } as CSSProperties}>오늘 그린 화면을</span>
            </span>{' '}
            <span className="cta-banner-line">
              <span style={{ '--cta-banner-i': 2 } as CSSProperties}>내일 출시하세요</span>
            </span>
          </h3>
          <p className="cta-banner-lead cta-banner-rise" style={{ '--cta-banner-i': 3 } as CSSProperties}>
            72개 컴포넌트와 모션, 라이트·다크 테마가 이미 준비돼 있어요. 팀 전체가 같은 언어로 만들기 시작하세요.
          </p>
          <div className="cta-banner-actions cta-banner-rise" style={{ '--cta-banner-i': 4 } as CSSProperties}>
            <Shine trigger="loop" interval={4000} radius="pill" className="cta-banner-shine">
              <Button
                as="a"
                href="#/modules?module=NW-M-SIGN-UP"
                size="lg"
                color="primary"
                rightIcon={<Icon name="arrow-right" size={16} />}
                className="cta-banner-primary"
              >
                무료로 시작하기
              </Button>
            </Shine>
            <Button
              as="a"
              href="#/modules?module=NW-M-BOOKING"
              size="lg"
              variant="outline"
              leftIcon={<Icon name="calendar" size={16} />}
              className="cta-banner-secondary"
            >
              도입 상담 예약
            </Button>
          </div>
          <ul className="cta-banner-trust cta-banner-rise" style={{ '--cta-banner-i': 5 } as CSSProperties}>
            {trust.map((item) => (
              <li key={item}>
                <span className="cta-banner-check" aria-hidden="true">
                  <Icon name="check" size={12} strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- Dismissible variant: a slim promotion strip ---- */}
      <div className="cta-banner-collapse" data-open={promoOpen || undefined}>
        <div className="cta-banner-collapse-inner">
          <aside className="cta-banner-strip" aria-label="연말 프로모션">
            <span className="cta-banner-strip-icon" aria-hidden="true">
              <Icon name="sparkles" size={16} />
            </span>
            <p className="cta-banner-strip-text">
              <Badge size="sm" color="primary" className="cta-banner-strip-badge">
                연말 혜택
              </Badge>
              <span>
                연간 결제로 바꾸면 <strong>2개월 무료</strong> · 12월 31일까지
              </span>
            </p>
            <Button
              as="a"
              href="#/modules?module=NW-M-PRICING"
              size="sm"
              variant="outline"
              className="cta-banner-strip-cta"
              tabIndex={promoOpen ? undefined : -1}
            >
              요금제 보기
            </Button>
            <Button
              ref={closeRef}
              size="sm"
              variant="ghost"
              shape="circle"
              className="cta-banner-close"
              aria-label="프로모션 배너 닫기"
              tabIndex={promoOpen ? undefined : -1}
              onClick={dismiss}
            >
              <Icon name="x" size={16} />
            </Button>
          </aside>
        </div>
      </div>
      {!promoOpen && (
        <div className="cta-banner-restore">
          <span className="module-small">배너를 닫았어요.</span>
          <Button
            ref={restoreRef}
            size="xs"
            variant="ghost"
            leftIcon={<Icon name="refresh-cw" size={12} />}
            onClick={restore}
          >
            다시 보기
          </Button>
        </div>
      )}
      <LiveRegion message={announcement} />
    </div>
  );
}
