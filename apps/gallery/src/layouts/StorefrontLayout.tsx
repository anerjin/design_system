import './storefront.css';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  Drawer,
  Icon,
  Input,
  Modal,
  Progress,
  Range,
  Rating,
  Select,
  SlidingNumber,
  toast,
} from '@neowave/core';
import { CATEGORIES, FREE_SHIPPING, PRODUCTS, SHIPPING_FEE, won, type Category, type Product } from './StorefrontData';

/** React 18·19 어느 쪽에서도 inert가 걸리도록 속성 문자열 대신 DOM 프로퍼티로 건다 */
const inertWhen = (on: boolean) => (node: HTMLElement | null) => {
  if (node) node.inert = on;
};

const MAX_QTY = 9;
interface CartLine {
  id: string;
  color: string;
  qty: number;
}
const lineKey = (line: Pick<CartLine, 'id' | 'color'>) => `${line.id}|${line.color}`;

type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'new';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'recommended', label: '추천순' },
  { value: 'price-asc', label: '낮은 가격순' },
  { value: 'price-desc', label: '높은 가격순' },
  { value: 'rating', label: '평점순' },
  { value: 'new', label: '신상품순' },
];
const MAX_PRICE = 200000;
const PAGE = 8;

interface Filters {
  categories: Category[];
  maxPrice: number;
  freeShipping: boolean;
  inStock: boolean;
  onSale: boolean;
}
const NO_FILTERS: Filters = { categories: [], maxPrice: MAX_PRICE, freeShipping: false, inStock: false, onSale: false };

/** 회색조 CSS 그림 — 상품 사진 대신 */
function ProductArt({ product, large = false }: { product: Product; large?: boolean }) {
  return (
    <span className="storefront-art" data-tone={product.tone} data-large={large || undefined} aria-hidden="true">
      <Icon name={product.icon} size={large ? 56 : 36} />
    </span>
  );
}

