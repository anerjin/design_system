import './market-shared.css';
import { useState, type ReactNode, type Ref } from 'react';
import { Avatar, Badge, Button, Icon, type BadgeVariant } from '@neowave/core';
import { formatNumber, won } from '../shared/format';
import { SiteFrame } from './site-frame';
import { ThumbArt } from './thumb-art';
import {
  LEVELS,
  MARKET_NAME,
  marketHref,
  priceFrom,
  sellerOf,
  serviceRating,
  toggleWish,
  useWishes,
  type MarketService,
  type Seller,
  type SellerLevel,
} from './market-data';

/*
 * 서비스 마켓 공용 — 마켓 홈(NW-L-MARKET-HOME)과 서비스 상세(NW-L-MARKET-SERVICE)가 같이 쓴다.
 *   MarketSite     머리줄(브랜드 · 메뉴 · 검색) + 안에서 스크롤하는 본문 — 틀은 site-frame(SiteFrame)
 *   MarketCard     서비스 카드(썸네일 · 찜 · 판매자·등급 · 제목 링크 · 평점 · 가격부터)
 *   MarketLevel    판매자 등급 배지(Lv.1 새싹 → Lv.4 장인)
 *   MarketRating   ★ 4.9 (1,284)
 *   MarketPrice    ₩120,000~
 * 클래스 모양은 강의 카드(course-card)와 같은 틀이다 — 나중에 합치기 쉽게.
 */

/* ---- 머리줄 + 본문 --------------------------------------------------------- */

export interface MarketSiteProps {
  current: 'home' | 'service' | 'wish';
  /** 홈은 검색어를 직접 다룬다. 없으면 Enter로 홈에 검색어를 넘긴다 */
  search?: { value: string; onChange: (value: string) => void };
  bodyRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export function MarketSite({ current, search, bodyRef, children }: MarketSiteProps) {
  const wishes = useWishes();
  const [draft, setDraft] = useState('');
  return (
    <SiteFrame
      className="market-site"
      brand={{ icon: 'store', label: MARKET_NAME, href: marketHref.home() }}
      navLabel="마켓"
      nav={[
        { label: '서비스 찾기', href: marketHref.home(), current: current === 'home' },
        { label: '찜한 서비스', href: marketHref.home({ view: 'wish' }), current: current === 'wish', count: wishes.length },
      ]}
      search={{
        label: '서비스 검색',
        placeholder: '어떤 도움이 필요하세요? (예: 로고)',
        value: search ? search.value : draft,
        onChange: (value) => (search ? search.onChange(value) : setDraft(value)),
        onSubmit: search
          ? undefined
          : (value) => {
              window.location.hash = marketHref.home({ q: value.trim() });
            },
      }}
      bodyRef={bodyRef}
    >
      {children}
    </SiteFrame>
  );
}

/* ---- 등급 · 평점 · 가격 ----------------------------------------------------- */

const LEVEL_VARIANT: Record<SellerLevel, BadgeVariant> = { 1: 'outline', 2: 'outline', 3: 'soft', 4: 'solid' };

export function MarketLevel({ level, size = 'xs' }: { level: SellerLevel; size?: 'xs' | 'sm' }) {
  return (
    <Badge size={size} variant={LEVEL_VARIANT[level]} className="market-level" title={LEVELS[level].hint}>
      {level === 4 && <Icon name="badge-check" size={size === 'xs' ? 11 : 12} />}
      Lv.{level} {LEVELS[level].label}
    </Badge>
  );
}

export function MarketRating({ service, sold = false }: { service: MarketService; sold?: boolean }) {
  const { average } = serviceRating(service);
  return (
    <span className="market-rating">
      <Icon name="star" size={12} fill="currentColor" aria-hidden="true" />
      <strong>{average.toFixed(1)}</strong>
      <span className="market-muted">
        <span className="nw-sr-only">후기 </span>({formatNumber(service.reviews)})
      </span>
      {sold && <span className="market-muted">· 판매 {formatNumber(service.sold)}건</span>}
    </span>
  );
}

export function MarketPrice({ service }: { service: MarketService }) {
  return (
    <span className="market-price">
      <strong>{won(priceFrom(service))}</strong>
      <span className="market-muted">~</span>
    </span>
  );
}

/** 판매자 이름의 첫 글자 */
export const sellerInitial = (seller: Seller) => seller.name.slice(0, 1);

/* ---- 카드 ---------------------------------------------------------------- */

export function MarketCard({ service, headingLevel = 'h3' }: { service: MarketService; headingLevel?: 'h2' | 'h3' }) {
  const wishes = useWishes();
  const seller = sellerOf(service);
  const wished = wishes.includes(service.id);
  const Heading = headingLevel;
  return (
    <article className="market-card">
      <div className="market-card-media">
        <ThumbArt tone={service.tone} icon={service.icon} iconSize={30}>
          <span className="market-card-headline" aria-hidden="true">
            {service.headline}
          </span>
        </ThumbArt>
        <Button
          size="sm"
          variant="surface"
          shape="circle"
          color="error"
          className="market-card-wish"
          pressed={wished}
          aria-label={`${service.title} 찜하기`}
          onClick={() => toggleWish(service.id)}
        >
          <Icon name="heart" size={16} />
        </Button>
      </div>
      <div className="market-card-body">
        <span className="market-card-seller">
          <Avatar size="xs" initials={sellerInitial(seller)} alt="" />
          <span className="market-card-seller-name">{seller.name}</span>
          <MarketLevel level={seller.level} />
        </span>
        <Heading className="market-card-title">
          <a href={marketHref.service(service.id)} className="market-card-link">
            {service.title}
          </a>
        </Heading>
        <MarketRating service={service} />
        <MarketPrice service={service} />
      </div>
    </article>
  );
}
