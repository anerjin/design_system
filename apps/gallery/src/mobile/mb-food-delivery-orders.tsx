import { useState } from 'react';
import { Avatar, Badge, BottomSheet, Button, DescriptionList, EmptyState, Icon, List, Modal, Steps } from '@neowave/core';
import { ThumbArt } from '../layouts/thumb-art';
import { ReviewWriteModule } from '../modules/ReviewWriteModule';
import { won } from '../shared/format';
import { clock, dateTime, shortDate } from '../shared/time';
import { notify } from '../shared/toast';
import { RIDER, TRACK_STEPS, isDone, orderCount, orderTitle, storeById, type FoodOrder } from './mb-food-delivery-data';

/*
 * 주문 — 주문 내역(List: 가게 · 메뉴 · 상태 배지)과 주문 하나(지금 단계 · Steps · 도착 시각 · 라이더 · 메뉴 · 금액).
 * 접수 단계에서만 취소(Modal 확인), 받은 뒤에는 리뷰 쓰기(BottomSheet + ReviewWriteModule) · 같은 메뉴 다시 담기.
 */

const etaOf = (order: FoodOrder) => order.at + (order.mode === 'delivery' ? 40 : 18) * 60000;

function statusOf(order: FoodOrder) {
  if (order.cancelled) return '취소됨';
  return TRACK_STEPS[order.mode][order.stage];
}

function StoreThumb({ order, size = 20 }: { order: FoodOrder; size?: number }) {
  const store = storeById(order.storeId);
  return <ThumbArt tone={store?.tone ?? 2} icon={store?.icon ?? 'utensils'} ratio="square" iconSize={size} rounded className="mb-food-delivery-thumb" />;
}

export function DeliveryOrders({ orders, onOpenOrder, onBrowse }: { orders: FoodOrder[]; onOpenOrder: (id: string) => void; onBrowse: () => void }) {
  if (!orders.length)
    return (
      <div className="mb-food-delivery-page">
        <EmptyState
          icon={<Icon name="receipt" size={24} />}
          title="주문 내역이 없어요"
          description="첫 주문을 해 보세요."
          actions={
            <Button size="sm" variant="surface" onClick={onBrowse}>
              가게 둘러보기
            </Button>
          }
        />
      </div>
    );
  return (
    <div className="mb-food-delivery-page">
      <List
        variant="plain"
        aria-label="주문 내역"
        items={orders.map((order) => {
          const store = storeById(order.storeId);
          const done = isDone(order);
          return {
            id: order.id,
            leading: <StoreThumb order={order} />,
            content: (
              <span className="mb-food-delivery-line">
                <strong>{store?.name}</strong>
                <span className="mb-food-delivery-muted">
                  {orderTitle(order)} · {won(order.total)}
                </span>
                <span className="mb-food-delivery-muted">{shortDate(order.at)}</span>
              </span>
            ),
            trailing: (
              <Badge size="sm" variant="soft" color={order.cancelled ? 'error' : done ? undefined : 'info'}>
                {statusOf(order)}
              </Badge>
            ),
            chevron: true,
            label: `${store?.name} ${orderTitle(order)}, ${statusOf(order)}`,
            onClick: () => onOpenOrder(order.id),
          };
        })}
      />
    </div>
  );
}

export interface DeliveryOrderProps {
  order: FoodOrder;
  address: string;
  onCancel: () => void;
  onReviewed: () => void;
  onReorder: () => void;
  onOpenStore: () => void;
}

