import './food-menu-row.css';
import type { MouseEvent } from 'react';
import { Badge } from '@neowave/core';
import type { MenuItem } from '../modules/menu-item';
import { won } from '../shared/format';
import { ThumbArt } from './thumb-art';

/*
 * 메뉴 한 줄 — 글(이름 · 뱃지 · 설명 · 가격 · 담은 수) | 정사각 그림. 누르면 메뉴 옵션(대화상자 · 시트)을 연다.
 * 메뉴 주문(NW-L-FOOD-ORDER)과 모바일 배달 주문(NW-MB-FOOD-DELIVERY)이 같이 쓴다. 목록(ul · 칸 수 · 등장)은 화면이 맡는다.
 */

export interface FoodMenuRowProps {
  item: MenuItem;
  /** 장바구니에 담긴 수 — 0보다 크면 'n개 담음' */
  taken?: number;
  onOpen: (event: MouseEvent<HTMLButtonElement>) => void;
  /** 품절 줄을 눌렀을 때(알림 등) */
  onSoldOut?: () => void;
  /** 좁은 칸(한 칸 목록 · 휴대폰) — 그림 80px, 여백 조금 */
  compact?: boolean;
}

export function FoodMenuRow({ item, taken = 0, onOpen, onSoldOut, compact }: FoodMenuRowProps) {
  return (
    <button
      type="button"
      className={compact ? 'food-menu-row food-menu-row--compact' : 'food-menu-row'}
      aria-disabled={item.soldOut || undefined}
      aria-haspopup="dialog"
      onClick={(event) => (item.soldOut ? onSoldOut?.() : onOpen(event))}
    >
      <span className="food-menu-row-text">
        <span className="food-menu-row-name">
          <strong>{item.name}</strong>
          {item.badges?.map((badge) => (
            <Badge key={badge} size="sm" variant={badge === '인기' ? 'solid' : 'outline'}>
              {badge}
            </Badge>
          ))}
        </span>
        {item.description && <span className="food-menu-row-desc">{item.description}</span>}
        <span className="food-menu-row-price">
          {won(item.price)}
          {taken > 0 && (
            <Badge key={taken} size="sm" variant="soft" className="food-menu-row-taken">
              {taken}개 담음
            </Badge>
          )}
        </span>
      </span>
      <span className="food-menu-row-art">
        <ThumbArt tone={item.tone ?? 2} icon={item.icon} ratio="square" iconSize={30} className="food-menu-row-thumb" />
        {item.soldOut && <span className="food-menu-row-soldout">품절</span>}
      </span>
    </button>
  );
}
