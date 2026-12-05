import './wishlist.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ActionBar,
  Badge,
  Button,
  Checkbox,
  EmptyState,
  Icon,
  List,
  Radio,
  RadioGroup,
  Select,
  Skeleton,
  type IconName,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { notify } from '../shared/toast';

/*
 * 찜 목록 — 찜한 상품을 보고 장바구니로 옮기거나 찜을 푼다(둘 다 되돌리기).
 *   머리(찜 n · 장바구니 n · 가격 확인) / 거르기 알약(전체 · 가격 내림 · 품절, 개수) + 정렬 /
 *   전체 선택 / 상품 줄(선택 · 그림 · 상표 · 이름 · 옵션 · 가격(찜할 때보다 내렸으면 그 값과 %) · 뱃지 · 찜 해제 하트 ·
 *   장바구니로 옮기기 또는 품절이면 재입고 알림) / 여럿 고르면 ActionBar(옮기기 · 찜 해제).
 * 가격 확인 = 불러오는 중(Skeleton) 뒤 값이 바뀐 상품이 생긴다. 다 비면 빈 상태, 거른 결과가 비면 그 빈 상태.
 */

export interface WishItem {
  id: string;
  brand: string;
  name: string;
  option?: string;
  price: number;
  /** 찜할 때 값 — 지금 값이 더 낮으면 '가격 내림' */
  wishedPrice: number;
  /** 남은 수량. 0이면 품절, 3 이하면 '곧 품절' */
  stock: number;
  icon: IconName;
  tone: 1 | 2 | 3 | 4;
  /** 찜한 때(정렬) */
  addedAt: number;
  restockAlert?: boolean;
}

export interface WishlistModuleProps {
  /** 처음 목록. 없으면 데모 */
  initialItems?: WishItem[];
}

const DAY = 86400000;
const NOW = Date.now();

const DEMO: WishItem[] = [
  { id: 'mug', brand: '모노 리빙', name: '세라믹 머그 2개 세트', option: '오트밀', price: 18000, wishedPrice: 24000, stock: 14, icon: 'coffee', tone: 2, addedAt: NOW - 2 * DAY },
  { id: 'muffler', brand: '스튜디오 결', name: '울 블렌드 머플러', option: '차콜', price: 39000, wishedPrice: 39000, stock: 0, icon: 'gift', tone: 1, addedAt: NOW - 5 * DAY },
  { id: 'stand', brand: '오브젝트 랩', name: '원목 독서대', price: 45900, wishedPrice: 45900, stock: 2, icon: 'book-open', tone: 3, addedAt: NOW - 1 * DAY },
  { id: 'chair', brand: '트레일 기어', name: '접이식 캠핑 의자', option: '샌드', price: 52000, wishedPrice: 59000, stock: 8, icon: 'armchair', tone: 2, addedAt: NOW - 9 * DAY },
  { id: 'board', brand: '데일리 테이블', name: '월넛 원목 도마', option: '라지', price: 27000, wishedPrice: 27000, stock: 0, icon: 'utensils', tone: 4, addedAt: NOW - 12 * DAY, restockAlert: true },
  { id: 'tote', brand: '스튜디오 결', name: '캔버스 토트백', option: '내추럴', price: 23000, wishedPrice: 23000, stock: 21, icon: 'shopping-bag', tone: 3, addedAt: NOW - 3 * DAY },
];

type Filter = 'all' | 'drop' | 'soldout';
type Sort = 'recent' | 'price' | 'drop';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: '최근 찜한 순' },
  { value: 'price', label: '낮은 가격 순' },
  { value: 'drop', label: '많이 내린 순' },
];

const dropOf = (item: WishItem) => Math.max(0, item.wishedPrice - item.price);
const isDrop = (item: WishItem) => dropOf(item) > 0;
const isSoldOut = (item: WishItem) => item.stock === 0;

