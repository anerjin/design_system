import './seat-picker.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Alert, Badge, Button, CountingNumber, DescriptionList, EmptyState, FieldsetHint, Icon, Join, List, Skeleton } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { notify } from '../shared/toast';
import {
  DEMO_HALL,
  gradeOf,
  remainingByGrade,
  seatIndex,
  seatName,
  soldSeats,
  sortSeats,
  type Seat,
  type SeatHall,
  type SeatRow,
} from './seat-hall';

/*
 * 좌석 선택 — 구역(층)을 고르고 배치도에서 좌석을 누른다. 등급마다 색(회색 톤)과 가격, 휠체어석, 팔린 좌석.
 * 배치도는 키보드로 다닌다: 좌석 하나만 Tab 자리(roving), 화살표로 옮기고 Enter · Space로 고른다(Home/End 줄 끝, Ctrl+Home/End 처음 · 끝, + − 확대).
 * 최대 N석, 고른 좌석 목록(누르면 그 좌석으로, 빼기), 등급별 금액과 합계. 등급 범례를 누르면 그 등급만 진하게.
 * 데모: 새로 고침하면 몇 좌석이 더 팔리고(고른 좌석이 팔리면 빼고 알림), 예매하면 그 좌석이 팔린 좌석이 된다.
 * 좌석 예매 레이아웃(NW-L-EVENT-SEATS)은 hall · sold · value · onSubmit을 넘겨 회차마다 쓴다.
 */

export interface SeatPickerModuleProps {
  /** 공연장(등급 · 구역). 없으면 데모 공연장 */
  hall?: SeatHall;
  /** 팔린 좌석 id. 주면 페이지가 쥔다(새로 고침 버튼 없음). 없으면 데모 */
  sold?: ReadonlySet<string>;
  /** 고른 좌석 id(제어). 없으면 모듈이 쥔다 */
  value?: string[];
  onChange?: (ids: string[]) => void;
  /** 한 번에 고를 수 있는 좌석 수 @default 4 */
  maxSeats?: number;
  /** 좌석 현황을 불러오는 중 */
  loading?: boolean;
  /** 고르기를 막는다(결제 중 · 좌석을 잡아 둔 동안) */
  disabled?: boolean;
  /** 고른 좌석 위에 놓는 알림(페이지의 경고 등) */
  notice?: ReactNode;
  /** 주면 예매 버튼이 이걸 부른다. 없으면 데모 예매(그 좌석이 팔린다) */
  onSubmit?: (ids: string[]) => void;
  /** 예매 버튼 글자 @default (n) => `${n}석 예매하기` */
  submitLabel?: (count: number) => ReactNode;
}

/** 맞춤 크기 대비 배율 */
const ZOOMS = [1, 1.4, 1.8];

