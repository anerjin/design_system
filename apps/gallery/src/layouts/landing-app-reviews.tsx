import { useRef, useState, type CSSProperties } from 'react';
import { Avatar, Button, Card, EmptyState, Icon, Rating } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { RATING_COUNTS, REVIEWS, type Review } from './landing-app-data';

/* 앱 소개 랜딩의 후기: 왼쪽 평점 분포(누르면 그 점수 후기만), 오른쪽 후기 카드. */

const SCORES = [5, 4, 3, 2, 1] as const;
const TOTAL = SCORES.reduce((sum, score) => sum + RATING_COUNTS[score], 0);
const AVERAGE = SCORES.reduce((sum, score) => sum + score * RATING_COUNTS[score], 0) / TOTAL;
const FIRST = 4;

export function AppReviews() {
  const [score, setScore] = useState<Review['rating'] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [helpful, setHelpful] = useState<string[]>([]);
  const [message, announce] = useAnnouncer();
  const allRef = useRef<HTMLButtonElement>(null);

  const list = score ? REVIEWS.filter((review) => review.rating === score) : REVIEWS;
  const shown = expanded ? list : list.slice(0, FIRST);

  const choose = (next: Review['rating'] | null) => {
    setScore(next);
    setExpanded(false);
    const count = next ? REVIEWS.filter((review) => review.rating === next).length : REVIEWS.length;
    announce(`${next ? `${next}점` : '전체'} 후기 ${count}개`);
  };

  return (
    <div className="landing-app-reviews">
      <aside className="landing-app-score" aria-label="평점 요약" data-reveal>
        <p className="landing-app-score-value">{AVERAGE.toFixed(1)}</p>
        <Rating value={Math.floor(AVERAGE * 2) / 2} half readOnly size="sm" aria-label={`5점 만점에 ${AVERAGE.toFixed(1)}점`} />
        <p className="landing-app-score-total">리뷰 {formatNumber(TOTAL)}개 · App Store·Google Play</p>
        <div className="landing-app-score-bars" role="group" aria-label="점수별 후기 보기">
          <button
            ref={allRef}
            type="button"
            className="landing-app-score-all"
            aria-pressed={score === null}
            onClick={() => choose(null)}
          >
            전체 후기
          </button>
          {SCORES.map((item) => {
            const share = RATING_COUNTS[item] / TOTAL;
            return (
              <button
                key={item}
                type="button"
                className="landing-app-score-row"
                aria-pressed={score === item}
                aria-label={`${item}점 후기 보기, 전체의 ${Math.round(share * 100)}%`}
                onClick={() => choose(score === item ? null : item)}
                style={{ '--landing-app-share': `${share * 100}%` } as CSSProperties}
              >
                <span className="landing-app-score-label">
                  {item}
                  <Icon name="star" size={12} />
                </span>
                <span className="landing-app-score-track" aria-hidden="true">
                  <span />
                </span>
                <span className="landing-app-score-count">{formatNumber(RATING_COUNTS[item])}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="landing-app-review-list">
        {shown.length ? (
          <ul className="landing-app-review-grid" key={`${score}`}>
            {shown.map((review, index) => {
              const voted = helpful.includes(review.id);
              return (
                <li key={review.id} style={{ '--i': index } as CSSProperties}>
                  <Card className="landing-app-review" size="sm">
                    <Card.Body>
                      <div className="landing-app-review-head">
                        <Avatar size="sm" name={review.name} initials={review.name.slice(1)} />
                        <span className="landing-app-review-who">
                          <strong>{review.name}</strong>
                          <span>{review.date}</span>
                        </span>
                        <Rating value={review.rating} readOnly size="xs" aria-label={`5점 만점에 ${review.rating}점`} />
                      </div>
                      <p className="landing-app-review-text">{review.text}</p>
                      <Button
                        size="xs"
                        variant="ghost"
                        className="landing-app-review-helpful"
                        pressed={voted}
                        leftIcon={<Icon name="heart" size={14} />}
                        onClick={() =>
                          setHelpful((list) =>
                            voted ? list.filter((id) => id !== review.id) : [...list, review.id],
                          )
                        }
                      >
                        도움돼요 {formatNumber(review.helpful + (voted ? 1 : 0))}
                      </Button>
                    </Card.Body>
                  </Card>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            variant="dashed"
            icon={<Icon name="message-circle" size={22} />}
            title={`${score}점 후기가 아직 없어요`}
            description="스토어의 최근 후기 중에서 골라 보여 드려요."
            actions={
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  choose(null);
                  // 누른 버튼이 사라지므로 포커스를 ‘전체 후기’로 옮긴다
                  requestAnimationFrame(() => allRef.current?.focus());
                }}
              >
                전체 후기 보기
              </Button>
            }
          />
        )}
        {list.length > FIRST && (
          <Button
            variant="outline"
            className="landing-app-review-more"
            aria-expanded={expanded}
            rightIcon={<Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} />}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? '접기' : `후기 ${list.length - FIRST}개 더 보기`}
          </Button>
        )}
      </div>
      <LiveRegion message={message} />
    </div>
  );
}
