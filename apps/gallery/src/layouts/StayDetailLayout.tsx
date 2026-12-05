import './stay-detail.css';
import { useCallback, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Avatar, Badge, Breadcrumb, Button, Icon, Modal, type CalendarRange } from '@neowave/core';
import { CheckoutModule } from '../modules/CheckoutModule';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { formatNumber, won } from '../shared/format';
import { layoutPage, useHashParam } from '../shared/hash';
import { notify } from '../shared/toast';
import { ListingPrice, ListingRating } from './listing-card';
import { SectionNav, useSectionSpy } from './section-nav';
import { StayBookCard, type StayBookPanel } from './stay-detail-book';
import { StayAmenities, StayLocation, StayPhotoViewer, StayPhotos, StayPolicy, StayReviews, StayRooms } from './stay-detail-sections';
import {
  STAYS,
  addDays,
  dayText,
  describe,
  isAvailable,
  isBooked,
  nightPrice,
  nightsBetween,
  quote as quoteOf,
  regionLabel,
  roomsOf,
  stayById,
  toISO,
  typeOf,
  type Stay,
} from './stay-data';
import { StayDatesPicker, datesText, type StayGuests } from './stay-fields';
import { STAY_DETAIL_ID, StaySite, stayHref, useStayQuery, useStayStore } from './stay-site';

/*
 * 숙소 상세 (NW-L-STAY-DETAIL) — &stay=<id>(기본 애월 돌담 독채)에 숙소 찾기의 &dest · &in · &out · &adults · &children이 이어진다.
 *   머리(경로 · 제목 · 평점 · 공유 · 찜) · 사진(큰 1 + 작은 4 → 사진 Modal: core Carousel)
 *   본문: 구역 목차(section-nav: 소개 · 객실 · 편의시설 · 예약 가능일 · 후기 · 위치 · 취소 규정)
 *     소개(호스트 · 인원 · 설명) · 객실 유형(RadioGroup, 요금이 바뀐다) · 편의시설 · 규칙 ·
 *     예약 가능일(core Calendar 두 달 — 예약 찬 밤은 막고, 칸 아래 1박 요금, 체크아웃은 찬 날에도 된다) ·
 *     후기(RatingSummary로 거르기 · 항목 점수) · 위치(가짜 지도) · 취소 규정(체크인 기준 날짜로)
 *   옆 예약 칸(stay-detail-book, 붙어 있음): 날짜 · 인원 · 요금 풀이 · 예약하기 → CheckoutModule shipping={false} Modal.
 *     예약을 마치면 그 밤이 달력에서 막히고(내 예약은 칠해 둔다) 확정 Alert.
 *   1023px 이하: 예약 칸이 사진 아래로, 아래에 붙은 예약 줄(합계 · 예약하기).
 */

type SectionId = 'intro' | 'rooms' | 'amenities' | 'dates' | 'reviews' | 'location' | 'policy';
const SECTIONS: { id: SectionId; label: string }[] = [
  { id: 'intro', label: '소개' },
  { id: 'rooms', label: '객실' },
  { id: 'amenities', label: '편의시설' },
  { id: 'dates', label: '예약 가능일' },
  { id: 'reviews', label: '후기' },
  { id: 'location', label: '위치' },
  { id: 'policy', label: '취소 규정' },
];
const SECTION_IDS = SECTIONS.map((s) => s.id);

export function StayDetailLayout() {
  const stay = stayById(useHashParam('stay')) ?? STAYS[0];
  // 다른 숙소로 옮기면 상태를 모두 새로 — key로 다시 그린다
  return <StayDetail key={stay.id} stay={stay} />;
}

