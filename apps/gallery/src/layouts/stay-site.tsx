import './stay-site.css';
import { useMemo, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { Badge, type CalendarRange } from '@neowave/core';
import { won } from '../shared/format';
import { layoutPage, useHashParam } from '../shared/hash';
import { ListingCard, ListingPrice, ListingRating } from './listing-card';
import { SiteFrame } from './site-frame';
import { addDays, fromISO, startOfDay, toISO } from '../shared/time';
import { isRegion, quote, regionLabel, typeOf, type Stay, type StayRegion } from './stay-data';
import { DEFAULT_GUESTS, type StayGuests } from './stay-fields';
import { ThumbArt } from './thumb-art';

/*
 * 숙소 사이트 공용 — 숙소 찾기(NW-L-STAY-SEARCH)와 숙소 상세(NW-L-STAY-DETAIL).
 *
 *   stayHref       두 페이지 주소. 여행지 · 날짜 · 인원이 주소에 실려 상세로, 다시 목록으로 이어진다
 *   useStayQuery   주소에서 여행지 · 날짜 · 인원을 읽는다(처음 열면 제주 · 9일 뒤 2박 · 성인 2)
 *   useStayStore   찜 — 두 페이지가 같은 값을 본다(예제가 열려 있는 동안만)
 *   StaySite       SiteFrame(브랜드 · 숙소 찾기 · 찜한 숙소)
 *   StayCard       ListingCard — 유형 · 지역 · 제목(상세 링크) · 평점 · 인원 · 1박 요금 · 고른 날의 합계
 */

export const STAY_SEARCH_ID = 'NW-L-STAY-SEARCH';
export const STAY_DETAIL_ID = 'NW-L-STAY-DETAIL';

export interface StayQuery {
  region: StayRegion;
  range: CalendarRange;
  guests: StayGuests;
}

const queryParams = (q: StayQuery) => ({
  dest: q.region,
  in: q.range.start ? toISO(q.range.start) : undefined,
  out: q.range.start && q.range.end ? toISO(q.range.end) : undefined,
  adults: q.guests.adults,
  children: q.guests.children || undefined,
  rooms: q.guests.rooms > 1 ? q.guests.rooms : undefined,
});

export const stayHref = {
  search: (q?: StayQuery, extra: { view?: 'wish' } = {}) => layoutPage(STAY_SEARCH_ID, { ...(q ? queryParams(q) : {}), ...extra }),
  detail: (id: string, q?: StayQuery) => layoutPage(STAY_DETAIL_ID, { stay: id, ...(q ? queryParams(q) : {}) }),
};

const count = (value: string | null, min: number, max: number, fallback: number) => {
  const n = Number(value);
  return value !== null && Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** 주소의 여행지 · 날짜 · 인원. 아무것도 없으면(처음 열 때) 기본 검색 */
export function useStayQuery(): StayQuery {
  const dest = useHashParam('dest');
  const checkIn = useHashParam('in');
  const checkOut = useHashParam('out');
  const adults = useHashParam('adults');
  const children = useHashParam('children');
  const rooms = useHashParam('rooms');
  return useMemo(() => {
    const today = startOfDay(Date.now());
    const fresh = !dest && !checkIn && !checkOut && !adults;
    let start = fromISO(checkIn);
    let end = fromISO(checkOut);
    if (start && start < today) start = null;
    if (!start || !end || end <= start) end = null;
    if (fresh) {
      start = addDays(today, 9);
      end = addDays(today, 11);
    }
    const a = count(adults, 1, 16, DEFAULT_GUESTS.adults);
    return {
      region: isRegion(dest) ? dest : 'jeju',
      range: { start, end },
      guests: { adults: a, children: count(children, 0, 8, 0), rooms: Math.min(a, count(rooms, 1, 5, 1)) },
    };
  }, [dest, checkIn, checkOut, adults, children, rooms]);
}

/* ---- 찜 ------------------------------------------------------------------ */

let wishState: string[] = ['aewol-stone', 'gwangan-loft'];
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useStayStore() {
  const wish = useSyncExternalStore(subscribe, () => wishState, () => wishState);
  return {
    wish,
    toggleWish: (id: string) => {
      wishState = wishState.includes(id) ? wishState.filter((x) => x !== id) : [...wishState, id];
      listeners.forEach((listener) => listener());
    },
  };
}

/* ---- 사이트 틀 -------------------------------------------------------------- */

export function StaySite({ current, bodyRef, children }: { current?: 'search' | 'wish'; bodyRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  const { wish } = useStayStore();
  return (
    <SiteFrame
      className="stay-site"
      brand={{ icon: 'bed-double', label: 'NEOWAVE STAY', href: stayHref.search() }}
      navLabel="숙소 사이트"
      nav={[
        { label: '숙소 찾기', href: stayHref.search(), current: current === 'search' },
        { label: '찜한 숙소', href: stayHref.search(undefined, { view: 'wish' }), current: current === 'wish', count: wish.length },
      ]}
      bodyRef={bodyRef}
    >
      {children}
    </SiteFrame>
  );
}

/* ---- 카드 ---------------------------------------------------------------- */

export interface StayCardProps {
  stay: Stay;
  query?: StayQuery;
  /** 맨 아래 줄 끝(지도에서 보기 등) */
  action?: ReactNode;
  headingLevel?: 'h2' | 'h3';
  className?: string;
}

export function StayCard({ stay, query, action, headingLevel = 'h3', className }: StayCardProps) {
  const { wish, toggleWish } = useStayStore();
  const type = typeOf(stay.type);
  const range = query?.range;
  const total = range?.start && range.end ? quote(stay, range.start, range.end) : null;
  const badges = [
    stay.host.trusted && (
      <Badge key="trusted" size="sm">
        믿고 묵는 호스트
      </Badge>
    ),
    stay.listPrice && (
      <Badge key="sale" size="sm" color="error" variant="soft">
        특가
      </Badge>
    ),
  ].filter(Boolean);
  return (
    <ListingCard
      className={['stay-card', className].filter(Boolean).join(' ')}
      media={<ThumbArt tone={stay.tone} icon={type.icon} ratio="photo" iconSize={34} />}
      badges={badges.length ? badges : undefined}
      wish={{ pressed: wish.includes(stay.id), label: `${stay.title} 찜하기`, onToggle: () => toggleWish(stay.id) }}
      before={
        <span className="stay-card-meta">
          {type.label} · {regionLabel(stay.region)} {stay.area}
        </span>
      }
      title={stay.title}
      href={stayHref.detail(stay.id, query)}
      headingLevel={headingLevel}
      foot={
        <>
          <span className="stay-card-price">
            <ListingPrice price={stay.price} listPrice={stay.listPrice} rate />
            <span className="stay-card-per">/ 박</span>
          </span>
          {action}
        </>
      }
    >
      <ListingRating value={stay.rating} count={stay.reviews} />
      <span className="stay-card-meta">
        최대 {stay.guests}명 · 침실 {stay.bedrooms} · 침대 {stay.beds}
      </span>
      {total && (
        <span className="stay-card-total">
          {total.nights}박 합계 <strong>{won(total.subtotal)}</strong>
        </span>
      )}
    </ListingCard>
  );
}
