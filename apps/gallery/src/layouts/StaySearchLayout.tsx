import './stay-search.css';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button, EmptyState, FieldsetHint, Icon, Radio, RadioGroup, Skeleton } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { useHashParam } from '../shared/hash';
import { scrollBehavior } from '../shared/motion';
import { CatalogBrowse, CatalogFilterChecks, CatalogFilterGroup, CatalogFilterRange, CatalogFilters, type CatalogChip } from './catalog-browse';
import { SiteHero } from './site-frame';
import { AMENITIES, REGIONS, STAY_TYPES, STAYS, isAvailable, nightsBetween, regionLabel, type Stay, type StayAmenity, type StayType } from './stay-data';
import { StayDatesPicker, StayFieldButton, StayGuestsPicker, StayPanel, datesText, guestsText } from './stay-fields';
import { StayMap } from './stay-search-map';
import { StayCard, StaySite, stayHref, useStayQuery, useStayStore, type StayQuery } from './stay-site';

/*
 * 숙소 찾기 (NW-L-STAY-SEARCH) — 여행·숙소 사이트의 첫 화면.
 *   소개 띠 안 검색 줄: 여행지 · 체크인–체크아웃(core Calendar 두 달) · 인원(성인 · 어린이 · 객실) · 검색.
 *     칸을 누르면 그 아래로 펼쳐지고(stay-fields), 검색을 눌러야 주소(&dest · &in · &out · &adults …)와 결과가 바뀐다.
 *   목록(catalog-browse: 필터 서랍 · 정렬 · 칩 · 카드 · 더 보기) | 가짜 지도(stay-search-map: 요금 핀 · 미리보기).
 *     카드에 포인터·포커스 → 핀이 떠오르고, 핀을 누르면 목록의 그 카드가 표시되며 보이는 곳으로 온다.
 *     좁으면(컨테이너 860px 이하) 목록과 지도 중 하나만 — 아래 떠 있는 버튼으로 바꾼다.
 *   필터: 1박 요금 상한 · 숙소 유형 · 편의시설 · 평점. 날짜에 예약이 찼거나 인원이 넘는 숙소는 빠진다(개수에 표시).
 *   상태: 찾는 중(카드 Skeleton · 지도 Loading), 결과 없음(날짜 · 필터 · 찜에 따라 다른 EmptyState), 검색 줄 오류.
 */