export function WishlistModule({ initialItems = DEMO }: WishlistModuleProps = {}) {
  const uid = useId();
  const [items, setItems] = useState(initialItems);
  /** 찜을 풀었거나 장바구니로 옮긴 상품 — 되돌리면 같은 자리로 */
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [cart, setCart] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('recent');
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [changed, setChanged] = useState<Set<string>>(() => new Set());
  const [message, announce] = useAnnouncer();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emptyRef = useRef<HTMLDivElement>(null);
  /** 줄이 빠진 뒤 포커스할 자리 */
  const refocus = useRef<number | null>(null);

  const live = useMemo(() => items.filter((item) => !gone.has(item.id)), [items, gone]);
  const counts = { all: live.length, drop: live.filter(isDrop).length, soldout: live.filter(isSoldOut).length };
  const shown = useMemo(() => {
    const list = live.filter((item) => (filter === 'drop' ? isDrop(item) : filter === 'soldout' ? isSoldOut(item) : true));
    return [...list].sort((a, b) => (sort === 'price' ? a.price - b.price : sort === 'drop' ? dropOf(b) - dropOf(a) : b.addedAt - a.addedAt));
  }, [live, filter, sort]);
  const picked = shown.filter((item) => selected.has(item.id));
  const allPicked = shown.length > 0 && picked.length === shown.length;

  useEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const next = shown[Math.min(at, shown.length - 1)];
    const target = next ? document.getElementById(`${uid}-pick-${next.id}`) : (emptyRef.current?.querySelector<HTMLElement>('button') ?? headingRef.current);
    target?.focus();
  }, [shown, uid]);

  /* ---- 빼기(찜 해제 · 장바구니로) — 되돌리기 알림 ------------------------------ */

  const takeOut = (ids: string[], toCart: boolean, at: number) => {
    if (!ids.length) return;
    refocus.current = at;
    setGone((current) => new Set([...current, ...ids]));
    setSelected((current) => new Set([...current].filter((id) => !ids.includes(id))));
    if (toCart) setCart((current) => [...current, ...ids]);
    const names = items.filter((item) => ids.includes(item.id)).map((item) => item.name);
    const text = toCart
      ? `${names.length > 1 ? `${names[0]} 외 ${names.length - 1}개를` : `${names[0]}을`} 장바구니로 옮겼어요`
      : `${names.length > 1 ? `${names[0]} 외 ${names.length - 1}개의` : `${names[0]}의`} 찜을 풀었어요`;
    announce(text);
    const handle = notify.success(toCart ? '찜 목록에서는 빠졌어요.' : '되돌리면 같은 자리로 돌아와요.', {
      title: text,
      autoClose: 6000,
      actions: (
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            setGone((current) => new Set([...current].filter((id) => !ids.includes(id))));
            if (toCart) setCart((current) => current.filter((id) => !ids.includes(id)));
            handle?.close();
            announce('되돌렸어요.');
          }}
        >
          되돌리기
        </Button>
      ),
    });
  };

  const moveOne = (item: WishItem, at: number) => {
    setBusy(item.id);
    window.setTimeout(() => {
      setBusy(null);
      takeOut([item.id], true, at);
    }, 450);
  };

  const moveSelected = () => {
    const movable = picked.filter((item) => !isSoldOut(item));
    const skipped = picked.length - movable.length;
    takeOut(
      movable.map((item) => item.id),
      true,
      shown.findIndex((item) => selected.has(item.id)),
    );
    if (skipped) notify.warning('품절 상품은 재입고 알림을 받아 보세요.', { title: `품절 ${skipped}개는 옮기지 않았어요` });
  };

  const toggleAlert = (item: WishItem) => {
    const on = !item.restockAlert;
    setItems((current) => current.map((row) => (row.id === item.id ? { ...row, restockAlert: on } : row)));
    if (on) notify.info('들어오면 알림으로 알려 드릴게요.', { title: `${item.name} 재입고 알림을 켰어요` });
    else announce(`${item.name} 재입고 알림을 껐어요.`);
  };

  /* ---- 가격 확인(데모) ------------------------------------------------------- */

  const checkPrices = () => {
    setChecking(true);
    setChanged(new Set());
    window.setTimeout(() => {
      // 독서대가 10% 내리고, 머플러가 다시 들어온다
      const next = items.map((item) => {
        if (item.id === 'stand' && item.price === item.wishedPrice) return { ...item, price: Math.round((item.price * 0.9) / 100) * 100 };
        if (item.id === 'muffler' && item.stock === 0) return { ...item, stock: 3 };
        return item;
      });
      const diff = next.filter((item, index) => item !== items[index]);
      setItems(next);
      setChanged(new Set(diff.map((item) => item.id)));
      setChecking(false);
      announce(diff.length ? `${diff.map((item) => item.name).join(', ')}의 가격 · 재고가 바뀌었어요.` : '바뀐 가격이 없어요.');
    }, 800);
  };

  const togglePick = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const reset = () => {
    setItems(initialItems);
    setGone(new Set());
    setCart([]);
    setFilter('all');
    setChanged(new Set());
  };

  return (
    <div className="wishlist">
      <div className="wishlist-head">
        <h3 ref={headingRef} tabIndex={-1} className="wishlist-title">
          찜한 상품 <span className="wishlist-num">{counts.all}</span>
        </h3>
        <span className="wishlist-cart">
          <Icon name="shopping-cart" size={16} />
          장바구니 <Badge key={cart.length} size="sm" className="wishlist-cart-count">{cart.length}</Badge>
        </span>
        <Button size="sm" variant="surface" leftIcon={<Icon name="refresh-cw" size={14} />} loading={checking} disabled={!live.length} onClick={checkPrices}>
          가격 확인
        </Button>
      </div>

      {live.length > 0 && (
        <div className="wishlist-bar">
          <RadioGroup inline aria-label="거르기" name={`${uid}-filter`} value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
            <Radio variant="chip" value="all" label={`전체 ${counts.all}`} />
            <Radio variant="chip" value="drop" label={`가격 내림 ${counts.drop}`} />
            <Radio variant="chip" value="soldout" label={`품절 ${counts.soldout}`} />
          </RadioGroup>
          <Select size="sm" aria-label="정렬" value={sort} onChange={(event) => setSort(event.target.value as Sort)} options={SORTS} className="wishlist-sort" />
        </div>
      )}

      {checking ? (
        <div className="wishlist-loading" aria-busy="true" aria-label="가격을 확인하는 중">
          {shown.map((item) => (
            <div key={item.id} className="wishlist-skeleton-row">
              <Skeleton className="wishlist-skeleton-art" />
              <span className="wishlist-skeleton-lines">
                <Skeleton className="wishlist-skeleton-line" />
                <Skeleton className="wishlist-skeleton-line" data-short="" />
              </span>
            </div>
          ))}
        </div>
      ) : !live.length ? (
        <EmptyState
          ref={emptyRef}
          icon={<Icon name="heart" size={22} />}
          title="찜한 상품이 없어요"
          description={cart.length ? `장바구니로 옮긴 ${cart.length}개는 장바구니에서 볼 수 있어요.` : '마음에 드는 상품의 하트를 눌러 모아 보세요.'}
          actions={
            <Button size="sm" variant="surface" onClick={reset}>
              예시 상품 다시 담기
            </Button>
          }
        />
      ) : !shown.length ? (
        <EmptyState
          ref={emptyRef}
          size="sm"
          variant="dashed"
          icon={<Icon name={filter === 'drop' ? 'trending-down' : 'package'} size={20} />}
          title={filter === 'drop' ? '가격이 내린 상품이 없어요' : '품절된 상품이 없어요'}
          description={filter === 'drop' ? '가격 확인을 누르면 지금 값을 다시 봐요.' : undefined}
          actions={
            <Button size="sm" variant="surface" onClick={() => setFilter('all')}>
              전체 보기
            </Button>
          }
        />
      ) : (
        <>
          <Checkbox
            className="wishlist-all"
            label={allPicked ? '선택 해제' : `보이는 ${shown.length}개 모두 선택`}
            checked={allPicked}
            indeterminate={picked.length > 0 && !allPicked}
            onChange={(event) => setSelected(event.target.checked ? new Set(shown.map((item) => item.id)) : new Set())}
          />
          <List
            aria-label="찜한 상품"
            className="wishlist-list"
            items={shown.map((item, at) => {
              const drop = dropOf(item);
              const soldOut = isSoldOut(item);
              return {
                id: item.id,
                leading: (
                  <span className="wishlist-lead">
                    <Checkbox
                      id={`${uid}-pick-${item.id}`}
                      aria-label={`${item.name} 선택`}
                      checked={selected.has(item.id)}
                      onChange={(event) => togglePick(item.id, event.target.checked)}
                    />
                    <span className="wishlist-art" data-tone={item.tone} data-soldout={soldOut || undefined} aria-hidden="true">
                      <Icon name={item.icon} size={24} />
                    </span>
                  </span>
                ),
                content: (
                  <span className="wishlist-item" style={{ '--_i': at } as CSSProperties}>
                    <span className="wishlist-brand">{item.brand}</span>
                    <strong className="wishlist-name">{item.name}</strong>
                    {item.option && <span className="wishlist-muted">{item.option}</span>}
                    <span className="wishlist-badges" data-changed={changed.has(item.id) || undefined}>
                      {soldOut && <Badge size="sm" variant="outline">품절</Badge>}
                      {!soldOut && item.stock <= 3 && (
                        <Badge size="sm" variant="soft" color="warning">
                          {item.stock}개 남음
                        </Badge>
                      )}
                      {drop > 0 && (
                        <Badge size="sm" variant="soft" color="success">
                          <Icon name="trending-down" size={12} />
                          찜할 때보다 {won(drop)} 내림
                        </Badge>
                      )}
                    </span>
                  </span>
                ),
                trailing: (
                  <span className="wishlist-side">
                    <span className="wishlist-price">
                      {drop > 0 && <span className="wishlist-pct">{Math.round((drop / item.wishedPrice) * 100)}%</span>}
                      <strong>{won(item.price)}</strong>
                      {drop > 0 && <s className="wishlist-muted">{won(item.wishedPrice)}</s>}
                    </span>
                    <Button
                      variant="ghost"
                      shape="circle"
                      size="sm"
                      pressed
                      aria-label={`${item.name} 찜 해제`}
                      className="wishlist-heart"
                      onClick={() => takeOut([item.id], false, at)}
                    >
                      <Icon name="heart" size={16} />
                    </Button>
                  </span>
                ),
                wrapped: (
                  <span className="wishlist-actions">
                    {soldOut ? (
                      <Button
                        size="sm"
                        variant="surface"
                        pressed={!!item.restockAlert}
                        leftIcon={<Icon name={item.restockAlert ? 'bell-ring' : 'bell'} size={14} />}
                        onClick={() => toggleAlert(item)}
                      >
                        {item.restockAlert ? '재입고 알림 받는 중' : '재입고 알림 받기'}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="surface"
                        leftIcon={<Icon name="shopping-cart" size={14} />}
                        loading={busy === item.id}
                        aria-label={`${item.name} 장바구니로 옮기기`}
                        onClick={() => moveOne(item, at)}
                      >
                        장바구니로 옮기기
                      </Button>
                    )}
                  </span>
                ),
              };
            })}
          />
        </>
      )}

      <ActionBar
        position="inline"
        open={picked.length > 0 && !checking}
        count={picked.length}
        label="개 선택됨"
        onClear={() => setSelected(new Set())}
        actions={
          <>
            <Button size="sm" color="primary" leftIcon={<Icon name="shopping-cart" size={14} />} onClick={moveSelected}>
              장바구니로 옮기기
            </Button>
            <Button
              size="sm"
              variant="surface"
              leftIcon={<Icon name="heart-off" size={14} />}
              onClick={() =>
                takeOut(
                  picked.map((item) => item.id),
                  false,
                  shown.findIndex((item) => selected.has(item.id)),
                )
              }
            >
              찜 해제
            </Button>
          </>
        }
      />
      <LiveRegion message={message} />
    </div>
  );
}