/** 서랍이 열리면 안의 닫기 버튼으로, 닫히면 연 버튼으로 포커스를 옮긴다 (Drawer는 포커스를 다루지 않는다) */
function useDrawerFocus(open: boolean, inside: RefObject<HTMLElement>, trigger: RefObject<HTMLElement>) {
  const wasOpen = useRef(false);
  useEffect(() => {
    const target = open ? inside.current : wasOpen.current ? trigger.current : null;
    wasOpen.current = open;
    if (!target) return undefined;
    const frame = requestAnimationFrame(() => target.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, inside, trigger]);
}

export function StorefrontLayout() {
  const id = useId();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('recommended');
  const [shown, setShown] = useState(PAGE);
  const [wish, setWish] = useState<string[]>(['p6']);
  const [cart, setCart] = useState<CartLine[]>(() => [{ id: 'p2', color: PRODUCTS.find((p) => p.id === 'p2')!.colors[0], qty: 1 }]);
  const [cartOpen, setCartOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // 빠른 보기는 닫히는 동안에도 내용을 보여 주도록 열림과 상품을 따로 둔다
  const [quick, setQuick] = useState<Product | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const countRef = useRef<HTMLParagraphElement>(null);
  const chipsRef = useRef<HTMLUListElement>(null);
  const [quickColor, setQuickColor] = useState('');
  const [quickQty, setQuickQty] = useState(1);
  const gridRef = useRef<HTMLUListElement>(null);
  const cartButtonRef = useRef<HTMLElement>(null);
  const cartCloseRef = useRef<HTMLElement>(null);
  const filterButtonRef = useRef<HTMLElement>(null);
  const filterCloseRef = useRef<HTMLElement>(null);
  useDrawerFocus(cartOpen, cartCloseRef, cartButtonRef);
  useDrawerFocus(filtersOpen, filterCloseRef, filterButtonRef);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PRODUCTS.filter(
      (p) =>
        (!q || `${p.name} ${CATEGORIES.find((c) => c.id === p.category)?.label}`.toLowerCase().includes(q)) &&
        (!filters.categories.length || filters.categories.includes(p.category)) &&
        p.price <= filters.maxPrice &&
        (!filters.freeShipping || p.freeShipping) &&
        (!filters.inStock || p.inStock) &&
        (!filters.onSale || !!p.listPrice),
    );
    const sorted = [...list];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    if (sort === 'new') sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    if (sort === 'recommended') sorted.sort((a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews));
    return sorted;
  }, [query, filters, sort]);

  const visible = results.slice(0, shown);
  const cartItems = cart.map((line) => ({ ...line, product: PRODUCTS.find((p) => p.id === line.id)! }));
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = cartItems.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  const toFree = Math.max(0, FREE_SHIPPING - subtotal);

  const chips: { key: string; label: string; clear: () => void }[] = [
    ...filters.categories.map((category) => ({
      key: category,
      label: CATEGORIES.find((c) => c.id === category)!.label,
      clear: () => setFilters((f) => ({ ...f, categories: f.categories.filter((c) => c !== category) })),
    })),
    ...(filters.maxPrice < MAX_PRICE ? [{ key: 'price', label: `${won(filters.maxPrice)} 이하`, clear: () => setFilters((f) => ({ ...f, maxPrice: MAX_PRICE })) }] : []),
    ...(filters.freeShipping ? [{ key: 'free', label: '무료배송', clear: () => setFilters((f) => ({ ...f, freeShipping: false })) }] : []),
    ...(filters.inStock ? [{ key: 'stock', label: '재고 있음', clear: () => setFilters((f) => ({ ...f, inStock: false })) }] : []),
    ...(filters.onSale ? [{ key: 'sale', label: '할인 중', clear: () => setFilters((f) => ({ ...f, onSale: false })) }] : []),
  ];

  const update = (next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }));
    setShown(PAGE);
  };

  const addToCart = (product: Product, qty = 1, color = product.colors[0]) => {
    if (!product.inStock) return;
    const key = lineKey({ id: product.id, color });
    const found = cart.find((line) => lineKey(line) === key);
    const current = found?.qty ?? 0;
    if (current >= MAX_QTY) {
      toast.info(`${product.name}은(는) 한 번에 ${MAX_QTY}개까지 담을 수 있어요.`, { placement: 'bottom-start', autoClose: 2500 });
      return;
    }
    const next = Math.min(MAX_QTY, current + qty);
    setCart((list) => (found ? list.map((line) => (lineKey(line) === key ? { ...line, qty: next } : line)) : [...list, { id: product.id, color, qty: next }]));
    toast.success(
      next - current < qty
        ? `${product.name}을(를) ${MAX_QTY}개(최대)까지 담았습니다.`
        : `${product.name}(${color})을(를) 장바구니에 담았습니다.`,
      { placement: 'bottom-start', autoClose: 2200 },
    );
  };

  const setQty = (key: string, qty: number) => {
    setCart((list) => (qty <= 0 ? list.filter((line) => lineKey(line) !== key) : list.map((line) => (lineKey(line) === key ? { ...line, qty: Math.min(MAX_QTY, qty) } : line))));
    // 누른 버튼이 줄과 함께 사라지므로 포커스를 서랍 안에 남긴다
    if (qty <= 0) requestAnimationFrame(() => cartCloseRef.current?.focus());
  };

  const toggleWish = (productId: string) => setWish((list) => (list.includes(productId) ? list.filter((x) => x !== productId) : [...list, productId]));

  /** 필터 칩을 뺀 뒤 — 같은 자리의 칩, 없으면 결과 개수로 포커스를 옮긴다(누른 칩이 사라지므로) */
  const refocusChips = (index: number) =>
    requestAnimationFrame(() => {
      const chipsLeft = chipsRef.current?.querySelectorAll<HTMLElement>('.storefront-chip:not(.storefront-chip--clear)');
      if (chipsLeft?.length) chipsLeft[Math.min(index, chipsLeft.length - 1)].focus();
      else countRef.current?.focus();
    });
  const clearFilters = () => {
    update(NO_FILTERS);
    requestAnimationFrame(() => countRef.current?.focus());
  };

  const openQuick = (product: Product) => {
    setQuick(product);
    setQuickOpen(true);
    setQuickColor(product.colors[0]);
    setQuickQty(1);
  };

  const filterPanel = (where: 'side' | 'drawer'): ReactNode => (
    <div className="storefront-filter-panel">
      <fieldset className="storefront-group">
        <legend className="storefront-group-title">카테고리</legend>
        {CATEGORIES.map((category) => (
          <Checkbox
            key={category.id}
            label={
              <span className="storefront-check-label">
                {category.label}
                <span className="storefront-check-count">{PRODUCTS.filter((p) => p.category === category.id).length}</span>
              </span>
            }
            checked={filters.categories.includes(category.id)}
            onChange={(event) =>
              update({ categories: event.target.checked ? [...filters.categories, category.id] : filters.categories.filter((c) => c !== category.id) })
            }
          />
        ))}
      </fieldset>
      <div className="storefront-group">
        <label className="storefront-group-title" htmlFor={`${id}-${where}-price`}>
          가격 <span className="storefront-price-value">{filters.maxPrice >= MAX_PRICE ? '전체' : `${won(filters.maxPrice)} 이하`}</span>
        </label>
        <Range
          id={`${id}-${where}-price`}
          size="sm"
          min={10000}
          max={MAX_PRICE}
          step={10000}
          value={filters.maxPrice}
          aria-valuetext={filters.maxPrice >= MAX_PRICE ? '가격 제한 없음' : `${filters.maxPrice.toLocaleString()}원 이하`}
          onChange={(event) => update({ maxPrice: Number(event.target.value) })}
        />
        <div className="storefront-range-ends" aria-hidden="true">
          <span>₩1만</span>
          <span>₩20만</span>
        </div>
      </div>
      <fieldset className="storefront-group">
        <legend className="storefront-group-title">옵션</legend>
        <Checkbox label="무료배송" checked={filters.freeShipping} onChange={(e) => update({ freeShipping: e.target.checked })} />
        <Checkbox label="재고 있음" checked={filters.inStock} onChange={(e) => update({ inStock: e.target.checked })} />
        <Checkbox label="할인 중" checked={filters.onSale} onChange={(e) => update({ onSale: e.target.checked })} />
      </fieldset>
    </div>
  );

  const cartPanel = (
    <section
      className="storefront-cart"
      aria-labelledby={`${id}-cart-title`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setCartOpen(false);
      }}
    >
      <header className="storefront-cart-head">
        <h2 id={`${id}-cart-title`}>장바구니 {count > 0 && <span className="storefront-muted">({count})</span>}</h2>
        <Button ref={cartCloseRef} size="sm" variant="ghost" shape="circle" aria-label="장바구니 닫기" onClick={() => setCartOpen(false)}>
          <Icon name="x" size={16} />
        </Button>
      </header>
      {cartItems.length ? (
        <>
          <div className="storefront-free" aria-live="polite">
            <span>{toFree > 0 ? <>무료배송까지 <strong>{won(toFree)}</strong> 남았어요</> : <><Icon name="circle-check" size={14} /> 무료배송 조건을 채웠어요</>}</span>
            <Progress value={Math.min(100, (subtotal / FREE_SHIPPING) * 100)} size="sm" color={toFree > 0 ? 'neutral' : 'success'} aria-label="무료배송까지 진행률" />
          </div>
          <ul className="storefront-cart-list">
            {cartItems.map(({ product, qty, color }) => (
              <li key={lineKey({ id: product.id, color })} className="storefront-cart-line">
                <ProductArt product={product} />
                <div className="storefront-cart-info">
                  <strong>{product.name}</strong>
                  <span className="storefront-muted">
                    {color} · {won(product.price)}
                  </span>
                  <div className="storefront-qty" role="group" aria-label={`${product.name} ${color} 수량`}>
                    <Button size="xs" variant="surface" shape="circle" aria-label="하나 줄이기" onClick={() => setQty(lineKey({ id: product.id, color }), qty - 1)}>
                      <Icon name="minus" size={12} />
                    </Button>
                    <span className="storefront-qty-value" aria-live="polite">
                      {qty}
                    </span>
                    <Button size="xs" variant="surface" shape="circle" aria-label="하나 늘리기" disabled={qty >= MAX_QTY} onClick={() => setQty(lineKey({ id: product.id, color }), qty + 1)}>
                      <Icon name="plus" size={12} />
                    </Button>
                  </div>
                </div>
                <Button size="xs" variant="ghost" shape="circle" aria-label={`${product.name} ${color} 빼기`} onClick={() => setQty(lineKey({ id: product.id, color }), 0)}>
                  <Icon name="trash-2" size={14} />
                </Button>
              </li>
            ))}
          </ul>
          <dl className="storefront-totals">
            <div>
              <dt>상품 금액</dt>
              <dd>{won(subtotal)}</dd>
            </div>
            <div>
              <dt>배송비</dt>
              <dd>{shipping ? won(shipping) : '무료'}</dd>
            </div>
            <div className="storefront-total">
              <dt>합계</dt>
              <dd>
                <SlidingNumber value={subtotal + shipping} locale="ko-KR" format={{ style: 'currency', currency: 'KRW' }} />
              </dd>
            </div>
          </dl>
          <Button color="primary" className="module-fill" onClick={() => toast.info('결제 단계로 넘어갑니다. (데모)', { placement: 'bottom-start', autoClose: 2200 })}>
            주문하기
          </Button>
        </>
      ) : (
        <div className="storefront-empty">
          <Icon name="shopping-bag" size={28} />
          <strong>장바구니가 비었습니다</strong>
          <Button size="sm" variant="surface" onClick={() => setCartOpen(false)}>
            쇼핑 계속하기
          </Button>
        </div>
      )}
    </section>
  );

  return (
    <Drawer className="storefront-cart-drawer" side="end" open={cartOpen} onOpenChange={setCartOpen} sidebar={cartPanel} sidebarClassName="storefront-drawer-panel">
      <Drawer open={filtersOpen} onOpenChange={setFiltersOpen} sidebarClassName="storefront-drawer-panel" sidebar={
        <div
          className="storefront-filter-drawer"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setFiltersOpen(false);
          }}
        >
          <header className="storefront-cart-head">
            <h2>필터</h2>
            <Button ref={filterCloseRef} size="sm" variant="ghost" shape="circle" aria-label="필터 닫기" onClick={() => setFiltersOpen(false)}>
              <Icon name="x" size={16} />
            </Button>
          </header>
          {filterPanel('drawer')}
          <Button color="primary" className="module-fill" onClick={() => setFiltersOpen(false)}>
            {results.length}개 상품 보기
          </Button>
        </div>
      }>
        {/* 서랍이 열린 동안 뒤의 가게는 탭 순서·보조 기술에서 뺀다 */}
        <div className="storefront" ref={inertWhen(cartOpen || filtersOpen)}>
          <header className="storefront-header">
            <a href="#/layout?layout=NW-L-STOREFRONT" className="storefront-brand" aria-label="NEOWAVE 스토어 홈">
              <Icon name="shopping-bag" size={20} />
              <span>NEOWAVE STORE</span>
            </a>
            <Input
              type="search"
              size="sm"
              className="storefront-search"
              leftIcon={<Icon name="search" size={14} />}
              placeholder="상품 검색"
              aria-label="상품 검색"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setShown(PAGE);
              }}
            />
            <Button ref={cartButtonRef} variant="ghost" className="storefront-cart-button" aria-label={`장바구니, ${count}개`} onClick={() => setCartOpen(true)}>
              <Icon name="shopping-bag" size={18} />
              {count > 0 && (
                <span key={count} className="storefront-cart-count" aria-hidden="true">
                  {count}
                </span>
              )}
            </Button>
          </header>

          <div className="storefront-body">
            <aside className="storefront-sidebar" aria-label="필터">
              <div className="storefront-sidebar-head">
                <h2>필터</h2>
                {chips.length > 0 && (
                  <Button size="xs" variant="ghost" onClick={clearFilters}>
                    초기화
                  </Button>
                )}
              </div>
              {filterPanel('side')}
            </aside>

            <main className="storefront-main" aria-label="상품 목록">
              <div className="storefront-toolbar">
                <Button ref={filterButtonRef} size="sm" variant="surface" className="storefront-filter-button" leftIcon={<Icon name="sliders-horizontal" size={14} />} onClick={() => setFiltersOpen(true)}>
                  필터{chips.length > 0 && ` ${chips.length}`}
                </Button>
                <p ref={countRef} tabIndex={-1} className="storefront-count" aria-live="polite">
                  상품 <strong>{results.length}</strong>개
                </p>
                <Select size="sm" className="storefront-sort" aria-label="정렬" value={sort} onChange={(event) => setSort(event.target.value as Sort)} options={SORTS} />
              </div>
              {chips.length > 0 && (
                <ul ref={chipsRef} className="storefront-chips" aria-label="적용한 필터">
                  {chips.map((chip, index) => (
                    <li key={chip.key}>
                      <button
                        type="button"
                        className="storefront-chip"
                        onClick={() => {
                          chip.clear();
                          refocusChips(index);
                        }}
                        aria-label={`${chip.label} 필터 빼기`}
                      >
                        {chip.label}
                        <Icon name="x" size={12} />
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" className="storefront-chip storefront-chip--clear" onClick={clearFilters}>
                      모두 지우기
                    </button>
                  </li>
                </ul>
              )}

              {visible.length ? (
                <>
                  <ul ref={gridRef} className="storefront-grid">
                    {visible.map((product, index) => {
                      const wished = wish.includes(product.id);
                      const sale = product.listPrice ? Math.round((1 - product.price / product.listPrice) * 100) : 0;
                      return (
                        <li key={product.id} className="storefront-card" style={{ '--_i': index % PAGE } as React.CSSProperties}>
                          <div className="storefront-card-media">
                            <ProductArt product={product} />
                            <div className="storefront-card-badges">
                              {product.isNew && <Badge size="sm">NEW</Badge>}
                              {sale > 0 && (
                                <Badge size="sm" color="error" variant="soft">
                                  -{sale}%
                                </Badge>
                              )}
                              {!product.inStock && (
                                <Badge size="sm" variant="soft">
                                  품절
                                </Badge>
                              )}
                            </div>
                            <button
                              type="button"
                              className="storefront-wish"
                              aria-pressed={wished}
                              aria-label={wished ? `${product.name} 찜 해제` : `${product.name} 찜하기`}
                              onClick={() => toggleWish(product.id)}
                            >
                              <Icon name="heart" size={16} fill={wished ? 'currentColor' : 'none'} />
                            </button>
                            <Button size="xs" variant="surface" className="storefront-quick" onClick={() => openQuick(product)}>
                              빠르게 보기
                            </Button>
                          </div>
                          <div className="storefront-card-body">
                            <h3 className="storefront-card-name">
                              <button type="button" onClick={() => openQuick(product)}>
                                {product.name}
                              </button>
                            </h3>
                            <div className="storefront-rating">
                              <Icon name="star" size={12} fill="currentColor" />
                              {product.rating.toFixed(1)}
                              <span className="storefront-muted">({product.reviews})</span>
                            </div>
                            <div className="storefront-price">
                              <strong>{won(product.price)}</strong>
                              {product.listPrice && <s className="storefront-muted">{won(product.listPrice)}</s>}
                            </div>
                            <div className="storefront-card-foot">
                              {product.freeShipping && <span className="storefront-muted">무료배송</span>}
                              <Button size="xs" variant={product.inStock ? 'outline' : 'ghost'} disabled={!product.inStock} aria-label={product.inStock ? `${product.name} 담기` : `${product.name} 품절`} onClick={() => addToCart(product)}>
                                {product.inStock ? '담기' : '품절'}
                              </Button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="storefront-more">
                    <span className="storefront-muted">
                      {results.length}개 중 {visible.length}개
                    </span>
                    {visible.length < results.length && (
                      <Button variant="surface" onClick={() => setShown((n) => n + PAGE)}>
                        더 보기
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="storefront-empty">
                  <Icon name="search" size={28} />
                  <strong>조건에 맞는 상품이 없습니다</strong>
                  <span className="storefront-muted">필터를 줄이거나 다른 검색어를 써 보세요.</span>
                  <Button
                    size="sm"
                    variant="surface"
                    onClick={() => {
                      setQuery('');
                      clearFilters();
                    }}
                  >
                    필터와 검색 지우기
                  </Button>
                </div>
              )}
            </main>
          </div>
        </div>

        <Modal open={quickOpen} onClose={() => setQuickOpen(false)} size="lg" title={quick?.name}>
          {quick && (
            <div className="storefront-quickview">
              <ProductArt product={quick} large />
              <div className="storefront-quick-info">
                <div className="storefront-rating">
                  <Rating value={Math.round(quick.rating)} readOnly size="sm" aria-label={`평점 ${quick.rating}점`} />
                  {quick.rating.toFixed(1)} <span className="storefront-muted">리뷰 {quick.reviews}개</span>
                </div>
                <div className="storefront-price storefront-price--lg">
                  <strong>{won(quick.price)}</strong>
                  {quick.listPrice && <s className="storefront-muted">{won(quick.listPrice)}</s>}
                </div>
                <p className="storefront-muted">{quick.description}</p>
                <label className="storefront-group-title" htmlFor={`${id}-color`}>
                  색상
                </label>
                <Select id={`${id}-color`} size="sm" value={quickColor} onChange={(e) => setQuickColor(e.target.value)} options={quick.colors.map((c) => ({ value: c, label: c }))} />
                <div className="storefront-quick-actions">
                  <div className="storefront-qty" role="group" aria-label="수량">
                    <Button size="xs" variant="surface" shape="circle" aria-label="하나 줄이기" disabled={quickQty <= 1} onClick={() => setQuickQty((q) => q - 1)}>
                      <Icon name="minus" size={12} />
                    </Button>
                    <span className="storefront-qty-value">{quickQty}</span>
                    <Button size="xs" variant="surface" shape="circle" aria-label="하나 늘리기" disabled={quickQty >= 9} onClick={() => setQuickQty((q) => q + 1)}>
                      <Icon name="plus" size={12} />
                    </Button>
                  </div>
                  <Button
                    color="primary"
                    disabled={!quick.inStock}
                    onClick={() => {
                      addToCart(quick, quickQty, quickColor);
                      setQuickOpen(false);
                    }}
                  >
                    {quick.inStock ? `${won(quick.price * quickQty)} 담기` : '품절'}
                  </Button>
                  <button
                    type="button"
                    className="storefront-wish storefront-wish--inline"
                    aria-pressed={wish.includes(quick.id)}
                    aria-label={wish.includes(quick.id) ? '찜 해제' : '찜하기'}
                    onClick={() => toggleWish(quick.id)}
                  >
                    <Icon name="heart" size={18} fill={wish.includes(quick.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                {quick.freeShipping && <span className="storefront-muted">무료배송 · 오늘 오후 2시 전 주문하면 내일 도착</span>}
              </div>
            </div>
          )}
        </Modal>
      </Drawer>
    </Drawer>
  );
}
