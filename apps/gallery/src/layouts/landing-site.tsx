import './landing-site.css';
import './landing-type.css';
import {
  Fragment,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  Badge,
  CountingNumber,
  DescriptionList,
  Footer,
  Icon,
  Link,
  Navbar,
  SectionHeading,
  type IconName,
  type NavbarAlign,
  type NavItem,
  type SectionHeadingAlign,
} from '@neowave/core';
import { scrollBehavior } from '../shared/motion';
import { notify } from '../shared/toast';

/*
 * 랜딩 탭의 공용 사이트 틀 — 앱 소개·에이전시·행사 랜딩이 같이 쓴다.
 *
 *   <LandingSite>          루트(.landing-site): 스크롤 상태, 섹션 추적, 드러남, 딥 링크(&section=)
 *     header               core Navbar — 맨 위에서는 ghost, 스크롤하면 유리 바탕 + 그림자
 *     children             <LandingSiteSection>들(SectionHeading + 내용)과 각 랜딩의 첫 화면
 *     footer               core Footer — 브랜드 칸 + 링크 칸 + 법적 고지 줄
 *
 *   <LandingStats>         숫자 줄(dl): 큰 숫자가 보일 때 세어 올라가고(CountingNumber) 라벨은 아래. 카드형·줄형
 *   <LandingSiteDetails>   아이콘 붙은 이름–값 목록(core DescriptionList stack): 연락처·장소 안내
 *
 * 섹션 이동은 useLandingSite().jump(id) 또는 onSectionLink(event, id) — 부드럽게 스크롤하고(reduced면 즉시)
 * 섹션 제목으로 포커스를 옮긴다. 데모에 없는 링크는 demoLink(event, label)로 안내만 한다.
 */

export interface LandingSiteBrand {
  name: string;
  /** 로고 마크(장식) */
  mark: ReactNode;
}

export interface LandingSiteLink {
  id: string;
  label: string;
}

export interface LandingSiteFooterColumn {
  title: string;
  links: string[];
  /** 파일 이름 · 경로 같은 링크 — 고정폭 글자 */
  mono?: boolean;
}

interface LandingSiteContextValue {
  /** 섹션의 DOM id */
  sectionId: (id: string) => string;
  /** 섹션 딥 링크(새 탭으로 열어도 그 섹션에서 시작) */
  sectionHref: (id: string) => string;
  jump: (id: string, focusTarget?: HTMLElement | null) => void;
  onSectionLink: (event: MouseEvent, id: string, focusTarget?: () => HTMLElement | null) => void;
  demoLink: (event: MouseEvent, label: string) => void;
}

const LandingSiteContext = createContext<LandingSiteContextValue | null>(null);

export function useLandingSite() {
  const value = useContext(LandingSiteContext);
  if (!value) throw new Error('useLandingSite은 <LandingSite> 안에서만 쓴다');
  return value;
}

const canObserve = typeof IntersectionObserver !== 'undefined';

/** 보조 키 없이 왼쪽으로 누른 것만 페이지 안에서 처리한다 — 나머지(새 탭 등)는 딥 링크 그대로 */
const isPlainClick = (event: MouseEvent) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

export interface LandingSiteProps {
  /** 이 랜딩의 PAGE ID(NW-L-…) — 링크 주소를 만든다 */
  pageId: string;
  /** 랜딩 루트 클래스(자기 id) */
  className: string;
  brand: LandingSiteBrand;
  /** 상단 메뉴 = 스크롤로 추적하는 섹션 */
  sections: LandingSiteLink[];
  /** 상단 오른쪽 버튼들 */
  actions?: ReactNode;
  /** 메뉴 위치 — center(기본) · start(로고 바로 옆) */
  navAlign?: NavbarAlign;
  /** 머리줄 위 공지 띠(스크롤하면 함께 올라간다) */
  banner?: ReactNode;
  /** 이 랜딩만 밝게 · 어둡게(없으면 갤러리 모드를 따른다) */
  mode?: 'light' | 'dark';
  /**
   * 고정 폭 박스 사이트 — 머리줄부터 푸터까지 가운데 1440px 박스(양옆 테두리) 안에 두고, 박스 밖은 한 단계 어두운 바탕.
   * 박스 안 여백은 넓을 때 44px
   */
  boxed?: boolean;
  footer: {
    /** 브랜드 칸 설명 — description · extra가 모두 없으면 브랜드 칸 없이 링크 칸만 */
    description?: ReactNode;
    columns: LandingSiteFooterColumn[];
    legal?: ReactNode;
    /** 브랜드 칸 아래(상태·소셜 등) */
    extra?: ReactNode;
    /** 맨 아래 줄을 통째로 바꾼다(없으면 legal + 약관 링크) */
    bottom?: ReactNode;
  };
  children: ReactNode;
}

