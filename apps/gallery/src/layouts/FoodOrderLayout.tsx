import './food-order.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Alert, Badge, Button, DescriptionList, Drawer, EmptyState, Icon, Input, Join, Modal } from '@neowave/core';
import { CheckoutModule, type CheckoutOrder } from '../modules/CheckoutModule';
import { MenuOptionsModule } from '../modules/MenuOptionsModule';
import { cartLine, defaultSelection, type MenuCartLine, type MenuItem } from '../modules/menu-item';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { won } from '../shared/format';
import { layoutPage } from '../shared/hash';
import { useElementWidth } from '../shared/size';
import { notify } from '../shared/toast';
import { FoodCartPanel, type FoodOrderState } from './food-order-cart';
import { CATEGORIES, FOOD_ORDER_ID, MENU, STORE, TRACK_STEPS, menuById, menuIn, type FoodCategory, type FoodMode } from './food-order-data';
import { SectionNav, useSectionSpy } from './section-nav';
import { SiteFrame } from './site-frame';
import { ThumbArt } from './thumb-art';

/*
 * 메뉴 주문 — 가게 한 곳에서 메뉴를 골라 배달 · 포장으로 주문한다.
 *   가게 머리(표지 · 이름 · 평점 · 영업 · 배달/포장 · 최소 주문 · 배달팁 · 시간 · 찜 · 공유 · 사장님 알림) /
 *   메뉴 찾기 + 분류 목차(section-nav, 스크롤을 따라감) / 분류마다 메뉴 줄 → 메뉴 옵션 Modal(NW-M-MENU-OPTIONS) /
 *   옆 장바구니(CartModule: 배달이면 최소 주문 금액 진행 · 배달팁) → 주문 Modal(CheckoutModule — 배달이면 주소, 포장이면 없음) →
 *   주문 현황(단계가 몇 초마다 나아간다). 960px 이하: 장바구니가 서랍으로, 아래에 장바구니 줄.
 */

const NARROW = 960;
const MAX_QTY = 20;

const sectionId = (uid: string, id: FoodCategory) => `${uid}-sec-${id}`;

