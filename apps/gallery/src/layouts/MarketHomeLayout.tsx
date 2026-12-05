import './market-home.css';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button, Carousel, EmptyState, Icon, Radio } from '@neowave/core';
import { formatNumber, won } from '../shared/format';
import { useHashParam } from '../shared/hash';
import { scrollBehavior } from '../shared/motion';
import { CatalogBrowse, CatalogFilterChecks, CatalogFilterGroup, CatalogFilterRange, CatalogFilters, type CatalogChip } from './catalog-browse';
import {
  CATEGORIES,
  LEVELS,
  SELLERS,
  SERVICES,
  categoryOf,
  fastestDays,
  priceFrom,
  sellerOf,
  serviceRating,
  useWishes,
  type CategoryId,
  type MarketService,
  type SellerLevel,
} from './market-data';
import { MarketCard, MarketSite } from './market-shared';

/*
 * 서비스 마켓 홈 (NW-L-MARKET-HOME) — 프리랜서 서비스를 찾는 첫 화면. 상세는 NW-L-MARKET-SERVICE.
 *   머리줄(site-frame) · 소개 띠(인기 검색어) · 분류 타일 · 추천 줄 둘(Carousel, 필터 없는 처음 화면에서만)
 *   · 목록 틀(catalog-browse: 필터 · 정렬 · 칩 · 카드 · 더 보기)
 *   필터: 세부 분류(분류를 골랐을 때) · 가격(이하) · 작업일 · 판매자 등급 · 평점. 도구줄에 '찜한 서비스만'.
 *   주소: &category=design · &q=검색어 · &view=wish — 상세 페이지 머리줄의 검색·찜, 위치 줄의 분류가 여기로 온다.
 */

type Sort = 'recommended' | 'sold' | 'rating' | 'reviews' | 'price-asc' | 'price-desc';
type Days = 0 | 1 | 3 | 7;

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recommended', label: '추천순' },
  { value: 'sold', label: '판매 많은 순' },
  { value: 'rating', label: '평점 높은 순' },
  { value: 'reviews', label: '후기 많은 순' },
  { value: 'price-asc', label: '낮은 가격순' },
  { value: 'price-desc', label: '높은 가격순' },
];
const DAYS: { value: Days; label: string }[] = [
  { value: 0, label: '전체' },
  { value: 1, label: '1일 안에' },
  { value: 3, label: '3일 안에' },
  { value: 7, label: '7일 안에' },
];
const RATINGS = [
  { value: 0, label: '전체' },
  { value: 4.9, label: '4.9 이상' },
  { value: 4.8, label: '4.8 이상' },
];
const POPULAR = ['로고', '상세페이지', '홈페이지', '쇼츠', '영문 번역', 'IR'];
const LEVEL_KEYS: SellerLevel[] = [4, 3, 2, 1];
const PRICE_STEP = 50_000;
const MAX_PRICE = Math.ceil(Math.max(...SERVICES.map(priceFrom)) / PRICE_STEP) * PRICE_STEP;
const PAGE = 8;

interface Filters {
  subs: string[];
  maxPrice: number;
  days: Days;
  levels: SellerLevel[];
  minRating: number;
}
const NO_FILTERS: Filters = { subs: [], maxPrice: MAX_PRICE, days: 0, levels: [], minRating: 0 };

const isCategory = (value: string | null): value is CategoryId => CATEGORIES.some((category) => category.id === value);
const average = (service: MarketService) => serviceRating(service).average;
const searchText = (service: MarketService) =>
  `${service.title} ${service.sub} ${service.tags.join(' ')} ${categoryOf(service.categoryId).label} ${sellerOf(service).name}`.toLowerCase();

const SORT_BY: Record<Sort, (a: MarketService, b: MarketService) => number> = {
  recommended: (a, b) => average(b) * Math.log(b.reviews + 2) + (b.pick ? 1 : 0) - (average(a) * Math.log(a.reviews + 2) + (a.pick ? 1 : 0)),
  sold: (a, b) => b.sold - a.sold,
  rating: (a, b) => average(b) - average(a) || b.reviews - a.reviews,
  reviews: (a, b) => b.reviews - a.reviews,
  'price-asc': (a, b) => priceFrom(a) - priceFrom(b),
  'price-desc': (a, b) => priceFrom(b) - priceFrom(a),
};

