import { Avatar, Badge, Button, EmptyState, Icon, List, Steps } from '@neowave/core';
import { OrderTrackingModule, TRACKING_STAGES } from '../modules/OrderTrackingModule';
import { ThumbArt } from '../layouts/thumb-art';
import { won } from '../shared/format';
import { shortDate } from '../shared/time';
import { notify } from '../shared/toast';
import { PRODUCTS, productById, stageOf, type ShopOrder } from './mb-shop-data';
import { ShopList, ShopSection } from './mb-shop-parts';

/*
 * NEOWAVE 마켓 내 정보 — 회원 머리, 주문 · 찜 · 쿠폰 수, 지금 오는 주문(단계), 메뉴(List 누르는 행),
 * 찜한 상품(격자), 주문 내역(List), 배송 조회(OrderTrackingModule — 이 앱 주문의 송장).
 */

const lastStage = TRACKING_STAGES.length - 1;

function OrderArt({ order, size = 20 }: { order: ShopOrder; size?: number }) {
  const product = productById(order.productId) ?? PRODUCTS[0];
  return <ThumbArt tone={product.tone} icon={product.icon} ratio="square" iconSize={size} rounded className="mb-shop-order-art" />;
}

export interface ShopMeProps {
  orders: ShopOrder[];
  wishCount: number;
  onOpenOrders: () => void;
  onOpenOrder: (id: string) => void;
  onOpenWish: () => void;
}

export function ShopMe({ orders, wishCount, onOpenOrders, onOpenOrder, onOpenWish }: ShopMeProps) {
  const coming = orders.find((order) => stageOf(order) < lastStage);
  const demo = (what: string) => () => notify.info(`${what}은 데모에서 열지 않아요.`, { autoClose: 2200 });
  return (
    <div className="mb-shop-page">
      <div className="mb-shop-me-head">
        <Avatar name="김서준" size="lg" />
        <div>
          <strong className="mb-shop-me-name">김서준 님</strong>
          <p className="mb-shop-muted">일반 회원 · 적립금 {won(2400)}</p>
        </div>
      </div>

      <div className="mb-shop-me-stats" role="group" aria-label="내 쇼핑">
        <button type="button" onClick={onOpenOrders}>
          <strong>{orders.length}</strong>
          <span>주문</span>
        </button>
        <button type="button" onClick={onOpenWish}>
          <strong>{wishCount}</strong>
          <span>찜</span>
        </button>
        <button type="button" onClick={demo('쿠폰함')}>
          <strong>2</strong>
          <span>쿠폰</span>
        </button>
      </div>

      {coming && (
        <ShopSection title="오고 있는 주문">
          <div className="mb-shop-coming">
            <div className="mb-shop-coming-head">
              <OrderArt order={coming} />
              <div>
                <strong>{coming.title}</strong>
                <p className="mb-shop-muted">
                  {shortDate(coming.at)} 주문 · {won(coming.total)}
                </p>
              </div>
            </div>
            <Steps steps={[...TRACKING_STAGES]} currentStep={stageOf(coming)} className="mb-shop-coming-steps" />
            <Button variant="surface" block onClick={() => onOpenOrder(coming.id)}>
              배송 조회
            </Button>
          </div>
        </ShopSection>
      )}

      <List
        variant="plain"
        items={[
          { id: 'orders', leading: <Icon name="receipt" size={20} />, content: '주문 내역', trailing: <span className="mb-shop-muted">{orders.length}건</span>, chevron: true, onClick: onOpenOrders },
          { id: 'wish', leading: <Icon name="heart" size={20} />, content: '찜한 상품', trailing: <span className="mb-shop-muted">{wishCount}개</span>, chevron: true, onClick: onOpenWish },
          { id: 'address', leading: <Icon name="map-pin" size={20} />, content: '배송지 관리', chevron: true, onClick: demo('배송지 관리') },
          { id: 'help', leading: <Icon name="circle-help" size={20} />, content: '고객센터', chevron: true, onClick: demo('고객센터') },
          { id: 'logout', leading: <Icon name="log-out" size={20} />, content: '로그아웃', tone: 'error', onClick: demo('로그아웃') },
        ]}
      />
    </div>
  );
}

export function ShopWish({ wish, onToggleWish, onOpenProduct, onBrowse }: { wish: string[]; onToggleWish: (id: string) => void; onOpenProduct: (id: string) => void; onBrowse: () => void }) {
  const products = PRODUCTS.filter((product) => wish.includes(product.id));
  return (
    <div className="mb-shop-page">
      {products.length ? (
        <ShopList products={products} wish={wish} onToggleWish={onToggleWish} onOpen={onOpenProduct} />
      ) : (
        <EmptyState
          icon={<Icon name="heart" size={24} />}
          title="찜한 상품이 없어요"
          description="상품의 하트를 누르면 여기에 모여요."
          actions={
            <Button size="sm" variant="surface" onClick={onBrowse}>
              상품 둘러보기
            </Button>
          }
        />
      )}
    </div>
  );
}

export function ShopOrders({ orders, onOpenOrder }: { orders: ShopOrder[]; onOpenOrder: (id: string) => void }) {
  return (
    <div className="mb-shop-page">
      <List
        variant="plain"
        items={orders.map((order) => {
          const stage = stageOf(order);
          return {
            id: order.id,
            leading: <OrderArt order={order} />,
            content: (
              <span className="mb-shop-order-line">
                <strong>{order.title}</strong>
                <span className="mb-shop-muted">
                  {shortDate(order.at)} · {won(order.total)}
                </span>
              </span>
            ),
            trailing: (
              <Badge size="sm" variant="soft" color={stage === lastStage ? 'success' : undefined}>
                {TRACKING_STAGES[stage]}
              </Badge>
            ),
            chevron: true,
            label: `${order.title}, ${TRACKING_STAGES[stage]}`,
            onClick: () => onOpenOrder(order.id),
          };
        })}
      />
    </div>
  );
}

export function ShopOrderTracking({ orders, order }: { orders: ShopOrder[]; order: ShopOrder }) {
  return (
    <div className="mb-shop-page">
      <OrderTrackingModule shipments={orders.map((item) => item.shipment)} initialNumber={order.shipment.number} />
    </div>
  );
}
