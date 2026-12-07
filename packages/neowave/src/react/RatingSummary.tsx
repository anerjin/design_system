import React, { forwardRef, useId } from 'react';
import { Icon } from './Icon';
import { Rating } from './Rating';
import { cx } from './utils';

export type RatingSummaryLayout = 'stack' | 'side';
export type RatingSummarySize = 'sm' | 'md';
export type RatingSummaryCountFormat = 'count' | 'percent';

export interface RatingSummaryAspect {
  /** 고유 키. 없으면 순서 */
  key?: string;
  /** 항목 이름 — "청결도", "위치" */
  label: string;
  /** 그 항목의 평균(0 – 만점) */
  value: number;
}

const LAYOUT: Record<RatingSummaryLayout, string> = {
  stack: 'nw-rating-summary--stack',
  side: 'nw-rating-summary--side',
};
const SIZE: Record<RatingSummarySize, string> = {
  sm: 'nw-rating-summary--sm',
  md: 'nw-rating-summary--md',
};

export interface RatingSummaryProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** 점수별 개수, **높은 점수부터** (`[5점, 4점, 3점, 2점, 1점]`). 길이가 만점이다 */
  counts: readonly number[];
  /** 평균. 없으면 counts로 계산한다 */
  average?: number;
  /** 평균 아래 한 줄(출처 등). 개수 문장 뒤에 붙는다 */
  caption?: React.ReactNode;
  /**
   * 개수 문장
   * @default (total) => `리뷰 ${total}개`
   */
  countLabel?: (total: string) => React.ReactNode;
  /** 고른 점수(제어). null = 전체 */
  selected?: number | null;
  /** 주면 점수 줄이 누르는 버튼이 된다 — 같은 점수를 다시 누르면 null(전체) */
  onSelect?: (score: number | null) => void;
  /**
   * 점수를 고를 수 있을 때 맨 위의 '전체' 버튼 이름. 빈 문자열이면 버튼을 그리지 않는다
   * @default '전체 리뷰'
   */
  allLabel?: string;
  /**
   * 배치 — stack은 평균 위·막대 아래(옆 칸), side는 평균 왼쪽·막대 오른쪽(본문 폭)
   * @default 'stack'
   */
  layout?: RatingSummaryLayout;
  /** @default 'md' */
  size?: RatingSummarySize;
  /**
   * 막대 묶음의 이름
   * @default 고를 수 있으면 '점수별 리뷰 보기', 아니면 '별점 분포'
   */
  barsLabel?: string;
  /**
   * 점수 줄 끝 숫자 — count는 개수, percent는 비율(%)
   * @default 'count'
   */
  countFormat?: RatingSummaryCountFormat;
  /** 항목별 평균(청결도 · 위치 · 친절 …) — 분포 아래에 이름 · 막대 · 점수 줄로 */
  aspects?: readonly RatingSummaryAspect[];
  /**
   * 항목별 점수 묶음의 이름
   * @default '항목별 점수'
   */
  aspectsLabel?: string;
}

const fmt = (n: number) => n.toLocaleString('ko-KR');

/**
 * NEOWAVE RatingSummary — `nw-rating-summary`
 *
 * 평균 점수(큰 숫자 + 별) · 리뷰 개수 · 점수별 분포 막대. `onSelect`를 주면 막대 줄이
 * 토글 버튼(aria-pressed)이 되어 그 점수의 리뷰만 고르게 한다 — 목록 거르기는 화면이 한다.
 * 숙소 · 강의처럼 항목별 평균이 있으면 `aspects`로 분포 아래에 함께 그린다. 줄 끝 숫자는 `countFormat`으로 개수 · 비율.
 * 모션: 막대가 처음 그려질 때 왼쪽에서 자라고(× --nw-motion), 고른 줄은 선택 배경이 빠르게 바뀐다.
 *
 * @example
 * ```tsx
 * <RatingSummary counts={[980, 180, 40, 20, 14]} selected={score} onSelect={setScore} />
 * <RatingSummary counts={counts} aspects={[{ label: '청결도', value: 4.8 }, { label: '위치', value: 4.6 }]} countFormat="percent" />
 * ```
 */