/**
 * 추천 줄 — 제목 + 가로로 넘기는 카드. Carousel의 화살표는 슬라이드마다 붙으므로(한 장씩 넘기는 갤러리용)
 * 여기서는 끄고, 줄 머리의 이전·다음이 보이는 폭만큼 넘긴다. 끝에 닿으면 그쪽 버튼을 끈다.
 */
function MarketShelf({ title, hint, list }: { title: string; hint: string; list: MarketService[] }) {
  const uid = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const node = listRef.current;
    if (!node) return;
    const measure = () => {
      const max = node.scrollWidth - node.clientWidth;
      setEdge({ start: node.scrollLeft <= 1, end: node.scrollLeft >= max - 1 });
    };
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      node.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, []);

  const page = (direction: 1 | -1) => {
    const node = listRef.current;
    if (node) node.scrollBy({ left: direction * node.clientWidth * 0.85, behavior: scrollBehavior() });
  };

  return (
    <section className="market-home-shelf" aria-labelledby={`${uid}-title`}>
      <div className="market-home-shelf-head">
        <h2 id={`${uid}-title`}>{title}</h2>
        <span className="market-muted">{hint}</span>
        <span className="market-home-shelf-nav">
          <Button size="sm" variant="surface" shape="circle" aria-label={`${title} 이전`} aria-controls={`${uid}-list`} disabled={edge.start} onClick={() => page(-1)}>
            <Icon name="chevron-left" size={16} />
          </Button>
          <Button size="sm" variant="surface" shape="circle" aria-label={`${title} 다음`} aria-controls={`${uid}-list`} disabled={edge.end} onClick={() => page(1)}>
            <Icon name="chevron-right" size={16} />
          </Button>
        </span>
      </div>
      <Carousel
        ref={listRef}
        id={`${uid}-list`}
        aria-labelledby={`${uid}-title`}
        className="market-home-shelf-list"
        itemClassName="market-home-shelf-item"
        items={list.map((service) => ({ id: `${uid}-${service.id}`, content: <MarketCard service={service} /> }))}
      />
    </section>
  );
}