export function FoodOrderLayout() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const cartHeadingRef = useRef<HTMLHeadingElement>(null);
  /** 메뉴 Modal을 연 줄 — 닫힌 뒤 포커스가 body로 떨어지면(Safari는 누른 버튼에 포커스를 주지 않는다) 그 줄로 */
  const openerRef = useRef<HTMLElement | null>(null);
  const width = useElementWidth(rootRef);
  const narrow = width < NARROW;

  const [mode, setMode] = useState<FoodMode>('delivery');
  // 처음엔 한 그릇 — 최소 주문 금액까지 남은 돈이 보인다
  const [lines, setLines] = useState<MenuCartLine[]>(() => [cartLine(MENU[0], defaultSelection(MENU[0]))]);
  const [item, setItem] = useState<MenuItem | null>(null);
  const [query, setQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [order, setOrder] = useState<FoodOrderState | null>(null);
  const [liked, setLiked] = useState(false);
  const [message, announce] = useAnnouncer();

  const ids = useMemo(() => CATEGORIES.map((category) => category.id), []);
  const { active, jump } = useSectionSpy(bodyRef, ids, (id) => sectionId(uid, id));

  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const delivery = mode === 'delivery';
  const tip = delivery && subtotal > 0 && subtotal < STORE.freeTipFrom ? STORE.tip : 0;
  const toMin = delivery ? Math.max(0, STORE.minOrder - subtotal) : 0;
  const inCart = (id: string) => lines.filter((line) => line.itemId === id).reduce((sum, line) => sum + line.quantity, 0);

  const q = query.trim();
  const found = q ? MENU.filter((entry) => `${entry.name} ${entry.description}`.includes(q)) : [];

  // 주문 현황 — 데모라서 몇 초마다 한 단계씩
  useEffect(() => {
    if (!order || order.stage >= TRACK_STEPS[order.mode].length - 1) return;
    const timer = window.setTimeout(() => {
      setOrder((current) => (current ? { ...current, stage: current.stage + 1 } : current));
      announce(`주문 현황: ${TRACK_STEPS[order.mode][order.stage + 1]}`);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [order, announce]);

  // 넓어지면 서랍을 닫는다(장바구니가 옆으로 간다)
  useEffect(() => {
    if (!narrow) setCartOpen(false);
  }, [narrow]);

  /* ---- 장바구니 ---------------------------------------------------------------- */

  const closeItem = () => {
    setItem(null);
    requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body) openerRef.current?.focus();
    });
  };

  const add = (line: MenuCartLine) => {
    setLines((current) => {
      const same = current.find((row) => row.key === line.key);
      return same
        ? current.map((row) => (row.key === line.key ? { ...row, quantity: Math.min(MAX_QTY, row.quantity + line.quantity) } : row))
        : [...current, line];
    });
    closeItem();
    notify.success(line.optionText || '장바구니에서 수량을 바꿀 수 있어요.', { title: `${line.name} ${line.quantity}개를 담았어요` });
  };
  const setQuantity = (key: string, quantity: number) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, quantity } : line)));
  const remove = (key: string) => setLines((current) => current.filter((line) => line.key !== key));

  const changeMode = (next: FoodMode) => {
    if (next === mode) return;
    setMode(next);
    announce(next === 'pickup' ? `포장으로 바꿨어요. 배달팁이 빠지고 ${STORE.pickupTime} 뒤에 준비돼요.` : `배달로 바꿨어요. 최소 주문 금액은 ${won(STORE.minOrder)}이에요.`);
  };

  const openCheckout = () => {
    if (!lines.length || toMin > 0) return;
    setCartOpen(false);
    setCheckoutKey((key) => key + 1);
    setCheckout(true);
  };
  const complete = (done: CheckoutOrder) => {
    setOrder({ id: done.orderId, at: Date.now(), mode, count, total: done.total, stage: 0 });
    setLines([]);
    announce(`주문을 접수했어요. 주문 번호 ${done.orderId}.`);
  };
  const closeCheckout = () => {
    setCheckout(false);
    // 주문을 마쳤으면 장바구니 칸(주문 현황)으로
    requestAnimationFrame(() => {
      if (!order && lines.length) return;
      if (narrow) setCartOpen(true);
      else cartHeadingRef.current?.focus();
    });
  };

  const browse = () => {
    setCartOpen(false);
    setQuery('');
    requestAnimationFrame(() => jump('popular'));
  };

  const share = () => copyWithToast(`${location.origin}${location.pathname}${layoutPage(FOOD_ORDER_ID)}`, { ok: '가게 링크를 복사했어요' });

  /* ---- 메뉴 줄 ------------------------------------------------------------------ */

  const menuRow = (entry: MenuItem, index: number) => {
    const taken = inCart(entry.id);
    return (
      <li key={entry.id} className="food-order-item-wrap" style={{ '--_i': index } as CSSProperties}>
        <button
          type="button"
          className="food-order-item"
          aria-disabled={entry.soldOut || undefined}
          aria-haspopup="dialog"
          onClick={(event) => {
            if (entry.soldOut) return announce(`${entry.name}은 지금 품절이에요.`);
            openerRef.current = event.currentTarget;
            setItem(entry);
          }}
        >
          <span className="food-order-item-text">
            <span className="food-order-item-name">
              <strong>{entry.name}</strong>
              {entry.badges?.map((badge) => (
                <Badge key={badge} size="sm" variant={badge === '인기' ? 'solid' : 'outline'}>
                  {badge}
                </Badge>
              ))}
            </span>
            {entry.description && <span className="food-order-item-desc">{entry.description}</span>}
            <span className="food-order-item-price">
              {won(entry.price)}
              {taken > 0 && (
                <Badge key={taken} size="sm" variant="soft" className="food-order-item-taken">
                  {taken}개 담음
                </Badge>
              )}
            </span>
          </span>
          <span className="food-order-item-art">
            <ThumbArt tone={entry.tone ?? 2} icon={entry.icon} ratio="square" iconSize={30} className="food-order-item-thumb" />
            {entry.soldOut && <span className="food-order-item-soldout">품절</span>}
          </span>
        </button>
      </li>
    );
  };

  const panel = (
    <FoodCartPanel
      id={uid}
      mode={mode}
      lines={lines}
      onQuantity={setQuantity}
      onRemove={remove}
      onCheckout={openCheckout}
      onBrowse={browse}
      order={order}
      onDismissOrder={() => setOrder(null)}
      onClose={narrow ? () => setCartOpen(false) : undefined}
      headingRef={cartHeadingRef}
    />
  );

  return (
    <Drawer className="food-order-drawer" side="end" open={narrow && cartOpen} onOpenChange={setCartOpen} sidebar={narrow ? panel : null} sidebarClassName="food-order-drawer-panel">
      <div ref={rootRef} className="food-order">
        <SiteFrame
          brand={{ icon: 'utensils', label: 'NEOWAVE 한끼', href: layoutPage(FOOD_ORDER_ID) }}
          actions={
            <Button
              size="sm"
              variant="surface"
              leftIcon={<Icon name="shopping-cart" size={16} />}
              aria-label={`장바구니 ${count}개`}
              onClick={() => (narrow ? setCartOpen(true) : cartHeadingRef.current?.focus())}
            >
              <Badge key={count} size="sm" className="food-order-cart-count">
                {count}
              </Badge>
            </Button>
          }
          bodyRef={bodyRef}
        >
          <div className="food-order-body">
            <header className="food-order-store">
              <ThumbArt tone={2} icon="soup" ratio="wide" iconSize={56} className="food-order-cover" />
              <div className="food-order-store-card">
                <div className="food-order-store-title">
                  <div>
                    <h1>{STORE.name}</h1>
                    <p className="food-order-meta">
                      <span className="food-order-rating">
                        <Icon name="star" size={14} />
                        <strong>{STORE.rating}</strong> ({STORE.reviews.toLocaleString('ko-KR')})
                      </span>
                      <span>{STORE.category}</span>
                      <span>{STORE.distance}</span>
                    </p>
                  </div>
                  <div className="food-order-store-actions">
                    <Button size="sm" variant="surface" shape="circle" pressed={liked} aria-label="가게 찜" onClick={() => setLiked((on) => !on)}>
                      <Icon name="heart" size={16} />
                    </Button>
                    <Button size="sm" variant="surface" shape="circle" aria-label="가게 링크 복사" onClick={share}>
                      <Icon name="share-2" size={16} />
                    </Button>
                  </div>
                </div>
                <p className="food-order-open">
                  <Badge size="sm" variant="soft" color="success">
                    영업 중
                  </Badge>
                  {STORE.hours} · 쉬는 시간 {STORE.breakTime}
                </p>
                <Join segmented fill role="group" aria-label="받는 방법" className="food-order-mode">
                  <Button size="sm" aria-pressed={delivery} leftIcon={<Icon name="bike" size={14} />} onClick={() => changeMode('delivery')}>
                    배달 {STORE.deliveryTime}
                  </Button>
                  <Button size="sm" aria-pressed={!delivery} leftIcon={<Icon name="store" size={14} />} onClick={() => changeMode('pickup')}>
                    포장 {STORE.pickupTime}
                  </Button>
                </Join>
                <DescriptionList
                  key={mode}
                  layout="side"
                  size="sm"
                  className="food-order-terms"
                  items={
                    delivery
                      ? [
                          { key: 'min', label: '최소 주문', value: won(STORE.minOrder) },
                          { key: 'tip', label: '배달팁', value: `${won(STORE.tip)} · ${won(STORE.freeTipFrom)} 이상 무료` },
                          { key: 'time', label: '배달 시간', value: `${STORE.deliveryTime} 걸려요` },
                        ]
                      : [
                          { key: 'min', label: '최소 주문', value: '없어요' },
                          { key: 'where', label: '받는 곳', value: `${STORE.address} (${STORE.distance})` },
                          { key: 'time', label: '준비 시간', value: `주문하고 ${STORE.pickupTime} 뒤` },
                        ]
                  }
                />
              </div>
              <Alert color="info" icon={<Icon name="chef-hat" size={16} />} title="사장님 알림" description={STORE.notice} className="food-order-notice" />
            </header>

            <div className="food-order-menu">
              <div className="food-order-tools">
                <Input
                  type="search"
                  size="sm"
                  clearable
                  aria-label="메뉴 찾기"
                  placeholder="메뉴 찾기"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="food-order-search"
                />
              </div>
              {q ? (
                <section className="food-order-section" aria-labelledby={`${uid}-found`}>
                  <h2 id={`${uid}-found`} className="food-order-section-title">
                    ‘{q}’ 찾은 메뉴 <span className="food-order-muted">{found.length}</span>
                  </h2>
                  {found.length ? (
                    <ul className="food-order-items">{found.map(menuRow)}</ul>
                  ) : (
                    <EmptyState
                      size="sm"
                      variant="dashed"
                      icon={<Icon name="search-x" size={20} />}
                      title={`‘${q}’ 메뉴가 없어요`}
                      description="이름을 줄이거나 다른 말로 찾아보세요."
                      actions={
                        <Button size="sm" variant="surface" onClick={() => setQuery('')}>
                          전체 메뉴 보기
                        </Button>
                      }
                    />
                  )}
                </section>
              ) : null}
              <div hidden={!!q} className="food-order-sections">
                <SectionNav
                  label="메뉴 분류"
                  items={CATEGORIES.map((category) => ({ id: category.id, label: category.label, extra: menuIn(category.id).length }))}
                  active={active}
                  href={(id) => layoutPage(FOOD_ORDER_ID, { section: id })}
                  onJump={jump}
                  className="food-order-nav"
                />
                {CATEGORIES.map((category) => (
                  <section key={category.id} id={sectionId(uid, category.id)} className="food-order-section" aria-labelledby={`${uid}-h-${category.id}`}>
                    <div className="food-order-section-head">
                      <h2 id={`${uid}-h-${category.id}`} className="food-order-section-title">
                        {category.label}
                      </h2>
                      {category.description && <p className="food-order-muted">{category.description}</p>}
                    </div>
                    <ul className="food-order-items">{menuIn(category.id).map(menuRow)}</ul>
                  </section>
                ))}
              </div>
            </div>

            {!narrow && <aside className="food-order-aside">{panel}</aside>}
          </div>

          {narrow && (count > 0 || order) && (
            <div className="food-order-bar">
              <span className="food-order-bar-sum">
                {count > 0 ? (
                  <>
                    <strong>{won(subtotal + tip)}</strong>
                    <span className="food-order-muted">{toMin > 0 ? `최소 주문까지 ${won(toMin)}` : `메뉴 ${count}개${tip ? ` · 배달팁 ${won(tip)}` : ''}`}</span>
                  </>
                ) : (
                  <>
                    <strong>주문 현황</strong>
                    <span className="food-order-muted">{order && TRACK_STEPS[order.mode][order.stage]}</span>
                  </>
                )}
              </span>
              <Button color="primary" className="food-order-bar-cta" onClick={() => setCartOpen(true)}>
                {count > 0 ? `장바구니 보기 ${count}` : '주문 현황 보기'}
              </Button>
            </div>
          )}
        </SiteFrame>

        <Modal open={!!item} onClose={closeItem} title={item?.name} size="md" boxClassName="food-order-option-box">
          {item && <MenuOptionsModule key={item.id} item={item} onAdd={add} hideTitle maxQuantity={MAX_QTY} />}
        </Modal>

        <Modal open={checkout} onClose={closeCheckout} title={delivery ? '배달 주문' : '포장 주문'} size="lg">
          {checkout && (
            <CheckoutModule
              key={checkoutKey}
              shipping={delivery}
              items={lines.map((line) => ({
                id: line.key,
                name: line.name,
                detail: [line.optionText, `${line.quantity}개`].filter(Boolean).join(' · '),
                price: line.unitPrice * line.quantity,
                icon: menuById(line.itemId)?.icon ?? 'utensils',
              }))}
              subtotalLabel="메뉴 금액"
              shippingOptions={[
                { id: 'now', label: `바로 배달 (${STORE.deliveryTime})`, fee: tip },
                { id: 'saver', label: '알뜰 배달 (50~65분)', fee: Math.max(0, tip - 2000) },
              ]}
              deliveryNotes={['문 앞에 두고 벨을 눌러 주세요', '문 앞에 두고 문자 주세요', '직접 받을게요']}
              address={{ note: '문 앞에 두고 벨을 눌러 주세요' }}
              coupons={{ HANKKI10: 0.1 }}
              couponHint="예시 쿠폰: HANKKI10"
              doneTitle="주문을 접수했어요"
              doneActions={
                <Button color="primary" onClick={closeCheckout}>
                  주문 현황 보기
                </Button>
              }
              onComplete={complete}
            />
          )}
        </Modal>
        <LiveRegion message={message} />
      </div>
    </Drawer>
  );
}
