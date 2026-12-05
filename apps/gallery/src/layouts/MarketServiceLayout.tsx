import './market-service.css';
import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { Breadcrumb, Button, Carousel, CopyButton, Drawer, EmptyState, FieldsetHint, Icon, Label, Modal, Steps, Textarea } from '@neowave/core';
import { CheckoutModule, type CheckoutItem } from '../modules/CheckoutModule';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { formatNumber, won } from '../shared/format';
import { layoutPage, useHashParam, hashParam } from '../shared/hash';
import { notify } from '../shared/toast';
import { SectionNav, useSectionSpy } from './section-nav';
import { ThumbArt, type ThumbTone } from './thumb-art';
import {
  MARKET_SERVICE_ID,
  PACKAGE_KEYS,
  PACKAGE_LABEL,
  categoryOf,
  getService,
  marketHref,
  sellerOf,
  toggleWish,
  useWishes,
  type MarketService,
  type PackageKey,
} from './market-data';
import { MarketLevel, MarketRating, MarketSite } from './market-shared';
import { MarketBuyPanel, MarketCompare, orderDays, orderTotal, type MarketOrder } from './market-service-buy';
import { MarketFaq, MarketMore, MarketReviews, MarketSeller, moreServices, responseText } from './market-service-sections';

/*
 * 서비스 상세 (NW-L-MARKET-SERVICE) — 서비스 마켓에서 서비스 하나를 보고 산다. 홈은 NW-L-MARKET-HOME.
 *   위치(마켓 홈 › 분류 › 세부) · 제목 · 평점·판매 · 찜·링크 복사 · 이미지(Carousel)
 *   목차(section-nav) → 서비스 설명 · 가격 정보(패키지 비교표) · 작업 순서 · 판매자 · 후기(RatingSummary + 목록) · FAQ
 *   → 이 판매자의 다른 서비스
 *   옆 칸 구매 패널(STANDARD·DELUXE·PREMIUM → 옵션 → 수량 → 총 금액 → 구매하기·문의). 좁으면 아래 막대 + 서랍.
 *   구매하기 → CheckoutModule(디지털 상품, 결제 → 확인) 창. 문의 → 메시지 창.
 *   주소: &service=id · &package=deluxe · &section=reviews
 */

