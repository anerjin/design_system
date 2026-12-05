import './event-seats.css';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Badge, Button, Calendar, CountdownTimer, DescriptionList, Icon, Modal, Radio, RadioGroup, Steps } from '@neowave/core';
import { CheckoutModule, type CheckoutOrder } from '../modules/CheckoutModule';
import { SeatPickerModule } from '../modules/SeatPickerModule';
import { DEMO_HALL, gradeOf, seatIndex, seatListText, sortSeats } from '../modules/seat-hall';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { won } from '../shared/format';
import { layoutPage } from '../shared/hash';
import { clock, useNow } from '../shared/time';
import {
  EVENT_SEATS_ID,
  HOLD_MINUTES,
  SEASON_END,
  SEASON_START,
  SEASON_TEXT,
  SHOW,
  STATE_LABEL,
  TOTAL_SEATS,
  addDays,
  dayText,
  performanceById,
  performanceState,
  performancesOn,
  soldFor,
  type Booking,
  type Performance,
} from './event-seats-data';
import { EventTickets } from './event-seats-ticket';
import { SiteFrame } from './site-frame';
import { ThumbArt } from './thumb-art';

/*
 * 공연 예매 — 공연 한 편의 날짜 · 회차를 고르고, 좌석을 고르고, 잡아 둔 시간 안에 결제한다.
 *   공연 머리(포스터 · 이름 · 장소 · 기간 · 관람 시간 · 등급별 가격) / 단계(Steps)
 *   1 날짜 · 회차: core Calendar(쉬는 날 · 마감 · 매진인 날은 못 고름, 매진 임박 표시) + 회차 카드(시간 · 출연 · 남은 좌석)
 *   2 좌석: NW-M-SEAT-PICKER(회차마다 팔린 좌석) → 'n석 결제하기'로 좌석을 HOLD_MINUTES분 잡는다(CountdownTimer).
 *     잡는 동안 배치도는 잠기고, 옆 칸에서 결제 계속하기 · 좌석 풀기. 시간이 지나면 풀고 경고를 띄운다.
 *   3 결제: CheckoutModule(shipping={false}) Modal — 위에 남은 시간
 *   4 예매 완료: 좌석마다 모바일 티켓, 예매 번호 복사, 다른 회차 예매. 예매한 좌석은 그 회차에서 팔린 좌석이 된다.
 *   옆 칸(예매 정보)은 860px 이하에서 아래로 간다.
 */

type Step = 'date' | 'seats' | 'done';

const INDEX = seatIndex(DEMO_HALL);
const EMPTY: ReadonlySet<string> = new Set();
const STEPS = ['날짜 · 회차', '좌석', '결제', '예매 완료'];

