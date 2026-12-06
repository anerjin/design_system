import { useEffect, useState, type CSSProperties } from 'react';
import { Badge, Button, EmptyState, Icon, Input, Join, List, Radio, Select } from '@neowave/core';
import { ListingCard, ListingRating } from '../layouts/listing-card';
import { ThumbArt } from '../layouts/thumb-art';
import { won } from '../shared/format';
import { clock } from '../shared/time';
import { MobileBody, MobileSection } from './mobile-app';
import { KINDS, STORES, TRACK_STEPS, isDone, orderTitle, storeById, storeMenu, type FoodMode, type FoodOrder, type FoodStore, type StoreKind } from './mb-food-delivery-data';

/*
 * 배달 주문 둘러보기 — 오고 있는 주문(List), 받는 방법 · 종류 칩(카드 하나), 정렬 · 가게 카드(공용 ListingCard cover — 이미 카드라 box="none"),
 * 찾기(가게 이름 · 종류 · 메뉴), 찜한 가게. 구역은 공용 MobileSection.
 */

/* ---- 받는 방법 --------------------------------------------------------------- */

export function ModeToggle({ mode, onMode, store }: { mode: FoodMode; onMode: (mode: FoodMode) => void; store?: FoodStore }) {
  return (
    <Join segmented fill role="group" aria-label="받는 방법" className="mb-food-delivery-mode">
      <Button aria-pressed={mode === 'delivery'} leftIcon={<Icon name="bike" size={16} />} onClick={() => onMode('delivery')}>
        배달{store ? ` ${store.deliveryTime}` : ''}
      </Button>
      <Button aria-pressed={mode === 'pickup'} leftIcon={<Icon name="store" size={16} />} onClick={() => onMode('pickup')}>
        포장{store?.pickupTime ? ` ${store.pickupTime}` : ''}
      </Button>
    </Join>
  );
}

/* ---- 가게 카드 ---------------------------------------------------------------- */

export function storeTerms(store: FoodStore, mode: FoodMode) {
  if (mode === 'pickup') return store.pickupTime ? `포장 ${store.pickupTime} · ${store.distance}` : '배달만 해요';
  const tip = store.tip === 0 ? '무료배달' : `배달팁 ${won(store.tip)}`;
  return `${store.deliveryTime} · ${tip} · 최소 ${won(store.minOrder)}`;
}

export interface StoreCardProps {
  store: FoodStore;
  mode: FoodMode;
  liked: boolean;
  onToggleLike: (id: string) => void;
  onOpen: (id: string) => void;
  /** 찾기 — 이름이 맞은 메뉴 */
  matched?: string[];
}

export function StoreCard({ store, mode, liked, onToggleLike, onOpen, matched }: StoreCardProps) {
  const off = !store.open || (mode === 'pickup' && !store.pickupTime);
  return (
    <ListingCard
      cover
      className={off ? 'mb-food-delivery-card mb-food-delivery-card--off' : 'mb-food-delivery-card'}
      media={<ThumbArt tone={store.tone} icon={store.icon} ratio="wide" iconSize={44} className="mb-food-delivery-card-art" />}
      badges={
        (!store.open || store.tip === 0 || store.isNew) && (
          <>
            {!store.open && (
              <Badge size="sm" variant="solid">
                준비 중 · {store.opensAt} 오픈
              </Badge>
            )}
            {store.open && store.tip === 0 && (
              <Badge size="sm" variant="solid">
                무료배달
              </Badge>
            )}
            {store.isNew && (
              <Badge size="sm" variant="soft">
                새 가게
              </Badge>
            )}
          </>
        )
      }
      wish={{ pressed: liked, label: `${store.name} 찜하기`, onToggle: () => onToggleLike(store.id) }}
      before={<span className="mb-food-delivery-muted">{store.category}</span>}
      title={store.name}
      onOpen={() => onOpen(store.id)}
    >
      <ListingRating value={store.rating} count={store.reviews} />
      <p className="mb-food-delivery-terms">{storeTerms(store, mode)}</p>
      {matched && matched.length > 0 && <p className="mb-food-delivery-muted">찾은 메뉴: {matched.join(', ')}</p>}
    </ListingCard>
  );
}

export function StoreList({ stores, label, ...card }: Omit<StoreCardProps, 'store' | 'liked' | 'matched'> & { stores: FoodStore[]; label: string; liked: string[]; matched?: Record<string, string[]> }) {
  return (
    <ul className="mb-food-delivery-stores" aria-label={label}>
      {stores.map((store, i) => (
        <li key={store.id} style={{ '--_i': Math.min(i, 8) } as CSSProperties}>
          <StoreCard store={store} mode={card.mode} liked={card.liked.includes(store.id)} onToggleLike={card.onToggleLike} onOpen={card.onOpen} matched={card.matched?.[store.id]} />
        </li>
      ))}
    </ul>
  );
}