export function LandingSite({
  pageId,
  className,
  brand,
  sections,
  actions,
  navAlign,
  banner,
  mode,
  boxed = false,
  footer,
  children,
}: LandingSiteProps) {
  const Frame = boxed ? LandingSiteBox : Fragment;
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  const pageHref = `#/layout?layout=${pageId}`;
  const sectionId = useCallback((id: string) => `${uid}-${id}`, [uid]);
  const sectionHref = useCallback((id: string) => `${pageHref}&section=${id}`, [pageHref]);

  const jump = useCallback(
    (id: string, focusTarget?: HTMLElement | null) => {
      const element = id === 'top' ? rootRef.current : document.getElementById(sectionId(id));
      if (!element) return;
      element.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      const focusable =
        focusTarget ??
        (id === 'top'
          ? rootRef.current?.querySelector<HTMLElement>('h1')
          : element.querySelector<HTMLElement>('[data-landing-site-heading]'));
      focusable?.focus({ preventScroll: true });
    },
    [sectionId],
  );

  const context = useMemo<LandingSiteContextValue>(
    () => ({
      sectionId,
      sectionHref,
      jump,
      onSectionLink: (event, id, focusTarget) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        jump(id, focusTarget?.());
      },
      demoLink: (event, label) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        notify.info(`‘${label}’ 페이지는 이 데모에 포함되어 있지 않아요.`, { autoClose: 3200 });
      },
    }),
    [jump, sectionHref, sectionId],
  );

  /* "scrolled" once the top sentinel slides under the gallery header */
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !canObserve) return;
    const shell = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--shell-header')) || 56;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting && entry.boundingClientRect.top < shell + 1),
      { rootMargin: `-${Math.round(shell)}px 0px 0px 0px` },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  /* Scroll spy: the section crossing a band near the top of the viewport is current */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !canObserve) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.landingSiteSection;
          if (!id) continue;
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        setActive(sections.find((section) => visible.has(section.id))?.id ?? null);
      },
      { rootMargin: '-30% 0px -65% 0px' },
    );
    root.querySelectorAll('[data-landing-site-section]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [sections]);

  /* Reveal: [data-reveal] elements get [data-revealed] once they enter the viewport */
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !canObserve) return;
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

  /* Deep link: …&section=<id> opens at that section */
  useEffect(() => {
    const section = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('section');
    if (!section || !sections.some((item) => item.id === section)) return;
    const frame = requestAnimationFrame(() => document.getElementById(sectionId(section))?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
    // only on first mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items: NavItem[] = sections.map((section) => ({
    id: section.id,
    label: section.label,
    href: sectionHref(section.id),
    active: active === section.id,
    onClick: (event) => context.onSectionLink(event, section.id),
  }));

  return (
    <LandingSiteContext.Provider value={context}>
      <div
        ref={rootRef}
        className={join('landing-site landing-type', boxed && 'landing-site--boxed', className)}
        data-nw-mode={mode}
        // CSS hides unrevealed elements only when the observer can show them again
        data-reveal-ready={canObserve || undefined}
      >
        <Frame>
          {banner && <div className="landing-site-banner">{banner}</div>}
          <span ref={sentinelRef} className="landing-site-sentinel" aria-hidden="true" />
          <header
            className="landing-site-header"
            data-scrolled={scrolled || undefined}
            onClickCapture={(event) => {
              // The brand link goes to the top of this page instead of re-opening it
              if ((event.target as HTMLElement).closest('.nw-navbar__brand')) context.onSectionLink(event, 'top');
            }}
          >
            <Navbar
              aria-label={`${brand.name} 섹션`}
              variant={scrolled ? 'default' : 'ghost'}
              shadow={scrolled}
              align={navAlign}
              brand={
                <span className="landing-site-brand">
                  <span className="landing-site-brand-mark" aria-hidden="true">
                    {brand.mark}
                  </span>
                  <span className="landing-site-brand-name">{brand.name}</span>
                </span>
              }
              brandHref={pageHref}
              items={items}
              actions={actions}
            />
          </header>

          {children}

          <footer className="landing-site-footer">
            <div className="landing-site-container">
              <Footer
                brand={
                  footer.description || footer.extra ? (
                    <>
                      <span className="landing-site-brand">
                        <span className="landing-site-brand-mark" aria-hidden="true">
                          {brand.mark}
                        </span>
                        <span className="landing-site-brand-name">{brand.name}</span>
                      </span>
                      {footer.description && <p>{footer.description}</p>}
                      {footer.extra}
                    </>
                  ) : undefined
                }
                bottom={
                  footer.bottom ?? (
                    <>
                      {footer.legal && <p>{footer.legal}</p>}
                      <nav aria-label="약관">
                        {['개인정보처리방침', '이용약관'].map((label) => (
                          <Link key={label} hoverOnly href={pageHref} onClick={(event) => context.demoLink(event, label)}>
                            {label}
                          </Link>
                        ))}
                      </nav>
                    </>
                  )
                }
              >
                {footer.columns.map((column) => (
                  <nav
                    key={column.title}
                    aria-label={`푸터 ${column.title}`}
                    className={column.mono ? 'landing-site-footer-mono' : undefined}
                  >
                    <Footer.Title>{column.title}</Footer.Title>
                    {column.links.map((label) => (
                      <Link key={label} hoverOnly href={pageHref} onClick={(event) => context.demoLink(event, label)}>
                        {label}
                      </Link>
                    ))}
                  </nav>
                ))}
              </Footer>
            </div>
          </footer>
        </Frame>
      </div>
    </LandingSiteContext.Provider>
  );
}

