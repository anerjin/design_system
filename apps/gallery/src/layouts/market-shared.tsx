import './market-shared.css';
import { useState, type ReactNode, type Ref } from 'react';
import { Avatar, Badge, Icon, type BadgeVariant } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { ListingCard, ListingPrice, ListingRating } from './listing-card';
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
 * 서비스 마켓 공용 — 마켓 홈(NW-L-MARKET-HOME) · 서비스 상세(NW-L-MARKET-SERVICE) · 주문 진행(NW-L-MARKET-ORDER)이 같이 쓴다.
 *   MarketSite     머리줄(브랜드 · 메뉴: 서비스 찾기 · 찜한 서비스 · 주문 관리 · 검색) + 안에서 스크롤하는 본문 — 틀은 site-frame(SiteFrame)
 *   MarketCard     서비스 카드 — 목록 카드 틀(listing-card)에 썸네일 큰 글씨 · 판매자·등급 줄을 얹는다
 *   MarketLevel    판매자 등급 배지(Lv.1 새싹 → Lv.4 장인)
 *   MarketRating   ★ 4.9 (1,284) [· 판매 n건] — ListingRating에 서비스 값을 넘긴다
 */

/* ---- 머리줄 + 본문 --------------------------------------------------------- */

export interface MarketSiteProps {
  /** 'order'는 주문 진행(NW-L-MARKET-ORDER) — 메뉴의 '주문 관리' */
  current: 'home' | 'service' | 'wish' | 'order';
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
        { label: '주문 관리', href: marketHref.order(), current: current === 'order' },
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
  return <ListingRating value={serviceRating(service).average} count={service.reviews} extra={sold ? `· 판매 ${formatNumber(service.sold)}건` : undefined} />;
}

/** 판매자 이름의 첫 글자 */
export const sellerInitial = (seller: Seller) => seller.name.slice(0, 1);

/* ---- 카드 ---------------------------------------------------------------- */

export function MarketCard({ service, headingLevel = 'h3' }: { service: MarketService; headingLevel?: 'h2' | 'h3' }) {
  const wishes = useWishes();
  const seller = sellerOf(service);
  return (
    <ListingCard
      media={
        <ThumbArt tone={service.tone} icon={service.icon} iconSize={30}>
          <span className="market-card-headline" aria-hidden="true">
            {service.headline}
          </span>
        </ThumbArt>
      }
      wish={{ pressed: wishes.includes(service.id), label: `${service.title} 찜하기`, onToggle: () => toggleWish(service.id) }}
      before={
        <span className="market-card-seller">
          <Avatar size="xs" initials={sellerInitial(seller)} alt="" />
          <span className="market-card-seller-name">{seller.name}</span>
          <MarketLevel level={seller.level} />
        </span>
      }
      title={service.title}
      href={marketHref.service(service.id)}
      headingLevel={headingLevel}
    >
      <MarketRating service={service} />
      <ListingPrice price={priceFrom(service)} from />
    </ListingCard>
  );
}