export const RatingSummary = forwardRef<HTMLDivElement, RatingSummaryProps>(
  (
    {
      counts,
      average,
      caption,
      countLabel = (total) => `리뷰 ${total}개`,
      selected = null,
      onSelect,
      allLabel = '전체 리뷰',
      layout = 'stack',
      size = 'md',
      barsLabel,
      countFormat = 'count',
      aspects,
      aspectsLabel = '항목별 점수',
      className,
      ...props
    },
    ref,
  ) => {
    const uid = useId();
    const max = counts.length;
    const total = counts.reduce((sum, n) => sum + n, 0);
    const mean = average ?? (total ? counts.reduce((sum, n, i) => sum + n * (max - i), 0) / total : 0);
    const meanText = mean.toFixed(1);
    const interactive = Boolean(onSelect);

    return (
      <div ref={ref} className={cx('nw-rating-summary', LAYOUT[layout], SIZE[size], className)} {...props}>
        <div className="nw-rating-summary__score">
          <p className="nw-rating-summary__value" aria-hidden="true">
            {meanText}
          </p>
          <Rating
            readOnly
            half
            size="sm"
            max={max}
            value={Math.round(mean * 2) / 2}
            aria-label={`${max}점 만점에 ${meanText}점`}
          />
          <p id={`${uid}-total`} className="nw-rating-summary__total">
            {countLabel(fmt(total))}
            {caption && <> · {caption}</>}
          </p>
        </div>

        <div
          className="nw-rating-summary__bars"
          role={interactive ? 'group' : 'list'}
          aria-label={barsLabel ?? (interactive ? '점수별 리뷰 보기' : '별점 분포')}
        >
          {interactive && allLabel && (
            <button
              type="button"
              className="nw-rating-summary__all"
              aria-pressed={selected === null}
              onClick={() => onSelect?.(null)}
            >
              {allLabel}
            </button>
          )}
          {counts.map((count, index) => {
            const score = max - index;
            const share = total ? count / total : 0;
            const percent = Math.round(share * 100);
            const style = { '--_share': share } as React.CSSProperties;
            const inner = (
              <>
                <span className="nw-rating-summary__label" aria-hidden="true">
                  {score}
                  <Icon name="star" size="0.85em" fill="currentColor" />
                </span>
                <span className="nw-rating-summary__track" aria-hidden="true">
                  <span className="nw-rating-summary__fill" />
                </span>
                <span className="nw-rating-summary__count" aria-hidden="true">
                  {countFormat === 'percent' ? `${percent}%` : fmt(count)}
                </span>
              </>
            );
            const name = `${score}점 ${fmt(count)}개, ${percent}%`;
            return interactive ? (
              <button
                key={score}
                type="button"
                className="nw-rating-summary__row"
                style={style}
                aria-pressed={selected === score}
                aria-label={`${score}점 리뷰만 보기, ${fmt(count)}개, ${percent}%`}
                disabled={count === 0}
                onClick={() => onSelect?.(selected === score ? null : score)}
              >
                {inner}
              </button>
            ) : (
              <div key={score} className="nw-rating-summary__row" style={style} role="listitem" aria-label={name}>
                {inner}
              </div>
            );
          })}
        </div>

        {aspects && aspects.length > 0 && (
          <ul className="nw-rating-summary__aspects" aria-label={aspectsLabel}>
            {aspects.map((aspect, index) => {
              const value = Math.min(max, Math.max(0, aspect.value));
              return (
                <li
                  key={aspect.key ?? index}
                  className="nw-rating-summary__aspect"
                  style={{ '--_share': value / max } as React.CSSProperties}
                  aria-label={`${aspect.label} ${max}점 만점에 ${value.toFixed(1)}점`}
                >
                  <span className="nw-rating-summary__aspect-label" aria-hidden="true">
                    {aspect.label}
                  </span>
                  <span className="nw-rating-summary__track" aria-hidden="true">
                    <span className="nw-rating-summary__fill" />
                  </span>
                  <span className="nw-rating-summary__count nw-rating-summary__aspect-value" aria-hidden="true">
                    {value.toFixed(1)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  },
);

RatingSummary.displayName = 'RatingSummary';

export default RatingSummary;
