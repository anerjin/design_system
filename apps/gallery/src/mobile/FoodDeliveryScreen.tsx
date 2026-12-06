import './mb-food-delivery.css';
import { useEffect, useState, type ReactNode } from 'react';
import { AppBar, AppBarAction, BottomSheet, Button, Icon, List, Modal, Radio, type DockItem } from '@neowave/core';
import { ThumbArt } from '../layouts/thumb-art';
import { CartModule } from '../modules/CartModule';
import { CheckoutModule, type CheckoutOrder } from '../modules/CheckoutModule';
import type { MenuCartLine, MenuItem } from '../modules/menu-item';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { won } from '../shared/format';
import { notify } from '../shared/toast';
import { DeliveryHome, DeliveryLiked, DeliverySearch, ModeToggle } from './mb-food-delivery-browse';
import {
  ADDRESSES,
  PAST_ORDERS,
  STARTER_LINES,
  STARTER_STORE,
  TRACK_STEPS,
  isDone,
  menuOf,
  storeById,
  tipFor,
  type FoodMode,
  type FoodOrder,
  type FoodStore,
} from './mb-food-delivery-data';
import { DeliveryOrder, DeliveryOrders } from './mb-food-delivery-orders';
import { DeliveryStore, MAX_QTY, MenuSheet } from './mb-food-delivery-store';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';

/*
 * NW-MB-FOOD-DELIVERY — 배달 주문. 동네 가게 여섯 곳에서 골라 배달 · 포장으로 주문한다.
 *   홈(배달 주소 시트 · 오고 있는 주문 · 배달/포장 · 종류 칩 · 정렬 · 가게 카드) → 가게(메뉴 묶음 · 메뉴 줄) →
 *   메뉴 옵션 시트 → 장바구니(한 가게만 — 다른 가게 메뉴면 비울지 묻는다, 최소 주문 · 배달팁) →
 *   주문(CheckoutModule — 배달이면 주소, 포장이면 없음) → 주문 현황(단계가 몇 초마다 나아간다 · 접수 중 취소 · 리뷰 · 다시 담기).
 * 탭: 홈 · 찜 · 주문 내역. 데이터는 메모리에만 — 아무것도 보내지 않는다.
 */

type Tab = 'home' | 'liked' | 'orders';
type Page =
  | { kind: 'home' }
  | { kind: 'search' }
  | { kind: 'store'; id: string }
  | { kind: 'cart' }
  | { kind: 'checkout' }
  | { kind: 'liked' }
  | { kind: 'orders' }
  | { kind: 'order'; id: string };

const ROOT: Record<Tab, Page> = { home: { kind: 'home' }, liked: { kind: 'liked' }, orders: { kind: 'orders' } };

/** 포장이 안 되는 가게는 늘 배달 */
const modeAt = (store: FoodStore | undefined, mode: FoodMode): FoodMode => (store?.pickupTime ? mode : 'delivery');

