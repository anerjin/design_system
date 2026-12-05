import './storefront.css';
import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  Drawer,
  EmptyState,
  Icon,
  Input,
  Modal,
  NumberInput,
  Range,
  Rating,
  Select,
} from '@neowave/core';
import { notify } from '../shared/toast';
import { CartModule } from '../modules/CartModule';
import { CATEGORIES, FREE_SHIPPING, PRODUCTS, SHIPPING_FEE, type Category, type Product } from './StorefrontData';

import { won } from '../shared/format';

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
  // 서랍을 열고 닫을 때의 포커스·Esc·뒤쪽 inert는 Drawer가 맡는다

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
      notify.info(`${product.name}은(는) 한 번에 ${MAX_QTY}개까지 담을 수 있어요.`, { autoClose: 2500 });
      return;
    }
    const next = Math.min(MAX_QTY, current + qty);
    setCart((list) => (found ? list.map((line) => (lineKey(line) === key ? { ...line, qty: next } : line)) : [...list, { id: product.id, color, qty: next }]));
    notify.success(
      next - current < qty
        ? `${product.name}을(를) ${MAX_QTY}개(최대)까지 담았습니다.`
        : `${product.name}(${color})을(를) 장바구니에 담았습니다.`,
      { autoClose: 2200 },
    );
  };

  const setQty = (key: string, qty: number) => {
    // 줄을 뺀 뒤의 포커스는 CartModule이 다음 줄(다 비면 '쇼핑 계속하기')로 옮긴다
    setCart((list) => (qty <= 0 ? list.filter((line) => lineKey(line) !== key) : list.map((line) => (lineKey(line) === key ? { ...line, qty: Math.min(MAX_QTY, qty) } : line))));
  };

  const toggleWish = (productId: string) => setWish((list) => (list.includes(productId) ? list.filter((x) => x !== productId) : [...list, productId]));

  /** 필터 칩을 뺀 뒤 — 같은 자리의 칩, 없으면 결과 개수로 포커스를 옮긴다(누른 칩이 사라지므로) */
  const refocusChips = (index: number) =>
    requestAnimationFrame(() => {
      const chipsLeft = chipsRef.current?.querySelectorAll<HTMLElement>('.nw-badge__close');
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
          aria-valuetext={filters.maxPrice >= MAX_PRICE ? '가격 제한 없음' : `${won(filters.maxPrice)} 이하`}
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
    >
      <header className="storefront-cart-head">
        <h2 id={`${id}-cart-title`}>장바구니 {count > 0 && <span className="storefront-muted">({count})</span>}</h2>
        <Button size="sm" variant="ghost" shape="circle" aria-label="장바구니 닫기" onClick={() => setCartOpen(false)}>
          <Icon name="x" size={16} />
        </Button>
      </header>
      <CartModule
        items={cartItems.map(({ product, qty, color }) => ({
          id: lineKey({ id: product.id, color }),
          name: product.name,
          option: color,
          price: product.price,
          quantity: qty,
          art: <ProductArt product={product} />,
        }))}
        freeShipping={FREE_SHIPPING}
        shippingFee={SHIPPING_FEE}
        maxQuantity={MAX_QTY}
        onQuantityChange={setQty}
        onRemove={(key) => setQty(key, 0)}
        onCheckout={() => notify.info('결제 단계로 넘어갑니다. (데모)', { autoClose: 2200 })}
        emptyAction={
          <Button size="sm" variant="surface" onClick={() => setCartOpen(false)}>
            쇼핑 계속하기
          </Button>
        }
      />
    </section>
  );

  return (
    <Drawer className="storefront-cart-drawer" side="end" open={cartOpen} onOpenChange={setCartOpen} sidebar={cartPanel} sidebarClassName="storefront-drawer-panel" sidebarProps={{ 'aria-labelledby': `${id}-cart-title` }}>
      <Drawer open={filtersOpen} onOpenChange={setFiltersOpen} sidebarClassName="storefront-drawer-panel" sidebarProps={{ 'aria-label': '필터' }} sidebar={
        <div className="storefront-filter-drawer">
          <header className="storefront-cart-head">
            <h2>필터</h2>
            <Button size="sm" variant="ghost" shape="circle" aria-label="필터 닫기" onClick={() => setFiltersOpen(false)}>
              <Icon name="x" size={16} />
            </Button>
          </header>
          {filterPanel('drawer')}
          <Button color="primary" className="module-fill" onClick={() => setFiltersOpen(false)}>
            {results.length}개 상품 보기
          </Button>
        </div>
      }>
        <div className="storefront">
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
              clearable
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setShown(PAGE);
              }}
            />
            <Button variant="ghost" className="storefront-cart-button" aria-label={`장바구니, ${count}개`} onClick={() => setCartOpen(true)}>
              <Icon name="shopping-bag" size={18} />
              {count > 0 && <Badge count={count} size="xs" color="primary" className="storefront-cart-count" aria-hidden="true" />}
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
                <Button size="sm" variant="surface" className="storefront-filter-button" leftIcon={<Icon name="sliders-horizontal" size={14} />} onClick={() => setFiltersOpen(true)}>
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
                      <Badge
                        variant="outline"
                        closable
                        closeLabel={`${chip.label} 필터 빼기`}
                        onClose={() => {
                          chip.clear();
                          refocusChips(index);
                        }}
                      >
                        {chip.label}
                      </Badge>
                    </li>
                  ))}
                  <li>
                    <Button variant="link" inline onClick={clearFilters}>
                      모두 지우기
                    </Button>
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
                            <Button
                              size="sm"
                              variant="surface"
                              shape="circle"
                              color="error"
                              className="storefront-wish"
                              pressed={wished}
                              aria-label={`${product.name} 찜하기`}
                              onClick={() => toggleWish(product.id)}
                            >
                              <Icon name="heart" size={16} />
                            </Button>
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
                <EmptyState
                  size="lg"
                  role="status"
                  icon={<Icon name="search" />}
                  title="조건에 맞는 상품이 없습니다"
                  description="필터를 줄이거나 다른 검색어를 써 보세요."
                  actions={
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
                  }
                />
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
                  <NumberInput
                    size="sm"
                    min={1}
                    max={MAX_QTY}
                    value={quickQty}
                    onChange={setQuickQty}
                    aria-label="수량"
                    decrementLabel="하나 줄이기"
                    incrementLabel="하나 늘리기"
                  />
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
                  <Button
                    variant="outline"
                    shape="circle"
                    color="error"
                    pressed={wish.includes(quick.id)}
                    aria-label="찜하기"
                    onClick={() => toggleWish(quick.id)}
                  >
                    <Icon name="heart" size={18} />
                  </Button>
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