/* ---- 홈 -------------------------------------------------------------------- */

type Sort = 'default' | 'fast' | 'rating' | 'tip';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'default', label: '기본순' },
  { value: 'fast', label: '빠른 배달순' },
  { value: 'rating', label: '별점 높은순' },
  { value: 'tip', label: '배달팁 낮은순' },
];

const SORT_FN: Record<Sort, (a: FoodStore, b: FoodStore) => number> = {
  default: () => 0,
  fast: (a, b) => a.deliveryMinutes - b.deliveryMinutes,
  rating: (a, b) => b.rating - a.rating,
  tip: (a, b) => a.tip - b.tip,
};

export interface DeliveryHomeProps {
  mode: FoodMode;
  onMode: (mode: FoodMode) => void;
  liked: string[];
  onToggleLike: (id: string) => void;
  onOpenStore: (id: string) => void;
  orders: FoodOrder[];
  onOpenOrder: (id: string) => void;
  /** 앱의 LiveRegion으로 알린다(useAnnouncer) */
  onAnnounce: (message: string) => void;
}

export function DeliveryHome({ mode, onMode, liked, onToggleLike, onOpenStore, orders, onOpenOrder, onAnnounce }: DeliveryHomeProps) {
  const [kind, setKind] = useState<StoreKind | 'all'>('all');
  const [sort, setSort] = useState<Sort>('default');
  const coming = orders.filter((order) => !isDone(order));
  const storesFor = (next: StoreKind | 'all') =>
    STORES.filter((store) => (next === 'all' || store.kind === next) && (mode === 'delivery' || store.pickupTime));
  const stores = storesFor(kind)
    .sort(SORT_FN[sort])
    // 준비 중인 가게는 맨 뒤로
    .sort((a, b) => Number(b.open) - Number(a.open));
  const kindLabel = KINDS.find((entry) => entry.id === kind)?.label ?? '';
  const title = `${mode === 'pickup' ? '포장할 수 있는' : '배달하는'} 가게 ${stores.length}곳`;

  // 종류를 바꾸면 몇 곳인지 알린다(포장 · 배달 전환은 앱이 알린다)
  const chooseKind = (next: StoreKind | 'all') => {
    setKind(next);
    const label = next === 'all' ? '' : `${KINDS.find((entry) => entry.id === next)?.label} `;
    const count = storesFor(next).length;
    onAnnounce(count ? `${label}가게 ${count}곳` : `${label}가게가 없어요`);
  };

  return (
    <MobileBody>
      {coming.length > 0 && (
        <MobileSection title="오고 있는 주문" box="flush">
          <List
            variant="plain"
            items={coming.map((order) => {
              const store = storeById(order.storeId);
              const steps = TRACK_STEPS[order.mode];
              return {
                id: order.id,
                leading: <ThumbArt tone={store?.tone ?? 2} icon={store?.icon ?? 'utensils'} ratio="square" iconSize={20} rounded className="mb-food-delivery-thumb" />,
                content: (
                  <span className="mb-food-delivery-line">
                    <strong>
                      {store?.name} · {steps[order.stage]}
                    </strong>
                    <span className="mb-food-delivery-muted">
                      {orderTitle(order)} · {clock(order.at + (order.mode === 'delivery' ? 40 : 18) * 60000)}쯤 {order.mode === 'delivery' ? '도착' : '준비'}
                    </span>
                  </span>
                ),
                chevron: true,
                label: `${store?.name} 주문, ${steps[order.stage]}. 주문 현황 보기`,
                onClick: () => onOpenOrder(order.id),
              };
            })}
          />
        </MobileSection>
      )}

      <MobileSection boxClassName="mb-food-delivery-filters">
        <ModeToggle mode={mode} onMode={onMode} />
        <div className="mb-food-delivery-kinds" role="radiogroup" aria-label="음식 종류">
          {KINDS.map((entry) => (
            <Radio
              key={entry.id}
              variant="chip"
              name="mb-food-delivery-kind"
              value={entry.id}
              label={entry.label}
              checked={kind === entry.id}
              onChange={() => chooseKind(entry.id)}
            />
          ))}
        </div>
      </MobileSection>

      {stores.length ? (
        <MobileSection title={title} box="none" boxClassName="mb-food-delivery-stack">
          <Select size="sm" aria-label="정렬" value={sort} onChange={(event) => setSort(event.target.value as Sort)} options={SORTS} className="mb-food-delivery-sort" />
          <StoreList stores={stores} label="가게" mode={mode} liked={liked} onToggleLike={onToggleLike} onOpen={onOpenStore} />
        </MobileSection>
      ) : (
        <MobileSection title={title}>
          <EmptyState
            size="sm"
            icon={<Icon name="store" size={24} />}
            title={`${mode === 'pickup' ? '포장할 수 있는' : '배달하는'} ${kindLabel} 가게가 없어요`}
            description={mode === 'pickup' ? '배달로 바꾸면 더 많은 가게가 보여요.' : '다른 종류를 골라 보세요.'}
            actions={
              <Button size="sm" variant="surface" onClick={() => (mode === 'pickup' ? onMode('delivery') : chooseKind('all'))}>
                {mode === 'pickup' ? '배달로 보기' : '전체 보기'}
              </Button>
            }
          />
        </MobileSection>
      )}
    </MobileBody>
  );
}

