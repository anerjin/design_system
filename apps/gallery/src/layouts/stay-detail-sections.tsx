import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Avatar, Badge, Button, Carousel, EmptyState, Icon, Modal, Progress, Radio, RadioGroup, Rating, RatingSummary } from '@neowave/core';
import { formatNumber, won } from '../shared/format';
import { scrollBehavior } from '../shared/motion';
import { addDays, dayText, startOfDay } from '../shared/time';
import { ListingPrice } from './listing-card';
import {
  AMENITIES,
  PHOTO_SET,
  POLICIES,
  distributionOf,
  nearbyOf,
  regionLabel,
  reviewsOf,
  scoresOf,
  type Stay,
  type StayRoom,
} from './stay-data';
import { StayMapArt } from './stay-search-map';
import { ThumbArt, type ThumbTone } from './thumb-art';

/*
 * 숙소 상세 구역 — StayDetailLayout이 순서대로 놓는다.
 *   StayPhotos       큰 사진 1 + 작은 사진 4(넓을 때) — 누르면 그 사진부터 StayPhotoViewer
 *   StayPhotoViewer  Modal + core Carousel(앞뒤 버튼 · 스크롤 맞춤) + 작은 사진 줄(지금 사진 aria-current) · ← →
 *   StayRooms        객실 유형 RadioGroup — 인원이 넘는 객실은 막고 이유를 붙인다
 *   StayAmenities    있는 것 · 없는 것(흐리게, 줄) · 이용 규칙
 *   StayReviews      RatingSummary(점수를 누르면 그 점수 후기만) · 항목 점수 Progress · 후기 카드
 *   StayLocation     가짜 지도(StayMapArt) + 자리 표시 + 주변
 *   StayPolicy       취소 규정 — 체크인을 고르면 날짜로 풀어서
 */

const toneAt = (stay: Stay, i: number) => (((stay.tone - 1 + i) % 4) + 1) as ThumbTone;

/* ---- 사진 ---------------------------------------------------------------- */

export function StayPhotos({ stay, onOpen }: { stay: Stay; onOpen: (index: number) => void }) {
  const photos = PHOTO_SET[stay.type];
  return (
    <div className="stay-detail-photos">
      {photos.map((photo, i) => (
        <button key={photo.label} type="button" className="stay-detail-photo" style={{ '--_i': i } as CSSProperties} aria-label={`${photo.label} 사진 크게 보기`} onClick={() => onOpen(i)}>
          <ThumbArt tone={toneAt(stay, i)} icon={photo.icon} ratio="photo" iconSize={i === 0 ? 56 : 28} className="stay-detail-photo-art" />
          <span className="stay-detail-photo-label" aria-hidden="true">
            {photo.label}
          </span>
        </button>
      ))}
      <Button size="sm" variant="surface" className="stay-detail-photos-all" leftIcon={<Icon name="images" size={14} />} onClick={() => onOpen(0)}>
        사진 {photos.length}장 모두 보기
      </Button>
    </div>
  );
}