function StayDetail({ stay }: { stay: Stay }) {
  const uid = useId();
  const query = useStayQuery();
  const { wish, toggleWish } = useStayStore();
  const [announcement, announce] = useAnnouncer();
  const bodyRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const triggers = useRef<Partial<Record<StayBookPanel, HTMLButtonElement | null>>>({});
  const type = typeOf(stay.type);
  const rooms = useMemo(() => roomsOf(stay), [stay]);

  // 내가 이 화면에서 예약한 밤(ISO) — 달력에서 막힌다
  const [mine, setMine] = useState<Set<string>>(() => new Set());
  const booked = useCallback((date: Date) => isBooked(stay, date) || mine.has(toISO(date)), [stay, mine]);

  // 주소의 날짜가 이 숙소에서 비어 있지 않으면 비우고 알린다
  const [initial] = useState(() => {
    const { start, end } = query.range;
    if (start && end && !isAvailable(stay, start, end)) {
      return { range: { start: null, end: null } as CalendarRange, notice: `${datesText(query.range)}에는 이미 예약이 있어요. 다른 날짜를 골라 주세요.` };
    }
    return { range: query.range, notice: null };
  });
  const [range, setRange] = useState<CalendarRange>(initial.range);
  const [notice, setNotice] = useState<string | null>(initial.notice);
  const [guests, setGuests] = useState<StayGuests>({ ...query.guests, rooms: 1 });
  const people = guests.adults + guests.children;
  const [roomId, setRoomId] = useState(() => (rooms.find((r) => r.guests >= people) ?? rooms[0]).id);
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];

  const [panel, setPanel] = useState<StayBookPanel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [confirmed, setConfirmed] = useState<{ range: CalendarRange; number: string } | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);

  const sectionId = useCallback((id: SectionId) => `${uid}-${id}`, [uid]);
  const { active, jump } = useSectionSpy(bodyRef, SECTION_IDS, sectionId);

  const complete = !!(range.start && range.end);
  const quote = complete ? quoteOf(stay, range.start!, range.end!, room.price) : null;
  const wished = wish.includes(stay.id);

  const changeRange = (next: CalendarRange) => {
    setRange(next);
    setNotice(null);
    if (error && next.start && next.end) setError(null);
    if (next.start && next.end) announce(`${nightsBetween(next.start, next.end)}박, ${dayText(next.start)}부터 ${dayText(next.end)}까지`);
  };
  // 지금 객실에 다 못 묵으면 맞는 객실 중 가장 싼 것으로 바꾼다
  const changeGuests = (next: StayGuests) => {
    setGuests(next);
    if (error) setError(null);
    const count = next.adults + next.children;
    if (count > room.guests) {
      const fit = rooms.filter((r) => r.guests >= count).sort((a, b) => a.price - b.price)[0];
      if (fit) {
        setRoomId(fit.id);
        announce(`${count}명이 묵을 수 있는 ${fit.name}(으)로 바꿨어요. 1박 ${won(fit.price)}`);
      }
    }
  };
  const changeRoom = (id: string) => {
    setRoomId(id);
    const next = rooms.find((r) => r.id === id);
    if (next) announce(`${next.name}, 1박 ${won(next.price)}`);
  };

  const closePanel = (focus = true) => {
    const was = panel;
    setPanel(null);
    if (focus && was) requestAnimationFrame(() => triggers.current[was]?.focus());
  };

  const book = (from: 'card' | 'bar') => {
    const problem = !complete ? '체크인과 체크아웃 날짜를 골라 주세요.' : people > room.guests ? `${room.name}은(는) 최대 ${room.guests}명이에요. 인원이나 객실을 바꿔 주세요.` : null;
    setError(problem);
    if (problem) {
      announce(problem);
      if (from === 'bar') {
        jump(!complete ? 'dates' : 'rooms');
      } else {
        const target: StayBookPanel = !complete ? 'dates' : 'guests';
        setPanel(target);
        triggers.current[target]?.focus();
      }
      return;
    }
    setPanel(null);
    setCheckoutKey((k) => k + 1);
    setCheckout(true);
  };
  const closeCheckout = () => {
    setCheckout(false);
    requestAnimationFrame(() => (confirmed ? headingRef.current : ctaRef.current)?.focus());
  };

  const share = () => copyWithToast(`${window.location.origin}${window.location.pathname}${stayHref.detail(stay.id)}`, { ok: '숙소 링크를 복사했어요.' });

  const section = (id: SectionId, title: ReactNode, children: ReactNode, extra?: ReactNode) => (
    <section id={sectionId(id)} className="stay-detail-section" aria-labelledby={`${sectionId(id)}-h`}>
      <div className="stay-detail-section-head">
        <h2 id={`${sectionId(id)}-h`} tabIndex={-1}>
          {title}
        </h2>
        {extra}
      </div>
      {children}
    </section>
  );

  const searchQuery = { ...query, region: stay.region, range, guests: { ...guests, rooms: 1 } };

  return (
    <StaySite bodyRef={bodyRef}>
      <div className="stay-detail">
        <div className="stay-detail-body">
          <header className="stay-detail-head">
            <Breadcrumb
              size="sm"
              items={[
                { id: 'all', label: '숙소 찾기', href: stayHref.search(searchQuery) },
                { id: 'region', label: regionLabel(stay.region), href: stayHref.search({ ...searchQuery, region: stay.region }) },
                { id: 'here', label: stay.title },
              ]}
            />
            <div className="stay-detail-title-row">
              <div className="stay-detail-title">
                <h1 ref={headingRef} tabIndex={-1}>
                  {stay.title}
                </h1>
                <p className="stay-detail-meta">
                  <ListingRating value={stay.rating} count={stay.reviews} />
                  <span>
                    {type.label} · {regionLabel(stay.region)} {stay.area}
                  </span>
                  {stay.host.trusted && <Badge size="sm">믿고 묵는 호스트</Badge>}
                </p>
              </div>
              <div className="stay-detail-actions">
                <Button size="sm" variant="surface" leftIcon={<Icon name="share-2" size={14} />} onClick={share}>
                  공유
                </Button>
                <Button
                  size="sm"
                  variant="surface"
                  pressed={wished}
                  leftIcon={<Icon name="heart" size={14} />}
                  onClick={() => {
                    toggleWish(stay.id);
                    announce(wished ? '찜을 뺐어요.' : '찜했어요.');
                  }}
                >
                  {wished ? '찜함' : '찜'}
                </Button>
              </div>
            </div>
            <StayPhotos stay={stay} onOpen={setViewer} />
          </header>

          <aside className="stay-detail-aside">
            <StayBookCard
              id={uid}
              stay={stay}
              room={room}
              maxGuests={Math.max(...rooms.map((r) => r.guests))}
              range={range}
              onRange={changeRange}
              guests={guests}
              onGuests={changeGuests}
              isBooked={booked}
              quote={quote}
              panel={panel}
              onPanel={(next) => (next ? setPanel(next) : closePanel())}
              triggerRef={(p) => (node) => (triggers.current[p] = node)}
              notice={notice}
              error={error}
              confirmed={confirmed}
              onBook={() => book('card')}
              onBookAgain={() => {
                setConfirmed(null);
                setRange({ start: null, end: null });
                setPanel('dates');
                triggers.current.dates?.focus();
              }}
              ctaRef={ctaRef}
            />
          </aside>

          <div className="stay-detail-main">
            <SectionNav
              label="숙소 정보"
              items={SECTIONS.map((s) => ({ id: s.id, label: s.label, extra: s.id === 'reviews' ? formatNumber(stay.reviews) : undefined }))}
              active={active}
              href={(id) => layoutPage(STAY_DETAIL_ID, { stay: stay.id, section: id })}
              onJump={jump}
            />

            {section(
              'intro',
              `${stay.host.name}님의 ${type.label}`,
              <>
                <div className="stay-detail-host">
                  <Avatar size="md" initials={stay.host.name.slice(0, 1)} alt="" />
                  <span className="stay-detail-host-text">
                    <strong>호스트 {stay.host.name}님</strong>
                    <span className="stay-detail-muted">
                      호스팅 {stay.host.years}년째 · 응답률 {96 + (stay.host.years % 4)}% · 보통 1시간 안에 답장
                    </span>
                  </span>
                  {stay.host.trusted && (
                    <Badge size="sm" variant="outline" color="success">
                      <Icon name="badge-check" size={12} />
                      믿고 묵는 호스트
                    </Badge>
                  )}
                </div>
                <ul className="stay-detail-facts">
                  <li>
                    <Icon name="users" size={18} />
                    최대 {stay.guests}명
                  </li>
                  <li>
                    <Icon name="door-open" size={18} />
                    침실 {stay.bedrooms}
                  </li>
                  <li>
                    <Icon name="bed-double" size={18} />
                    침대 {stay.beds}
                  </li>
                  <li>
                    <Icon name="bath" size={18} />
                    욕실 {stay.baths}
                  </li>
                </ul>
                <p className="stay-detail-text">{describe(stay)}</p>
              </>,
            )}

            {section(
              'rooms',
              '객실 유형',
              <StayRooms rooms={rooms} value={room.id} onChange={changeRoom} people={people} name={`${uid}-room`} />,
              <span className="stay-detail-muted">게스트 {people}명 기준</span>,
            )}

            {section('amenities', '편의시설', <StayAmenities stay={stay} />)}

            {section(
              'dates',
              complete ? `${nightsBetween(range.start!, range.end!)}박 · ${regionLabel(stay.region)} ${stay.area}` : '예약 가능일',
              <div className="stay-detail-dates">
                <StayDatesPicker
                  range={range}
                  onChange={changeRange}
                  isBooked={booked}
                  highlight={confirmed?.range}
                  renderDay={(date) => (booked(date) ? null : <span className="stay-detail-day-price">{(nightPrice(room.price, date) / 10000).toFixed(1)}</span>)}
                />
                <p className="stay-detail-legend">
                  <span>
                    <s>12</s> 예약 마감
                  </span>
                  <span>칸 아래 숫자는 1박 요금(만 원) · 금·토요일 밤은 20% 더</span>
                </p>
              </div>,
            )}

            {section('reviews', `후기 ${formatNumber(stay.reviews)}개`, <StayReviews stay={stay} />)}
            {section('location', '위치', <StayLocation stay={stay} />)}
            {section('policy', '취소 규정', <StayPolicy stay={stay} checkIn={range.start} total={quote?.total ?? null} />)}
          </div>
        </div>

        {/* 좁을 때만 보이는 아래 예약 줄 */}
        <div className="stay-detail-bar">
          {quote && !confirmed ? (
            <span className="stay-detail-bar-sum">
              <strong>{won(quote.total)}</strong>
              <span className="stay-detail-muted">{datesText(range)}</span>
            </span>
          ) : (
            <span className="stay-detail-bar-sum">
              <span>
                <ListingPrice price={room.price} />
                <span className="stay-detail-per"> / 박</span>
              </span>
              <span className="stay-detail-muted">{confirmed ? '예약을 확정했어요' : '날짜를 골라 주세요'}</span>
            </span>
          )}
          {!confirmed && (
            <Button color="primary" className="stay-detail-bar-cta" onClick={() => book('bar')}>
              예약하기
            </Button>
          )}
        </div>
      </div>

      <StayPhotoViewer stay={stay} open={viewer !== null} start={viewer ?? 0} onClose={() => setViewer(null)} />

      <Modal open={checkout} onClose={closeCheckout} size="lg" title="숙소 예약">
        {quote && range.start && range.end && (
          <CheckoutModule
            key={checkoutKey}
            shipping={false}
            subtotalLabel="숙박 요금"
            items={[
              {
                id: room.id,
                name: `${stay.title} · ${room.name}`,
                detail: `${dayText(range.start)} → ${dayText(range.end)} · ${quote.nights}박 · 게스트 ${people}명`,
                price: quote.subtotal,
                icon: type.icon,
              },
              ...(quote.cleaning ? [{ id: 'cleaning', name: '청소비', detail: '한 번', price: quote.cleaning, icon: 'sparkles' as const }] : []),
              { id: 'service', name: '서비스 수수료', detail: '숙박 요금의 10%', price: quote.service, icon: 'shield-check' },
            ]}
            coupons={{ STAY10: 0.1 }}
            couponHint="STAY10"
            doneTitle="예약을 확정했어요"
            doneActions={
              <div className="stay-detail-done">
                <Button variant="surface" size="sm" onClick={closeCheckout}>
                  닫기
                </Button>
                <Button as="a" variant="outline" size="sm" href={stayHref.search({ ...searchQuery, range: { start: null, end: null } })}>
                  다른 숙소 둘러보기
                </Button>
              </div>
            }
            onComplete={(order) => {
              const nights = new Set(mine);
              for (let d = range.start!; d < range.end!; d = addDays(d, 1)) nights.add(toISO(d));
              setMine(nights);
              setConfirmed({ range, number: order.orderId });
              setNotice(null);
              notify.success(`${stay.title} ${datesText(range)} 예약을 확정했어요.`);
              announce('예약을 확정했어요. 그 날짜는 달력에서 막혔어요.');
            }}
          />
        )}
      </Modal>
      <LiveRegion message={announcement} />
    </StaySite>
  );
}
