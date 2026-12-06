import './mb-shop.css';
import { useState, type ReactNode } from 'react';
import { AppBar, AppBarAction, Button, Icon, type DockItem } from '@neowave/core';
import { CartModule } from '../modules/CartModule';
import { CheckoutModule, type CheckoutOrder } from '../modules/CheckoutModule';
import { ThumbArt } from '../layouts/thumb-art';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { won } from '../shared/format';
import { notify } from '../shared/toast';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';
import { ShopMe, ShopOrderTracking, ShopOrders, ShopWish } from './mb-shop-account';
import { ShopCategories, ShopHome, ShopProductList, ShopSearch, filterTitle, type ShopFilter } from './mb-shop-browse';
import {
  FREE_SHIPPING,
  MAX_QTY,
  PAST_ORDERS,
  PRODUCTS,
  SHIPPING_FEE,
  SHOP_NAME,
  STARTER_CART,
  line,
  lineKey,
  newOrder,
  productById,
  type Product,
  type ShopLine,
  type ShopOrder,
} from './mb-shop-data';
import { ShopList } from './mb-shop-parts';
import { ShopBuyBar, ShopBuySheet, ShopProductPage, type BuyMode } from './mb-shop-product';

/*
 * NEOWAVE 마켓 — 모바일 쇼핑 앱 하나. 쇼핑 홈 · 상품 상세 · 장바구니·주문(NW-MB-SHOP-*) 세 화면은 이 앱을
 * 다른 자리에서 시작한다(start). 탭바(홈 · 카테고리 · 장바구니 · 내 정보), 화면 안 이동은 useMobileStack.
 *   홈 → 검색 · 분류 목록 · 상품 상세(아래 막대 → 옵션 시트 → 담기 · 바로 구매)
 *   장바구니(CartModule) → 주문 · 결제(CheckoutModule) → 완료 → 주문 내역 · 배송 조회(OrderTrackingModule)
 * 데이터는 메모리에만 — 아무것도 보내지 않는다.
 */

export type ShopStart = 'home' | 'product' | 'cart';

type Tab = 'home' | 'category' | 'cart' | 'me';
type Page =
  | { kind: 'home' }
  | { kind: 'categories' }
  | { kind: 'list'; filter: ShopFilter }
  | { kind: 'search' }
  | { kind: 'product'; id: string }
  | { kind: 'cart' }
  | { kind: 'checkout' }
  | { kind: 'me' }
  | { kind: 'wish' }
  | { kind: 'orders' }
  | { kind: 'order'; id: string };

const ROOT: Record<Tab, Page> = {
  home: { kind: 'home' },
  category: { kind: 'categories' },
  cart: { kind: 'cart' },
  me: { kind: 'me' },
};

/** 상품 상세 화면이 여는 상품 — 할인 중인 코트 */
const FEATURED = 'p1';

