import { type Ref } from 'react';
import { Badge, Button, Icon, Steps } from '@neowave/core';
import { CartModule } from '../modules/CartModule';
import type { MenuCartLine } from '../modules/menu-item';
import { won } from '../shared/format';
import { clock } from '../shared/time';
import { STORE, TRACK_STEPS, menuById, type FoodMode } from './food-order-data';
import { ThumbArt } from './thumb-art';

/*
 * 메뉴 주문의 장바구니 칸 — 넓을 때 옆에 붙어 있고, 좁을 때는 서랍 안에 들어간다.
 *   주문 현황(주문했으면: 단계 · 도착 예정 · 주문 번호) / 장바구니(CartModule — 배달이면 최소 주문 금액 · 배달팁)
 */

export interface FoodOrderState {
  id: string;
  at: number;
  mode: FoodMode;
  count: number;
  total: number;
  /** TRACK_STEPS 자리 */
  stage: number;
}

export interface FoodCartPanelProps {
  id: string;
  mode: FoodMode;
  lines: MenuCartLine[];
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onCheckout: () => void;
  /** 빈 장바구니에서 '인기 메뉴 보기' */
  onBrowse: () => void;
  order: FoodOrderState | null;
  onDismissOrder: () => void;
  /** 서랍 안이면 닫기 버튼 */
  onClose?: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}

export function FoodCartPanel({ id, mode, lines, onQuantity, onRemove, onCheckout, onBrowse, order, onDismissOrder, onClose, headingRef }: FoodCartPanelProps) {
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const delivery = mode === 'delivery';
  const steps = order ? TRACK_STEPS[order.mode] : [];
  const arrived = order ? order.stage >= steps.length - 1 : false;
  const eta = order ? order.at + (order.mode === 'delivery' ? 40 : 18) * 60000 : 0;

  return (
    <section className="food-order-cart" aria-labelledby={`${id}-cart-title`}>
      <header className="food-order-cart-head">
        <h2 id={`${id}-cart-title`} ref={headingRef} tabIndex={-1}>
          장바구니 {count > 0 && <Badge key={count} size="sm" className="food-order-cart-count">{count}</Badge>}
        </h2>
        <span className="food-order-muted">{delivery ? `배달 · ${STORE.deliveryTime}` : `포장 · ${STORE.pickupTime} 뒤`}</span>
        {onClose && (
          <Button size="sm" variant="ghost" shape="circle" aria-label="장바구니 닫기" onClick={onClose}>
            <Icon name="x" size={16} />
          </Button>
        )}
      </header>

      {order && (
        <div className="food-order-track" aria-labelledby={`${id}-track-title`}>
          <div className="food-order-track-head">
            <h3 id={`${id}-track-title`}>{arrived ? (order.mode === 'delivery' ? '배달을 마쳤어요' : '맛있게 드세요') : '주문 현황'}</h3>
            <span key={order.stage} className="food-order-track-now">
              {steps[order.stage]}
            </span>
          </div>
          <Steps steps={steps} currentStep={order.stage} color={arrived ? 'success' : 'primary'} className="food-order-steps" />
          <p className="food-order-muted">
            {arrived ? `${clock(Date.now())}에 ${order.mode === 'delivery' ? '도착했어요' : '받아 가셨어요'}` : `${clock(eta)}쯤 ${order.mode === 'delivery' ? '도착해요' : '준비돼요'}`} · 주문 번호 {order.id} · 메뉴 {order.count}개 · {won(order.total)}
          </p>
          {arrived && (
            <Button size="sm" variant="surface" onClick={onDismissOrder}>
              주문 현황 닫기
            </Button>
          )}
        </div>
      )}

      <CartModule
        items={lines.map((line) => {
          const item = menuById(line.itemId);
          return {
            id: line.key,
            name: line.name,
            option: line.optionText || undefined,
            price: line.unitPrice,
            quantity: line.quantity,
            art: <ThumbArt tone={item?.tone ?? 2} icon={item?.icon ?? 'utensils'} ratio="square" iconSize={20} />,
          };
        })}
        maxQuantity={20}
        minOrder={delivery ? STORE.minOrder : undefined}
        shippingFee={delivery ? STORE.tip : 0}
        freeShipping={STORE.freeTipFrom}
        shippingLabel="배달팁"
        checkoutLabel={delivery ? '배달 주문하기' : '포장 주문하기'}
        onQuantityChange={onQuantity}
        onRemove={onRemove}
        onCheckout={onCheckout}
        emptyAction={
          <Button size="sm" variant="surface" onClick={onBrowse}>
            인기 메뉴 보기
          </Button>
        }
      />
    </section>
  );
}