export function SeatPickerModule({
  hall = DEMO_HALL,
  sold: soldProp,
  value,
  onChange,
  maxSeats = 4,
  loading: loadingProp = false,
  disabled = false,
  notice,
  onSubmit,
  submitLabel = (count) => `${count}석 예매하기`,
}: SeatPickerModuleProps = {}) {
  const uid = useId();
  const demo = soldProp === undefined;
  const index = useMemo(() => seatIndex(hall), [hall]);

  const [demoSold, setDemoSold] = useState(() => soldSeats(hall, 'demo'));
  const [round, setRound] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const sold = soldProp ?? demoSold;
  const loading = loadingProp || refreshing;

  const [own, setOwn] = useState<string[]>([]);
  const picked = value ?? own;
  const [sectionId, setSectionId] = useState(hall.sections[0].id);
  const section = hall.sections.find((item) => item.id === sectionId) ?? hall.sections[0];
  const [zoom, setZoom] = useState(0);
  const [grade, setGrade] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lost, setLost] = useState<string[]>([]);
  const [booked, setBooked] = useState<{ count: number; total: number } | null>(null);
  const [message, announce] = useAnnouncer();
  const viewportRef = useRef<HTMLDivElement>(null);
  /** 구역을 바꾼 뒤 포커스할 좌석 · 빼고 난 뒤 포커스할 목록 자리 */
  const pendingSeat = useRef<string | null>(null);
  const refocus = useRef<number | null>(null);

  const seatDom = (id: string) => `${uid}-seat-${id}`;
  const sectionSeats = useMemo(() => section.rows.flatMap((row) => row.seats), [section]);
  const left = useMemo(() => remainingByGrade(hall, sold), [hall, sold]);
  const sectionLeft = sectionSeats.filter((seat) => !sold.has(seat.id)).length;

  // 배치도에서 Tab이 닿는 좌석 하나 — 마지막에 있던 좌석 → 이 구역에서 고른 좌석 → 첫 빈 좌석
  const tabSeat =
    (focusId && index.get(focusId)?.section === section.id ? focusId : null) ??
    picked.find((id) => index.get(id)?.section === section.id) ??
    sectionSeats.find((seat) => !sold.has(seat.id))?.id ??
    sectionSeats[0]?.id;

  const seats = picked.map((id) => index.get(id)).filter((seat): seat is Seat => !!seat);
  const lines = hall.grades
    .map((item) => ({ grade: item, count: seats.filter((seat) => seat.grade === item.id).length }))
    .filter((line) => line.count > 0);
  const total = lines.reduce((sum, line) => sum + line.grade.price * line.count, 0);
  const infoSeat = info ? index.get(info) : undefined;

  const setPicked = (next: string[]) => {
    const sorted = sortSeats(hall, next);
    onChange?.(sorted);
    if (value === undefined) setOwn(sorted);
    setBooked(null);
  };

  const toggle = (seat: Seat) => {
    if (disabled || loading) return;
    const name = seatName(hall, seat);
    if (sold.has(seat.id)) {
      announce(`${name}은 이미 팔린 좌석이에요.`);
      return;
    }
    if (picked.includes(seat.id)) {
      setPicked(picked.filter((id) => id !== seat.id));
      setError(null);
      announce(`${name}을 뺐어요. ${picked.length - 1}석 골랐어요.`);
      return;
    }
    if (picked.length >= maxSeats) {
      const text = `한 번에 ${maxSeats}석까지 고를 수 있어요. 다른 좌석을 빼고 골라 주세요.`;
      setError(text);
      announce(text);
      return;
    }
    setError(null);
    setLost([]);
    setPicked([...picked, seat.id]);
    const item = gradeOf(hall, seat.grade);
    announce(`${name} ${item.name} ${won(item.price)}을 골랐어요. ${picked.length + 1}석 골랐어요.`);
  };

  /* ---- 배치도 키보드 ---------------------------------------------------- */

  const focusSeat = (id: string) => {
    const element = document.getElementById(seatDom(id));
    setFocusId(id);
    setInfo(id);
    if (!element) return;
    element.focus({ preventScroll: true });
    keepInView(element, 'nearest');
  };

  /** 배치도 상자 안에서만 스크롤한다(페이지는 그대로) */
  const keepInView = (element: HTMLElement, mode: 'nearest' | 'center') => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const box = viewport.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const pad = 12;
    let dx = 0;
    let dy = 0;
    if (mode === 'center') {
      dx = rect.left + rect.width / 2 - (box.left + box.width / 2);
      dy = rect.top + rect.height / 2 - (box.top + box.height / 2);
    } else {
      if (rect.left < box.left + pad) dx = rect.left - box.left - pad;
      else if (rect.right > box.right - pad) dx = rect.right - box.right + pad;
      if (rect.top < box.top + pad) dy = rect.top - box.top - pad;
      else if (rect.bottom > box.bottom - pad) dy = rect.bottom - box.bottom + pad;
    }
    if (dx || dy) viewport.scrollBy({ left: dx, top: dy, behavior: scrollBehavior() });
  };

  const zoomBy = (step: number) => setZoom((current) => Math.min(ZOOMS.length - 1, Math.max(0, current + step)));

  // 확대 · 축소한 뒤 보던 좌석을 가운데로
  useEffect(() => {
    const id = focusId ?? tabSeat;
    const element = id ? document.getElementById(seatDom(id)) : null;
    if (element && zoom > 0) keepInView(element, 'center');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  const onGridKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(1);
      return;
    }
    if (event.key === '-') {
      event.preventDefault();
      zoomBy(-1);
      return;
    }
    const current = index.get((event.target as HTMLElement).dataset.seat ?? '');
    if (!current) return;
    const rows = section.rows;
    const r = rows.findIndex((row) => row.label === current.row);
    const line = rows[r].seats;
    const i = line.findIndex((seat) => seat.id === current.id);
    const nearest = (row: SeatRow) =>
      row.seats.reduce((best, seat) => (Math.abs(seat.col - current.col) < Math.abs(best.col - current.col) ? seat : best));
    let target: Seat | undefined;
    switch (event.key) {
      case 'ArrowLeft':
        target = line[i - 1];
        break;
      case 'ArrowRight':
        target = line[i + 1];
        break;
      case 'ArrowUp':
        target = r > 0 ? nearest(rows[r - 1]) : undefined;
        break;
      case 'ArrowDown':
        target = r < rows.length - 1 ? nearest(rows[r + 1]) : undefined;
        break;
      case 'Home':
        target = event.ctrlKey ? rows[0].seats[0] : line[0];
        break;
      case 'End':
        target = event.ctrlKey ? rows[rows.length - 1].seats.at(-1) : line.at(-1);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (target) focusSeat(target.id);
  };

  /* ---- 구역 · 고른 목록 -------------------------------------------------- */

  const showSection = (id: string) => {
    setSectionId(id);
    setFocusId(null);
    setInfo(null);
  };

  // 목록에서 좌석 이름을 누르면 그 구역으로 가서 그 좌석에 포커스
  const reveal = (seat: Seat) => {
    pendingSeat.current = seat.id;
    if (seat.section !== section.id) showSection(seat.section);
    else focusSeat(seat.id);
  };
  useEffect(() => {
    const id = pendingSeat.current;
    if (!id || index.get(id)?.section !== section.id) return;
    pendingSeat.current = null;
    focusSeat(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section.id]);

  const removeAt = (seat: Seat, at: number) => {
    refocus.current = at;
    setPicked(picked.filter((id) => id !== seat.id));
    setError(null);
    announce(`${seatName(hall, seat)}을 뺐어요.`);
  };
  // 뺀 자리의 다음(없으면 위) 빼기 버튼으로, 다 비면 배치도로
  useEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const next = picked.length ? document.getElementById(`${uid}-remove-${Math.min(at, picked.length - 1)}`) : tabSeat ? document.getElementById(seatDom(tabSeat)) : null;
    next?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  /* ---- 데모: 새로 고침 · 예매 ---------------------------------------------- */

  const refresh = () => {
    setRefreshing(true);
    setLost([]);
    window.setTimeout(() => {
      const next = new Set(demoSold);
      const fresh = soldSeats(hall, `demo-${round + 1}`, -0.25);
      fresh.forEach((id) => next.add(id));
      // 고른 좌석 하나는 그새 팔린다 — 겹친 경우를 보여 주려고
      if (picked[0]) next.add(picked[0]);
      const gone = picked.filter((id) => next.has(id));
      setDemoSold(next);
      setRound((current) => current + 1);
      setRefreshing(false);
      if (gone.length) {
        setPicked(picked.filter((id) => !next.has(id)));
        setLost(gone);
        announce(`고른 좌석 중 ${gone.map((id) => seatName(hall, index.get(id)!)).join(', ')}이 방금 팔렸어요.`);
      } else announce(`좌석 현황을 새로 불러왔어요. 남은 좌석 ${[...remainingByGrade(hall, next).values()].reduce((a, b) => a + b, 0)}석.`);
    }, 700);
  };

  const submit = () => {
    if (!picked.length) return;
    if (onSubmit) {
      onSubmit(picked);
      return;
    }
    setDemoSold((current) => new Set([...current, ...picked]));
    setOwn([]);
    setBooked({ count: picked.length, total });
    setFocusId(null);
    notify.success('예제라서 실제로 예매되지는 않아요.', { title: `${picked.length}석을 예매했어요` });
  };

  return (
    <div className="seat-picker" data-disabled={disabled || undefined}>
      <div className="seat-picker-bar">
        <Join segmented role="group" aria-label="구역">
          {hall.sections.map((item) => (
            <Button key={item.id} size="sm" aria-pressed={item.id === section.id} onClick={() => showSection(item.id)}>
              {item.name}
            </Button>
          ))}
        </Join>
        <div className="seat-picker-tools">
          <Join role="group" aria-label="배치도 크기">
            <Button size="sm" variant="surface" shape="square" aria-label="축소" disabled={zoom === 0} onClick={() => zoomBy(-1)}>
              <Icon name="zoom-out" size={16} />
            </Button>
            <Button size="sm" variant="surface" aria-label="맞춤 크기로" disabled={zoom === 0} onClick={() => setZoom(0)}>
              <span className="seat-picker-zoom">{Math.round(ZOOMS[zoom] * 100)}%</span>
            </Button>
            <Button size="sm" variant="surface" shape="square" aria-label="확대" disabled={zoom === ZOOMS.length - 1} onClick={() => zoomBy(1)}>
              <Icon name="zoom-in" size={16} />
            </Button>
          </Join>
          {demo && (
            <Button size="sm" variant="ghost" leftIcon={<Icon name="rotate-ccw" size={14} />} loading={refreshing} onClick={refresh}>
              새로 고침
            </Button>
          )}
        </div>
      </div>

      <ul className="seat-picker-legend" aria-label="좌석 등급">
        {hall.grades.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="seat-picker-grade"
              aria-pressed={grade === item.id}
              onClick={() => setGrade((current) => (current === item.id ? null : item.id))}
            >
              <span className="seat-picker-swatch" data-cat={item.category} aria-hidden="true" />
              <strong>{item.name}</strong>
              <span>{won(item.price)}</span>
              <span className="seat-picker-left">{left.get(item.id) ? `${left.get(item.id)}석 남음` : '매진'}</span>
            </button>
          </li>
        ))}
        <li className="seat-picker-key" aria-hidden="true">
          <span className="seat-picker-swatch" data-state="picked" />
          고른 좌석
        </li>
        <li className="seat-picker-key" aria-hidden="true">
          <span className="seat-picker-swatch" data-state="sold" />
          판매됨
        </li>
        <li className="seat-picker-key" aria-hidden="true">
          <Icon name="accessibility" size={14} />
          휠체어석
        </li>
      </ul>

      <div className="seat-picker-body">
        <div className="seat-picker-plan-col">
          {!loading && sectionLeft === 0 && (
            <Alert color="warning" className="seat-picker-alert">
              {section.name}은 매진이에요. 다른 구역을 골라 보세요.
            </Alert>
          )}
          <div
            ref={viewportRef}
            className="seat-picker-viewport"
            aria-busy={loading || undefined}
            style={{ '--_zoom': ZOOMS[zoom] } as CSSProperties}
          >
            {loading ? (
              <div className="seat-picker-loading" aria-label="좌석 현황을 불러오는 중">
                {Array.from({ length: 7 }, (_, i) => (
                  <Skeleton key={i} className="seat-picker-skeleton" />
                ))}
              </div>
            ) : (
              <div key={section.id} className="seat-picker-plan" style={{ '--_cols': section.cols } as CSSProperties}>
                <div className="seat-picker-stage" aria-hidden="true">
                  무대
                </div>
                <div
                  role="grid"
                  aria-label={`${section.name} 좌석 배치도. 화살표로 옮기고 Enter로 고릅니다`}
                  aria-rowcount={section.rows.length}
                  aria-colcount={section.cols + 1}
                  aria-disabled={disabled || undefined}
                  className="seat-picker-map"
                  onKeyDown={onGridKey}
                  onMouseLeave={() => setInfo(focusId)}
                >
                  {section.rows.map((row, r) => (
                    <div key={row.label} role="row" aria-rowindex={r + 1} className="seat-picker-row" style={{ '--_i': r } as CSSProperties}>
                      <span role="rowheader" className="seat-picker-row-label">
                        {row.label}
                      </span>
                      {row.seats.map((seat) => {
                        const item = gradeOf(hall, seat.grade);
                        const isSold = sold.has(seat.id);
                        const on = picked.includes(seat.id);
                        return (
                          <span key={seat.id} role="gridcell" aria-colindex={seat.col + 1} className="seat-picker-cell" style={{ gridColumn: seat.col + 1 }}>
                            <button
                              type="button"
                              id={seatDom(seat.id)}
                              data-seat={seat.id}
                              className="seat-picker-seat"
                              data-cat={item.category}
                              data-sold={isSold || undefined}
                              data-dim={(grade && grade !== seat.grade) || undefined}
                              aria-pressed={on}
                              aria-disabled={isSold || disabled || undefined}
                              aria-label={`${row.label}열 ${seat.number}번, ${item.name} ${won(item.price)}${seat.wheelchair ? ', 휠체어석' : ''}${isSold ? ', 판매됨' : ''}`}
                              tabIndex={seat.id === tabSeat ? 0 : -1}
                              onClick={() => toggle(seat)}
                              onFocus={() => {
                                setFocusId(seat.id);
                                setInfo(seat.id);
                              }}
                              onMouseEnter={() => setInfo(seat.id)}
                            >
                              {on ? <Icon name="check" size={12} /> : seat.wheelchair ? <Icon name="accessibility" size={12} /> : null}
                            </button>
                          </span>
                        );
                      })}
                      <span className="seat-picker-row-label" aria-hidden="true" style={{ gridColumn: section.cols + 2 }}>
                        {row.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <p className="seat-picker-info" aria-hidden="true">
            {infoSeat ? (
              <>
                <span className="seat-picker-swatch" data-cat={gradeOf(hall, infoSeat.grade).category} />
                <strong>{seatName(hall, infoSeat)}</strong>
                <span>
                  {gradeOf(hall, infoSeat.grade).name} {won(gradeOf(hall, infoSeat.grade).price)}
                </span>
                {infoSeat.wheelchair && <span>휠체어석</span>}
                {sold.has(infoSeat.id) && <Badge size="sm">판매됨</Badge>}
              </>
            ) : (
              '좌석에 올리거나 화살표로 옮겨 보세요. + − 로 확대해요.'
            )}
          </p>
        </div>

        <section className="seat-picker-summary" aria-labelledby={`${uid}-summary`}>
          <h3 id={`${uid}-summary`} className="seat-picker-summary-title">
            고른 좌석
            <Badge key={picked.length} variant="outline" className="seat-picker-count">
              {picked.length} / {maxSeats}
            </Badge>
          </h3>
          {notice}
          {lost.length > 0 && (
            <Alert color="warning" className="seat-picker-alert">
              고른 좌석 중 {lost.map((id) => seatName(hall, index.get(id)!)).join(', ')}이 방금 팔렸어요. 다른 좌석을 골라 주세요.
            </Alert>
          )}
          {booked && !picked.length && (
            <Alert color="success" className="seat-picker-alert">
              {booked.count}석을 예매했어요 · {won(booked.total)}
            </Alert>
          )}
          {seats.length ? (
            <List
              aria-label="고른 좌석"
              className="seat-picker-picks"
              items={seats.map((seat, at) => {
                const item = gradeOf(hall, seat.grade);
                const name = seatName(hall, seat);
                return {
                  id: seat.id,
                  leading: <span className="seat-picker-swatch" data-cat={item.category} aria-hidden="true" />,
                  content: (
                    <span className="seat-picker-pick">
                      <Button variant="link" inline size="sm" onClick={() => reveal(seat)} aria-label={`${name} 배치도에서 보기`}>
                        {name}
                      </Button>
                      <span className="seat-picker-muted">
                        {item.name} · {won(item.price)}
                        {seat.wheelchair ? ' · 휠체어석' : ''}
                      </span>
                    </span>
                  ),
                  trailing: (
                    <Button
                      id={`${uid}-remove-${at}`}
                      variant="ghost"
                      shape="circle"
                      size="xs"
                      aria-label={`${name} 빼기`}
                      disabled={disabled}
                      onClick={() => removeAt(seat, at)}
                    >
                      <Icon name="x" size={14} />
                    </Button>
                  ),
                };
              })}
            />
          ) : (
            <EmptyState
              size="sm"
              variant="dashed"
              icon={<Icon name="armchair" size={20} />}
              description={`배치도에서 좌석을 눌러 고르세요. 한 번에 ${maxSeats}석까지예요.`}
            />
          )}
          {error && (
            <FieldsetHint color="error" icon key={error}>
              {error}
            </FieldsetHint>
          )}
          {lines.length > 0 && (
            <DescriptionList
              layout="row"
              size="sm"
              items={[
                ...lines.map((line) => ({
                  key: line.grade.id,
                  label: `${line.grade.name} × ${line.count}`,
                  value: won(line.grade.price * line.count),
                })),
                {
                  key: 'total',
                  label: '합계',
                  emphasis: true,
                  value: <CountingNumber value={total} format={{ style: 'currency', currency: 'KRW' }} locale="ko-KR" duration={400} />,
                },
              ]}
            />
          )}
          <Button color="primary" block disabled={!picked.length || disabled || loading} onClick={submit}>
            {picked.length ? submitLabel(picked.length) : '좌석을 골라 주세요'}
          </Button>
        </section>
      </div>
      <LiveRegion message={message} />
    </div>
  );
}