/** boxed: 머리줄부터 푸터까지 담는 고정 폭 박스 */
function LandingSiteBox({ children }: { children: ReactNode }) {
  return <div className="landing-site-box">{children}</div>;
}

const STATS_VARIANT = {
  cards: 'landing-site-stats--cards',
  rule: 'landing-site-stats--rule',
} as const;

export interface LandingStatItem {
  label: string;
  value: number;
  /** 숫자 뒤 단위(+, %, 시간 …) — 숫자보다 작고 흐리게 */
  suffix?: string;
  /** CountingNumber 숫자 형식(소수 자리 등) */
  format?: Intl.NumberFormatOptions;
}

export interface LandingStatsProps {
  items: LandingStatItem[];
  /** cards = 항목마다 카드(가운데 맞춤), rule = 위 선 + 항목 사이 세로선(왼쪽 맞춤) */
  variant?: keyof typeof STATS_VARIANT;
  className?: string;
}

/**
 * 랜딩의 숫자 줄. 항목은 [data-reveal]이라 페이지의 드러남 관찰자가 차례로 보여 준다.
 * 자기 폭(inline-size 컨테이너)으로 좁아지면 한 줄에 하나씩 — 어느 페이지 틀 안에 있어도 같다.
 */
export function LandingStats({ items, variant = 'cards', className }: LandingStatsProps) {
  return (
    <div
      className={join('landing-site-stats', STATS_VARIANT[variant], className)}
      style={{ '--landing-site-stats-count': items.length } as CSSProperties}
    >
      <dl className="landing-site-stats-list">
        {items.map((item, index) => (
          <div key={item.label} className="landing-site-stat" data-reveal style={{ '--i': index } as CSSProperties}>
            <dt>{item.label}</dt>
            <dd>
              <CountingNumber value={item.value} locale="ko-KR" start="visible" format={item.format} />
              {item.suffix && <span className="landing-site-stat-unit">{item.suffix}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export interface LandingSiteDetail {
  icon: IconName;
  label: string;
  value: ReactNode;
}

/** 아이콘 붙은 이름–값 목록 — core DescriptionList(stack)에 아이콘 자리만 더한다 */
export function LandingSiteDetails({ items, className }: { items: LandingSiteDetail[]; className?: string }) {
  return (
    <DescriptionList
      layout="stack"
      divided
      className={join('landing-site-details', className)}
      items={items.map((item) => ({
        key: item.label,
        label: (
          <span className="landing-site-detail-label">
            <Icon name={item.icon} size={16} />
            {item.label}
          </span>
        ),
        value: <span className="landing-site-detail-value">{item.value}</span>,
      }))}
    />
  );
}

const TONE = {
  plain: 'landing-site-section--plain',
  muted: 'landing-site-section--muted',
  inverse: 'landing-site-section--inverse',
} as const;

export interface LandingSiteSectionProps {
  /** 메뉴의 섹션 id(sections[].id) — 메뉴에 없는 섹션도 된다 */
  id: string;
  /** 제목 위 알약(FeaturesModule과 같은 모양). 글자가 아니면 그대로 둔다 */
  eyebrow?: ReactNode;
  eyebrowIcon?: IconName;
  title?: ReactNode;
  description?: ReactNode;
  /** 제목 오른쪽(start) 또는 아래(center) 버튼 */
  actions?: ReactNode;
  align?: SectionHeadingAlign;
  /** 띠 바탕 — muted는 한 단계 다른 면, inverse는 어두운 범위(data-nw-mode="dark") */
  tone?: keyof typeof TONE;
  className?: string;
  children: ReactNode;
}

/** 섹션 하나: 메뉴가 추적하는 띠 + 가운데 맞춘 폭 + SectionHeading(lg) */
export function LandingSiteSection({
  id,
  eyebrow,
  eyebrowIcon,
  title,
  description,
  actions,
  align = 'center',
  tone = 'plain',
  className,
  children,
}: LandingSiteSectionProps) {
  const { sectionId } = useLandingSite();
  const titleId = `${sectionId(id)}-title`;
  return (
    <section
      id={sectionId(id)}
      data-landing-site-section={id}
      className={join('landing-site-section', TONE[tone], className)}
      data-nw-mode={tone === 'inverse' ? 'dark' : undefined}
      aria-labelledby={title ? titleId : undefined}
    >
      <div className="landing-site-container">
        {title && (
          <SectionHeading
            size="lg"
            align={align}
            className="landing-site-heading"
            data-reveal
            eyebrow={
              typeof eyebrow === 'string' ? (
                <Badge variant="outline" size="md">
                  {eyebrowIcon && <Icon name={eyebrowIcon} size={14} />}
                  {eyebrow}
                </Badge>
              ) : (
                eyebrow
              )
            }
            title={title}
            description={description}
            actions={actions}
            titleProps={{ id: titleId, tabIndex: -1, 'data-landing-site-heading': '' }}
          />
        )}
        {children}
      </div>
    </section>
  );
}