export function ShopApp({ start }: { start: ShopStart }) {
  const [tab, setTab] = useState<Tab>(start === 'cart' ? 'cart' : 'home');
  const stack = useMobileStack<Page>(start === 'product' ? { kind: 'product', id: FEATURED } : start === 'cart' ? { kind: 'cart' } : { kind: 'home' });
  const [lines, setLines] = useState<ShopLine[]>(STARTER_CART);
  const [wish, setWish] = useState<string[]>(['p6', 'p18', 'p15']);
  const [orders, setOrders] = useState<ShopOrder[]>(PAST_ORDERS);
  const [restock, setRestock] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<{ id: string; mode: BuyMode } | null>(null);
  /** 바로 구매 — 장바구니와 따로 결제하는 한 줄. null이면 장바구니 전체를 결제 */
  const [buyNow, setBuyNow] = useState<ShopLine | null>(null);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [message, announce] = useAnnouncer();

  const page = stack.top;
  const count = lines.reduce((sum, row) => sum + row.quantity, 0);
  const subtotal = lines.reduce((sum, row) => sum + (productById(row.productId)?.price ?? 0) * row.quantity, 0);

  /* ---- 이동 ------------------------------------------------------------------ */

  const goTab = (next: Tab) => {
    setTab(next);
    stack.reset(ROOT[next]);
  };
  const openProduct = (id: string) => stack.push({ kind: 'product', id });
  const openList = (filter: ShopFilter) => stack.push({ kind: 'list', filter });
  /** 결제를 마친 뒤 — 내 정보 › 주문 내역 */
  const openOrders = () => {
    setTab('me');
    stack.reset({ kind: 'me' });
    stack.push({ kind: 'orders' });
  };
  /** 뒤로 — 맨 앞이 상품 상세(상품 상세 화면으로 시작)면 홈으로 */
  const back = () => (stack.depth > 1 ? stack.pop() : goTab('home'));

  /* ---- 찜 · 장바구니 --------------------------------------------------------- */

  const toggleWish = (id: string) => {
    const product = productById(id);
    const on = !wish.includes(id);
    setWish((current) => (on ? [...current, id] : current.filter((item) => item !== id)));
    if (product) announce(on ? `${product.name}을 찜했어요` : `${product.name}의 찜을 풀었어요`);
  };

  const addToCart = (product: Product, color: string, quantity: number) => {
    setLines((current) => {
      const key = lineKey(product.id, color);
      const same = current.find((row) => row.key === key);
      return same
        ? current.map((row) => (row.key === key ? { ...row, quantity: Math.min(MAX_QTY, row.quantity + quantity) } : row))
        : [...current, line(product.id, color, quantity)];
    });
    notify.success(`${product.name} · ${color} · ${quantity}개`, {
      title: '장바구니에 담았어요',
      autoClose: 3200,
      actions: (
        <Button size="xs" variant="surface" onClick={() => goTab('cart')}>
          장바구니 보기
        </Button>
      ),
    });
  };

  const confirmSheet = (product: Product, color: string, quantity: number, mode: BuyMode) => {
    setSheet(null);
    if (mode === 'cart') return addToCart(product, color, quantity);
    setBuyNow(line(product.id, color, quantity));
    setCheckoutKey((key) => key + 1);
    stack.push({ kind: 'checkout' });
  };

  const setQuantity = (key: string, quantity: number) =>
    setLines((current) => current.map((row) => (row.key === key ? { ...row, quantity } : row)));
  const remove = (key: string) => setLines((current) => current.filter((row) => row.key !== key));

  const startCheckout = () => {
    setBuyNow(null);
    setCheckoutKey((key) => key + 1);
    stack.push({ kind: 'checkout' });
  };

  const paying = buyNow ? [buyNow] : lines;
  const payingTotal = paying.reduce((sum, row) => sum + (productById(row.productId)?.price ?? 0) * row.quantity, 0);

  const complete = (done: CheckoutOrder) => {
    const order = newOrder(done.orderId, paying, done.total);
    setOrders((current) => [order, ...current]);
    if (!buyNow) setLines([]);
    announce(`주문을 마쳤어요. 주문 번호 ${done.orderId}.`);
  };

  /* ---- 머리 · 아래 막대 ------------------------------------------------------- */

  const cartAction = (
    <AppBarAction icon={<Icon name="shopping-cart" size={22} />} label="장바구니" badge={count} onClick={() => goTab('cart')} />
  );

  let appBar: ReactNode;
  let body: ReactNode;
  let bottomBar: ReactNode;
  let showTabs = true;

  switch (page.kind) {
    case 'home':
      appBar = (
        <AppBar
          title={SHOP_NAME}
          actions={
            <>
              <AppBarAction icon={<Icon name="bell" size={22} />} label="알림" badge onClick={() => notify.info('새 알림: 찜한 나일론 백팩 가격이 내렸어요.', { autoClose: 2600 })} />
              {cartAction}
            </>
          }
        />
      );
      body = <ShopHome wish={wish} onToggleWish={toggleWish} onOpenProduct={openProduct} onSearch={() => stack.push({ kind: 'search' })} onOpenList={openList} />;
      break;
    case 'categories':
      appBar = <AppBar large title="카테고리" actions={cartAction} />;
      body = <ShopCategories onOpenList={openList} />;
      break;
    case 'list':
      appBar = <AppBar title={filterTitle(page.filter)} onBack={back} actions={cartAction} />;
      body = <ShopProductList key={page.filter} filter={page.filter} wish={wish} onToggleWish={toggleWish} onOpenProduct={openProduct} />;
      break;
    case 'search':
      appBar = <AppBar title="검색" onBack={back} actions={cartAction} />;
      body = <ShopSearch query={query} onQuery={setQuery} onAnnounce={announce} wish={wish} onToggleWish={toggleWish} onOpenProduct={openProduct} />;
      break;
    case 'product': {
      const product = productById(page.id) ?? PRODUCTS[0];
      showTabs = false;
      appBar = (
        <AppBar
          title={product.name}
          onBack={back}
          backLabel={stack.depth > 1 ? '뒤로' : '홈으로'}
          actions={
            <>
              <AppBarAction
                icon={<Icon name="share-2" size={22} />}
                label="공유"
                onClick={() => copyWithToast(location.href, { ok: '상품 링크를 복사했어요' })}
              />
              {cartAction}
            </>
          }
        />
      );
      body = <ShopProductPage key={product.id} product={product} wish={wish} onToggleWish={toggleWish} onOpenProduct={openProduct} />;
      bottomBar = (
        <ShopBuyBar
          product={product}
          wished={wish.includes(product.id)}
          onToggleWish={() => toggleWish(product.id)}
          onOpenSheet={(mode) => setSheet({ id: product.id, mode })}
          restock={restock.includes(product.id)}
          onToggleRestock={() => {
            const on = !restock.includes(product.id);
            setRestock((current) => (on ? [...current, product.id] : current.filter((id) => id !== product.id)));
            notify.success(on ? '다시 들어오면 알림으로 알려 드릴게요.' : '재입고 알림을 껐어요.', { title: on ? '재입고 알림을 신청했어요' : undefined, autoClose: 2600 });
          }}
        />
      );
      break;
    }
    case 'cart': {
      const toFree = FREE_SHIPPING - subtotal;
      const fillers = PRODUCTS.filter((p) => p.inStock && !lines.some((row) => row.productId === p.id) && p.price <= Math.max(toFree, 15000))
        .sort((a, b) => a.price - b.price)
        .slice(0, 6);
      appBar = <AppBar large title="장바구니" onBack={stack.depth > 1 ? back : undefined} />;
      body = (
        <MobileBody>
          <MobileSection title={count ? `담은 상품 ${count}개` : undefined} box="flush">
            <CartModule
              plain
              items={lines.map((row) => {
                const product = productById(row.productId) ?? PRODUCTS[0];
                return {
                  id: row.key,
                  name: product.name,
                  option: row.color,
                  price: product.price,
                  quantity: row.quantity,
                  art: <ThumbArt tone={product.tone} icon={product.icon} ratio="square" iconSize={20} />,
                };
              })}
              freeShipping={FREE_SHIPPING}
              shippingFee={SHIPPING_FEE}
              maxQuantity={MAX_QTY}
              onQuantityChange={setQuantity}
              onRemove={remove}
              onCheckout={startCheckout}
              checkoutLabel={count ? `${won(subtotal + (subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE))} 주문하기` : '주문하기'}
              emptyAction={
                <Button size="sm" variant="surface" onClick={() => goTab('home')}>
                  쇼핑하러 가기
                </Button>
              }
            />
          </MobileSection>
          {count > 0 && toFree > 0 && fillers.length > 0 && (
            <MobileSection title="함께 담으면 무료배송" description={`${won(toFree)}만 더 담으면 배송비가 없어요`} box="none">
              <ShopList layout="shelf" label="무료배송 채우기 상품" products={fillers} wish={wish} onToggleWish={toggleWish} onOpen={openProduct} />
            </MobileSection>
          )}
        </MobileBody>
      );
      break;
    }
    case 'checkout':
      showTabs = false;
      appBar = <AppBar title={buyNow ? '바로 구매' : '주문 · 결제'} onBack={back} divider="always" />;
      body = (
        <MobileBody>
          <MobileSection>
          <CheckoutModule
            key={checkoutKey}
            items={paying.map((row) => {
              const product = productById(row.productId) ?? PRODUCTS[0];
              return { id: row.key, name: product.name, detail: `${row.color} · ${row.quantity}개`, price: product.price * row.quantity, icon: product.icon };
            })}
            shippingOptions={[
              { id: 'standard', label: '일반 배송 (내일 도착)', fee: payingTotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE },
              { id: 'dawn', label: '새벽 배송 (내일 아침 7시 전)', fee: (payingTotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE) + 2000 },
            ]}
            coupons={{ NEOWAVE10: 0.1 }}
            couponHint="예시 쿠폰: NEOWAVE10"
            doneTitle="주문을 마쳤어요"
            doneActions={
              <>
                <Button color="primary" onClick={openOrders}>
                  주문 내역 보기
                </Button>
                <Button variant="surface" onClick={() => goTab('home')}>
                  쇼핑 계속하기
                </Button>
              </>
            }
            onComplete={complete}
          />
          </MobileSection>
        </MobileBody>
      );
      break;
    case 'me':
      appBar = (
        <AppBar
          large
          title="내 정보"
          actions={<AppBarAction icon={<Icon name="settings" size={22} />} label="설정" onClick={() => notify.info('설정은 데모에서 열지 않아요.', { autoClose: 2200 })} />}
        />
      );
      body = (
        <ShopMe
          orders={orders}
          wishCount={wish.length}
          onOpenOrders={() => stack.push({ kind: 'orders' })}
          onOpenOrder={(id) => stack.push({ kind: 'order', id })}
          onOpenWish={() => stack.push({ kind: 'wish' })}
        />
      );
      break;
    case 'wish':
      appBar = <AppBar title="찜한 상품" subtitle={`${wish.length}개`} onBack={back} actions={cartAction} />;
      body = <ShopWish wish={wish} onToggleWish={toggleWish} onOpenProduct={openProduct} onBrowse={() => goTab('home')} />;
      break;
    case 'orders':
      appBar = <AppBar title="주문 내역" onBack={back} />;
      body = <ShopOrders orders={orders} onOpenOrder={(id) => stack.push({ kind: 'order', id })} />;
      break;
    case 'order': {
      const order = orders.find((item) => item.id === page.id) ?? orders[0];
      appBar = <AppBar title="배송 조회" subtitle={order.title} onBack={back} />;
      body = <ShopOrderTracking orders={orders} order={order} />;
      break;
    }
  }

  const tabBar: DockItem[] = [
    { id: 'home', icon: <Icon name="house" size={22} />, label: '홈' },
    { id: 'category', icon: <Icon name="layout-grid" size={22} />, label: '카테고리' },
    { id: 'cart', icon: <Icon name="shopping-cart" size={22} />, label: '장바구니', badge: count, badgeLabel: count ? `상품 ${count}개` : undefined },
    { id: 'me', icon: <Icon name="user-round" size={22} />, label: '내 정보' },
  ].map((item) => ({ ...item, active: item.id === tab, onClick: () => goTab(item.id as Tab) }));

  const sheetProduct = sheet ? (productById(sheet.id) ?? null) : null;

  return (
    <MobileApp appBar={appBar} tabBar={showTabs ? tabBar : undefined} tabBarLabel={`${SHOP_NAME} 메뉴`} bottomBar={bottomBar}>
      <MobilePage stack={stack}>{body}</MobilePage>
      <ShopBuySheet product={sheetProduct} mode={sheet?.mode ?? 'cart'} onClose={() => setSheet(null)} onConfirm={confirmSheet} />
      <LiveRegion message={message} />
    </MobileApp>
  );
}
