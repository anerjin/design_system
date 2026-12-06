import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button, Carousel, CarouselDots, EmptyState, Icon, Input, List, Select, type IconName } from '@neowave/core';
import { ThumbArt } from '../layouts/thumb-art';
import {
  BANNERS,
  CATEGORIES,
  PRODUCTS,
  categoryIcon,
  categoryLabel,
  saleRate,
  type Category,
  type Product,
} from './mb-shop-data';
import { ShopList } from './mb-shop-parts';
import { MobileBody, MobileSection, MobileTiles } from './mobile-app';

/*
 * NEOWAVE 마켓 둘러보기 — 홈(찾기 · 배너 · 분류 타일 · 특가 줄 · 새 상품 줄 · 추천 격자), 카테고리(List), 상품 목록(정렬), 검색.
 * 구역은 공용 MobileSection — 상품 카드 · 배너처럼 이미 카드인 것은 box="none".
 */

/** 목록이 보여 줄 것 — 분류 하나 · 특가 · 새 상품 · 전체 */
export type ShopFilter = Category | 'sale' | 'new' | 'all';

export const filterTitle = (filter: ShopFilter) =>
  filter === 'sale' ? '오늘의 특가' : filter === 'new' ? '새로 들어왔어요' : filter === 'all' ? '전체 상품' : categoryLabel(filter);

const popular = (a: Product, b: Product) => b.rating * b.reviews - a.rating * a.reviews;

function filtered(filter: ShopFilter) {
  if (filter === 'sale') return PRODUCTS.filter((p) => saleRate(p) > 0).sort((a, b) => saleRate(b) - saleRate(a));
  if (filter === 'new') return PRODUCTS.filter((p) => p.isNew);
  if (filter === 'all') return [...PRODUCTS].sort(popular);
  return PRODUCTS.filter((p) => p.category === filter);
}

/** 공통으로 넘겨받는 것 — 찜과 열기 */
export interface BrowseProps {
  wish: string[];
  onToggleWish: (id: string) => void;
  onOpenProduct: (id: string) => void;
}

/* ---- 분류 ------------------------------------------------------------------ */

const TILES: { id: ShopFilter; label: string }[] = CATEGORIES.map((c) => ({ id: c.id, label: c.label }));
const MORE: { id: ShopFilter; label: string }[] = [
  { id: 'sale', label: '오늘의 특가' },
  { id: 'new', label: '새 상품' },
  { id: 'all', label: '전체 상품' },
];

const filterIcon = (id: ShopFilter): IconName => (id === 'sale' ? 'badge-percent' : id === 'new' ? 'sparkles' : id === 'all' ? 'layout-grid' : categoryIcon(id));

/* ---- 홈 ------------------------------------------------------------------- */

const PAGE = 6;

export function ShopHome({ wish, onToggleWish, onOpenProduct, onSearch, onOpenList }: BrowseProps & { onSearch: () => void; onOpenList: (filter: ShopFilter) => void }) {
  const uid = useId();
  const [banner, setBanner] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const sale = filtered('sale');
  const fresh = filtered('new');
  const picks = useMemo(() => [...PRODUCTS].sort(popular), []);

  return (
    <MobileBody>
      <Button variant="surface" size="lg" block leftIcon={<Icon name="search" size={18} />} className="mb-shop-searchbox" onClick={onSearch}>
        상품 이름 · 분류로 찾기
      </Button>

      <MobileSection box="none" boxClassName="mb-shop-banners">
        <Carousel
          aria-label="기획전"
          index={banner}
          onIndexChange={setBanner}
          itemClassName="mb-shop-banner-slide"
          items={BANNERS.map((item) => ({
            id: `${uid}-${item.id}`,
            content: (
              <button type="button" className="mb-shop-banner" onClick={() => onOpenList(item.category)}>
                <ThumbArt tone={item.tone} icon={item.icon} ratio="wide" iconSize={64} className="mb-shop-banner-art" />
                <span className="mb-shop-banner-text">
                  <span className="mb-shop-banner-eyebrow">{item.eyebrow}</span>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </span>
              </button>
            ),
          }))}
        />
        <CarouselDots count={BANNERS.length} index={banner} onSelect={setBanner} itemLabel={(i) => `${BANNERS[i].title} 배너`} className="mb-shop-banner-dots" />
      </MobileSection>

      <MobileSection>
        <MobileTiles
          columns={5}
          label="분류"
          items={TILES.map((tile) => ({ id: String(tile.id), label: tile.label, icon: filterIcon(tile.id), ariaLabel: `${tile.label} 상품 보기`, onClick: () => onOpenList(tile.id) }))}
        />
      </MobileSection>

      <MobileSection title="오늘의 특가" description="자정까지 이 가격이에요" action={{ label: '전체 보기', onClick: () => onOpenList('sale') }} box="none">
        <ShopList layout="shelf" label="특가 상품" products={sale} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
      </MobileSection>

      <MobileSection title="새로 들어왔어요" action={{ label: '전체 보기', onClick: () => onOpenList('new') }} box="none">
        <ShopList layout="shelf" label="새 상품" products={fresh} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
      </MobileSection>

      <MobileSection title="많이 찾는 상품" box="none" boxClassName="mb-shop-stack">
        <ShopList products={picks.slice(0, shown)} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
        {shown < picks.length ? (
          <Button variant="surface" block onClick={() => setShown((n) => n + PAGE)}>
            더 보기 <span className="mb-shop-muted">{shown} / {picks.length}</span>
          </Button>
        ) : (
          <p className="mb-shop-end">상품을 모두 봤어요</p>
        )}
      </MobileSection>
    </MobileBody>
  );
}

