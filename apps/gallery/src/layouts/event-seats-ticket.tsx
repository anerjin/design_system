import { type CSSProperties } from 'react';
import { Badge, DescriptionList } from '@neowave/core';
import { DEMO_HALL, gradeOf, seatIndex, seatName, type Seat } from '../modules/seat-hall';
import { clock } from '../shared/time';
import { SHOW, dayText, type Booking } from './event-seats-data';
import { LandingSiteQr } from './landing-site-qr';

/*
 * 공연 예매를 마친 뒤의 모바일 티켓 — 좌석 한 개에 한 장. 왼쪽은 공연 · 날짜 · 시간 · 좌석, 오른쪽 떼는 쪽은 입장 코드.
 * 두 쪽 사이는 점선과 위아래 반원 홈(event-seats.css). 입장 코드 그림은 랜딩의 가짜 QR(landing-site-qr — 읽히지 않는다).
 */

const INDEX = seatIndex(DEMO_HALL);

export function EventTickets({ booking }: { booking: Booking }) {
  const seats = booking.seats.map((id) => INDEX.get(id)).filter((seat): seat is Seat => !!seat);
  return (
    <ul className="event-seats-tickets" aria-label={`모바일 티켓 ${seats.length}장`}>
      {seats.map((seat, index) => (
        <li key={seat.id} className="event-seats-ticket" style={{ '--_i': index } as CSSProperties}>
          <div className="event-seats-ticket-main">
            <p className="event-seats-ticket-kind">
              {SHOW.kind} · {SHOW.venue}
            </p>
            <strong className="event-seats-ticket-title">{SHOW.title}</strong>
            <DescriptionList
              layout="side"
              size="sm"
              className="event-seats-ticket-facts"
              items={[
                { key: 'day', label: '날짜', value: dayText(booking.perf.at) },
                { key: 'time', label: '시간', value: clock(booking.perf.at) },
                {
                  key: 'seat',
                  label: '좌석',
                  value: (
                    <span className="event-seats-ticket-seat">
                      {seatName(DEMO_HALL, seat)}
                      <Badge size="sm" variant="outline">
                        {gradeOf(DEMO_HALL, seat.grade).name}
                      </Badge>
                    </span>
                  ),
                  emphasis: true,
                },
              ]}
            />
          </div>
          <div className="event-seats-ticket-stub">
            <LandingSiteQr seed={`${booking.id}-${seat.id}`} className="event-seats-ticket-qr" />
            <span className="event-seats-ticket-code">
              입장 코드 {booking.id.slice(-5)}-{index + 1}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