/* ---- 찾기 ------------------------------------------------------------------ */

const SUGGEST = ['쌀국수', '치킨', '피자', '샐러드', '베이글'];

export interface DeliverySearchProps {
  query: string;
  onQuery: (query: string) => void;
  mode: FoodMode;
  liked: string[];
  onToggleLike: (id: string) => void;
  onOpenStore: (id: string) => void;
  /** 앱의 LiveRegion으로 알린다(useAnnouncer) */
  onAnnounce: (message: string) => void;
}

export function DeliverySearch({ query, onQuery, mode, liked, onToggleLike, onOpenStore, onAnnounce }: DeliverySearchProps) {
  const q = query.trim();
  const matched: Record<string, string[]> = {};
  const found = q
    ? STORES.filter((store) => {
        const menus = storeMenu(store)
          .filter((entry) => `${entry.name} ${entry.description}`.includes(q))
          .map((entry) => entry.name);
        if (menus.length) matched[store.id] = menus.slice(0, 3);
        return menus.length > 0 || `${store.name} ${store.category}`.includes(q);
      })
    : [];
  // 결과 개수는 입력이 멈춘 뒤 한 번만(글자마다 읽지 않게)
  const count = found.length;
  useEffect(() => {
    if (!q) return;
    const timer = window.setTimeout(() => onAnnounce(count ? `‘${q}’ 가게 ${count}곳` : `‘${q}’ 가게가 없어요`), 600);
    return () => window.clearTimeout(timer);
  }, [q, count, onAnnounce]);

  return (
    <MobileBody>
      <Input
        type="search"
        size="lg"
        block
        autoFocus
        aria-label="가게 · 메뉴 찾기"
        placeholder="가게 이름이나 메뉴"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      {!q ? (
        <MobileSection title="많이 찾는 말">
          <div className="mb-food-delivery-chips">
            {SUGGEST.map((word) => (
              <Button key={word} size="sm" variant="surface" onClick={() => onQuery(word)}>
                {word}
              </Button>
            ))}
          </div>
        </MobileSection>
      ) : found.length ? (
        <MobileSection title={`‘${q}’ 가게 ${found.length}곳`} box="none">
          <StoreList stores={found} label={`‘${q}’ 찾은 가게`} mode={mode} liked={liked} onToggleLike={onToggleLike} onOpen={onOpenStore} matched={matched} />
        </MobileSection>
      ) : (
        <MobileSection>
          <EmptyState
            size="sm"
            icon={<Icon name="search-x" size={24} />}
            title={`‘${q}’ 가게가 없어요`}
            description="다른 말로 찾아보세요."
            actions={
              <Button size="sm" variant="surface" onClick={() => onQuery('')}>
                지우기
              </Button>
            }
          />
        </MobileSection>
      )}
    </MobileBody>
  );
}

/* ---- 찜한 가게 --------------------------------------------------------------- */

export function DeliveryLiked({ liked, mode, onToggleLike, onOpenStore, onBrowse }: { liked: string[]; mode: FoodMode; onToggleLike: (id: string) => void; onOpenStore: (id: string) => void; onBrowse: () => void }) {
  const stores = STORES.filter((store) => liked.includes(store.id));
  return (
    <MobileBody>
      {stores.length ? (
        <MobileSection box="none">
          <StoreList stores={stores} label="찜한 가게" mode={mode} liked={liked} onToggleLike={onToggleLike} onOpen={onOpenStore} />
        </MobileSection>
      ) : (
        <MobileSection>
        <EmptyState
          icon={<Icon name="heart" size={24} />}
          title="찜한 가게가 없어요"
          description="가게의 하트를 누르면 여기에 모여요."
          actions={
            <Button size="sm" variant="surface" onClick={onBrowse}>
              가게 둘러보기
            </Button>
          }
        />
        </MobileSection>
      )}
    </MobileBody>
  );
}
