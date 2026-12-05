import { useMemo, useState } from 'react';
import { Accordion, Avatar, Badge, Button, Comment, EmptyState, Icon, Rating, RatingSummary, Stat } from '@neowave/core';
import { formatNumber } from '../shared/format';
import {
  CATEGORIES,
  LEVELS,
  PACKAGE_LABEL,
  SERVICES,
  reviewsOf,
  sellerOf,
  serviceRating,
  servicesOf,
  type MarketService,
} from './market-data';
import { MarketCard, MarketLevel, sellerInitial } from './market-shared';

/*
 * 서비스 상세의 아래 구역들 — 판매자 소개 · 후기 · 자주 묻는 질문 · 이 판매자의 다른 서비스.
 * 구역 제목과 목차는 MarketServiceLayout이 그린다.
 */

/** 18 → '18분', 90 → '1시간 30분' */
export function responseText(minutes: number): string {
  if (minutes < 60) return `${minutes}분`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}시간 ${rest}분` : `${hours}시간`;
}

/* ---- 판매자 --------------------------------------------------------------- */

export function MarketSeller({ service, onAsk }: { service: MarketService; onAsk: () => void }) {
  const seller = sellerOf(service);
  return (
    <div className="market-seller">
      <div className="market-seller-head">
        <Avatar size="lg" initials={sellerInitial(seller)} alt="" />
        <div className="market-seller-who">
          <span className="market-seller-name">
            <strong>{seller.name}</strong>
            <MarketLevel level={seller.level} size="sm" />
          </span>
          <span className="market-muted">{seller.tagline}</span>
        </div>
        <Button variant="surface" leftIcon={<Icon name="message-circle" size={16} />} aria-haspopup="dialog" onClick={onAsk}>
          문의하기
        </Button>
      </div>
      <Stat
        className="market-seller-stats"
        bare
        size="sm"
        items={[
          { id: 'sales', title: '총 거래', value: `${formatNumber(seller.sales)}건` },
          { id: 'satisfaction', title: '만족도', value: `${seller.satisfaction}%` },
          { id: 'response', title: '평균 응답', value: responseText(seller.responseMinutes) },
          { id: 'hours', title: '연락 가능 시간', value: seller.hours },
        ]}
      />
      <ul className="market-seller-skills" aria-label="전문 분야">
        {seller.skills.map((skill) => (
          <li key={skill}>
            <Badge size="sm" variant="outline">
              {skill}
            </Badge>
          </li>
        ))}
      </ul>
      <p className="market-seller-note">
        <Icon name="badge-check" size={14} />
        {seller.since}년부터 활동 · {LEVELS[seller.level].label} 등급은 {LEVELS[seller.level].hint}에게 붙어요.
      </p>
    </div>
  );
}

/* ---- 후기 ---------------------------------------------------------------- */

const PAGE = 4;

export function MarketReviews({ service }: { service: MarketService }) {
  const seller = sellerOf(service);
  const { counts, average } = serviceRating(service);
  const all = useMemo(() => reviewsOf(service), [service]);
  const [score, setScore] = useState<number | null>(null);
  const [shown, setShown] = useState(PAGE);
  const list = score ? all.filter((review) => review.rating === score) : all;

  return (
    <div className="market-reviews">
      <RatingSummary
        className="market-reviews-summary"
        layout="side"
        counts={counts}
        average={average}
        caption="구매자 만족도"
        countLabel={(total) => `후기 ${total}개`}
        allLabel="전체 후기"
        barsLabel="점수별 후기 보기"
        selected={score}
        onSelect={(next) => {
          setScore(next);
          setShown(PAGE);
        }}
      />
      <p className="market-muted market-reviews-note">
        {score ? `${score}점 후기` : '최근 후기'} {list.length}개 · 구매한 사람만 남길 수 있어요
      </p>
      {list.length > 0 ? (
        <ul className="market-reviews-list">
          {list.slice(0, shown).map((review) => (
            <li key={review.id}>
              <Comment
                size="sm"
                avatar={<Avatar size="sm" initials={review.buyer.slice(0, 1)} alt="" />}
                author={review.buyer}
                badges={
                  <Badge size="xs" variant="outline">
                    {PACKAGE_LABEL[review.pkg]}
                  </Badge>
                }
                time={review.date}
                dateTime={review.date.split('.').join('-')}
                extra={<Rating value={review.rating} readOnly size="xs" aria-label={`${review.rating}점`} />}
                replies={
                  review.reply && (
                    <Comment
                      size="sm"
                      avatar={<Avatar size="sm" initials={sellerInitial(seller)} alt="" />}
                      author={seller.name}
                      badges={<Badge size="xs">판매자</Badge>}
                    >
                      {review.reply}
                    </Comment>
                  )
                }
              >
                {review.text}
              </Comment>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          size="sm"
          role="status"
          icon={<Icon name="message-circle" size={22} />}
          title={`최근 ${score}점 후기가 없어요`}
          actions={
            <Button size="sm" variant="surface" onClick={() => setScore(null)}>
              전체 후기 보기
            </Button>
          }
        />
      )}
      {list.length > shown && (
        <Button className="market-reviews-more" variant="surface" onClick={() => setShown((n) => n + PAGE)}>
          후기 더 보기 <span className="market-muted">{list.length - shown}</span>
        </Button>
      )}
    </div>
  );
}

/* ---- 자주 묻는 질문 --------------------------------------------------------- */

export function MarketFaq({ service }: { service: MarketService }) {
  return (
    <Accordion
      className="market-faq"
      variant="flush"
      headingLevel={3}
      items={service.faq.map((faq) => ({ id: faq.id, title: faq.q, content: <p className="market-faq-answer">{faq.a}</p> }))}
    />
  );
}

/* ---- 다른 서비스 ------------------------------------------------------------ */

/** 같은 판매자의 다른 서비스, 모자라면 같은 분류에서 채운다(최대 4개) */
export function moreServices(service: MarketService): { title: string; list: MarketService[] } {
  const own = servicesOf(service.sellerId).filter((other) => other.id !== service.id);
  if (own.length >= 2) return { title: `${sellerOf(service).name}의 다른 서비스`, list: own.slice(0, 4) };
  const label = CATEGORIES.find((category) => category.id === service.categoryId)!.label;
  const same = SERVICES.filter((other) => other.categoryId === service.categoryId && other.id !== service.id && !own.includes(other));
  return { title: `${label} 분야의 다른 서비스`, list: [...own, ...same].slice(0, 4) };
}

export function MarketMore({ list }: { list: MarketService[] }) {
  return (
    <ul className="market-more">
      {list.map((other) => (
        <li key={other.id}>
          <MarketCard service={other} />
        </li>
      ))}
    </ul>
  );
}
