import type { CSSProperties, ReactNode } from 'react';
import { Badge, Button, SectionHeading } from '@neowave/core';
import { ListingCard, ListingPrice, ListingRating } from '../layouts/listing-card';
import { ThumbArt } from '../layouts/thumb-art';
import type { Product } from './mb-shop-data';

/*
 * NEOWAVE 마켓 조각 — 상품 카드(공용 ListingCard), 2열 격자, 가로로 넘기는 줄, 구역 머리.
 * 쇼핑 홈 · 상품 상세(함께 본 상품) · 찜 · 검색 · 분류가 같이 쓴다.
 */

export interface ShopCardProps {
  product: Product;
  wished: boolean;
  onToggleWish: () => void;
  onOpen: () => void;
}

/** 상품 카드 — 카드 어디를 눌러도 상세로, 하트는 찜 */
export function ShopCard({ product, wished, onToggleWish, onOpen }: ShopCardProps) {
  const badges = [
    product.isNew && (
      <Badge key="new" size="sm" variant="soft">
        새 상품
      </Badge>
    ),
    !product.inStock && (
      <Badge key="out" size="sm" variant="solid">
        품절
      </Badge>
    ),
  ].filter(Boolean);
  return (
    <ListingCard
      cover
      media={<ThumbArt tone={product.tone} icon={product.icon} ratio="square" iconSize={36} />}
      badges={badges.length ? badges : undefined}
      wish={{ pressed: wished, label: `${product.name} 찜하기`, onToggle: onToggleWish }}
      title={product.name}
      onOpen={onOpen}
    >
      <ListingPrice price={product.price} listPrice={product.listPrice} rate />
      <ListingRating value={product.rating} count={product.reviews} />
      {product.freeShipping && <span className="mb-shop-free">무료배송</span>}
    </ListingCard>
  );
}

export interface ShopListProps {
  products: Product[];
  wish: string[];
  onToggleWish: (id: string) => void;
  onOpen: (id: string) => void;
  /** 격자(2열) · 줄(가로로 넘김) @default 'grid' */
  layout?: 'grid' | 'shelf';
  /** 줄 이름(가로 줄은 목록이 따로 이름을 가진다) */
  label?: string;
}

/** 상품 격자 · 가로 줄. 카드는 차례로 떠오른다 */
export function ShopList({ products, wish, onToggleWish, onOpen, layout = 'grid', label }: ShopListProps) {
  return (
    <ul className={layout === 'grid' ? 'mb-shop-grid' : 'mb-shop-shelf'} aria-label={label}>
      {products.map((product, index) => (
        <li key={product.id} style={{ '--_i': Math.min(index, 8) } as CSSProperties}>
          <ShopCard
            product={product}
            wished={wish.includes(product.id)}
            onToggleWish={() => onToggleWish(product.id)}
            onOpen={() => onOpen(product.id)}
          />
        </li>
      ))}
    </ul>
  );
}

/** 구역 — 머리(제목 · 설명 · 전체 보기) + 내용 */
export function ShopSection({
  title,
  description,
  more,
  onMore,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** 전체 보기 버튼의 이름 — "특가 전체 보기" */
  more?: string;
  onMore?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="mb-shop-section">
      <SectionHeading
        size="sm"
        titleAs="h2"
        title={title}
        description={description}
        actions={
          onMore && (
            <Button size="sm" variant="ghost" aria-label={more} onClick={onMore}>
              전체 보기
            </Button>
          )
        }
      />
      {children}
    </section>
  );
}
