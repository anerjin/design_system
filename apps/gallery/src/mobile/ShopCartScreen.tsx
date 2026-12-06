import { ShopApp } from './mb-shop-app';

/** NW-MB-SHOP-CART — 장바구니·주문: NEOWAVE 마켓을 장바구니 탭에서 시작한다 — 수량 · 무료배송 채우기 · 결제 · 주문 내역 · 배송 조회. */
export function ShopCartScreen() {
  return <ShopApp start="cart" />;
}