export function StayPhotoViewer({ stay, open, start, onClose }: { stay: Stay; open: boolean; start: number; onClose: () => void }) {
  const photos = PHOTO_SET[stay.type];
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(start);

  const go = (index: number, smooth = true) => {
    const node = track.current;
    const slide = node?.children[index] as HTMLElement | undefined;
    if (!node || !slide) return;
    node.scrollTo({ left: slide.offsetLeft - node.offsetLeft, behavior: smooth ? scrollBehavior() : 'auto' });
    setCurrent(index);
  };

  // 스크롤(버튼 · 끌기 · 맞춤)이 멈춘 자리를 지금 사진으로
  useEffect(() => {
    const node = track.current;
    if (!node || !open) return;
    const onScroll = () => setCurrent(Math.round(node.scrollLeft / Math.max(1, node.clientWidth)));
    node.addEventListener('scroll', onScroll, { passive: true });
    return () => node.removeEventListener('scroll', onScroll);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      onOpen={() => requestAnimationFrame(() => go(start, false))}
      size="lg"
      title={`${stay.title} 사진`}
      boxClassName="stay-detail-viewer-box"
    >
      <div
        className="stay-detail-viewer"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') go(Math.min(photos.length - 1, current + 1));
          else if (event.key === 'ArrowLeft') go(Math.max(0, current - 1));
          else return;
          event.preventDefault();
        }}
      >
        <Carousel
          ref={track}
          snap="center"
          showControls
          className="stay-detail-viewer-track"
          itemClassName="stay-detail-viewer-slide"
          aria-label={`${stay.title} 사진 ${photos.length}장`}
          items={photos.map((photo, i) => ({
            id: `${stay.id}-photo-${i}`,
            content: (
              <figure className="stay-detail-viewer-figure">
                <ThumbArt tone={toneAt(stay, i)} icon={photo.icon} ratio="wide" iconSize={64} rounded />
                <figcaption>
                  {photo.label} <span>{i + 1} / {photos.length}</span>
                </figcaption>
              </figure>
            ),
          }))}
        />
        <ul className="stay-detail-viewer-thumbs" aria-label="사진 고르기">
          {photos.map((photo, i) => (
            <li key={photo.label}>
              <button type="button" aria-label={`${i + 1}번째 사진 · ${photo.label}`} aria-current={current === i ? 'true' : undefined} onClick={() => go(i)}>
                <ThumbArt tone={toneAt(stay, i)} icon={photo.icon} ratio="square" iconSize={16} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

/* ---- 객실 ---------------------------------------------------------------- */

export function StayRooms({ rooms, value, onChange, people, name }: { rooms: StayRoom[]; value: string; onChange: (id: string) => void; people: number; name: string }) {
  return (
    <RadioGroup label="객실 유형" name={name} value={value} onChange={(event) => onChange(event.target.value)} className="stay-detail-rooms">
      {rooms.map((room) => {
        const tooMany = people > room.guests;
        return (
          <Radio
            key={room.id}
            value={room.id}
            disabled={tooMany}
            label={
              <span className="stay-detail-room">
                <strong>{room.name}</strong>
                <ListingPrice price={room.price} />
                <span className="stay-detail-per">/ 박</span>
              </span>
            }
            description={`${room.detail} · 최대 ${room.guests}명${tooMany ? ` — 지금 인원(${people}명)이 넘어요` : ''}`}
          />
        );
      })}
    </RadioGroup>
  );
}

/* ---- 편의시설 · 규칙 -------------------------------------------------------- */

export function StayAmenities({ stay }: { stay: Stay }) {
  const has = AMENITIES.filter((a) => stay.amenities.includes(a.id));
  const missing = AMENITIES.filter((a) => !stay.amenities.includes(a.id)).slice(0, 3);
  return (
    <div className="stay-detail-amenities">
      <ul className="stay-detail-amenity-list" aria-label="있는 것">
        {has.map((a, i) => (
          <li key={a.id} style={{ '--_i': i } as CSSProperties}>
            <Icon name={a.icon} size={18} />
            {a.label}
          </li>
        ))}
        {missing.map((a) => (
          <li key={a.id} data-missing="">
            <Icon name={a.icon} size={18} />
            <s>
              <span className="nw-sr-only">없음: </span>
              {a.label}
            </s>
          </li>
        ))}
      </ul>
      <h3 className="stay-detail-subhead">이용 규칙</h3>
      <ul className="stay-detail-rules">
        <li>
          <Icon name="key-round" size={16} />
          체크인 오후 3시 이후 · 체크아웃 오전 11시
        </li>
        <li>
          <Icon name="cigarette-off" size={16} />
          실내 금연
        </li>
        <li>
          <Icon name="dog" size={16} />
          {stay.amenities.includes('pet') ? '반려동물 1마리 동반 가능(미리 알려 주세요)' : '반려동물은 함께 묵을 수 없어요'}
        </li>
        <li>
          <Icon name="users" size={16} />
          최대 {stay.guests}명 · 파티와 행사는 받지 않아요
        </li>
      </ul>
    </div>
  );
}

/* ---- 후기 ---------------------------------------------------------------- */

export function StayReviews({ stay }: { stay: Stay }) {
  const [score, setScore] = useState<number | null>(null);
  const counts = distributionOf(stay);
  const reviews = reviewsOf(stay);
  const shown = score ? reviews.filter((r) => r.rating === score) : reviews;
  return (
    <div className="stay-detail-reviews">
      <div className="stay-detail-score">
        <RatingSummary counts={counts} average={stay.rating} selected={score} onSelect={setScore} size="sm" allLabel="전체 후기" countLabel={(total) => `후기 ${total}개`} />
        <ul className="stay-detail-aspects" aria-label="항목별 점수">
          {scoresOf(stay).map((aspect) => (
            <li key={aspect.id}>
              <span>{aspect.label}</span>
              <Progress value={(aspect.value / 5) * 100} size="xs" aria-label={`${aspect.label} ${aspect.value}점`} />
              <strong>{aspect.value.toFixed(1)}</strong>
            </li>
          ))}
        </ul>
      </div>
      {shown.length ? (
        <ul key={score ?? 'all'} className="stay-detail-review-list" aria-label={score ? `최근 후기 중 ${score}점` : '최근 후기'}>
          {shown.map((review, i) => (
            <li key={review.id} className="stay-detail-review" style={{ '--_i': i } as CSSProperties}>
              <div className="stay-detail-review-head">
                <Avatar size="sm" initials={review.initials} alt="" />
                <span>
                  <strong>{review.name}</strong>
                  <span className="stay-detail-muted">
                    {review.when} · {review.trip}
                  </span>
                </span>
                <Rating readOnly size="xs" value={review.rating} />
              </div>
              <p>{review.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          size="sm"
          role="status"
          icon={<Icon name="star" />}
          title={`최근 후기 중에는 ${score}점이 없어요`}
          description="최근 후기만 보여 드려요."
          actions={
            <Button size="sm" variant="surface" onClick={() => setScore(null)}>
              모든 후기 보기
            </Button>
          }
        />
      )}
    </div>
  );
}

/* ---- 위치 ---------------------------------------------------------------- */

export function StayLocation({ stay }: { stay: Stay }) {
  return (
    <div className="stay-detail-location">
      <div className="stay-search-map stay-detail-map" role="img" aria-label={`${regionLabel(stay.region)} ${stay.area} — 예시 지도`}>
        <StayMapArt region={stay.region} />
        <span className="stay-detail-marker" style={{ left: `${stay.x}%`, top: `${stay.y}%` }} aria-hidden="true">
          <Icon name="house" size={16} />
        </span>
      </div>
      <p className="stay-detail-address">
        <strong>
          {regionLabel(stay.region)} {stay.area}
        </strong>
        <span className="stay-detail-muted"> · 정확한 주소는 예약을 마치면 알려 드려요</span>
      </p>
      <ul className="stay-detail-nearby">
        {nearbyOf(stay).map((item) => (
          <li key={item.text}>
            <Icon name={item.icon} size={16} />
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---- 취소 규정 -------------------------------------------------------------- */

export function StayPolicy({ stay, checkIn, total }: { stay: Stay; checkIn: Date | null; total: number | null }) {
  const policy = POLICIES[stay.policy];
  const today = startOfDay(Date.now());
  const rows = checkIn
    ? [
        { when: `${dayText(addDays(checkIn, -policy.days))}까지`, what: '전액 환불', tone: 'success' as const, amount: total },
        ...(stay.policy === 'flexible'
          ? [{ when: `${dayText(addDays(checkIn, -policy.days + 1))}부터`, what: '첫 1박 요금을 뺀 금액', tone: 'warning' as const, amount: null }]
          : stay.policy === 'moderate'
            ? [{ when: `${dayText(addDays(checkIn, -policy.days + 1))}부터`, what: '50% 환불', tone: 'warning' as const, amount: total ? Math.round(total / 2) : null }]
            : [
                { when: `${dayText(addDays(checkIn, -7))}까지`, what: '50% 환불', tone: 'warning' as const, amount: total ? Math.round(total / 2) : null },
                { when: `${dayText(addDays(checkIn, -6))}부터`, what: '환불 없음', tone: 'error' as const, amount: null },
              ]),
      ]
    : [];
  const freeUntil = checkIn ? addDays(checkIn, -policy.days) : null;
  return (
    <div className="stay-detail-policy">
      <p>
        <Badge size="sm" variant="outline">
          {policy.label}
        </Badge>{' '}
        {policy.text}
      </p>
      {checkIn ? (
        <>
          {freeUntil && freeUntil < today && <p className="stay-detail-muted">체크인이 가까워서 지금 예약하면 전액 환불 기간이 이미 지났어요.</p>}
          <ol className="stay-detail-refunds">
            {rows.map((row) => (
              <li key={row.when} data-tone={row.tone}>
                <span className="stay-detail-refund-when">{row.when}</span>
                <span>
                  {row.what}
                  {row.amount !== null && <span className="stay-detail-muted"> · {won(row.amount)}</span>}
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="stay-detail-muted">체크인 날짜를 고르면 날짜별 환불 금액을 보여 드려요.</p>
      )}
      <p className="stay-detail-muted">서비스 수수료는 예약 뒤 {formatNumber(48)}시간이 지나면 돌려 드리지 않아요.</p>
    </div>
  );
}
