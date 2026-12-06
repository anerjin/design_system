import { useId, useRef, useState } from 'react';
import {
  Accordion,
  BottomSheet,
  Button,
  Carousel,
  CarouselDots,
  DescriptionList,
  EmptyState,
  FieldsetHint,
  Icon,
  NumberInput,
  Radio,
  RatingSummary,
  Rating,
  SlidingNumber,
} from '@neowave/core';
import { ListingPrice, ListingRating } from '../layouts/listing-card';
import { ThumbArt } from '../layouts/thumb-art';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import {
  FREE_SHIPPING,
  MAX_QTY,
  PRODUCTS,
  SHIPPING_FEE,
  categoryLabel,
  reviewCounts,
  reviewsFor,
  type Product,
} from './mb-shop-data';
import { ShopList } from './mb-shop-parts';
import { MobileBody, MobileSection } from './mobile-app';

/*
 * NEOWAVE 마켓 상품 상세 — 사진 넘기기(Carousel + 점), 이름 · 평점(누르면 리뷰로) · 가격 · 배송,
 * 상품 정보 · 배송/교환(Accordion), 리뷰(RatingSummary — 점수를 누르면 그 점수만), 같은 분류 상품 줄.
 * 아래 막대(찜 · 장바구니 · 구매하기)와 옵션 시트(BottomSheet — 색 · 수량 · 합계)는 앱이 MobileApp bottomBar에 단다.
 */

const VIEWS = ['정면', '측면', '디테일', '포장'];
const WON = { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 } as const;

/** 내일(요일) — 도착 예정 문장 */
const tomorrow = () => new Date(Date.now() + 86_400_000).toLocaleDateString('ko-KR', { weekday: 'short' });

export interface ShopProductPageProps {
  product: Product;
  wish: string[];
  onToggleWish: (id: string) => void;
  onOpenProduct: (id: string) => void;
}

