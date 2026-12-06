import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * 모바일 화면 지도: catalog.ts의 id → 화면 컴포넌트. 화면은 필요할 때만 불러온다(iframe 하나에 하나).
 * 새 화면은 catalog.ts 항목과 함께 여기 한 줄을 더한다.
 */
export const mobileScreens: Record<string, LazyExoticComponent<ComponentType>> = {
  'shop-home': lazy(() => import('./ShopHomeScreen').then((module) => ({ default: module.ShopHomeScreen }))),
  'shop-product': lazy(() => import('./ShopProductScreen').then((module) => ({ default: module.ShopProductScreen }))),
  'shop-cart': lazy(() => import('./ShopCartScreen').then((module) => ({ default: module.ShopCartScreen }))),
  'food-delivery': lazy(() => import('./FoodDeliveryScreen').then((module) => ({ default: module.FoodDeliveryScreen }))),
  'bank-home': lazy(() => import('./BankHomeScreen').then((module) => ({ default: module.BankHomeScreen }))),
  'transfer': lazy(() => import('./TransferScreen').then((module) => ({ default: module.TransferScreen }))),
  'spending': lazy(() => import('./SpendingScreen').then((module) => ({ default: module.SpendingScreen }))),
  'feed': lazy(() => import('./FeedScreen').then((module) => ({ default: module.FeedScreen }))),
  'profile': lazy(() => import('./ProfileScreen').then((module) => ({ default: module.ProfileScreen }))),
  'chat': lazy(() => import('./ChatScreen').then((module) => ({ default: module.ChatScreen }))),
  'todo': lazy(() => import('./TodoScreen').then((module) => ({ default: module.TodoScreen }))),
  'music': lazy(() => import('./MusicScreen').then((module) => ({ default: module.MusicScreen }))),
  'workout': lazy(() => import('./WorkoutScreen').then((module) => ({ default: module.WorkoutScreen }))),
  'onboarding': lazy(() => import('./OnboardingScreen').then((module) => ({ default: module.OnboardingScreen }))),
  'login': lazy(() => import('./LoginScreen').then((module) => ({ default: module.LoginScreen }))),
  'settings': lazy(() => import('./SettingsScreen').then((module) => ({ default: module.SettingsScreen }))),
  'notifications': lazy(() => import('./NotificationsScreen').then((module) => ({ default: module.NotificationsScreen }))),
};
