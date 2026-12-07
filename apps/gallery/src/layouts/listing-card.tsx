import './listing-card.css';
import type { ReactNode } from 'react';
import { Button, Icon, Rating } from '@neowave/core';
import { won } from '../shared/format';

/*
 * 목록 카드 — 쇼핑몰 상품 · 강의 · 마켓 서비스가 같이 쓰는 카드 틀(catalog-browse 칸, 추천 줄, 관련 목록).
 *
 *   <ListingCard media badges wish overlay before title href|onOpen headingLevel foot>{제목 아래 줄들}</ListingCard>
 *     media    썸네일(ThumbArt 등). badges는 왼쪽 위, wish는 오른쪽 위 하트(찜) · 책갈피(저장, kind) 버튼, overlay는 화면이 자리 잡는 것
 *     title    href면 카드 전체를 덮는 링크(포커스 고리는 카드에), onOpen이면 제목만 누르는 버튼(cover면 카드 전체)
 *     before   제목 위 줄(판매자 등), children은 제목 아래 줄, foot은 맨 아래 양 끝 줄
 *   <ListingRating value count extra size />   ★ 4.8 (1,284) · extra — core Rating variant="score"
 *   <ListingPrice price listPrice rate free from size />   20% ₩39,000 ₩49,000 / 무료 / ₩120,000~
 *
 * 테두리·hover 그림자, 제목 링크와 포커스 고리, 하트·배지 자리, 본문 여백, 제목 두 줄 자르기는 여기서 맡는다.
 * 화면마다 다른 것(빠르게 보기·담기 버튼, 수강 중 배지, 판매자 등급)은 슬롯으로 넣는다.
 */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

export type ListingCardWishKind = 'heart' | 'bookmark';

const WISH_ICON: Record<ListingCardWishKind, 'heart' | 'bookmark'> = { heart: 'heart', bookmark: 'bookmark' };
const WISH_COLOR: Record<ListingCardWishKind, 'error' | 'primary'> = { heart: 'error', bookmark: 'primary' };

export interface ListingCardWish {
  /** 하트(찜) · 책갈피(저장 — 채용 공고처럼 나중에 볼 것) @default 'heart' */
  kind?: ListingCardWishKind;
  pressed: boolean;
  /** 버튼 이름 — ‘○○ 찜하기’ */
  label: string;
  onToggle: () => void;
}

export interface ListingCardProps {
  media: ReactNode;
  badges?: ReactNode;
  wish?: ListingCardWish;
  /** 그림 위에 화면이 직접 자리 잡는 것(빠르게 보기 버튼 등). href 카드라면 z-index: 1을 준다 */
  overlay?: ReactNode;
  /** 제목 위 줄 */
  before?: ReactNode;
  title: ReactNode;
  /** 제목이 카드 전체를 덮는 링크가 된다 */
  href?: string;
  /** href가 없을 때 제목 버튼(빠르게 보기 등) */
  onOpen?: () => void;
  /**
   * onOpen 제목 버튼이 카드 전체를 덮는다(href 카드처럼) — 터치 화면에서 그림을 눌러도 열리게.
   * 하트 · overlay는 그 위에 남는다
   */
  cover?: boolean;
  /** @default 'h3' */
  headingLevel?: 'h2' | 'h3';
  /** 맨 아래 줄 — 양 끝으로 벌어진다 */
  foot?: ReactNode;
  /** 제목 아래 줄들(평점 · 가격 · 메타) */
  children?: ReactNode;
  className?: string;
}

export function ListingCard({ media, badges, wish, overlay, before, title, href, onOpen, cover, headingLevel = 'h3', foot, children, className }: ListingCardProps) {
  const Heading = headingLevel;
  return (
    <article className={cx('listing-card', !!href && 'listing-card--link', !href && cover && 'listing-card--cover', className)}>
      <div className="listing-card-media">
        {media}
        {badges && <div className="listing-card-badges">{badges}</div>}
        {wish && (
          <Button
            size="sm"
            variant="surface"
            shape="circle"
            color={WISH_COLOR[wish.kind ?? 'heart']}
            className="listing-card-wish"
            pressed={wish.pressed}
            aria-label={wish.label}
            onClick={wish.onToggle}
          >
            <Icon name={WISH_ICON[wish.kind ?? 'heart']} size={16} />
          </Button>
        )}
        {overlay}
      </div>
      <div className="listing-card-body">
        {before}
        <Heading className="listing-card-title">
          {href ? (
            <a href={href} className="listing-card-link">
              {title}
            </a>
          ) : (
            <button type="button" className="listing-card-open" onClick={onOpen}>
              {title}
            </button>
          )}
        </Heading>
        {children}
        {foot && <div className="listing-card-foot">{foot}</div>}
      </div>
    </article>
  );
}

/* ---- 평점 ---------------------------------------------------------------- */

export type ListingRatingSize = 'xs' | 'sm';

const RATING_SIZE: Record<ListingRatingSize, string> = {
  xs: '',
  sm: 'listing-rating--sm',
};

export interface ListingRatingProps {
  value: number;
  /** 후기 수 */
  count: number;
  /** 뒤에 흐리게 붙는 말 — ‘· 수강생 1,200명’ */
  extra?: ReactNode;
  /** 글자 크기 — 카드 xs, 상세 머리 sm */
  size?: ListingRatingSize;
}

export function ListingRating({ value, count, extra, size = 'xs' }: ListingRatingProps) {
  const score = <Rating variant="score" size={size} value={value} count={count} />;
  if (!extra) return score;
  return (
    <span className={cx('listing-rating', RATING_SIZE[size])}>
      {score}
      <span className="listing-muted">{extra}</span>
    </span>
  );
}

/* ---- 가격 ---------------------------------------------------------------- */

export type ListingPriceSize = 'md' | 'lg' | 'xl';

const PRICE_SIZE: Record<ListingPriceSize, string> = {
  md: 'listing-price--md',
  lg: 'listing-price--lg',
  xl: 'listing-price--xl',
};

export interface ListingPriceProps {
  price: number;
  /** 원래 가격 — price보다 크면 줄 그어 뒤에 */
  listPrice?: number;
  /** 할인율(%)을 앞에 */
  rate?: boolean;
  /** ‘무료’ */
  free?: boolean;
  /** ‘~’ — 가장 싼 패키지부터 */
  from?: boolean;
  /** md 카드 · lg 창 · xl 상세 구매 카드 @default 'md' */
  size?: ListingPriceSize;
  className?: string;
}

export function ListingPrice({ price, listPrice, rate = false, free = false, from = false, size = 'md', className }: ListingPriceProps) {
  const sale = !!listPrice && listPrice > price;
  return (
    <span className={cx('listing-price', PRICE_SIZE[size], className)}>
      {free ? (
        <strong>무료</strong>
      ) : (
        <>
          {rate && sale && <span className="listing-price-rate">{Math.round((1 - price / listPrice!) * 100)}%</span>}
          <strong>
            {won(price)}
            {from && (
              <span className="listing-price-from">
                <span aria-hidden="true">~</span>
                <span className="nw-sr-only">부터</span>
              </span>
            )}
          </strong>
          {sale && (
            <s>
              <span className="nw-sr-only">원래 가격 </span>
              {won(listPrice!)}
            </s>
          )}
        </>
      )}
    </span>
  );
}