export function EventSeatsLayout() {
  const uid = useId();
  const now = useNow();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<Step>('date');
  /** 이 데모에서 예매한 좌석 — 회차 id → 좌석 */
  const [taken, setTaken] = useState<Record<string, string[]>>({});
  const [perfId, setPerfId] = useState<string | null>(null);
  const [seats, setSeats] = useState<string[]>([]);
  /** 좌석을 잡아 둔 끝 시각 */
  const [hold, setHold] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [message, announce] = useAnnouncer();

  const soldOf = (perf: Performance): ReadonlySet<string> => {
    const extra = taken[perf.id];
    return extra?.length ? new Set([...soldFor(perf), ...extra]) : soldFor(perf);
  };
  const stateOf = (perf: Performance) => performanceState(perf, TOTAL_SEATS - soldOf(perf).size, now);
  const bookable = (perf: Performance) => {
    const state = stateOf(perf);
    return state === 'open' || state === 'few';
  };

  // 처음 고른 날 — 예매할 수 있는 회차가 있는 첫날
  const [day, setDay] = useState<Date>(() => {
    for (let d = SEASON_START; d <= SEASON_END; d = addDays(d, 1)) if (performancesOn(d).some(bookable)) return d;
    return SEASON_START;
  });

  const perf = useMemo(() => (perfId ? performanceById(perfId) : undefined), [perfId]);
  // 회차나 예매한 좌석이 바뀔 때만 새 Set(배치도의 남은 좌석 계산이 이것에 매여 있다)
  const sold = useMemo(() => (perf ? soldOf(perf) : EMPTY), [perf, taken]);
  const dayPerfs = performancesOn(day);
  const total = seats.reduce((sum, id) => {
    const seat = INDEX.get(id);
    return seat ? sum + gradeOf(DEMO_HALL, seat.grade).price : sum;
  }, 0);
  const cast = perf ? `${perf.cast.keeper} · ${perf.cast.girl}` : '';
  const current = step === 'done' ? 3 : step === 'seats' ? (hold !== null ? 2 : 1) : 0;

  const focusHeading = () => requestAnimationFrame(() => headingRef.current?.focus());
  const go = (next: Step) => {
    setStep(next);
    focusHeading();
  };

  /* ---- 좌석 잡기 ------------------------------------------------------------------ */

  const expire = () => {
    setHold(null);
    setCheckout(false);
    setExpired(true);
    announce(`결제 시간 ${HOLD_MINUTES}분이 지나 좌석을 풀었어요.`);
    focusHeading();
  };

  useEffect(() => {
    if (hold === null) return;
    const timer = window.setTimeout(expire, Math.max(0, hold - Date.now()));
    return () => window.clearTimeout(timer);
  }, [hold]); // 잡은 시각이 바뀔 때만 다시 건다

  const startHold = (ids: string[]) => {
    if (!ids.length) return;
    setHold(Date.now() + HOLD_MINUTES * 60000);
    setExpired(false);
    setCheckoutKey((key) => key + 1);
    setCheckout(true);
    announce(`좌석 ${ids.length}개를 ${HOLD_MINUTES}분 동안 잡아 뒀어요.`);
  };
  const release = () => {
    setHold(null);
    announce('좌석을 풀었어요. 다시 고를 수 있어요.');
    focusHeading();
  };
  const closeCheckout = () => {
    setCheckout(false);
    // 결제를 마쳤으면 티켓으로, 아직이면 잡아 둔 좌석 칸으로
    requestAnimationFrame(() => (holdRef.current ?? headingRef.current)?.focus());
  };
  const complete = (order: CheckoutOrder) => {
    if (!perf) return;
    const ids = sortSeats(DEMO_HALL, seats);
    setBooking({ id: order.orderId, perf, seats: ids, total: order.total, at: Date.now() });
    setTaken((current) => ({ ...current, [perf.id]: [...(current[perf.id] ?? []), ...ids] }));
    setHold(null);
    setSeats([]);
    setStep('done');
    announce(`예매를 마쳤어요. 예매 번호 ${order.orderId}.`);
  };

  /* ---- 날짜 · 회차 ----------------------------------------------------------------- */

  const pickDay = (next: Date) => {
    setDay(next);
    setPerfId(null);
    setSeats([]);
  };
  const pickPerf = (id: string) => {
    if (id === perfId) return;
    setPerfId(id);
    setSeats([]);
    setExpired(false);
  };
  const again = () => {
    setBooking(null);
    setPerfId(null);
    setExpired(false);
    go('date');
  };

  const dayNote = (date: Date): ReactNode => {
    const perfs = performancesOn(date);
    if (!perfs.length) return null;
    const states = perfs.map(stateOf);
    if (states.every((state) => state === 'soldout')) return <span className="event-seats-day-note">매진</span>;
    if (states.some((state) => state === 'few')) return <span className="event-seats-day-note">임박</span>;
    return null;
  };

  /* ---- 화면 ----------------------------------------------------------------------- */

  const stepHead = (title: string, extra?: ReactNode) => (
    <div className="event-seats-step-head">
      <h2 id={`${uid}-step`} ref={headingRef} tabIndex={-1}>
        {title}
      </h2>
      {extra}
    </div>
  );

  return (
    <div className="event-seats">
      <SiteFrame brand={{ icon: 'ticket', label: 'NEOWAVE 티켓', href: layoutPage(EVENT_SEATS_ID) }}>
        <div className="event-seats-body">
          <header className="event-seats-show">
            <ThumbArt tone={1} icon="drama" ratio="photo" iconSize={56} className="event-seats-poster" />
            <div className="event-seats-show-text">
              <p className="event-seats-badges">
                <Badge size="sm" variant="outline">
                  {SHOW.kind}
                </Badge>
                <Badge size="sm" variant="soft">
                  {SHOW.age}
                </Badge>
              </p>
              <h1>{SHOW.title}</h1>
              <p className="event-seats-tagline">{SHOW.tagline}</p>
              <DescriptionList
                layout="side"
                size="sm"
                className="event-seats-facts"
                items={[
                  { key: 'venue', label: '장소', value: SHOW.venue },
                  { key: 'season', label: '기간', value: SEASON_TEXT },
                  { key: 'runtime', label: '관람 시간', value: SHOW.runtime },
                  {
                    key: 'price',
                    label: '가격',
                    value: (
                      <span className="event-seats-prices">
                        {DEMO_HALL.grades.map((grade) => (
                          <span key={grade.id}>
                            {grade.name} {won(grade.price)}
                          </span>
                        ))}
                      </span>
                    ),
                  },
                ]}
              />
            </div>
          </header>

          <Steps steps={STEPS} currentStep={current} color={step === 'done' ? 'success' : 'primary'} className="event-seats-steps" />

          <div className="event-seats-main" data-step={step}>
            <section className="event-seats-step" aria-labelledby={`${uid}-step`}>
              {step === 'date' && (
                <>
                  {stepHead('날짜 · 회차', <p className="event-seats-muted">월요일은 쉬어요. 공연 1시간 전에 판매를 마쳐요.</p>)}
                  <div className="event-seats-date">
                    <Calendar
                      mode="single"
                      value={day}
                      onChange={pickDay}
                      defaultMonth={day}
                      minDate={SEASON_START}
                      maxDate={SEASON_END}
                      isDateDisabled={(date) => !performancesOn(date).some(bookable)}
                      renderDay={dayNote}
                      className="event-seats-calendar"
                    />
                    <RadioGroup label={`${dayText(day)} 회차`} name={`${uid}-perf`} value={perfId ?? ''} onChange={(event) => pickPerf(event.target.value)} className="event-seats-times">
                      {dayPerfs.map((item) => {
                        const state = stateOf(item);
                        const left = TOTAL_SEATS - soldOf(item).size;
                        const open = state === 'open' || state === 'few';
                        return (
                          <label key={item.id} className="event-seats-time" data-picked={item.id === perfId || undefined} data-off={!open || undefined}>
                            <Radio value={item.id} disabled={!open} className="event-seats-time-radio" />
                            <span className="event-seats-time-clock">{clock(item.at)}</span>
                            <span className="event-seats-time-cast">
                              등대지기 {item.cast.keeper} · 소녀 {item.cast.girl}
                            </span>
                            <span className="event-seats-time-left">
                              {open ? `남은 좌석 ${left}석` : null}
                              {state !== 'open' && (
                                <Badge size="sm" variant="soft" color={state === 'few' ? 'warning' : undefined}>
                                  {STATE_LABEL[state]}
                                </Badge>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </RadioGroup>
                  </div>
                  <div className="event-seats-next">
                    <span className="event-seats-muted">{perf ? `${dayText(perf.at)} ${clock(perf.at)} 회차` : '회차를 고르면 좌석을 볼 수 있어요.'}</span>
                    <Button color="primary" disabled={!perf} rightIcon={<Icon name="arrow-right" size={16} />} onClick={() => go('seats')}>
                      좌석 고르기
                    </Button>
                  </div>
                </>
              )}

              {step === 'seats' && perf && (
                <>
                  {stepHead(
                    '좌석',
                    <>
                      <p className="event-seats-muted">
                        {dayText(perf.at)} {clock(perf.at)} · {cast}
                      </p>
                      <Button size="sm" variant="ghost" className="event-seats-back" leftIcon={<Icon name="arrow-left" size={16} />} disabled={hold !== null} onClick={() => go('date')}>
                        회차 바꾸기
                      </Button>
                    </>,
                  )}
                  {expired && (
                    <Alert
                      color="warning"
                      title="결제 시간이 지나 좌석을 풀었어요"
                      description={`좌석은 ${HOLD_MINUTES}분 동안만 잡아 둬요. 고른 좌석이 아직 비어 있으면 다시 결제할 수 있어요.`}
                      dismissible
                      onClose={() => setExpired(false)}
                    />
                  )}
                  <SeatPickerModule
                    key={perf.id}
                    hall={DEMO_HALL}
                    sold={sold}
                    value={seats}
                    onChange={setSeats}
                    disabled={hold !== null}
                    notice={hold !== null ? '결제 중인 좌석이에요. 결제를 마치거나 좌석을 풀면 다시 고를 수 있어요.' : undefined}
                    onSubmit={startHold}
                    submitLabel={(count) => `${count}석 결제하기`}
                  />
                </>
              )}

              {step === 'done' && booking && (
                <>
                  {stepHead(
                    '예매를 마쳤어요',
                    <p className="event-seats-muted">
                      예매 번호 <strong>{booking.id}</strong> · {booking.seats.length}석 · {won(booking.total)}
                    </p>,
                  )}
                  <EventTickets booking={booking} />
                  <Alert color="info" icon={<Icon name="info" size={16} />} description={SHOW.notice} />
                  <div className="event-seats-next">
                    <Button variant="surface" leftIcon={<Icon name="copy" size={16} />} onClick={() => copyWithToast(booking.id, { ok: '예매 번호를 복사했어요' })}>
                      예매 번호 복사
                    </Button>
                    <Button color="primary" onClick={again}>
                      다른 회차 예매하기
                    </Button>
                  </div>
                </>
              )}
            </section>

            {step !== 'done' && (
              <aside className="event-seats-aside">
                <section className="event-seats-summary" aria-labelledby={`${uid}-summary`}>
                  <h2 id={`${uid}-summary`}>예매 정보</h2>
                  <DescriptionList
                    layout="side"
                    size="sm"
                    items={[
                      { key: 'day', label: '관람일', value: dayText(perf?.at ?? day) },
                      { key: 'perf', label: '회차', value: perf ? `${clock(perf.at)} · ${cast}` : '고르지 않았어요' },
                      { key: 'seats', label: '좌석', value: seats.length ? seatListText(DEMO_HALL, seats) : '고르지 않았어요' },
                      { key: 'total', label: '합계', value: won(total), emphasis: true },
                    ]}
                  />
                  {hold !== null && (
                    <div ref={holdRef} tabIndex={-1} className="event-seats-hold" role="group" aria-labelledby={`${uid}-hold`}>
                      <div className="event-seats-hold-line">
                        <Icon name="timer" size={16} />
                        <strong id={`${uid}-hold`}>좌석을 잡아 뒀어요</strong>
                        <CountdownTimer size="sm" showDays={false} target={new Date(hold)} aria-label="남은 결제 시간" />
                      </div>
                      <div className="event-seats-hold-actions">
                        <Button size="sm" color="primary" onClick={() => setCheckout(true)}>
                          결제 계속하기
                        </Button>
                        <Button size="sm" variant="surface" onClick={release}>
                          좌석 풀기
                        </Button>
                      </div>
                      <Button size="sm" variant="ghost" className="event-seats-demo" onClick={expire}>
                        예제: 시간이 다 된 것처럼
                      </Button>
                    </div>
                  )}
                </section>
              </aside>
            )}
          </div>
        </div>
      </SiteFrame>

      <Modal open={checkout} onClose={closeCheckout} title="결제" size="lg">
        {hold !== null && (
          <div className="event-seats-hold-line event-seats-hold-line--modal">
            <Icon name="timer" size={16} />
            <strong>좌석을 잡아 뒀어요</strong>
            <span className="event-seats-muted">남은 시간</span>
            <CountdownTimer size="sm" showDays={false} target={new Date(hold)} />
          </div>
        )}
        {checkout && perf && (
          <CheckoutModule
            key={checkoutKey}
            shipping={false}
            items={sortSeats(DEMO_HALL, seats).map((id) => {
              const seat = INDEX.get(id);
              const grade = gradeOf(DEMO_HALL, seat?.grade ?? '');
              return {
                id,
                name: seatListText(DEMO_HALL, [id]),
                detail: `${SHOW.title} · ${dayText(perf.at)} ${clock(perf.at)} · ${grade.name}`,
                price: grade.price,
                icon: 'armchair',
              };
            })}
            subtotalLabel="티켓 금액"
            coupons={{ STAGE10: 0.1 }}
            couponHint="예시 쿠폰: STAGE10"
            doneTitle="예매를 마쳤어요"
            doneActions={
              <Button color="primary" onClick={closeCheckout}>
                티켓 보기
              </Button>
            }
            onComplete={complete}
          />
        )}
      </Modal>
      <LiveRegion message={message} />
    </div>
  );
}