type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'reviews';
type Panel = 'dest' | 'dates' | 'guests';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recommended', label: '추천순' },
  { value: 'price-asc', label: '낮은 가격순' },
  { value: 'price-desc', label: '높은 가격순' },
  { value: 'rating', label: '평점순' },
  { value: 'reviews', label: '후기 많은 순' },
];
const SORT_BY: Record<Sort, (a: Stay, b: Stay) => number> = {
  recommended: (a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  reviews: (a, b) => b.reviews - a.reviews,
};
const FILTER_AMENITIES: StayAmenity[] = ['wifi', 'parking', 'kitchen', 'pool', 'washer', 'pet', 'bbq', 'view'];
const PRICE_MIN = 60000;
const PRICE_MAX = 260000;
const RATINGS = [
  { value: 0, label: '전체' },
  { value: 4.8, label: '4.8 이상' },
  { value: 4.5, label: '4.5 이상' },
];
const MAX_NIGHTS = 30;
const PAGE = 6;

interface Filters {
  types: StayType[];
  amenities: StayAmenity[];
  maxPrice: number;
  minRating: number;
}
const NO_FILTERS: Filters = { types: [], amenities: [], maxPrice: PRICE_MAX, minRating: 0 };

export function StaySearchLayout() {
  const id = useId();
  const query = useStayQuery();
  const viewParam = useHashParam('view');
  const { wish } = useStayStore();
  const [announcement, announce] = useAnnouncer();

  // 검색 줄 — 검색을 눌러야 주소에 실린다
  const [draft, setDraft] = useState<StayQuery>(query);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const triggers = useRef<Partial<Record<Panel, HTMLButtonElement | null>>>({});
  const loadingTimer = useRef(0);
  useEffect(() => setDraft(query), [query]);
  useEffect(() => () => window.clearTimeout(loadingTimer.current), []);

  // 목록
  const [wishOnly, setWishOnly] = useState(viewParam === 'wish');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('recommended');
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setWishOnly(viewParam === 'wish'), [viewParam]);

  // 목록 ↔ 지도
  const [active, setActive] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');
  const switchRef = useRef<HTMLButtonElement>(null);
  const narrow = () => !!switchRef.current && getComputedStyle(switchRef.current).display !== 'none';

  const { start, end } = query.range;
  const people = query.guests.adults + query.guests.children;
  const inRegion = useMemo(() => STAYS.filter((stay) => stay.region === query.region), [query.region]);
  /** 날짜 · 인원이 맞는 숙소 — 필터 개수는 이것으로 센다 */
  const open = useMemo(
    () => inRegion.filter((stay) => stay.guests >= people && stay.bedrooms >= query.guests.rooms && (!start || !end || isAvailable(stay, start, end))),
    [inRegion, people, query.guests.rooms, start, end],
  );
  const pool = wishOnly ? open.filter((stay) => wish.includes(stay.id)) : open;
  const results = useMemo(
    () =>
      pool
        .filter(
          (stay) =>
            (!filters.types.length || filters.types.includes(stay.type)) &&
            filters.amenities.every((a) => stay.amenities.includes(a)) &&
            stay.price <= filters.maxPrice &&
            stay.rating >= filters.minRating,
        )
        .sort(SORT_BY[sort]),
    [pool, filters, sort],
  );
  const closed = inRegion.length - open.length;

  const update = (next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }));
    setShown(PAGE);
  };

  /* ---- 검색 줄 ---------------------------------------------------------- */
  const togglePanel = (next: Panel) => setPanel((current) => (current === next ? null : next));
  const closePanel = () => {
    const was = panel;
    setPanel(null);
    if (was) requestAnimationFrame(() => triggers.current[was]?.focus());
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const r = draft.range;
    const error = r.start && !r.end ? '체크아웃 날짜를 골라 주세요.' : r.start && r.end && nightsBetween(r.start, r.end) > MAX_NIGHTS ? `${MAX_NIGHTS}박까지 찾을 수 있어요.` : null;
    setDateError(error);
    if (error) {
      setPanel('dates');
      triggers.current.dates?.focus();
      announce(error);
      return;
    }
    setPanel(null);
    setSelected(null);
    setShown(PAGE);
    setLoading(true);
    window.location.hash = stayHref.search(draft, wishOnly ? { view: 'wish' } : {});
    window.clearTimeout(loadingTimer.current);
    loadingTimer.current = window.setTimeout(() => setLoading(false), 650);
  };
  // 결과가 바뀌어 다 불러오면 알린다
  useEffect(() => {
    if (!loading) announce(`${regionLabel(query.region)} 숙소 ${results.length}곳`);
  }, [loading]);

  /* ---- 목록 ↔ 지도 ------------------------------------------------------ */
  const cardId = (stayId: string) => `${id}-stay-${stayId}`;
  const selectOnMap = (stayId: string | null) => {
    setSelected(stayId);
    if (!stayId) return;
    const index = results.findIndex((stay) => stay.id === stayId);
    if (index >= shown) setShown(Math.ceil((index + 1) / PAGE) * PAGE);
    if (!narrow()) requestAnimationFrame(() => document.getElementById(cardId(stayId))?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() }));
    announce(`${STAYS.find((s) => s.id === stayId)?.title}을(를) 골랐어요.`);
  };
  const showOnMap = (stayId: string) => {
    setSelected(stayId);
    if (narrow()) setView('map');
  };

  /* ---- 필터 ------------------------------------------------------------- */
  const countOf = (test: (stay: Stay) => boolean) => pool.filter(test).length;
  const chips: CatalogChip[] = [
    ...(wishOnly ? [{ key: 'wish', label: '찜한 숙소', clear: () => setWishOnly(false) }] : []),
    ...filters.types.map((type) => ({ key: type, label: STAY_TYPES.find((t) => t.id === type)!.label, clear: () => update({ types: filters.types.filter((x) => x !== type) }) })),
    ...filters.amenities.map((a) => ({ key: a, label: AMENITIES.find((x) => x.id === a)!.label, clear: () => update({ amenities: filters.amenities.filter((x) => x !== a) }) })),
    ...(filters.maxPrice < PRICE_MAX ? [{ key: 'price', label: `1박 ${won(filters.maxPrice)} 이하`, clear: () => update({ maxPrice: PRICE_MAX }) }] : []),
    ...(filters.minRating ? [{ key: 'rating', label: `평점 ${filters.minRating} 이상`, clear: () => update({ minRating: 0 }) }] : []),
  ];
  const filterPanel = (where: 'side' | 'drawer') => (
    <CatalogFilters>
      <CatalogFilterRange
        id={`${id}-${where}-price`}
        label="1박 요금"
        valueText={filters.maxPrice >= PRICE_MAX ? '제한 없음' : `${won(filters.maxPrice)} 이하`}
        ends={[won(PRICE_MIN), `${won(PRICE_MAX)}+`]}
        min={PRICE_MIN}
        max={PRICE_MAX}
        step={10000}
        value={filters.maxPrice}
        onChange={(maxPrice) => update({ maxPrice })}
      />
      <CatalogFilterChecks
        legend="숙소 유형"
        options={STAY_TYPES.map((t) => ({ value: t.id, label: t.label, count: countOf((s) => s.type === t.id) }))}
        value={filters.types}
        onChange={(types) => update({ types })}
      />
      <CatalogFilterChecks
        legend="편의시설"
        options={FILTER_AMENITIES.map((a) => ({ value: a, label: AMENITIES.find((x) => x.id === a)!.label, count: countOf((s) => s.amenities.includes(a)) }))}
        value={filters.amenities}
        onChange={(amenities) => update({ amenities })}
      />
      <CatalogFilterGroup legend="평점">
        {RATINGS.map((rating) => (
          <Radio
            key={rating.value}
            name={`${id}-${where}-rating`}
            value={String(rating.value)}
            label={rating.label}
            checked={filters.minRating === rating.value}
            onChange={() => update({ minRating: rating.value })}
          />
        ))}
      </CatalogFilterGroup>
    </CatalogFilters>
  );

  /* ---- 비었을 때 --------------------------------------------------------- */
  const otherWish = REGIONS.filter((r) => r.id !== query.region)
    .map((r) => ({ ...r, n: STAYS.filter((s) => s.region === r.id && wish.includes(s.id)).length }))
    .filter((r) => r.n > 0);
  const empty = (clearAll: () => void) => {
    if (loading) {
      return (
        <ul className="stay-search-skeletons" aria-label="숙소를 찾는 중">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i}>
              <Skeleton style={{ aspectRatio: '4 / 3', width: '100%' }} />
              <Skeleton style={{ height: 14, width: '70%' }} />
              <Skeleton style={{ height: 12, width: '45%' }} />
            </li>
          ))}
        </ul>
      );
    }
    if (wishOnly && !pool.length) {
      return (
        <EmptyState
          size="lg"
          role="status"
          icon={<Icon name="heart" />}
          title={`${regionLabel(query.region)}에 찜한 숙소가 없어요`}
          description={otherWish.length ? '다른 여행지에 찜해 둔 숙소가 있어요.' : '카드의 하트를 누르면 여기에 모아 둡니다.'}
          actions={
            <>
              {otherWish.map((r) => (
                <Button key={r.id} as="a" size="sm" variant="outline" href={stayHref.search({ ...query, region: r.id }, { view: 'wish' })}>
                  {r.label} {r.n}곳 보기
                </Button>
              ))}
              <Button size="sm" variant="surface" onClick={clearAll}>
                모든 숙소 보기
              </Button>
            </>
          }
        />
      );
    }
    if (!open.length) {
      return (
        <EmptyState
          size="lg"
          role="status"
          icon={<Icon name="calendar" />}
          title="이 날짜 · 인원에 맞는 숙소가 없어요"
          description={`${regionLabel(query.region)} 숙소 ${inRegion.length}곳이 모두 예약이 찼거나 ${people}명이 묵기 어려워요.`}
          actions={
            <>
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  setPanel('dates');
                  triggers.current.dates?.focus();
                }}
              >
                날짜 바꾸기
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPanel('guests');
                  triggers.current.guests?.focus();
                }}
              >
                인원 바꾸기
              </Button>
            </>
          }
        />
      );
    }
    return (
      <EmptyState
        size="lg"
        role="status"
        icon={<Icon name="search-x" />}
        title="조건에 맞는 숙소가 없어요"
        description="필터를 줄이거나 요금 상한을 올려 보세요."
        actions={
          <Button size="sm" variant="surface" onClick={clearAll}>
            필터 지우기
          </Button>
        }
      />
    );
  };

  const regionName = regionLabel(draft.region);

  return (
    <StaySite current={wishOnly ? 'wish' : 'search'}>
      <div className="stay-search" data-view={view}>
        <SiteHero eyebrow="NEOWAVE STAY" title="어디로 떠나세요?" lead={`여행지 ${REGIONS.length}곳 · 숙소 ${STAYS.length}곳 · 날짜와 인원에 맞는 곳만 보여 드려요`}>
          <form className="stay-search-bar" role="search" aria-label="숙소 검색" onSubmit={submit} noValidate>
            <div className="stay-search-fields">
              <StayFieldButton
                buttonRef={(node) => (triggers.current.dest = node)}
                label="여행지"
                value={regionName}
                icon="map-pin"
                open={panel === 'dest'}
                controls={`${id}-dest`}
                onClick={() => togglePanel('dest')}
              />
              <StayFieldButton
                buttonRef={(node) => (triggers.current.dates = node)}
                label="체크인 – 체크아웃"
                value={datesText(draft.range)}
                icon="calendar"
                open={panel === 'dates'}
                controls={`${id}-dates`}
                invalid={!!dateError}
                describedBy={dateError ? `${id}-date-error` : undefined}
                onClick={() => togglePanel('dates')}
              />
              <StayFieldButton
                buttonRef={(node) => (triggers.current.guests = node)}
                label="인원"
                value={guestsText(draft.guests)}
                icon="users"
                open={panel === 'guests'}
                controls={`${id}-guests`}
                onClick={() => togglePanel('guests')}
              />
              <Button type="submit" color="primary" className="stay-search-submit" leftIcon={<Icon name="search" size={16} />} loading={loading}>
                검색
              </Button>
            </div>
            {dateError && (
              <FieldsetHint id={`${id}-date-error`} color="error" icon key={dateError}>
                {dateError}
              </FieldsetHint>
            )}
            <StayPanel id={`${id}-dest`} open={panel === 'dest'} onClose={closePanel} label="여행지 고르기">
              <div className="stay-search-regions">
                <RadioGroup label="여행지" name={`${id}-region`} value={draft.region} inline onChange={(e) => setDraft((d) => ({ ...d, region: e.target.value as StayQuery['region'] }))}>
                  {REGIONS.map((r) => (
                    <Radio key={r.id} value={r.id} variant="chip" label={`${r.label} · ${STAYS.filter((s) => s.region === r.id).length}곳`} description={r.lead} />
                  ))}
                </RadioGroup>
                <Button size="sm" color="primary" onClick={closePanel}>
                  완료
                </Button>
              </div>
            </StayPanel>
            <StayPanel id={`${id}-dates`} open={panel === 'dates'} onClose={closePanel} label="날짜 고르기">
              <StayDatesPicker
                range={draft.range}
                onChange={(range) => {
                  setDraft((d) => ({ ...d, range }));
                  if (dateError && range.start && range.end) setDateError(null);
                }}
                onDone={closePanel}
              />
            </StayPanel>
            <StayPanel id={`${id}-guests`} open={panel === 'guests'} onClose={closePanel} label="인원 고르기">
              <div className="stay-search-guests">
                <StayGuestsPicker value={draft.guests} onChange={(guests) => setDraft((d) => ({ ...d, guests }))} onDone={closePanel} />
              </div>
            </StayPanel>
          </form>
        </SiteHero>

        <div className="stay-search-main">
          <div className="stay-search-list">
            <CatalogBrowse
              label="숙소 목록"
              minItemWidth="210px"
              filters={filterPanel}
              chips={chips}
              onClearFilters={() => {
                update(NO_FILTERS);
                setWishOnly(false);
              }}
              total={loading ? 0 : results.length}
              countLabel={(n) =>
                loading ? (
                  '숙소를 찾는 중…'
                ) : (
                  <>
                    {regionLabel(query.region)} 숙소 <strong>{n}</strong>곳{closed > 0 && <span className="stay-search-closed"> · 예약이 찼거나 인원이 맞지 않는 {closed}곳 제외</span>}
                  </>
                )
              }
              showLabel={(n) => `숙소 ${n}곳 보기`}
              toolbar={
                <Button size="sm" variant="surface" pressed={wishOnly} leftIcon={<Icon name="heart" size={14} />} onClick={() => {
                    setWishOnly((on) => !on);
                    setShown(PAGE);
                  }}>
                  찜 {wish.length}
                </Button>
              }
              sort={{ value: sort, options: SORTS, onChange: setSort }}
              items={loading ? [] : results.slice(0, shown)}
              getKey={(stay) => stay.id}
              renderItem={(stay) => (
                <div
                  id={cardId(stay.id)}
                  className="stay-search-item"
                  data-active={active === stay.id ? '' : undefined}
                  data-selected={selected === stay.id ? '' : undefined}
                  onPointerEnter={() => setActive(stay.id)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(stay.id)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActive(null);
                  }}
                >
                  <StayCard
                    stay={stay}
                    query={query}
                    action={
                      <Button
                        size="xs"
                        variant="ghost"
                        shape="circle"
                        className="stay-search-locate"
                        aria-label={`${stay.title} 지도에서 보기`}
                        aria-pressed={selected === stay.id}
                        onClick={() => showOnMap(stay.id)}
                      >
                        <Icon name="map-pin" size={14} />
                      </Button>
                    }
                  />
                </div>
              )}
              pageSize={PAGE}
              onMore={() => setShown((n) => n + PAGE)}
              empty={empty}
            />
          </div>
          <div className="stay-search-map-col">
            <StayMap
              region={query.region}
              stays={loading ? [] : results}
              query={query}
              active={active}
              selected={selected}
              onSelect={selectOnMap}
              onHover={setActive}
              loading={loading}
            />
          </div>
        </div>

        <Button
          ref={switchRef}
          color="primary"
          className="stay-search-switch"
          leftIcon={<Icon name={view === 'list' ? 'map' : 'list'} size={16} />}
          onClick={() => setView((v) => (v === 'list' ? 'map' : 'list'))}
        >
          {view === 'list' ? '지도 보기' : `목록 보기 · ${results.length}곳`}
        </Button>
        <LiveRegion message={announcement} />
      </div>
    </StaySite>
  );
}
