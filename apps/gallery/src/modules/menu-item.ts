/*
 * 메뉴 한 가지와 옵션 — 메뉴 옵션 모듈(NW-M-MENU-OPTIONS)과 메뉴 주문 레이아웃(NW-L-FOOD-ORDER)이 함께 쓴다.
 * 옵션 묶음은 하나 고르기(one, 늘 필수) 또는 여럿 고르기(many, min · max). 가격은 (기본 + 옵션) × 수량.
 */
import type { IconName } from '@neowave/core';

export interface MenuChoice {
  id: string;
  name: string;
  /** 더하는 값(0이면 표시 안 함) */
  price?: number;
  soldOut?: boolean;
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  /** one = 하나 고르기(필수), many = 여럿 고르기 */
  type: 'one' | 'many';
  /** many: 적어도 몇 개(0이면 선택) */
  min?: number;
  /** many: 많아야 몇 개 */
  max?: number;
  /** one: 처음부터 골라 둘 것 */
  defaultChoice?: string;
  choices: MenuChoice[];
}

export type MenuBadge = '인기' | '신메뉴' | '사장님 추천' | '매운맛';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  /** 그림 대신 쓰는 아이콘과 톤(1~4) */
  icon: IconName;
  tone?: 1 | 2 | 3 | 4;
  badges?: MenuBadge[];
  soldOut?: boolean;
  groups: MenuOptionGroup[];
}

export interface MenuSelection {
  /** 묶음 id → 고른 choice id들 */
  options: Record<string, string[]>;
  quantity: number;
  note: string;
}

/** 장바구니 한 줄 — 같은 메뉴라도 옵션 · 요청이 다르면 다른 줄 */
export interface MenuCartLine {
  key: string;
  itemId: string;
  name: string;
  /** "곱빼기 · 보통맛 · 고수, 숙주" */
  optionText: string;
  /** 옵션을 더한 하나 값 */
  unitPrice: number;
  quantity: number;
  selection: MenuSelection;
}

export const isRequired = (group: MenuOptionGroup) => group.type === 'one' || (group.min ?? 0) > 0;

export const groupMin = (group: MenuOptionGroup) => (group.type === 'one' ? 1 : (group.min ?? 0));

export const groupMax = (group: MenuOptionGroup) => (group.type === 'one' ? 1 : (group.max ?? group.choices.length));

export function defaultSelection(item: MenuItem): MenuSelection {
  const options: Record<string, string[]> = {};
  for (const group of item.groups) options[group.id] = group.defaultChoice ? [group.defaultChoice] : [];
  return { options, quantity: 1, note: '' };
}

/** 옵션을 더한 하나 값 */
export function unitPrice(item: MenuItem, selection: MenuSelection) {
  let price = item.price;
  for (const group of item.groups) {
    for (const id of selection.options[group.id] ?? []) price += group.choices.find((choice) => choice.id === id)?.price ?? 0;
  }
  return price;
}

/** 묶음마다 고른 이름 — 묶음 사이 " · ", 묶음 안은 ", " */
export function optionText(item: MenuItem, selection: MenuSelection) {
  return item.groups
    .map((group) =>
      (selection.options[group.id] ?? [])
        .map((id) => group.choices.find((choice) => choice.id === id)?.name)
        .filter(Boolean)
        .join(', '),
    )
    .filter(Boolean)
    .join(' · ');
}

/** 아직 못 채운 필수 묶음(앞에서부터) */
export const missingGroups = (item: MenuItem, selection: MenuSelection) =>
  item.groups.filter((group) => (selection.options[group.id]?.length ?? 0) < groupMin(group));

export function cartLine(item: MenuItem, selection: MenuSelection): MenuCartLine {
  const picked = item.groups.map((group) => [...(selection.options[group.id] ?? [])].sort().join('+')).join('|');
  return {
    key: `${item.id}:${picked}:${selection.note.trim()}`,
    itemId: item.id,
    name: item.name,
    optionText: [optionText(item, selection), selection.note.trim() && `요청: ${selection.note.trim()}`].filter(Boolean).join(' · '),
    unitPrice: unitPrice(item, selection),
    quantity: selection.quantity,
    selection,
  };
}

/** 데모 메뉴 — 쌀국수 */
export const DEMO_MENU_ITEM: MenuItem = {
  id: 'beef-pho',
  name: '차돌 쌀국수',
  description: '열두 시간 끓인 사골 육수에 얇게 썬 차돌을 올렸어요. 라임과 고수는 따로 드려요.',
  price: 11500,
  icon: 'soup',
  tone: 2,
  badges: ['인기', '사장님 추천'],
  groups: [
    {
      id: 'size',
      name: '양',
      type: 'one',
      defaultChoice: 'regular',
      choices: [
        { id: 'regular', name: '보통' },
        { id: 'large', name: '곱빼기', price: 2000 },
      ],
    },
    {
      id: 'spice',
      name: '맵기',
      type: 'one',
      choices: [
        { id: 'mild', name: '순한맛' },
        { id: 'medium', name: '보통맛' },
        { id: 'hot', name: '매운맛' },
        { id: 'fire', name: '아주 매운맛', price: 500 },
      ],
    },
    {
      id: 'topping',
      name: '토핑 추가',
      type: 'many',
      max: 3,
      choices: [
        { id: 'coriander', name: '고수 듬뿍', price: 500 },
        { id: 'sprout', name: '숙주', price: 500 },
        { id: 'brisket', name: '차돌 추가', price: 3500 },
        { id: 'egg', name: '반숙 달걀', price: 1500 },
        { id: 'tofu', name: '유부', price: 1000, soldOut: true },
      ],
    },
    {
      id: 'side',
      name: '함께 먹으면 좋아요',
      type: 'many',
      max: 2,
      choices: [
        { id: 'roll', name: '짜조 2개', price: 3000 },
        { id: 'rice', name: '공깃밥', price: 1000 },
        { id: 'soda', name: '라임 소다', price: 2500 },
      ],
    },
  ],
};