export function MarketHomeLayout() {
  const id = useId();
  const wishes = useWishes();
  const categoryParam = useHashParam('category');
  const queryParam = useHashParam('q');
  const viewParam = useHashParam('view');
  const [category, setCategory] = useState<CategoryId | 'all'>(isCategory(categoryParam) ? categoryParam : 'all');
  const [query, setQuery] = useState(queryParam ?? '');
  const [wishOnly, setWishOnly] = useState(viewParam === 'wish');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('recommended');
  const [shown, setShown] = useState(PAGE);

  // 다른 페이지의 검색·찜·분류 링크로 들어오거나, 이 페이지에서 그 링크를 다시 눌렀을 때
  useEffect(() => setCategory(isCategory(categoryParam) ? categoryParam : 'all'), [categoryParam]);
  useEffect(() => setQuery(queryParam ?? ''), [queryParam]);
  useEffect(() => setWishOnly(viewParam === 'wish'), [viewParam]);

  const inCategory = useMemo(() => (category === 'all' ? SERVICES : SERVICES.filter((service) => service.categoryId === category)), [category]);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = inCategory.filter(
      (service) =>
        terms.every((term) => searchText(service).includes(term)) &&
        (!wishOnly || wishes.includes(service.id)) &&
        (!filters.subs.length || filters.subs.includes(service.sub)) &&
        priceFrom(service) <= filters.maxPrice &&
        (!filters.days || fastestDays(service) <= filters.days) &&
        (!filters.levels.length || filters.levels.includes(sellerOf(service).level)) &&
        average(service) >= filters.minRating,
    );
    return [...list].sort(SORT_BY[sort]);
  }, [inCategory, query, wishOnly, wishes, filters, sort]);

  const update = (next: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setShown(PAGE);
  };
  const pickCategory = (next: CategoryId | 'all') => {
    setCategory(next);
    update({ subs: [] });
  };

  const chips: CatalogChip[] = [
    ...(query.trim() ? [{ key: 'q', label: `‘${query.trim()}’`, clear: () => setQuery('') }] : []),
    ...(wishOnly ? [{ key: 'wish', label: '찜한 서비스', clear: () => setWishOnly(false) }] : []),
    ...filters.subs.map((sub) => ({ key: sub, label: sub, clear: () => update({ subs: filters.subs.filter((x) => x !== sub) }) })),
    ...(filters.maxPrice < MAX_PRICE ? [{ key: 'price', label: `${won(filters.maxPrice)} 이하`, clear: () => update({ maxPrice: MAX_PRICE }) }] : []),
    ...(filters.days ? [{ key: 'days', label: `작업 ${filters.days}일 안에`, clear: () => update({ days: 0 }) }] : []),
    ...filters.levels.map((level) => ({ key: `lv${level}`, label: `Lv.${level} ${LEVELS[level].label}`, clear: () => update({ levels: filters.levels.filter((x) => x !== level) }) })),
    ...(filters.minRating ? [{ key: 'rating', label: `평점 ${filters.minRating.toFixed(1)} 이상`, clear: () => update({ minRating: 0 }) }] : []),
  ];

  const count = (test: (service: MarketService) => boolean) => inCategory.filter(test).length;

  const filterPanel = (where: 'side' | 'drawer') => (
    <CatalogFilters>
      {category !== 'all' && (
        <CatalogFilterChecks
          legend="세부 분류"
          options={categoryOf(category).subs.map((sub) => ({ value: sub, label: sub, count: count((service) => service.sub === sub) }))}
          value={filters.subs}
          onChange={(subs) => update({ subs })}
        />
      )}
      <CatalogFilterRange
        id={`${id}-${where}-price`}
        label="가격"
        valueText={filters.maxPrice >= MAX_PRICE ? '전체' : `${won(filters.maxPrice)} 이하`}
        ends={[won(PRICE_STEP), won(MAX_PRICE)]}
        min={PRICE_STEP}
        max={MAX_PRICE}
        step={PRICE_STEP}
        value={filters.maxPrice}
        onChange={(maxPrice) => update({ maxPrice })}
      />
      <CatalogFilterGroup legend="작업일">
        {DAYS.map((days) => (
          <Radio
            key={days.value}
            name={`${id}-${where}-days`}
            value={String(days.value)}
            label={days.label}
            checked={filters.days === days.value}
            onChange={() => update({ days: days.value })}
          />
        ))}
      </CatalogFilterGroup>
      <CatalogFilterChecks<`${SellerLevel}`>
        legend="판매자 등급"
        options={LEVEL_KEYS.map((level) => ({
          value: `${level}`,
          label: `Lv.${level} ${LEVELS[level].label}`,
          count: count((service) => sellerOf(service).level === level),
        }))}
        value={filters.levels.map((level) => `${level}` as const)}
        onChange={(levels) => update({ levels: levels.map((level) => Number(level) as SellerLevel) })}
      />
      <CatalogFilterGroup legend="평점">
        {RATINGS.map((rating) => (
          <Radio
            key={rating.value}
            name={`${id}-${where}-rating`}
            value={String(rating.value)}
            label={rating.label}
            checked={filters.minRating === rating.value}
            onChange={() => update({ minRating: rating.value })}
          />
        ))}
      </CatalogFilterGroup>
    </CatalogFilters>
  );

  const fresh = category === 'all' && !query.trim() && !wishOnly && chips.length === 0;
  const satisfaction = Math.round(SELLERS.reduce((sum, seller) => sum + seller.satisfaction, 0) / SELLERS.length);
  const label = category === 'all' ? '전체' : categoryOf(category).label;

  return (
    <MarketSite
      current={wishOnly ? 'wish' : 'home'}
      search={{
        value: query,
        onChange: (value) => {
          setQuery(value);
          setShown(PAGE);
        },
      }}
    >
      <div className="market-home">
        <section className="market-home-hero" aria-labelledby={`${id}-title`}>
          <p className="market-home-eyebrow">NEOWAVE 마켓</p>
          <h1 id={`${id}-title`}>일을 맡길 전문가, 여기서 찾으세요</h1>
          <p className="market-home-lead">
            서비스 {SERVICES.length}개 · 판매자 {SELLERS.length}명 · 평균 만족도 {satisfaction}% · 작업이 끝나야 정산되는 안전 결제
          </p>
          <div className="market-home-popular" role="group" aria-label="인기 검색어">
            <span className="market-muted">인기 검색어</span>
            {POPULAR.map((word) => (
              <Button
                key={word}
                size="xs"
                variant="surface"
                pressed={query.trim() === word}
                onClick={() => {
                  setQuery(query.trim() === word ? '' : word);
                  setShown(PAGE);
                }}
              >
                {word}
              </Button>
            ))}
          </div>
        </section>

        <div className="market-home-categories" role="group" aria-label="분류">
          {[{ id: 'all' as const, label: '전체', icon: 'layout-grid' as const }, ...CATEGORIES].map((item) => {
            const n = item.id === 'all' ? SERVICES.length : SERVICES.filter((service) => service.categoryId === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                className="market-home-category"
                aria-pressed={category === item.id}
                aria-controls={`${id}-list`}
                onClick={() => pickCategory(item.id)}
              >
                <span className="market-home-category-icon">
                  <Icon name={item.icon} size={20} />
                </span>
                <span className="market-home-category-label">{item.label}</span>
                <span className="market-muted market-home-category-count">{n}</span>
              </button>
            );
          })}
        </div>

        {fresh && (
          <>
            <MarketShelf title="에디터가 고른 서비스" hint="이번 주 문의가 많았던 곳" list={SERVICES.filter((service) => service.pick)} />
            <MarketShelf
              title={`Lv.4 ${LEVELS[4].label}의 서비스`}
              hint={LEVELS[4].hint}
              list={SERVICES.filter((service) => sellerOf(service).level === 4).sort(SORT_BY.sold)}
            />
          </>
        )}

        <div id={`${id}-list`} className="market-home-list">
          <CatalogBrowse
            label="서비스 목록"
            minItemWidth="220px"
            filters={filterPanel}
            chips={chips}
            onClearFilters={() => {
              update(NO_FILTERS);
              setQuery('');
              setWishOnly(false);
            }}
            total={results.length}
            countLabel={(n) => (
              <>
                {label} 서비스 <strong>{formatNumber(n)}</strong>개
              </>
            )}
            showLabel={(n) => `${n}개 서비스 보기`}
            toolbar={
              <Button
                size="sm"
                variant="surface"
                pressed={wishOnly}
                leftIcon={<Icon name="heart" size={14} />}
                onClick={() => {
                  setWishOnly((on) => !on);
                  setShown(PAGE);
                }}
              >
                찜한 서비스 {wishes.length}
              </Button>
            }
            sort={{ value: sort, options: SORTS, onChange: setSort }}
            items={results.slice(0, shown)}
            getKey={(service) => service.id}
            renderItem={(service) => <MarketCard service={service} />}
            pageSize={PAGE}
            onMore={() => setShown((n) => n + PAGE)}
            empty={(clearAll) =>
              wishOnly && !wishes.length ? (
                <EmptyState
                  size="lg"
                  role="status"
                  icon={<Icon name="heart" />}
                  title="아직 찜한 서비스가 없어요"
                  description="카드의 하트를 누르면 여기에 모아 둡니다."
                  actions={
                    <Button size="sm" variant="surface" onClick={clearAll}>
                      전체 서비스 보기
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  size="lg"
                  role="status"
                  icon={<Icon name="search" />}
                  title="조건에 맞는 서비스가 없어요"
                  description="필터를 줄이거나 다른 검색어를 써 보세요."
                  actions={
                    <>
                      <Button size="sm" variant="surface" onClick={clearAll}>
                        필터와 검색 지우기
                      </Button>
                      {category !== 'all' && (
                        <Button size="sm" variant="ghost" onClick={() => pickCategory('all')}>
                          모든 분류에서 찾기
                        </Button>
                      )}
                    </>
                  }
                />
              )
            }
          />
        </div>
      </div>
    </MarketSite>
  );
}
