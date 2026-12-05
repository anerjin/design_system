import './landing.css';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
} from 'react';
import {
  Accordion,
  AutoHeight,
  Avatar,
  Button,
  CountingNumber,
  Icon,
  Input,
  RotatingText,
  SectionHeading,
  Shine,
  SlidingNumber,
  Status,
  Tilt,
} from '@neowave/core';
import { notify } from '../shared/toast';
import {
  LANDING_YEARLY_RATE,
  landingFaq,
  landingFeatureCards,
  landingFeatureExtras,
  landingFeatureHighlights,
  landingFooterColumns,
  landingHeadlineWords,
  landingLogos,
  landingPlans,
  landingReportBars,
  landingSections,
  landingStats,
  landingTestimonials,
  type LandingPlanId,
  type LandingSectionId,
} from './landing-data';
import { LandingProduct } from './landing-product';
import { LiveRegion } from '../shared/announce';

import { won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { isEmail } from '../shared/validate';

const PAGE_HREF = '#/layout?layout=NW-L-LANDING';
const LOGIN_HREF = '#/layout?layout=NW-L-LOGIN-1';
/** Below this layout width the nav links collapse into the menu button (matches landing.css). */
const MENU_BREAKPOINT = 860;
const days = ['월', '화', '수', '목', '금', '토', '일'];

type JumpTarget = LandingSectionId | 'start' | 'top';

const canReveal = typeof IntersectionObserver !== 'undefined';

/** Plain left clicks are handled in the page; modified clicks keep the deep link (new tab etc.). */
const isPlainClick = (event: MouseEvent) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * 랜딩 페이지 — marketing page for the fictional SaaS "릴레이".
 * The page scrolls with the document: the nav sticks under the gallery header, turns into a
 * floating bar once the page scrolls, and tracks the section in view. Sections reveal as they
 * enter the viewport (IntersectionObserver; only when the user has not asked for reduced motion).
 */
export function LandingLayout() {
  const uid = useId();
  const domId = (name: string) => `${uid}landing-${name}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const linksRef = useRef<HTMLUListElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);
  const indicatorShown = useRef(false);
  const sendTimer = useRef(0);

  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<LandingSectionId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [yearly, setYearly] = useState(false);
  const [plan, setPlan] = useState<LandingPlanId>('team');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  // 같은 오류를 다시 내도 알림(role=alert)과 흔들기가 다시 나오도록 시도마다 키를 바꾼다
  const [errorAttempt, setErrorAttempt] = useState(0);
  const [step, setStep] = useState<'form' | 'sending' | 'sent'>('form');

  /* ---- Scroll to a section (smooth unless reduced) and move focus there ---- */
  const jumpTo = useCallback(
    (target: JumpTarget, focusTarget?: HTMLElement | null) => {
      const element = target === 'top' ? rootRef.current : document.getElementById(domId(target));
      if (!element) return;
      setMenuOpen(false);
      element.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      const focusable =
        focusTarget ??
        (target === 'top' ? heroTitleRef.current : element.querySelector<HTMLElement>('[data-landing-heading]'));
      focusable?.focus({ preventScroll: true });
    },
    // domId only depends on uid, which is stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid],
  );

  const onSectionLink = (event: MouseEvent, target: JumpTarget, focusTarget?: () => HTMLElement | null) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    jumpTo(target, focusTarget?.());
  };

  const onDemoLink = (event: MouseEvent, label: string) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    notify.info(`‘${label}’ 페이지는 이 데모에 포함되어 있지 않아요.`, { autoClose: 3200 });
  };

  /* ---- Section reveal: mark [data-reveal] elements once they enter the viewport ---- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-revealed', '');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    root.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  /* ---- Nav state: "scrolled" once the top sentinel slides under the gallery header ---- */
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;
    const shell =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--shell-header')) || 56;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting && entry.boundingClientRect.top < shell + 1),
      { rootMargin: `-${Math.round(shell)}px 0px 0px 0px` },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  /* ---- Scroll spy: the section crossing a band near the top of the viewport is current ---- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.landingSection;
          if (!id) continue;
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        setActive(landingSections.find((section) => visible.has(section.id))?.id ?? null);
      },
      { rootMargin: '-30% 0px -65% 0px' },
    );
    root.querySelectorAll('[data-landing-section]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  /* ---- Sliding indicator under the current nav link ---- */
  useLayoutEffect(() => {
    const list = linksRef.current;
    if (!list) return;
    let frame = 0;
    const place = (instant: boolean) => {
      const link = active ? list.querySelector<HTMLElement>(`a[data-section="${active}"]`) : null;
      if (!link) {
        list.dataset.indicator = 'hidden';
        indicatorShown.current = false;
        return;
      }
      list.style.setProperty('--landing-ind-x', `${link.offsetLeft}px`);
      list.style.setProperty('--landing-ind-w', `${link.offsetWidth}px`);
      if (instant || !indicatorShown.current) {
        // Appearing (or re-measured): jump into place, then allow sliding from the next frame
        list.dataset.indicator = 'init';
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (list.dataset.indicator === 'init') list.dataset.indicator = 'ready';
        });
      } else {
        list.dataset.indicator = 'ready';
      }
      indicatorShown.current = true;
    };
    place(false);
    if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(frame);
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      place(true);
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [active]);

  /* ---- Mobile menu: Escape, outside press and widening the layout close it ---- */
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    // Tabbing past the last menu item closes it, so it never covers the focused content
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (next && !navRef.current?.contains(next)) setMenuOpen(false);
    };
    const nav = navRef.current;
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    nav?.addEventListener('focusout', onFocusOut);
    const root = rootRef.current;
    const resize =
      root && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (root.clientWidth >= MENU_BREAKPOINT) setMenuOpen(false);
          })
        : null;
    if (root) resize?.observe(root);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      nav?.removeEventListener('focusout', onFocusOut);
      resize?.disconnect();
    };
  }, [menuOpen]);

  /* ---- Deep link: #/layout?layout=NW-L-LANDING&section=pricing opens at that section ---- */
  useEffect(() => {
    const section = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('section');
    if (!landingSections.some((item) => item.id === section)) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(domId(section as LandingSectionId))?.scrollIntoView({ block: 'start' }),
    );
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => window.clearTimeout(sendTimer.current), []);

  /* ---- Pricing → sign-up ---- */
  const selectedPlan = landingPlans.find((item) => item.id === plan) ?? landingPlans[1];
  const priceOf = (monthly: number) => (yearly ? Math.round(monthly * LANDING_YEARLY_RATE) : monthly);

  const choosePlan = (id: LandingPlanId) => {
    // 보내는 중에 요금제를 바꾸면 완료 문구가 다른 요금제로 바뀌므로 막는다
    if (step === 'sending') return;
    setPlan(id);
    if (step !== 'sent') {
      jumpTo('start', emailRef.current);
      return;
    }
    // The form re-mounts first, then takes focus
    setStep('form');
    jumpTo('start');
    requestAnimationFrame(() => emailRef.current?.focus({ preventScroll: true }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step === 'sending') return;
    const value = email.trim();
    if (!isEmail(value)) {
      setError(value ? '이메일 형식을 확인해 주세요. 예: name@company.com' : '업무용 이메일을 입력해 주세요.');
      setErrorAttempt((count) => count + 1);
      emailRef.current?.focus();
      return;
    }
    setError('');
    // 보내는 동안 버튼이 비활성이 되므로, 포커스를 (읽기 전용이 된) 입력 칸에 둔다
    emailRef.current?.focus();
    setStep('sending');
    sendTimer.current = window.setTimeout(() => {
      setStep('sent');
      requestAnimationFrame(() => sentRef.current?.focus());
    }, 900);
  };

  const navLinks = landingSections.map((section) => (
    <li key={section.id}>
      <a
        href={`${PAGE_HREF}&section=${section.id}`}
        data-section={section.id}
        aria-current={active === section.id ? 'location' : undefined}
        onClick={(event) => onSectionLink(event, section.id)}
      >
        {section.label}
      </a>
    </li>
  ));

  const logoItems = landingLogos.map((logo) => (
    <li key={logo.name} className="landing-logo" data-nw-palette="neutral">
      <span className="landing-logo-mark" data-shape={logo.shape} />
      <span className="landing-logo-name" data-style={logo.style}>
        {logo.name}
      </span>
    </li>
  ));

  return (
    <div
      ref={rootRef}
      className="landing"
      data-scrolled={scrolled || undefined}
      // CSS may hide unrevealed elements only when the observer can show them again. Set from the first
      // render so elements start hidden instead of fading out after a visible first paint.
      data-reveal-ready={canReveal || undefined}
    >
      <span ref={sentinelRef} className="landing-sentinel" aria-hidden="true" />
      <div className="landing-backdrop" aria-hidden="true">
        <span className="landing-backdrop-grid" />
        <span className="landing-backdrop-glow" />
      </div>

      {/* ---- Navigation --------------------------------------------------------------- */}
      <header ref={navRef} className="landing-nav" data-menu-open={menuOpen || undefined}>
        <div className="landing-nav-bar">
          <a
            href={PAGE_HREF}
            className="landing-brand"
            aria-label="릴레이 홈, 페이지 맨 위로"
            onClick={(event) => onSectionLink(event, 'top')}
          >
            <span className="landing-brand-mark" aria-hidden="true">
              <i />
              <i />
            </span>
            <span className="landing-brand-name">릴레이</span>
          </a>
          <nav className="landing-nav-primary" aria-label="랜딩 페이지 섹션">
            <ul ref={linksRef} className="landing-nav-links">
              {navLinks}
            </ul>
          </nav>
          <div className="landing-nav-actions">
            <Button as="a" href={LOGIN_HREF} variant="ghost" size="sm" className="landing-nav-login">
              로그인
            </Button>
            <Button
              as="a"
              href={`${PAGE_HREF}&section=pricing`}
              color="primary"
              size="sm"
              className="landing-nav-cta"
              onClick={(event: MouseEvent) => onSectionLink(event, 'start', () => emailRef.current)}
            >
              무료로 시작하기
            </Button>
            <button
              ref={menuButtonRef}
              type="button"
              className="landing-menu-button"
              aria-expanded={menuOpen}
              aria-controls={domId('menu')}
              aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="landing-menu-icon" data-icon="menu">
                <Icon name="menu" size={18} />
              </span>
              <span className="landing-menu-icon" data-icon="close">
                <Icon name="x" size={18} />
              </span>
            </button>
          </div>
        </div>

        <div id={domId('menu')} className="landing-menu" data-open={menuOpen || undefined}>
          <div className="landing-menu-clip">
            <nav className="landing-menu-panel" aria-label="랜딩 페이지 섹션 (모바일)">
              <ul className="landing-menu-links">
                {landingSections.map((section, index) => (
                  <li key={section.id} style={{ '--i': index } as CSSProperties}>
                    <a
                      href={`${PAGE_HREF}&section=${section.id}`}
                      aria-current={active === section.id ? 'location' : undefined}
                      onClick={(event) => onSectionLink(event, section.id)}
                    >
                      {section.label}
                      <Icon name="arrow-right" size={16} />
                    </a>
                  </li>
                ))}
              </ul>
              <div className="landing-menu-actions">
                <Button as="a" href={LOGIN_HREF} variant="outline" block>
                  로그인
                </Button>
                <Button
                  as="a"
                  href={`${PAGE_HREF}&section=pricing`}
                  color="primary"
                  block
                  onClick={(event: MouseEvent) => onSectionLink(event, 'start', () => emailRef.current)}
                >
                  무료로 시작하기
                </Button>
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* ---- Hero ----------------------------------------------------------------------- */}
      <section className="landing-intro" aria-labelledby={domId('title')}>
        <div className="landing-container landing-intro-copy">
          <div className="landing-announce-wrap" data-reveal>
            <a
              href={`${PAGE_HREF}&section=features`}
              className="landing-announce"
              onClick={(event) => onSectionLink(event, 'features')}
            >
              <span className="landing-announce-tag">NEW</span>
              AI 회의 요약이 정식 출시됐어요
              <Icon name="arrow-right" size={14} />
            </a>
          </div>
          <h1
            ref={heroTitleRef}
            id={domId('title')}
            className="landing-intro-title"
            tabIndex={-1}
            data-reveal
            style={{ '--i': 1 } as CSSProperties}
          >
            흩어진 팀의 일을
            <br />
            <RotatingText words={landingHeadlineWords} interval={2800} className="landing-intro-word" /> 이어 가세요
          </h1>
          <p className="landing-intro-lead" data-reveal style={{ '--i': 2 } as CSSProperties}>
            회의에서 나온 결정은 할 일로, 할 일은 주간 보고로. 릴레이는 회의록·문서·보드·일정을 하나로 이어 팀이
            같은 맥락에서 일하게 해 주는 협업 워크스페이스입니다.
          </p>
          <div className="landing-intro-actions" data-reveal style={{ '--i': 3 } as CSSProperties}>
            <Shine trigger="hover" radius="pill">
              <Button
                as="a"
                href={`${PAGE_HREF}&section=pricing`}
                size="lg"
                color="primary"
                rightIcon={<Icon name="arrow-right" size={16} />}
                onClick={(event: MouseEvent) => onSectionLink(event, 'start', () => emailRef.current)}
              >
                14일 무료로 시작하기
              </Button>
            </Shine>
            <Button
              as="a"
              href={`${PAGE_HREF}&section=features`}
              size="lg"
              variant="outline"
              leftIcon={<Icon name="play" size={14} />}
              onClick={(event: MouseEvent) => onSectionLink(event, 'features')}
            >
              제품 둘러보기
            </Button>
          </div>
          <ul className="landing-intro-trust" data-reveal style={{ '--i': 4 } as CSSProperties}>
            <li>
              <Icon name="check" size={14} />
              카드 등록 없이 시작
            </li>
            <li>
              <Icon name="check" size={14} />
              5분이면 팀 초대까지
            </li>
            <li>
              <Icon name="check" size={14} />
              국내 리전 데이터 보관
            </li>
          </ul>
        </div>
        <div className="landing-container landing-intro-visual" data-reveal="stage" style={{ '--i': 4 } as CSSProperties}>
          <LandingProduct />
        </div>
      </section>

      {/* ---- Logo strip ----------------------------------------------------------------- */}
      <section className="landing-logos" aria-labelledby={domId('logos')}>
        <div className="landing-container">
          <p id={domId('logos')} className="landing-logos-title" data-reveal>
            스타트업부터 상장사까지, <strong>4,200개가 넘는 팀</strong>이 릴레이로 일해요
          </p>
          <div
            className="landing-marquee"
            data-paused={paused || undefined}
            data-reveal
            style={{ '--i': 1 } as CSSProperties}
          >
            <div className="landing-marquee-viewport">
              <div className="landing-marquee-track">
                <ul className="landing-logo-list" aria-label="릴레이를 쓰는 회사">
                  {logoItems}
                </ul>
                <ul className="landing-logo-list landing-logo-list-copy" aria-hidden="true">
                  {logoItems}
                </ul>
              </div>
            </div>
            <button
              type="button"
              className="landing-marquee-toggle"
              aria-label={paused ? '로고 흐름 다시 재생' : '로고 흐름 멈추기'}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Icon name="play" size={12} /> : <span className="landing-pause-glyph" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </section>

      {/* ---- Features ------------------------------------------------------------------- */}
      <section
        id={domId('features')}
        data-landing-section="features"
        className="landing-section"
        aria-labelledby={domId('features-title')}
      >
        <div className="landing-container">
          <SectionHeading
            size="lg"
            align="center"
            className="landing-section-head"
            data-reveal
            eyebrow="기능"
            eyebrowIcon={<span className="landing-eyebrow-rule" />}
            title="회의가 끝나면, 일은 이미 시작돼 있어요"
            titleProps={{ id: domId('features-title'), tabIndex: -1, 'data-landing-heading': '' }}
            description="누가 무엇을 언제까지 하는지 다시 묻지 않아도 됩니다. 릴레이가 회의·문서·할 일 사이의 빈틈을 메워요."
          />

          <ul className="landing-feature-grid">
            {[
              { kind: 'highlight' as const, item: landingFeatureHighlights[0] },
              { kind: 'card' as const, item: landingFeatureCards[0] },
              { kind: 'card' as const, item: landingFeatureCards[1] },
              { kind: 'highlight' as const, item: landingFeatureHighlights[1] },
            ].map(({ kind, item }, index) => {
              const card = (
                <article className="landing-feature" aria-labelledby={domId(`feature-${item.id}`)}>
                  <span className="landing-feature-icon" aria-hidden="true">
                    <Icon name={item.icon} size={20} />
                  </span>
                  <h3 id={domId(`feature-${item.id}`)}>{item.title}</h3>
                  <p>{item.body}</p>
                  {kind === 'highlight' && 'visual' in item && item.visual === 'summary' && <SummaryVisual />}
                  {kind === 'highlight' && 'visual' in item && item.visual === 'chart' && <ReportVisual />}
                </article>
              );
              return (
                <li
                  key={item.id}
                  className="landing-feature-slot"
                  data-wide={kind === 'highlight' || undefined}
                  data-reveal
                  style={{ '--i': index % 2 } as CSSProperties}
                >
                  {kind === 'highlight' ? <Tilt max={3}>{card}</Tilt> : card}
                </li>
              );
            })}
          </ul>

          <ul className="landing-feature-extras" aria-label="그 밖의 기능">
            {landingFeatureExtras.map((extra, index) => (
              <li key={extra.title} data-reveal style={{ '--i': index } as CSSProperties}>
                <Icon name={extra.icon} size={18} />
                <span>
                  <strong>{extra.title}</strong>
                  {extra.body}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- Pricing -------------------------------------------------------------------- */}
      <section
        id={domId('pricing')}
        data-landing-section="pricing"
        className="landing-section landing-pricing"
        aria-labelledby={domId('pricing-title')}
      >
        <div className="landing-container">
          <SectionHeading
            size="lg"
            align="center"
            className="landing-section-head"
            data-reveal
            eyebrow="요금제"
            eyebrowIcon={<span className="landing-eyebrow-rule" />}
            title="팀 규모에 맞게, 투명하게"
            titleProps={{ id: domId('pricing-title'), tabIndex: -1, 'data-landing-heading': '' }}
            description="모든 유료 요금제는 14일 무료 체험으로 시작해요. 연간 결제를 고르면 20% 할인됩니다."
          />

          <div className="landing-billing-row" data-reveal style={{ '--i': 1 } as CSSProperties}>
            <div className="landing-billing" role="radiogroup" aria-label="결제 주기" data-yearly={yearly || undefined}>
              <span className="landing-billing-thumb" aria-hidden="true" />
              <label className="landing-billing-option">
                <input
                  type="radio"
                  className="nw-sr-only"
                  name={domId('billing')}
                  value="monthly"
                  checked={!yearly}
                  onChange={() => setYearly(false)}
                />
                월간 결제
              </label>
              <label className="landing-billing-option">
                <input
                  type="radio"
                  className="nw-sr-only"
                  name={domId('billing')}
                  value="yearly"
                  checked={yearly}
                  onChange={() => setYearly(true)}
                />
                연간 결제
                <span className="landing-billing-save">20% 할인</span>
              </label>
            </div>
            <LiveRegion
              message={
                yearly ? '연간 결제 가격을 표시합니다. 유료 요금제가 20% 할인돼요.' : '월간 결제 가격을 표시합니다.'
              }
            />
          </div>

          <ul className="landing-plans">
            {landingPlans.map((item, index) => {
              const price = priceOf(item.monthly);
              const discounted = yearly && item.monthly > 0;
              const note =
                item.monthly === 0
                  ? '카드 등록 없이 바로 시작'
                  : yearly
                    ? `멤버당 연 ${won(price * 12)} 한 번 결제`
                    : '매월 결제 · 언제든 해지';
              const cta = (
                <Button
                  block
                  size="lg"
                  color={item.featured ? 'primary' : undefined}
                  variant={item.featured ? 'solid' : 'outline'}
                  onClick={() => choosePlan(item.id)}
                >
                  {item.cta}
                </Button>
              );
              return (
                <li
                  key={item.id}
                  className="landing-plan-slot"
                  data-featured={item.featured || undefined}
                  data-reveal
                  style={{ '--i': index } as CSSProperties}
                >
                  <article className="landing-plan" aria-labelledby={domId(`plan-${item.id}`)}>
                    <div className="landing-plan-head">
                      <h3 id={domId(`plan-${item.id}`)}>{item.name}</h3>
                      {item.featured && <span className="landing-plan-flag">가장 인기</span>}
                    </div>
                    <p className="landing-plan-summary">{item.summary}</p>
                    <div className="landing-plan-price">
                      <span className="landing-plan-was" data-visible={discounted || undefined} aria-hidden={!discounted}>
                        <span className="nw-sr-only">정가 </span>
                        <s>{won(item.monthly)}</s>
                      </span>
                      <span className="landing-plan-amount">
                        <span className="landing-plan-currency">₩</span>
                        <SlidingNumber value={price} locale="ko-KR" />
                      </span>
                      <span className="landing-plan-unit">{item.unit}</span>
                    </div>
                    <p key={`${item.id}-${yearly}`} className="landing-plan-note">
                      {note}
                    </p>
                    {item.featured ? (
                      <Shine trigger="loop" interval={5200} radius="pill" className="landing-plan-cta">
                        {cta}
                      </Shine>
                    ) : (
                      <div className="landing-plan-cta">{cta}</div>
                    )}
                    <ul className="landing-plan-features" aria-label={`${item.name} 요금제 포함 기능`}>
                      {item.features.map((feature) => (
                        <li key={feature}>
                          <Icon name="check" size={14} />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </article>
                </li>
              );
            })}
          </ul>
          <p className="landing-pricing-foot" data-reveal>
            100명 이상 조직이라면{' '}
            <a
              href={`${PAGE_HREF}&section=pricing`}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                choosePlan('business');
              }}
            >
              엔터프라이즈 견적
            </a>
            을 받아 보세요. 부가세 별도.
          </p>
        </div>
      </section>

      {/* ---- Testimonials --------------------------------------------------------------- */}
      <section
        id={domId('customers')}
        data-landing-section="customers"
        className="landing-section"
        aria-labelledby={domId('customers-title')}
      >
        <div className="landing-container">
          <SectionHeading
            size="lg"
            align="center"
            className="landing-section-head"
            data-reveal
            eyebrow="고객 사례"
            eyebrowIcon={<span className="landing-eyebrow-rule" />}
            title="먼저 써 본 팀들이 말하는 릴레이"
            titleProps={{ id: domId('customers-title'), tabIndex: -1, 'data-landing-heading': '' }}
            description="회의가 많은 팀일수록 차이가 커집니다. 도입한 팀들이 직접 잰 숫자예요."
          />

          <dl className="landing-stats">
            {landingStats.map((stat, index) => (
              <div key={stat.label} className="landing-stat" data-reveal style={{ '--i': index } as CSSProperties}>
                <dt>{stat.label}</dt>
                <dd>
                  <CountingNumber
                    value={stat.value}
                    locale="ko-KR"
                    start="visible"
                    format={stat.fraction ? { minimumFractionDigits: 1, maximumFractionDigits: 1 } : undefined}
                  />
                  <span className="landing-stat-unit">{stat.suffix}</span>
                </dd>
              </div>
            ))}
          </dl>

          <ul className="landing-quotes">
            {landingTestimonials.map((item, index) => (
              <li key={item.name} data-reveal style={{ '--i': index } as CSSProperties}>
                <figure className="landing-quote">
                  <span className="landing-quote-mark" aria-hidden="true">
                    “
                  </span>
                  <span className="landing-quote-result">
                    <Icon name="trending-up" size={14} />
                    {item.result}
                  </span>
                  <blockquote>
                    <p>{item.quote}</p>
                  </blockquote>
                  <figcaption>
                    <Avatar initials={item.name.slice(1)} size="sm" color={index === 1 ? 'neutral' : undefined} />
                    <span>
                      <strong>{item.name}</strong>
                      <small>
                        {item.role} · {item.company}
                      </small>
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- FAQ ------------------------------------------------------------------------ */}
      <section
        id={domId('faq')}
        data-landing-section="faq"
        className="landing-section landing-faq"
        aria-labelledby={domId('faq-title')}
      >
        <div className="landing-container landing-faq-grid">
          <SectionHeading
            size="lg"
            align="start"
            className="landing-section-head landing-faq-head"
            data-reveal
            eyebrow="자주 묻는 질문"
            eyebrowIcon={<span className="landing-eyebrow-rule" />}
            title="궁금한 점이 있으신가요?"
            titleProps={{ id: domId('faq-title'), tabIndex: -1, 'data-landing-heading': '' }}
            description="찾는 답이 없다면 언제든 물어보세요. 평일 오전 9시부터 오후 6시까지 30분 안에 답해 드려요."
            actions={
              <Button
                as="a"
                href={PAGE_HREF}
                variant="outline"
                leftIcon={<Icon name="messages-square" size={16} />}
                onClick={(event: MouseEvent) => onDemoLink(event, '고객지원 채팅')}
              >
                고객지원팀과 채팅
              </Button>
            }
          />
          <div className="landing-faq-list" data-reveal style={{ '--i': 1 } as CSSProperties}>
            <Accordion exclusive icon="plus" defaultActiveIds={['trial']} items={landingFaq} />
          </div>
        </div>
      </section>

      {/* ---- Final CTA (always drawn in the dark palette) -------------------------------- */}
      <section id={domId('start')} className="landing-section landing-cta" aria-labelledby={domId('start-title')}>
        <div className="landing-container">
          <div className="landing-cta-band" data-nw-mode="dark" data-reveal>
            <span className="landing-cta-glow" aria-hidden="true" />
            <div className="landing-cta-copy">
              <h2 id={domId('start-title')} tabIndex={-1} data-landing-heading>
                다음 회의부터 바로 달라집니다
              </h2>
              <p>업무용 이메일만 있으면 돼요. 시작 링크를 보내 드리면 5분 안에 첫 회의를 요약할 수 있어요.</p>
            </div>
            <AutoHeight className="landing-cta-form-wrap">
              {step === 'sent' ? (
                <div key="sent" className="landing-cta-sent">
                  <span className="landing-cta-sent-icon" aria-hidden="true">
                    <Icon name="mail-check" size={20} />
                  </span>
                  <p ref={sentRef} tabIndex={-1} role="status">
                    {plan === 'business'
                      ? `도입 상담을 신청했어요. 담당 매니저가 영업일 하루 안에 ${email.trim()}(으)로 연락드릴게요.`
                      : `${email.trim()}(으)로 시작 링크를 보냈어요. 메일함을 확인해 주세요.`}
                  </p>
                  <Button
                    size="sm"
                    variant="link"
                    onClick={() => {
                      setStep('form');
                      requestAnimationFrame(() => emailRef.current?.select());
                    }}
                  >
                    다른 이메일로 받기
                  </Button>
                </div>
              ) : (
                <form key="form" className="landing-cta-form" noValidate onSubmit={submit}>
                  <label htmlFor={domId('email')} className="nw-sr-only">
                    업무용 이메일
                  </label>
                  <div className="landing-cta-fields">
                    <Input
                      ref={emailRef}
                      id={domId('email')}
                      type="email"
                      size="lg"
                      autoComplete="email"
                      placeholder="name@company.com"
                      leftIcon={<Icon name="mail" size={16} />}
                      color={error ? 'error' : undefined}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? domId('email-error') : domId('email-hint')}
                      value={email}
                      readOnly={step === 'sending'}
                      aria-busy={step === 'sending' || undefined}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setError('');
                      }}
                    />
                    <Button type="submit" size="lg" color="primary" loading={step === 'sending'}>
                      {step === 'sending' ? '보내는 중…' : plan === 'business' ? '상담 신청하기' : '시작 링크 받기'}
                    </Button>
                  </div>
                  {error ? (
                    <p key={errorAttempt} id={domId('email-error')} className="landing-cta-error" role="alert">
                      <Icon name="triangle-alert" size={14} />
                      {error}
                    </p>
                  ) : (
                    <p id={domId('email-hint')} className="landing-cta-hint">
                      선택한 요금제:{' '}
                      <strong>
                        {selectedPlan.name}
                        {selectedPlan.monthly > 0 ? ` · ${yearly ? '연간' : '월간'} 결제` : ' · 무료'}
                      </strong>
                      <a
                        href={`${PAGE_HREF}&section=pricing`}
                        onClick={(event) => onSectionLink(event, 'pricing')}
                      >
                        바꾸기
                      </a>
                    </p>
                  )}
                </form>
              )}
            </AutoHeight>
          </div>
        </div>
      </section>

      {/* ---- Footer --------------------------------------------------------------------- */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-grid" data-reveal>
          <div className="landing-footer-brand">
            <a
              href={PAGE_HREF}
              className="landing-brand"
              aria-label="릴레이 홈, 페이지 맨 위로"
              onClick={(event) => onSectionLink(event, 'top')}
            >
              <span className="landing-brand-mark" aria-hidden="true">
                <i />
                <i />
              </span>
              <span className="landing-brand-name">릴레이</span>
            </a>
            <p>회의에서 결정까지, 팀의 일을 끊김 없이 잇는 협업 워크스페이스.</p>
            <p className="landing-footer-status">
              <Status color="success" size="sm" pulse aria-hidden="true" />
              모든 시스템 정상 작동 중
            </p>
          </div>
          {landingFooterColumns.map((column) => (
            <nav key={column.title} className="landing-footer-column" aria-label={`푸터 ${column.title}`}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.section ? `${PAGE_HREF}&section=${link.section}` : PAGE_HREF}
                      onClick={(event) =>
                        link.section ? onSectionLink(event, link.section) : onDemoLink(event, link.label)
                      }
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="landing-container landing-footer-bottom">
          <small>© {new Date().getFullYear()} 릴레이 주식회사 · 서울특별시 성동구 · 가상의 서비스입니다</small>
          <span>
            <a href={PAGE_HREF} onClick={(event) => onDemoLink(event, '개인정보처리방침')}>
              개인정보처리방침
            </a>
            <a href={PAGE_HREF} onClick={(event) => onDemoLink(event, '이용약관')}>
              이용약관
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

/** AI 회의 요약 card visual: two transcript lines turn into assigned tasks. */
function SummaryVisual() {
  return (
    <div className="landing-feature-visual landing-summary" aria-hidden="true">
      <div className="landing-summary-transcript">
        <p>
          <b>하린</b>카피는 두 안으로 테스트해 보죠.
        </p>
        <p>
          <b>준호</b>그럼 발송은 12일 오전으로 할게요.
        </p>
      </div>
      <span className="landing-summary-arrow">
        <Icon name="sparkles" size={14} />
      </span>
      <ul className="landing-summary-tasks">
        <li style={{ '--i': 0 } as CSSProperties}>
          <Icon name="square-check" size={14} />
          카피 A/B 테스트<small>하린 · 12/10</small>
        </li>
        <li style={{ '--i': 1 } as CSSProperties}>
          <Icon name="square-check" size={14} />
          뉴스레터 발송<small>준호 · 12/12</small>
        </li>
      </ul>
    </div>
  );
}

/** 주간 보고 card visual: a week of completed work as bars that grow on reveal. */
function ReportVisual() {
  const total = 42;
  return (
    <div className="landing-feature-visual landing-report" aria-hidden="true">
      <div className="landing-report-head">
        <strong>{total}건 완료</strong>
        <span>지난주보다 18% ↑</span>
      </div>
      <div className="landing-report-bars">
        {landingReportBars.map((value, index) => (
          <span key={days[index]} style={{ '--v': value / 100, '--i': index } as CSSProperties}>
            <i />
            <small>{days[index]}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