export function FoodDeliveryScreen() {
  const [tab, setTab] = useState<Tab>('home');
  const stack = useMobileStack<Page>({ kind: 'home' });
  const [mode, setMode] = useState<FoodMode>('delivery');
  const [addressId, setAddressId] = useState(ADDRESSES[0].id);
  const [addressOpen, setAddressOpen] = useState(false);
  const [cart, setCart] = useState<{ storeId: string | null; lines: MenuCartLine[] }>({ storeId: STARTER_STORE, lines: STARTER_LINES });
  const [liked, setLiked] = useState<string[]>(['cafe']);
  const [orders, setOrders] = useState<FoodOrder[]>(PAST_ORDERS);
  const [openAlerts, setOpenAlerts] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<{ storeId: string; item: MenuItem } | null>(null);
  /** 다른 가게 메뉴를 담으려 할 때 — 비우고 담을지 묻는다 */
  const [conflict, setConflict] = useState<{ storeId: string; lines: MenuCartLine[] } | null>(null);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [lastOrder, setLastOrder] = useState<string | null>(null);
  const [message, announce] = useAnnouncer();

  const page = stack.top;
  const address = ADDRESSES.find((entry) => entry.id === addressId) ?? ADDRESSES[0];
  const cartStore = storeById(cart.storeId);
  const cartMode = modeAt(cartStore, mode);
  const count = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const tip = cartStore ? tipFor(cartStore, subtotal, cartMode) : 0;
  const active = orders.filter((order) => !isDone(order));

  // 주문 현황 — 데모라서 몇 초마다 한 단계씩
  useEffect(() => {
    const next = orders.find((order) => !isDone(order));
    if (!next) return;
    const timer = window.setTimeout(() => {
      setOrders((current) => current.map((order) => (isDone(order) ? order : { ...order, stage: order.stage + 1 })));
      announce(`${storeById(next.storeId)?.name} 주문: ${TRACK_STEPS[next.mode][next.stage + 1]}`);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [orders, announce]);

  /* ---- 이동 ------------------------------------------------------------------ */

  const goTab = (next: Tab) => {
    setTab(next);
    stack.reset(ROOT[next]);
  };
  const back = () => (stack.depth > 1 ? stack.pop() : goTab('home'));
  const openStore = (id: string) => stack.push({ kind: 'store', id });
  const openCart = () => (page.kind === 'cart' ? undefined : stack.push({ kind: 'cart' }));
  const openOrder = (id: string) => stack.push({ kind: 'order', id });

  const changeMode = (next: FoodMode) => {
    if (next === mode) return;
    setMode(next);
    announce(next === 'pickup' ? '포장으로 바꿨어요. 배달팁이 빠져요.' : '배달로 바꿨어요.');
  };

  /* ---- 찜 · 장바구니 ------------------------------------------------------------- */

  const toggleLike = (id: string) => {
    const on = !liked.includes(id);
    setLiked((current) => (on ? [...current, id] : current.filter((item) => item !== id)));
    announce(on ? `${storeById(id)?.name}을 찜했어요` : `${storeById(id)?.name}의 찜을 풀었어요`);
  };

  /** 담기 — replace면 장바구니를 비우고 이 가게 것만 */
  const put = (storeId: string, lines: MenuCartLine[], replace = false) => {
    setCart((current) => {
      let next = replace || current.storeId !== storeId ? [] : current.lines;
      for (const line of lines) {
        const same = next.find((row) => row.key === line.key);
        next = same ? next.map((row) => (row.key === line.key ? { ...row, quantity: Math.min(MAX_QTY, row.quantity + line.quantity) } : row)) : [...next, line];
      }
      return { storeId, lines: next };
    });
    setSheet(null);
    const [first] = lines;
    notify.success(lines.length > 1 ? `메뉴 ${lines.length}가지를 담았어요` : first.optionText || '장바구니에서 수량을 바꿀 수 있어요.', {
      title: lines.length > 1 ? '같은 메뉴를 다시 담았어요' : `${first.name} ${first.quantity}개를 담았어요`,
      autoClose: 3200,
      actions: (
        <Button size="xs" variant="surface" onClick={() => stack.push({ kind: 'cart' })}>
          장바구니 보기
        </Button>
      ),
    });
  };

  const add = (store: FoodStore, lines: MenuCartLine[]) => {
    if (!store.open) return notify.info(`${store.opensAt}에 가게가 열면 담을 수 있어요.`, { autoClose: 2600 });
    if (cart.lines.length && cart.storeId !== store.id) {
      setSheet(null);
      return setConflict({ storeId: store.id, lines });
    }
    put(store.id, lines);
  };

  const setQuantity = (key: string, quantity: number) => setCart((current) => ({ ...current, lines: current.lines.map((line) => (line.key === key ? { ...line, quantity } : line)) }));
  const remove = (key: string) => setCart((current) => ({ ...current, lines: current.lines.filter((line) => line.key !== key) }));

  /* ---- 주문 ------------------------------------------------------------------ */

  const complete = (done: CheckoutOrder) => {
    if (!cartStore) return;
    const order: FoodOrder = {
      id: done.orderId,
      storeId: cartStore.id,
      at: Date.now(),
      mode: cartMode,
      lines: cart.lines,
      subtotal: done.subtotal,
      discount: done.discount,
      tip: done.fee,
      total: done.total,
      stage: 0,
    };
    setOrders((current) => [order, ...current]);
    setCart({ storeId: null, lines: [] });
    setLastOrder(order.id);
    announce(`주문을 접수했어요. 주문 번호 ${done.orderId}.`);
  };

  const updateOrder = (id: string, patch: Partial<FoodOrder>) => setOrders((current) => current.map((order) => (order.id === id ? { ...order, ...patch } : order)));

  /* ---- 머리 · 아래 막대 ------------------------------------------------------- */

  const cartAction = (
    <AppBarAction icon={<Icon name="shopping-bag" size={22} />} label="장바구니" badge={count} onClick={openCart} />
  );

  let appBar: ReactNode;
  let body: ReactNode;
  let bottomBar: ReactNode;
  let showTabs = true;

  switch (page.kind) {
    case 'home':
      appBar = (
        <AppBar
          title={
            <button type="button" className="mb-food-delivery-address" aria-haspopup="dialog" onClick={() => setAddressOpen(true)}>
              <Icon name="map-pin" size={18} />
              <span>
                {address.label} · {address.line.split(',')[0].replace('서울시 ', '')}
              </span>
              <Icon name="chevron-down" size={16} />
            </button>
          }
          actions={
            <>
              <AppBarAction icon={<Icon name="search" size={22} />} label="가게 · 메뉴 찾기" onClick={() => stack.push({ kind: 'search' })} />
              {cartAction}
            </>
          }
        />
      );
      body = <DeliveryHome mode={mode} onMode={changeMode} liked={liked} onToggleLike={toggleLike} onOpenStore={openStore} orders={orders} onOpenOrder={openOrder} onAnnounce={announce} />;
      break;
    case 'search':
      showTabs = false;
      appBar = <AppBar title="찾기" onBack={back} actions={cartAction} />;
      body = <DeliverySearch query={query} onQuery={setQuery} onAnnounce={announce} mode={mode} liked={liked} onToggleLike={toggleLike} onOpenStore={openStore} />;
      break;
    case 'store': {
      const store = storeById(page.id) ?? cartStore ?? storeById(STARTER_STORE)!;
      const storeMode = modeAt(store, mode);
      const mine = cart.storeId === store.id;
      showTabs = false;
      appBar = (
        <AppBar
          title={store.name}
          onBack={back}
          actions={
            <>
              <AppBarAction icon={<Icon name="share-2" size={22} />} label="공유" onClick={() => copyWithToast(location.href, { ok: '가게 링크를 복사했어요' })} />
              {cartAction}
            </>
          }
        />
      );
      body = (
        <DeliveryStore
          key={store.id}
          store={store}
          mode={storeMode}
          onMode={changeMode}
          liked={liked.includes(store.id)}
          onToggleLike={() => toggleLike(store.id)}
          taken={(itemId) => (mine ? cart.lines.filter((line) => line.itemId === itemId).reduce((sum, line) => sum + line.quantity, 0) : 0)}
          onOpenItem={(item) => setSheet({ storeId: store.id, item })}
          onSoldOut={(item) => announce(`${item.name}은 지금 품절이에요.`)}
          openAlert={openAlerts.includes(store.id)}
          onToggleOpenAlert={() => {
            const on = !openAlerts.includes(store.id);
            setOpenAlerts((current) => (on ? [...current, store.id] : current.filter((id) => id !== store.id)));
            notify.success(on ? `${store.opensAt}에 열면 알려 드릴게요.` : '알림을 껐어요.', { autoClose: 2400 });
          }}
        />
      );
      if (mine && count > 0)
        bottomBar = (
          <Button size="lg" color="primary" className="mb-food-delivery-grow" onClick={openCart}>
            장바구니 보기 · {count}개 · {won(subtotal)}
          </Button>
        );
      break;
    }
    case 'cart': {
      const toMin = cartStore && cartMode === 'delivery' ? Math.max(0, cartStore.minOrder - subtotal) : 0;
      showTabs = false;
      appBar = <AppBar large title="장바구니" onBack={back} />;
      body = (
        <MobileBody>
          {cartStore && count > 0 && (
            <MobileSection title="가게" box="flush">
              <List
                variant="plain"
                items={[
                  {
                    id: 'store',
                    leading: <ThumbArt tone={cartStore.tone} icon={cartStore.icon} ratio="square" iconSize={20} rounded className="mb-food-delivery-thumb" />,
                    content: (
                      <span className="mb-food-delivery-line">
                        <strong>{cartStore.name}</strong>
                        <span className="mb-food-delivery-muted">메뉴 더 담기</span>
                      </span>
                    ),
                    chevron: true,
                    label: `${cartStore.name}에서 메뉴 더 담기`,
                    onClick: () => openStore(cartStore.id),
                  },
                ]}
              />
            </MobileSection>
          )}
          {cartStore && count > 0 && cartStore.pickupTime && (
            <MobileSection title="받는 방법">
              <ModeToggle mode={cartMode} onMode={changeMode} store={cartStore} />
            </MobileSection>
          )}
          <MobileSection title={count ? `담은 메뉴 ${count}개` : undefined} box="flush">
            <CartModule
              plain
              items={cart.lines.map((line) => {
                const item = menuOf(cartStore, line.itemId);
                return {
                  id: line.key,
                  name: line.name,
                  option: line.optionText || undefined,
                  price: line.unitPrice,
                  quantity: line.quantity,
                  art: <ThumbArt tone={item?.tone ?? 2} icon={item?.icon ?? 'utensils'} ratio="square" iconSize={20} />,
                };
              })}
              maxQuantity={MAX_QTY}
              minOrder={cartStore && cartMode === 'delivery' ? cartStore.minOrder : undefined}
              shippingFee={cartStore && cartMode === 'delivery' ? cartStore.tip : 0}
              freeShipping={cartStore && cartMode === 'delivery' && cartStore.tip > 0 ? cartStore.freeTipFrom : undefined}
              shippingLabel="배달팁"
              checkoutLabel={toMin > 0 ? `${won(toMin)} 더 담으면 배달돼요` : `${won(subtotal + tip)} ${cartMode === 'delivery' ? '배달' : '포장'} 주문하기`}
              onQuantityChange={setQuantity}
              onRemove={remove}
              onCheckout={() => {
                setCheckoutKey((key) => key + 1);
                stack.push({ kind: 'checkout' });
              }}
              emptyAction={
                <Button size="sm" variant="surface" onClick={() => goTab('home')}>
                  가게 둘러보기
                </Button>
              }
            />
          </MobileSection>
        </MobileBody>
      );
      break;
    }
    case 'checkout': {
      const delivery = cartMode === 'delivery';
      showTabs = false;
      appBar = <AppBar title={delivery ? '배달 주문' : '포장 주문'} onBack={back} divider="always" />;
      body = (
        <MobileBody>
          <MobileSection>
          <CheckoutModule
            key={checkoutKey}
            shipping={delivery}
            items={cart.lines.map((line) => ({
              id: line.key,
              name: line.name,
              detail: [line.optionText, `${line.quantity}개`].filter(Boolean).join(' · '),
              price: line.unitPrice * line.quantity,
              icon: menuOf(cartStore, line.itemId)?.icon ?? 'utensils',
            }))}
            subtotalLabel="메뉴 금액"
            shippingOptions={[
              { id: 'now', label: `바로 배달 (${cartStore?.deliveryTime ?? ''})`, fee: tip },
              { id: 'saver', label: '알뜰 배달 (15분 더)', fee: Math.max(0, tip - 1500) },
            ]}
            deliveryNotes={['문 앞에 두고 벨을 눌러 주세요', '문 앞에 두고 문자 주세요', '직접 받을게요']}
            address={{ address: address.line, note: '문 앞에 두고 벨을 눌러 주세요' }}
            coupons={{ HANKKI10: 0.1 }}
            couponHint="예시 쿠폰: HANKKI10"
            doneTitle={delivery ? '주문을 접수했어요' : '포장 주문을 접수했어요'}
            doneActions={
              <>
                <Button
                  color="primary"
                  onClick={() => {
                    setTab('orders');
                    stack.reset({ kind: 'orders' });
                    if (lastOrder) stack.push({ kind: 'order', id: lastOrder });
                  }}
                >
                  주문 현황 보기
                </Button>
                <Button variant="surface" onClick={() => goTab('home')}>
                  홈으로
                </Button>
              </>
            }
            onComplete={complete}
          />
          </MobileSection>
        </MobileBody>
      );
      break;
    }
    case 'liked':
      appBar = <AppBar large title="찜한 가게" subtitle={liked.length ? `${liked.length}곳` : undefined} actions={cartAction} />;
      body = <DeliveryLiked liked={liked} mode={mode} onToggleLike={toggleLike} onOpenStore={openStore} onBrowse={() => goTab('home')} />;
      break;
    case 'orders':
      appBar = <AppBar large title="주문 내역" actions={cartAction} />;
      body = <DeliveryOrders orders={orders} onOpenOrder={openOrder} onBrowse={() => goTab('home')} />;
      break;
    case 'order': {
      const order = orders.find((item) => item.id === page.id) ?? orders[0];
      appBar = <AppBar title={isDone(order) ? '주문 상세' : '주문 현황'} subtitle={storeById(order.storeId)?.name} onBack={back} />;
      body = (
        <DeliveryOrder
          order={order}
          address={address.line}
          onCancel={() => {
            updateOrder(order.id, { cancelled: true });
            announce('주문을 취소했어요.');
          }}
          onReviewed={() => updateOrder(order.id, { reviewed: true })}
          onReorder={() => {
            const store = storeById(order.storeId);
            if (store) add(store, order.lines.map((line) => ({ ...line })));
          }}
          onOpenStore={() => openStore(order.storeId)}
        />
      );
      break;
    }
  }

  const tabBar: DockItem[] = [
    { id: 'home', icon: <Icon name="house" size={22} />, label: '홈' },
    { id: 'liked', icon: <Icon name="heart" size={22} />, label: '찜' },
    { id: 'orders', icon: <Icon name="receipt" size={22} />, label: '주문 내역', badge: active.length, badgeLabel: active.length ? `진행 중 ${active.length}건` : undefined },
  ].map((item) => ({ ...item, active: item.id === tab, onClick: () => goTab(item.id as Tab) }));

  const sheetStore = sheet ? storeById(sheet.storeId) : undefined;
  const conflictStore = conflict ? storeById(conflict.storeId) : undefined;

  return (
    <MobileApp appBar={appBar} tabBar={showTabs ? tabBar : undefined} tabBarLabel="배달 메뉴" bottomBar={bottomBar}>
      <MobilePage stack={stack}>{body}</MobilePage>

      <MenuSheet
        item={sheet?.item ?? null}
        closedNote={sheetStore && !sheetStore.open ? `${sheetStore.opensAt}에 가게가 열면 담을 수 있어요.` : undefined}
        onClose={() => setSheet(null)}
        onAdd={(line) => sheetStore && add(sheetStore, [line])}
      />

      <BottomSheet open={addressOpen} onClose={() => setAddressOpen(false)} title="배달 주소">
        <fieldset className="mb-food-delivery-addresses">
          <legend className="nw-sr-only">배달 주소 고르기</legend>
          {ADDRESSES.map((entry) => (
            <Radio
              key={entry.id}
              name="mb-food-delivery-address"
              value={entry.id}
              label={entry.label}
              description={entry.line}
              checked={addressId === entry.id}
              onChange={() => {
                setAddressId(entry.id);
                setAddressOpen(false);
                announce(`배달 주소를 ${entry.label}(으)로 바꿨어요.`);
              }}
            />
          ))}
        </fieldset>
        <Button variant="surface" block leftIcon={<Icon name="map-pin" size={16} />} onClick={() => notify.info('데모에서는 위치를 읽지 않아요.', { autoClose: 2200 })}>
          지금 위치로 찾기
        </Button>
      </BottomSheet>

      <Modal
        open={!!conflict}
        onClose={() => setConflict(null)}
        title="장바구니를 비울까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setConflict(null)}>
              그대로 두기
            </Button>
            <Button
              color="error"
              onClick={() => {
                if (conflict) put(conflict.storeId, conflict.lines, true);
                setConflict(null);
              }}
            >
              비우고 담기
            </Button>
          </>
        }
      >
        <p>
          장바구니에는 한 가게 메뉴만 담을 수 있어요. {cartStore?.name} 메뉴 {count}개를 비우고 {conflictStore?.name} 메뉴를 담을까요?
        </p>
      </Modal>

      <LiveRegion message={message} />
    </MobileApp>
  );
}