export function DeliveryOrder({ order, address, onCancel, onReviewed, onReorder, onOpenStore }: DeliveryOrderProps) {
  const [confirm, setConfirm] = useState(false);
  const [review, setReview] = useState(false);
  const store = storeById(order.storeId);
  const steps = TRACK_STEPS[order.mode];
  const delivery = order.mode === 'delivery';
  const done = isDone(order);
  const arrived = done && !order.cancelled;

  const headline = order.cancelled ? '주문을 취소했어요' : arrived ? (delivery ? '배달을 마쳤어요' : '맛있게 드세요') : steps[order.stage];
  const when = order.cancelled
    ? `결제한 ${won(order.total)}은 바로 돌려 드려요.`
    : arrived
      ? `${dateTime(order.at)} 주문`
      : `${clock(etaOf(order))}쯤 ${delivery ? '도착해요' : '준비돼요'}`;

  return (
    <div className="mb-food-delivery-page">
      <section className="mb-food-delivery-status" aria-labelledby="mb-food-delivery-status">
        <StoreThumb order={order} size={28} />
        <h2 id="mb-food-delivery-status" key={`${order.stage}-${!!order.cancelled}`} className="mb-food-delivery-status-now">
          {headline}
        </h2>
        <p className="mb-food-delivery-muted">{when}</p>
        {!order.cancelled && <Steps steps={steps} currentStep={order.stage} color={arrived ? 'success' : 'primary'} className="mb-food-delivery-steps" />}
      </section>

      {delivery && !done && order.stage >= 2 && (
        <div className="mb-food-delivery-rider">
          <Avatar name={RIDER.name} size="md" />
          <div className="mb-food-delivery-line">
            <strong>라이더 {RIDER.name} 님</strong>
            <span className="mb-food-delivery-muted">{RIDER.vehicle}로 오고 있어요</span>
          </div>
          <Button variant="surface" shape="circle" size="lg" aria-label="라이더에게 전화" onClick={() => notify.info('데모에서는 전화를 걸지 않아요.', { autoClose: 2200 })}>
            <Icon name="phone" size={18} />
          </Button>
        </div>
      )}

      <section className="mb-food-delivery-section" aria-labelledby="mb-food-delivery-receipt">
        <div className="mb-food-delivery-receipt-head">
          <h2 id="mb-food-delivery-receipt" className="mb-food-delivery-h2">
            주문 내역
          </h2>
          {store && (
            <Button size="sm" variant="ghost" rightIcon={<Icon name="chevron-right" size={14} />} onClick={onOpenStore}>
              {store.name}
            </Button>
          )}
        </div>
        <ul className="mb-food-delivery-receipt">
          {order.lines.map((line) => (
            <li key={line.key}>
              <span className="mb-food-delivery-line">
                <strong>
                  {line.name} <span className="mb-food-delivery-muted">× {line.quantity}</span>
                </strong>
                {line.optionText && <span className="mb-food-delivery-muted">{line.optionText}</span>}
              </span>
              <span className="mb-food-delivery-num">{won(line.unitPrice * line.quantity)}</span>
            </li>
          ))}
        </ul>
        <DescriptionList
          size="sm"
          layout="side"
          items={[
            { key: 'sub', label: '메뉴 금액', value: won(order.subtotal) },
            ...(order.discount ? [{ key: 'off', label: '쿠폰 할인', value: `−${won(order.discount)}` }] : []),
            ...(delivery ? [{ key: 'tip', label: '배달팁', value: order.tip ? won(order.tip) : '무료' }] : []),
            { key: 'total', label: '결제 금액', value: <strong>{won(order.total)}</strong> },
            { key: 'id', label: '주문 번호', value: order.id },
            { key: 'to', label: delivery ? '받는 곳' : '받는 방법', value: delivery ? address : `포장 · ${store?.address ?? ''}` },
          ]}
        />
      </section>

      <div className="mb-food-delivery-actions">
        {!order.cancelled && order.stage === 0 && (
          <Button variant="outline" color="error" block onClick={() => setConfirm(true)}>
            주문 취소
          </Button>
        )}
        {arrived && !order.reviewed && (
          <Button color="primary" block leftIcon={<Icon name="star" size={16} />} aria-haspopup="dialog" onClick={() => setReview(true)}>
            리뷰 쓰기
          </Button>
        )}
        {done && (
          <Button variant="surface" block leftIcon={<Icon name="rotate-ccw" size={16} />} onClick={onReorder}>
            같은 메뉴 다시 담기
          </Button>
        )}
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="주문을 취소할까요?"
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(false)}>
              그대로 두기
            </Button>
            <Button
              color="error"
              onClick={() => {
                setConfirm(false);
                onCancel();
              }}
            >
              주문 취소
            </Button>
          </>
        }
      >
        <p>
          가게가 조리를 시작하기 전이라 바로 취소돼요. 결제한 {won(order.total)}은 돌려 드려요.
        </p>
      </Modal>

      <BottomSheet open={review} onClose={() => setReview(false)} title={`${store?.name ?? ''} 리뷰`} height="full">
        {review && (
          <ReviewWriteModule
            product={{ name: orderTitle(order), option: `메뉴 ${orderCount(order)}개`, purchasedAt: order.at, icon: store?.icon }}
            aspects={[
              { id: 'taste', label: '맛' },
              { id: 'amount', label: '양' },
              { id: 'delivery', label: delivery ? '배달' : '포장' },
            ]}
            minLength={10}
            onSubmit={onReviewed}
          />
        )}
      </BottomSheet>
    </div>
  );
}