/* ---- 카테고리 --------------------------------------------------------------- */

export function ShopCategories({ onOpenList }: { onOpenList: (filter: ShopFilter) => void }) {
  const rows = (tiles: { id: ShopFilter; label: string }[]) =>
    tiles.map((tile) => {
      const count = filtered(tile.id).length;
      return {
        id: String(tile.id),
        leading: <Icon name={filterIcon(tile.id)} size={20} />,
        content: tile.label,
        trailing: <span className="mb-shop-muted">{count}개</span>,
        chevron: true,
        label: `${tile.label} 상품 ${count}개 보기`,
        onClick: () => onOpenList(tile.id),
      };
    });
  return (
    <MobileBody>
      <MobileSection title="분류" box="flush">
        <List variant="plain" items={rows(TILES)} />
      </MobileSection>
      <MobileSection title="모아 보기" box="flush">
        <List variant="plain" items={rows(MORE)} />
      </MobileSection>
    </MobileBody>
  );
}

/* ---- 상품 목록 -------------------------------------------------------------- */

type Sort = 'popular' | 'low' | 'high' | 'reviews';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'popular', label: '추천순' },
  { value: 'low', label: '낮은 가격순' },
  { value: 'high', label: '높은 가격순' },
  { value: 'reviews', label: '리뷰 많은순' },
];

function sorted(products: Product[], sort: Sort) {
  const list = [...products];
  if (sort === 'low') list.sort((a, b) => a.price - b.price);
  else if (sort === 'high') list.sort((a, b) => b.price - a.price);
  else if (sort === 'reviews') list.sort((a, b) => b.reviews - a.reviews);
  else list.sort(popular);
  return list;
}

export function ShopProductList({ filter, wish, onToggleWish, onOpenProduct }: BrowseProps & { filter: ShopFilter }) {
  const [sort, setSort] = useState<Sort>('popular');
  const [inStock, setInStock] = useState(false);
  const base = filtered(filter);
  const list = sorted(inStock ? base.filter((p) => p.inStock) : base, sort);
  return (
    <MobileBody>
      <MobileSection title={`상품 ${list.length}개`} box="none" boxClassName="mb-shop-stack">
        <div className="mb-shop-tools">
          <Button size="sm" variant={inStock ? 'soft' : 'surface'} pressed={inStock} onClick={() => setInStock((on) => !on)}>
            품절 빼기
          </Button>
          <Select size="sm" aria-label="정렬" value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="mb-shop-sort">
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <ShopList products={list} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
      </MobileSection>
    </MobileBody>
  );
}

/* ---- 검색 ------------------------------------------------------------------ */

const RECENT = ['코트', '머그', '이어폰', '노트'];

export function ShopSearch({
  query,
  onQuery,
  onAnnounce,
  wish,
  onToggleWish,
  onOpenProduct,
}: BrowseProps & { query: string; onQuery: (query: string) => void; onAnnounce: (message: string) => void }) {
  const fieldRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    fieldRef.current?.focus();
  }, []);
  const q = query.trim();
  const found = q
    ? PRODUCTS.filter((p) => `${p.name} ${p.description} ${categoryLabel(p.category)}`.toLowerCase().includes(q.toLowerCase()))
    : [];
  // 결과 개수는 앱의 LiveRegion으로 — 입력이 멈춘 뒤 한 번만(글자마다 읽지 않게)
  const count = found.length;
  useEffect(() => {
    if (!q) return;
    const timer = window.setTimeout(() => onAnnounce(count ? `‘${q}’ 상품 ${count}개` : `‘${q}’ 상품이 없어요`), 600);
    return () => window.clearTimeout(timer);
  }, [q, count, onAnnounce]);
  return (
    <MobileBody>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <Input
          ref={fieldRef}
          type="search"
          size="lg"
          block
          clearable
          enterKeyHint="search"
          aria-label="상품 찾기"
          placeholder="상품 이름 · 분류로 찾기"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </form>
      {!q ? (
        <MobileSection title="최근 찾은 말">
          <div className="mb-shop-chips">
            {RECENT.map((word) => (
              <Button key={word} size="sm" variant="surface" onClick={() => onQuery(word)}>
                {word}
              </Button>
            ))}
          </div>
        </MobileSection>
      ) : found.length ? (
        <MobileSection title={`‘${q}’ 상품 ${found.length}개`} box="none">
          <ShopList products={found} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
        </MobileSection>
      ) : (
        <MobileSection>
          <EmptyState
            size="sm"
            icon={<Icon name="search-x" size={24} />}
            title={`‘${q}’ 상품이 없어요`}
            description="이름을 줄이거나 분류 이름(의류 · 가방 · 문구 · 홈 · 테크)으로 찾아보세요."
            actions={
              <Button size="sm" variant="surface" onClick={() => onQuery('')}>
                다시 찾기
              </Button>
            }
          />
        </MobileSection>
      )}
    </MobileBody>
  );
}