export function ShopProductPage({ product, wish, onToggleWish, onOpenProduct }: ShopProductPageProps) {
  const uid = useId();
  const reviewsRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const reviews = reviewsFor(product);
  const shown = score === null ? reviews : reviews.filter((review) => review.score === score);
  const related = PRODUCTS.filter((item) => item.category === product.category && item.id !== product.id);
  const free = product.freeShipping;

  // 리뷰 구역(제목부터)으로 스크롤하고 리뷰 상자에 포커스
  const jumpToReviews = () => {
    reviewsRef.current?.closest('section')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    reviewsRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="mb-shop-pdp">
      <div className="mb-shop-pdp-gallery">
        <Carousel
          aria-label={`${product.name} 사진`}
          index={slide}
          onIndexChange={setSlide}
          itemClassName="mb-shop-pdp-slide"
          items={VIEWS.map((view, i) => ({
            id: `${uid}-${view}`,
            content: (
              <figure className="mb-shop-pdp-figure" aria-label={`${product.name} ${view}`}>
                <ThumbArt tone={(((product.tone - 1 + i) % 4) + 1) as Product['tone']} icon={product.icon} ratio="square" iconSize={88} />
              </figure>
            ),
          }))}
        />
        <CarouselDots count={VIEWS.length} index={slide} onSelect={setSlide} itemLabel={(i) => `${VIEWS[i]} 사진`} className="mb-shop-pdp-dots" />
      </div>

      <MobileBody>
        <MobileSection boxClassName="mb-shop-pdp-info">
          <p className="mb-shop-muted">{categoryLabel(product.category)} · NEOWAVE</p>
          <h2 className="mb-shop-pdp-name">{product.name}</h2>
          <button type="button" className="mb-shop-pdp-rating" onClick={jumpToReviews} aria-label={`평점 ${product.rating}, 리뷰 ${product.reviews}개 보기`}>
            <ListingRating value={product.rating} count={product.reviews} />
            <Icon name="chevron-right" size={14} aria-hidden="true" />
          </button>
          <ListingPrice price={product.price} listPrice={product.listPrice} rate size="xl" />
        </MobileSection>

        <MobileSection title="배송 · 옵션">
          <DescriptionList
            size="sm"
            layout="side"
            items={[
              {
                key: 'ship',
                label: '배송',
                value: free ? '무료배송' : `${won(SHIPPING_FEE)} · ${won(FREE_SHIPPING)} 이상 무료`,
              },
              {
                key: 'eta',
                label: '도착',
                value: product.inStock ? `오늘 주문하면 내일(${tomorrow()}) 도착` : '재입고 날짜를 정하는 중이에요',
              },
              { key: 'colors', label: '색상', value: product.colors.join(' · ') },
            ]}
          />
        </MobileSection>

        <MobileSection title="상품 정보">
          <p className="mb-shop-pdp-desc">{product.description}</p>
          <Accordion
            variant="flush"
            headingLevel={3}
            className="mb-shop-pdp-more"
            items={[
              {
                id: 'ship',
                title: '배송 안내',
                content: `평일 오후 2시까지 주문하면 그날 보내요. ${won(FREE_SHIPPING)} 이상 무료배송, 제주 · 도서 산간은 3,000원이 더 들어요.`,
              },
              {
                id: 'return',
                title: '교환 · 반품',
                content: '받은 날부터 7일 안에 내 정보 › 주문 내역에서 신청할 수 있어요. 단순 변심은 왕복 배송비 6,000원이 들어요.',
              },
            ]}
          />
        </MobileSection>

        <MobileSection title={`리뷰 ${product.reviews}`} className="mb-shop-pdp-reviews">
          <div ref={reviewsRef} tabIndex={-1} aria-label="리뷰" className="mb-shop-pdp-reviews-box">
            <RatingSummary counts={reviewCounts(product)} average={product.rating} layout="side" size="sm" selected={score} onSelect={setScore} />
            {shown.length ? (
              <ul className="mb-shop-reviews">
                {shown.map((review) => (
                  <li key={review.id} className="mb-shop-review">
                    <div className="mb-shop-review-head">
                      <Rating value={review.score} readOnly size="xs" aria-label={`${review.score}점`} />
                      <span className="mb-shop-muted">
                        {review.name} · {review.daysAgo}일 전 · {review.option}
                      </span>
                    </div>
                    <p>{review.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                size="sm"
                variant="dashed"
                icon={<Icon name="message-square-more" size={20} />}
                title={`${score}점 리뷰가 아직 없어요`}
                actions={
                  <Button size="sm" variant="surface" onClick={() => setScore(null)}>
                    전체 리뷰 보기
                  </Button>
                }
              />
            )}
          </div>
        </MobileSection>

        {related.length > 0 && (
          <MobileSection title={`${categoryLabel(product.category)} 더 보기`} box="none">
            <ShopList layout="shelf" label={`${categoryLabel(product.category)} 상품`} products={related} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
          </MobileSection>
        )}
      </MobileBody>
    </div>
  );
}

/* ---- 아래 막대 ------------------------------------------------------------- */

export type BuyMode = 'cart' | 'buy';

export interface ShopBuyBarProps {
  product: Product;
  wished: boolean;
  onToggleWish: () => void;
  onOpenSheet: (mode: BuyMode) => void;
  restock: boolean;
  onToggleRestock: () => void;
}

/** 찜 · 장바구니 · 구매하기 — 품절이면 재입고 알림 */
export function ShopBuyBar({ product, wished, onToggleWish, onOpenSheet, restock, onToggleRestock }: ShopBuyBarProps) {
  return (
    <>
      <Button size="lg" variant="ghost" shape="circle" color="error" pressed={wished} aria-label={`${product.name} 찜하기`} onClick={onToggleWish}>
        <Icon name="heart" size={22} />
      </Button>
      {product.inStock ? (
        <>
          <Button size="lg" variant="outline" className="mb-shop-grow" aria-haspopup="dialog" onClick={() => onOpenSheet('cart')}>
            장바구니
          </Button>
          <Button size="lg" color="primary" className="mb-shop-grow" aria-haspopup="dialog" onClick={() => onOpenSheet('buy')}>
            구매하기
          </Button>
        </>
      ) : (
        <Button
          size="lg"
          variant={restock ? 'surface' : 'outline'}
          pressed={restock}
          className="mb-shop-grow"
          leftIcon={<Icon name={restock ? 'bell-ring' : 'bell'} size={18} />}
          onClick={onToggleRestock}
        >
          {restock ? '재입고 알림 신청함' : '재입고 알림 받기'}
        </Button>
      )}
    </>
  );
}

/* ---- 옵션 시트 ------------------------------------------------------------- */

export interface ShopBuySheetProps {
  /** 연 상품 — 없으면 닫힘 */
  product: Product | null;
  mode: BuyMode;
  onClose: () => void;
  /** 담기 · 바로 구매 */
  onConfirm: (product: Product, color: string, quantity: number, mode: BuyMode) => void;
}

export function ShopBuySheet({ product, mode, onClose, onConfirm }: ShopBuySheetProps) {
  return (
    <BottomSheet open={!!product} onClose={onClose} title={product?.name ?? '옵션 선택'}>
      {product && <BuyForm key={product.id} product={product} mode={mode} onConfirm={onConfirm} />}
    </BottomSheet>
  );
}

function BuyForm({ product, mode, onConfirm }: { product: Product; mode: BuyMode; onConfirm: ShopBuySheetProps['onConfirm'] }) {
  const uid = useId();
  const firstChip = useRef<HTMLInputElement>(null);
  const [color, setColor] = useState<string | null>(product.colors.length === 1 ? product.colors[0] : null);
  const [quantity, setQuantity] = useState(1);
  const [missing, setMissing] = useState(0); // >0 = 색을 안 골랐다(숫자는 알림을 다시 띄운다)
  // 시트는 모달(showModal)이라 바깥은 inert — 앱의 LiveRegion이 들리지 않아 시트 안에 하나 둔다
  const [message, announce] = useAnnouncer();

  const changeQuantity = (next: number) => {
    setQuantity(next);
    announce(`${next}개, 합계 ${won(product.price * next)}`);
  };

  const confirm = (next: BuyMode) => {
    if (!color) {
      setMissing((n) => n + 1);
      firstChip.current?.focus();
      return;
    }
    onConfirm(product, color, quantity, next);
  };

  return (
    <div className="mb-shop-sheet">
      <fieldset className="mb-shop-sheet-field" aria-describedby={missing ? `${uid}-hint` : undefined}>
        <legend className="mb-shop-sheet-label">
          색상 <span className="mb-shop-muted">{color ?? '골라 주세요'}</span>
        </legend>
        <div className="mb-shop-chips">
          {product.colors.map((name, i) => (
            <Radio
              key={name}
              ref={i === 0 ? firstChip : undefined}
              variant="chip"
              name={`${uid}-color`}
              value={name}
              label={name}
              checked={color === name}
              onChange={() => {
                setColor(name);
                setMissing(0);
              }}
            />
          ))}
        </div>
        {missing > 0 && (
          <FieldsetHint key={missing} id={`${uid}-hint`} color="error" icon>
            색상을 골라 주세요
          </FieldsetHint>
        )}
      </fieldset>
      <div className="mb-shop-sheet-row">
        <span className="mb-shop-sheet-label" id={`${uid}-qty`}>
          수량
        </span>
        <NumberInput aria-labelledby={`${uid}-qty`} min={1} max={MAX_QTY} value={quantity} onChange={changeQuantity} />
      </div>
      <div className="mb-shop-sheet-row mb-shop-sheet-total">
        <span>합계</span>
        <strong>
          <SlidingNumber value={product.price * quantity} format={WON} />
        </strong>
      </div>
      <div className="mb-shop-sheet-actions">
        <Button size="lg" variant={mode === 'cart' ? 'solid' : 'outline'} color={mode === 'cart' ? 'primary' : undefined} onClick={() => confirm('cart')}>
          장바구니 담기
        </Button>
        <Button size="lg" variant={mode === 'buy' ? 'solid' : 'outline'} color={mode === 'buy' ? 'primary' : undefined} onClick={() => confirm('buy')}>
          바로 구매
        </Button>
      </div>
      <LiveRegion message={message} />
    </div>
  );
}
