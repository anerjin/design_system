import { ShopApp } from './mb-shop-app';

/** NW-MB-SHOP-HOME — 쇼핑 홈: NEOWAVE 마켓을 홈 탭에서 시작한다(찾기 · 배너 · 분류 · 특가 · 추천). 앱은 mb-shop-app. */
export function ShopHomeScreen() {
  return <ShopApp start="home" />;
}
