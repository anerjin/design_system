import { type Ref } from 'react';
import { Alert, Button, CountingNumber, FieldsetHint, Icon, type CalendarRange } from '@neowave/core';
import { won } from '../shared/format';
import { ListingPrice, ListingRating } from './listing-card';
import { addDays, dayText, startOfDay } from '../shared/time';
import { POLICIES, type Stay, type StayQuote, type StayRoom } from './stay-data';
import { StayDatesPicker, StayFieldButton, StayGuestsPicker, StayPanel, datesText, guestsText, type StayGuests } from './stay-fields';

/*
 * 숙소 상세의 예약 칸 — 넓을 때 옆에 붙어 있고, 좁을 때는 사진 아래로 내려온다(아래 예약 줄은 레이아웃이 그린다).
 *   1박 요금 · 평점 / 날짜 · 인원 칸(펼침 칸: 한 달 달력 · 인원) / 알림(고른 날에 예약이 있음) / 오류 /
 *   예약하기 → 결제 Modal(레이아웃) / 요금 풀이(평일 · 금토 · 청소비 · 수수료 · 합계 CountingNumber) / 무료 취소 기한.
 *   예약을 마치면 확정 Alert(예약 번호) + 다른 날짜 예약.
 */

export type StayBookPanel = 'dates' | 'guests';

export interface StayBookCardProps {
  id: string;
  stay: Stay;
  room: StayRoom;
  /** 가장 큰 객실의 인원 — 인원 칸의 상한 */
  maxGuests: number;
  range: CalendarRange;
  onRange: (range: CalendarRange) => void;
  guests: StayGuests;
  onGuests: (guests: StayGuests) => void;
  isBooked: (date: Date) => boolean;
  quote: StayQuote | null;
  panel: StayBookPanel | null;
  onPanel: (panel: StayBookPanel | null) => void;
  triggerRef: (panel: StayBookPanel) => (node: HTMLButtonElement | null) => void;
  /** 들어올 때 고른 날에 예약이 있었다 */
  notice: string | null;
  error: string | null;
  confirmed: { range: CalendarRange; number: string } | null;
  onBook: () => void;
  onBookAgain: () => void;
  ctaRef: Ref<HTMLButtonElement>;
}

export function StayBookCard({
  id,
  stay,
  room,
  maxGuests,
  range,
  onRange,
  guests,
  onGuests,
  isBooked,
  quote,
  panel,
  onPanel,
  triggerRef,
  notice,
  error,
  confirmed,
  onBook,
  onBookAgain,
  ctaRef,
}: StayBookCardProps) {
  const policy = POLICIES[stay.policy];
  const freeUntil = range.start ? addDays(range.start, -policy.days) : null;
  const toggle = (next: StayBookPanel) => onPanel(panel === next ? null : next);

  return (
    <section className="stay-detail-book" aria-labelledby={`${id}-book`}>
      <h2 id={`${id}-book`} className="nw-sr-only">
        예약
      </h2>
      <div className="stay-detail-book-price">
        <span className="stay-detail-book-rate">
          <ListingPrice key={room.id} price={room.price} listPrice={room.price === stay.price ? stay.listPrice : undefined} rate size="lg" />
          <span className="stay-detail-per">/ 박</span>
        </span>
        <ListingRating value={stay.rating} count={stay.reviews} />
      </div>

      <div className="stay-detail-book-fields">
        <StayFieldButton
          buttonRef={triggerRef('dates')}
          label="체크인 – 체크아웃"
          value={datesText(range)}
          icon="calendar"
          open={panel === 'dates'}
          controls={`${id}-book-dates`}
          invalid={!!error && !quote}
          describedBy={error ? `${id}-book-error` : undefined}
          onClick={() => toggle('dates')}
        />
        <StayPanel id={`${id}-book-dates`} open={panel === 'dates'} onClose={() => onPanel(null)} label="날짜 고르기">
          <StayDatesPicker months={1} size="sm" range={range} onChange={onRange} isBooked={isBooked} highlight={confirmed?.range} onDone={() => onPanel(null)} />
        </StayPanel>
        <StayFieldButton
          buttonRef={triggerRef('guests')}
          label="인원"
          value={guestsText({ ...guests, rooms: 1 })}
          icon="users"
          open={panel === 'guests'}
          controls={`${id}-book-guests`}
          onClick={() => toggle('guests')}
        />
        <StayPanel id={`${id}-book-guests`} open={panel === 'guests'} onClose={() => onPanel(null)} label="인원 고르기">
          <StayGuestsPicker value={guests} onChange={onGuests} maxGuests={maxGuests} hideRooms onDone={() => onPanel(null)} />
        </StayPanel>
      </div>

      {notice && !confirmed && (
        <Alert color="warning" icon={<Icon name="calendar" size={16} />} className="stay-detail-book-alert">
          {notice}
        </Alert>
      )}
      {error && (
        <FieldsetHint id={`${id}-book-error`} color="error" icon key={error}>
          {error}
        </FieldsetHint>
      )}

      {confirmed ? (
        <div className="stay-detail-book-done">
          <Alert color="success" icon={<Icon name="circle-check" size={16} />} className="stay-detail-book-alert">
            <strong>예약을 확정했어요</strong>
            <br />
            {datesText(confirmed.range)} · 예약 번호 {confirmed.number}
          </Alert>
          <Button variant="surface" className="module-fill" onClick={onBookAgain}>
            다른 날짜도 예약하기
          </Button>
        </div>
      ) : (
        <Button ref={ctaRef} color="primary" size="lg" className="module-fill stay-detail-cta" onClick={onBook}>
          {quote ? '예약하기' : '날짜를 고르고 예약하기'}
        </Button>
      )}

      {quote && !confirmed && (
        <dl className="stay-detail-quote" aria-label="요금 풀이">
          {quote.lines.map((line) => (
            <div key={line.price}>
              <dt>
                {won(line.price)} × {line.nights}박{line.weekend ? ' (금·토)' : ''}
              </dt>
              <dd>{won(line.price * line.nights)}</dd>
            </div>
          ))}
          {quote.cleaning > 0 && (
            <div>
              <dt>청소비</dt>
              <dd>{won(quote.cleaning)}</dd>
            </div>
          )}
          <div>
            <dt>서비스 수수료</dt>
            <dd>{won(quote.service)}</dd>
          </div>
          <div className="stay-detail-quote-total">
            <dt>합계</dt>
            <dd>
              <CountingNumber value={quote.total} format={{ style: 'currency', currency: 'KRW' }} locale="ko-KR" duration={450} />
            </dd>
          </div>
        </dl>
      )}

      {freeUntil && !confirmed && (
        <p className="stay-detail-book-note">
          <Icon name="shield-check" size={14} />
          {freeUntil >= startOfDay(Date.now()) ? `${dayText(freeUntil)}까지 무료 취소` : '지금 예약하면 전액 환불 기간이 지나 있어요'}
        </p>
      )}
    </section>
  );
}
