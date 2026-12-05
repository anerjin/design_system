import './stay-search-map.css';
import { type CSSProperties } from 'react';
import { Button, Icon, Loading } from '@neowave/core';
import { won } from '../shared/format';
import { ListingPrice, ListingRating } from './listing-card';
import { MAP_ART, regionLabel, shortWon, typeOf, type Stay, type StayRegion } from './stay-data';
import { stayHref, type StayQuery } from './stay-site';
import { ThumbArt } from './thumb-art';

/*
 * 숙소 찾기의 가짜 지도 — 회색 그림(바다 · 공원 · 길, 지역마다 다르다) 위에 1박 요금 핀.
 *   StayMapArt는 그림만 — 숙소 상세의 위치 구역이 쓴다.
 *   핀을 누르면 고른 숙소(aria-pressed) — 지도 아래에 미리보기 카드, 목록에서도 같은 카드가 표시된다.
 *   목록 카드에 포인터나 포커스가 있으면 그 핀이 떠오른다(active). Esc는 미리보기를 닫는다.
 */

export interface StayMapProps {
  region: StayRegion;
  stays: readonly Stay[];
  query: StayQuery;
  /** 목록 카드에 포인터·포커스가 있는 숙소 */
  active: string | null;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  loading?: boolean;
}

export function StayMap({ region, stays, query, active, selected, onSelect, onHover, loading }: StayMapProps) {
  const picked = stays.find((stay) => stay.id === selected);

  return (
    <section
      className="stay-search-map"
      aria-label={`${regionLabel(region)} 지도`}
      aria-busy={loading || undefined}
      data-loading={loading ? '' : undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && selected) {
          event.stopPropagation();
          onSelect(null);
        }
      }}
    >
      <StayMapArt region={region} />

      {!loading && (
        <ul className="stay-search-map-pins" aria-label={`숙소 ${stays.length}곳의 위치`}>
          {stays.map((stay, index) => (
            <li
              key={stay.id}
              className="stay-search-map-spot"
              style={{ left: `${stay.x}%`, top: `${stay.y}%`, '--_i': index } as CSSProperties}
              data-active={active === stay.id ? '' : undefined}
              data-selected={selected === stay.id ? '' : undefined}
            >
              <button
                type="button"
                className="stay-search-map-pin"
                aria-pressed={selected === stay.id}
                aria-label={`${stay.title}, 1박 ${won(stay.price)}`}
                onClick={() => onSelect(selected === stay.id ? null : stay.id)}
                onPointerEnter={() => onHover(stay.id)}
                onPointerLeave={() => onHover(null)}
              >
                {shortWon(stay.price)}
              </button>
            </li>
          ))}
        </ul>
      )}

      {loading && (
        <div className="stay-search-map-status">
          <Loading size="sm" />
          <span>지도를 불러오는 중</span>
        </div>
      )}
      {!loading && !stays.length && (
        <div className="stay-search-map-status">
          <Icon name="map-pin" size={16} />
          <span>지도에 보일 숙소가 없어요</span>
        </div>
      )}

      {picked && !loading && (
        <div key={picked.id} className="stay-search-map-preview">
          <ThumbArt tone={picked.tone} icon={typeOf(picked.type).icon} ratio="square" iconSize={22} className="stay-search-map-preview-art" />
          <div className="stay-search-map-preview-body">
            <a className="stay-search-map-preview-title" href={stayHref.detail(picked.id, query)}>
              {picked.title}
            </a>
            <ListingRating value={picked.rating} count={picked.reviews} />
            <ListingPrice price={picked.price} listPrice={picked.listPrice} />
          </div>
          <Button size="xs" variant="ghost" shape="circle" aria-label="미리보기 닫기" onClick={() => onSelect(null)}>
            <Icon name="x" size={14} />
          </Button>
        </div>
      )}
      <p className="stay-search-map-note" aria-hidden="true">
        예시 지도
      </p>
    </section>
  );
}

/** 지도 그림만(바다 · 공원 · 길 · 지명) — 숙소 상세의 위치 구역도 쓴다. 놓일 상자는 position: relative */
export function StayMapArt({ region }: { region: StayRegion }) {
  const art = MAP_ART[region];
  return (
    <>
      <svg key={region} className="stay-search-map-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="stay-search-map-sea" d={art.sea} fillRule="evenodd" />
        {art.parks.map((park, i) => (
          <ellipse key={i} className="stay-search-map-park" cx={park.cx} cy={park.cy} rx={park.rx} ry={park.ry} />
        ))}
        {art.roads.map((d, i) => (
          <path key={i} className="stay-search-map-road" d={d} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {art.labels.map((label) => (
        <span key={label.text} className="stay-search-map-label" style={{ left: `${label.x}%`, top: `${label.y}%` }} aria-hidden="true">
          {label.text}
        </span>
      ))}
    </>
  );
}