const SECTIONS = [
  { id: 'about', label: '서비스 설명' },
  { id: 'price', label: '가격 정보' },
  { id: 'process', label: '작업 순서' },
  { id: 'seller', label: '판매자' },
  { id: 'reviews', label: '후기' },
  { id: 'faq', label: 'FAQ' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];
const SECTION_IDS = SECTIONS.map((section) => section.id);

const SLIDES = ['대표 이미지', '작업 예시 1', '작업 예시 2', '진행 방식'];
const DEFAULT_SERVICE = 'logo-signature';
const QUICK_ASKS = ['작업 가능한 일정이 궁금해요', '견적을 따로 받고 싶어요', '참고 자료를 먼저 보내도 될까요?'];

const isPackage = (value: string | null): value is PackageKey => PACKAGE_KEYS.includes(value as PackageKey);

function MarketServicePage({ service }: { service: MarketService }) {
  const uid = useId();
  const seller = sellerOf(service);
  const category = categoryOf(service.categoryId);
  const wishes = useWishes();
  const wished = wishes.includes(service.id);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [message, announce] = useAnnouncer();

  const [order, setOrder] = useState<MarketOrder>(() => {
    const pkg = hashParam('package');
    return { pkg: isPackage(pkg) ? pkg : 'standard', options: [], qty: 1 };
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [asking, setAsking] = useState(false);
  const [ask, setAsk] = useState('');
  const [askError, setAskError] = useState(false);

  const elementId = useCallback((id: SectionId) => `${uid}-${id}`, [uid]);
  const { active, jump } = useSectionSpy(bodyRef, SECTION_IDS, elementId);

  const pkg = service.packages[order.pkg];
  const total = orderTotal(service, order);
  const more = moreServices(service);

  const pickPackage = (key: PackageKey) => {
    setOrder((current) => ({ ...current, pkg: key }));
    announce(`${PACKAGE_LABEL[key]} 패키지를 골랐어요. ${won(service.packages[key].price)}`);
  };

  const buy = () => {
    setDrawerOpen(false);
    setCheckoutKey((n) => n + 1);
    setCheckout(true);
  };
  const openAsk = () => {
    setDrawerOpen(false);
    setAskError(false);
    setAsking(true);
  };
  const sendAsk = () => {
    if (!ask.trim()) {
      setAskError(true);
      return;
    }
    setAsking(false);
    setAsk('');
    notify.success(`${seller.name}에게 문의를 보냈어요. 보통 ${responseText(seller.responseMinutes)} 안에 답해요.`, { autoClose: 3000 });
  };

  const checkoutItems: CheckoutItem[] = [
    {
      id: order.pkg,
      name: service.title,
      detail: `${PACKAGE_LABEL[order.pkg]} · ${pkg.name} · 수량 ${order.qty} · 작업일 ${orderDays(service, order)}일`,
      price: pkg.price * order.qty,
      icon: service.icon,
    },
    ...service.options
      .filter((option) => order.options.includes(option.id))
      .map((option) => ({ id: option.id, name: option.label, detail: '추가 옵션', price: option.price, icon: 'plus' as const })),
  ];

  const section = (id: SectionId, title: ReactNode, children: ReactNode) => (
    <section id={elementId(id)} className="market-service-section" aria-labelledby={`${elementId(id)}-title`}>
      <h2 id={`${elementId(id)}-title`} className="market-service-section-title">
        {title}
      </h2>
      {children}
    </section>
  );

  const panel = (where: 'side' | 'drawer') => (
    <MarketBuyPanel service={service} order={order} onChange={setOrder} onBuy={buy} onAsk={openAsk} where={where} />
  );

  const drawer = (
    <section className="market-service-drawer-body" aria-labelledby={`${uid}-drawer-title`}>
      <header className="market-service-drawer-head">
        <h2 id={`${uid}-drawer-title`}>패키지 고르기</h2>
        <Button size="sm" variant="ghost" shape="circle" aria-label="닫기" onClick={() => setDrawerOpen(false)}>
          <Icon name="x" size={16} />
        </Button>
      </header>
      {panel('drawer')}
    </section>
  );

  return (
    <Drawer
      className="market-service-drawer"
      side="end"
      open={drawerOpen}
      onOpenChange={setDrawerOpen}
      sidebar={drawer}
      sidebarClassName="market-service-drawer-panel"
      sidebarProps={{ 'aria-labelledby': `${uid}-drawer-title` }}
    >
      <MarketSite current="service" bodyRef={bodyRef}>
        <div className="market-service">
          <Breadcrumb
            size="sm"
            className="market-service-crumbs"
            items={[
              { id: 'home', label: '마켓 홈', href: marketHref.home() },
              { id: 'category', label: category.label, href: marketHref.home({ category: category.id }) },
              { id: 'sub', label: service.sub },
            ]}
          />

          <div className="market-service-grid">
            <div className="market-service-main">
              <header className="market-service-head">
                <h1 className="market-service-title">{service.title}</h1>
                <div className="market-service-byline">
                  <a className="market-service-seller-link" href={layoutPage(MARKET_SERVICE_ID, { service: service.id, section: 'seller' })} onClick={(event) => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    jump('seller');
                  }}>
                    {seller.name}
                  </a>
                  <MarketLevel level={seller.level} />
                  <MarketRating service={service} sold />
                </div>
                <div className="market-service-tools">
                  <Button
                    size="sm"
                    variant="outline"
                    color="error"
                    pressed={wished}
                    leftIcon={<Icon name="heart" size={14} />}
                    aria-label={`찜하기, ${formatNumber(service.wishes + (wished ? 1 : 0))}명이 찜함`}
                    onClick={() => announce(toggleWish(service.id) ? '찜한 서비스에 담았어요.' : '찜을 풀었어요.')}
                  >
                    <span aria-hidden="true">{formatNumber(service.wishes + (wished ? 1 : 0))}</span>
                  </Button>
                  <CopyButton
                    size="sm"
                    value={`${window.location.origin}${window.location.pathname}${marketHref.service(service.id)}`}
                    label="링크 복사"
                    copiedLabel="복사됨"
                  />
                </div>
              </header>

              <Carousel
                showControls
                tabIndex={0}
                aria-label="서비스 이미지"
                className="market-service-gallery"
                itemClassName="market-service-slide"
                items={SLIDES.map((caption, index) => ({
                  id: `${uid}-slide-${index}`,
                  content: (
                    <figure className="market-service-figure">
                      <ThumbArt tone={(((service.tone + index - 1) % 4) + 1) as ThumbTone} icon={service.icon} ratio="wide" iconSize={56}>
                        {index === 0 && (
                          <span className="market-service-figure-headline" aria-hidden="true">
                            {service.headline}
                          </span>
                        )}
                      </ThumbArt>
                      <figcaption className="market-service-figure-caption">{caption}</figcaption>
                    </figure>
                  ),
                }))}
              />

              <SectionNav
                className="market-service-toc"
                label="서비스 정보"
                items={SECTIONS.map((item) => ({ ...item, extra: item.id === 'reviews' ? formatNumber(service.reviews) : undefined }))}
                active={active}
                href={(id) => layoutPage(MARKET_SERVICE_ID, { service: service.id, section: id })}
                onJump={jump}
              />

              {section(
                'about',
                '서비스 설명',
                <>
                  <div className="market-service-intro">
                    {service.intro.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                  <ul className="market-service-tags" aria-label="태그">
                    {service.tags.map((tag) => (
                      <li key={tag}>#{tag}</li>
                    ))}
                  </ul>
                </>,
              )}
              {section('price', '가격 정보', <MarketCompare service={service} selected={order.pkg} onSelect={pickPackage} />)}
              {section('process', '작업 순서', <Steps className="market-service-steps" steps={service.process} currentStep={-1} />)}
              {section('seller', '판매자', <MarketSeller service={service} onAsk={openAsk} />)}
              {section(
                'reviews',
                <>
                  후기 <span className="market-muted">{formatNumber(service.reviews)}</span>
                </>,
                <MarketReviews service={service} />,
              )}
              {section('faq', '자주 묻는 질문', <MarketFaq service={service} />)}

              {more.list.length > 0 && (
                <section className="market-service-section" aria-labelledby={`${uid}-more`}>
                  <h2 id={`${uid}-more`} className="market-service-section-title">
                    {more.title}
                  </h2>
                  <MarketMore list={more.list} />
                </section>
              )}
            </div>

            <aside className="market-service-side" aria-label="구매">
              {panel('side')}
            </aside>
          </div>

          {/* 좁을 때만 — 스크롤 상자 아래에 붙는 가격 + 구매 줄 */}
          <div className="market-service-bar">
            <div className="market-service-bar-info">
              <span className="market-muted">
                {PACKAGE_LABEL[order.pkg]} · {pkg.name}
              </span>
              <strong>{won(total)}</strong>
            </div>
            <Button color="primary" aria-haspopup="dialog" onClick={() => setDrawerOpen(true)}>
              구매하기
            </Button>
          </div>
        </div>
      </MarketSite>

      <Modal open={checkout} onClose={() => setCheckout(false)} size="lg" title="주문하기">
        <CheckoutModule
          key={checkoutKey}
          shipping={false}
          subtotalLabel="서비스 금액"
          items={checkoutItems}
          coupons={{ MARKET10: 0.1 }}
          couponHint="MARKET10"
          doneTitle="주문을 마쳤어요"
          doneActions={
            <div className="market-service-done">
              <Button variant="surface" size="sm" onClick={() => setCheckout(false)}>
                닫기
              </Button>
              <Button as="a" href={marketHref.home()} variant="outline" size="sm" onClick={() => setCheckout(false)}>
                다른 서비스 둘러보기
              </Button>
              <Button
                as="a"
                href={marketHref.order({ service: service.id, pkg: order.pkg, options: order.options, qty: order.qty })}
                color="primary"
                size="sm"
                onClick={() => setCheckout(false)}
              >
                주문 진행 보기
              </Button>
            </div>
          }
          onComplete={() => {
            notify.success(`주문을 마쳤어요. ${seller.name}에게 요청 사항을 보내 작업을 시작하세요.`, { autoClose: 3000 });
            announce('결제를 마쳤습니다.');
          }}
        />
      </Modal>

      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        size="md"
        title={`${seller.name}에게 문의`}
        footer={
          <>
            <Button variant="surface" onClick={() => setAsking(false)}>
              취소
            </Button>
            <Button color="primary" leftIcon={<Icon name="send" size={16} />} onClick={sendAsk}>
              보내기
            </Button>
          </>
        }
      >
        <div className="market-service-ask">
          <p className="market-muted">
            보통 {responseText(seller.responseMinutes)} 안에 답해요 · 연락 가능 {seller.hours}
          </p>
          <div className="market-service-ask-quick" role="group" aria-label="자주 쓰는 문의">
            {QUICK_ASKS.map((text) => (
              <Button
                key={text}
                size="xs"
                variant="outline"
                onClick={() => {
                  setAsk(text);
                  setAskError(false);
                }}
              >
                {text}
              </Button>
            ))}
          </div>
          <Label htmlFor={`${uid}-ask`}>문의 내용</Label>
          <Textarea
            id={`${uid}-ask`}
            rows={5}
            maxLength={500}
            showCount
            placeholder={`‘${service.title}’에 대해 궁금한 점을 적어 주세요.`}
            value={ask}
            color={askError ? 'error' : undefined}
            aria-invalid={askError || undefined}
            aria-describedby={askError ? `${uid}-ask-error` : undefined}
            onChange={(event) => {
              setAsk(event.target.value);
              if (event.target.value.trim()) setAskError(false);
            }}
          />
          {askError && (
            <FieldsetHint id={`${uid}-ask-error`} color="error">
              문의 내용을 적어 주세요.
            </FieldsetHint>
          )}
        </div>
      </Modal>
      <LiveRegion message={message} />
    </Drawer>
  );
}

export function MarketServiceLayout() {
  const id = useHashParam('service');
  const service = getService(id ?? DEFAULT_SERVICE);
  if (!service) {
    return (
      <MarketSite current="service">
        <EmptyState
          className="market-service-missing"
          size="lg"
          icon={<Icon name="search" size={26} />}
          title="서비스를 찾을 수 없어요"
          description="판매가 끝났거나 주소가 바뀐 서비스예요."
          actions={
            <Button as="a" href={marketHref.home()} variant="surface" leftIcon={<Icon name="store" size={16} />}>
              마켓 홈으로
            </Button>
          }
        />
      </MarketSite>
    );
  }
  return <MarketServicePage key={service.id} service={service} />;
}

