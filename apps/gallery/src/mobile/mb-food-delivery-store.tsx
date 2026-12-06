import { useId, type CSSProperties } from 'react';
import { Alert, BottomSheet, Button, DescriptionList, Icon } from '@neowave/core';
import { FoodMenuRow } from '../layouts/food-menu-row';
import { ListingRating } from '../layouts/listing-card';
import { ThumbArt } from '../layouts/thumb-art';
import { MenuOptionsModule } from '../modules/MenuOptionsModule';
import type { MenuCartLine, MenuItem } from '../modules/menu-item';
import { won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { ModeToggle } from './mb-food-delivery-browse';
import type { FoodMode, FoodStore } from './mb-food-delivery-data';
import { MobileBody, MobileSection } from './mobile-app';

/*
 * 가게 — 표지(화면 끝까지), 표지 위로 겹치는 가게 카드(MobileSection: 이름 · 평점 · 찜, 받는 시간 · 최소 주문 · 배달팁, 배달/포장),
 * 사장님 알림 · 준비 중(Alert), 메뉴 묶음 칩(AppBar 아래에 붙음 — 누르면 그 묶음으로) /
 * 묶음마다 MobileSection box="none" + 메뉴 줄(공용 FoodMenuRow compact — 이미 카드) → 메뉴 옵션 시트(BottomSheet + MenuOptionsModule).
 */

export const MAX_QTY = 20;

export interface DeliveryStoreProps {
  store: FoodStore;
  mode: FoodMode;
  onMode: (mode: FoodMode) => void;
  liked: boolean;
  onToggleLike: () => void;
  /** 메뉴 id → 장바구니에 담긴 수(이 가게 것만) */
  taken: (itemId: string) => number;
  onOpenItem: (item: MenuItem) => void;
  /** 준비 중인 가게 — 열면 알림 */
  openAlert: boolean;
  onToggleOpenAlert: () => void;
  onSoldOut: (item: MenuItem) => void;
}

export function DeliveryStore({ store, mode, onMode, liked, onToggleLike, taken, onOpenItem, openAlert, onToggleOpenAlert, onSoldOut }: DeliveryStoreProps) {
  const uid = useId();
  const sectionId = (id: string) => `${uid}-${id}`;
  const delivery = mode === 'delivery';
  const pickupOnly = !store.pickupTime;

  // 묶음 구역(제목부터)으로 스크롤하고 그 메뉴 목록에 포커스
  const jump = (id: string) => {
    const list = document.getElementById(sectionId(id));
    list?.closest('section')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    list?.focus({ preventScroll: true });
  };

  return (
    <div className="mb-food-delivery-store">
      <ThumbArt tone={store.tone} icon={store.icon} ratio="wide" iconSize={64} className="mb-food-delivery-cover" />

      <MobileBody>
        <MobileSection className="mb-food-delivery-store-head" boxClassName="mb-food-delivery-store-card">
          <div className="mb-food-delivery-store-title">
            <div>
              <p className="mb-food-delivery-muted">{store.category}</p>
              <h2 className="mb-food-delivery-store-name">{store.name}</h2>
              <ListingRating value={store.rating} count={store.reviews} />
            </div>
            <Button size="lg" variant="ghost" shape="circle" color="error" pressed={liked} aria-label={`${store.name} 찜하기`} onClick={onToggleLike}>
              <Icon name="heart" size={22} />
            </Button>
          </div>
          <DescriptionList
            size="sm"
            layout="side"
            items={[
              delivery
                ? { key: 'time', label: '배달 시간', value: store.deliveryTime }
                : { key: 'time', label: '포장 시간', value: `${store.pickupTime} 뒤 준비` },
              ...(delivery
                ? [
                    { key: 'min', label: '최소 주문', value: won(store.minOrder) },
                    { key: 'tip', label: '배달팁', value: store.tip === 0 ? '무료' : `${won(store.tip)} · ${won(store.freeTipFrom)}부터 무료` },
                  ]
                : [{ key: 'where', label: '가게 위치', value: `${store.address} · ${store.distance}` }]),
            ]}
          />
          {pickupOnly ? <p className="mb-food-delivery-muted">이 가게는 배달만 해요.</p> : <ModeToggle mode={mode} onMode={onMode} store={store} />}
        </MobileSection>

        {!store.open ? (
          <Alert
            color="warning"
            title="지금은 준비 중이에요"
            description={`${store.opensAt}에 다시 열어요. 메뉴는 미리 볼 수 있어요.`}
            actions={
              <Button size="sm" variant={openAlert ? 'surface' : 'outline'} pressed={openAlert} leftIcon={<Icon name={openAlert ? 'bell-ring' : 'bell'} size={14} />} onClick={onToggleOpenAlert}>
                {openAlert ? '열면 알려 드려요' : '열면 알림 받기'}
              </Button>
            }
          />
        ) : (
          store.notice && <Alert color="info" title="사장님 알림" description={store.notice} />
        )}

        {store.sections.length > 1 && (
          <nav className="mb-food-delivery-chips mb-food-delivery-jump" aria-label="메뉴 묶음">
            {store.sections.map((section) => (
              <Button key={section.id} size="sm" variant="surface" onClick={() => jump(section.id)}>
                {section.label}
              </Button>
            ))}
          </nav>
        )}

        {store.sections.map((section) => (
          <MobileSection key={section.id} title={section.label} description={section.description} box="none" className="mb-food-delivery-anchor">
            <ul id={sectionId(section.id)} tabIndex={-1} aria-label={section.label} className="mb-food-delivery-menu">
              {section.items.map((entry, i) => (
                <li key={entry.id} style={{ '--_i': Math.min(i, 6) } as CSSProperties}>
                  <FoodMenuRow compact item={entry} taken={taken(entry.id)} onOpen={() => onOpenItem(entry)} onSoldOut={() => onSoldOut(entry)} />
                </li>
              ))}
            </ul>
          </MobileSection>
        ))}
      </MobileBody>
    </div>
  );
}

/* ---- 메뉴 옵션 시트 ------------------------------------------------------------- */

export interface MenuSheetProps {
  item: MenuItem | null;
  /** 준비 중인 가게면 담기 대신 안내 */
  closedNote?: string;
  onClose: () => void;
  onAdd: (line: MenuCartLine) => void;
}

export function MenuSheet({ item, closedNote, onClose, onAdd }: MenuSheetProps) {
  return (
    <BottomSheet open={!!item} onClose={onClose} title={item?.name ?? '메뉴'}>
      {item && (
        <>
          {closedNote && <Alert color="warning" description={closedNote} className="mb-food-delivery-sheet-note" />}
          <MenuOptionsModule
            key={item.id}
            item={item}
            hideTitle
            maxQuantity={MAX_QTY}
            art={<ThumbArt tone={item.tone ?? 2} icon={item.icon} ratio="wide" iconSize={48} />}
            onAdd={onAdd}
          />
        </>
      )}
    </BottomSheet>
  );
}
