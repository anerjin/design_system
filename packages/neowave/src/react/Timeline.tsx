import { Icon } from './Icon';
import React, { forwardRef } from 'react';
import { cx } from './utils';

export type TimelineDirection = 'vertical' | 'horizontal';

const DIRECTION: Record<TimelineDirection, string> = {
  vertical: 'nw-timeline--vertical',
  horizontal: 'nw-timeline--horizontal',
};

/** 항목 표식의 상태 색 — 실패 · 장애(error), 지연 · 저하(warning), 정상 · 복구(success), 점검 · 안내(info) */
export type TimelineTone = 'success' | 'warning' | 'error' | 'info';

const TONE: Record<TimelineTone, string> = {
  success: 'nw-timeline__item--success',
  warning: 'nw-timeline__item--warning',
  error: 'nw-timeline__item--error',
  info: 'nw-timeline__item--info',
};

export interface TimelineItem {
  /** 고유 식별자 */
  id: string;

  /** 시작 쪽 내용 (보통 시각·날짜) */
  start?: React.ReactNode;

  /** 끝 쪽 내용 (보통 사건 설명) */
  end?: React.ReactNode;

  /** 가운데 표식. 생략하면 기본 체크 아이콘이 들어간다 */
  icon?: React.ReactNode;

  /**
   * 이 항목까지 완료된 것으로 표시한다 (선이 강조된다)
   * @default false
   */
  done?: boolean;

  /**
   * 내용을 상자로 감싼다
   * @default true
   */
  box?: boolean;

  /** 표식을 상태 색(역할색의 진한 글자)으로 — 완료 강조보다 앞선다 */
  tone?: TimelineTone;
}

export interface TimelineProps extends React.HTMLAttributes<HTMLUListElement> {
  /** 타임라인 항목 */
  items: TimelineItem[];

  /**
   * 진행 방향
   * @default 'vertical'
   */
  direction?: TimelineDirection;

  /**
   * 좁은 폭에 맞춰 한쪽으로 몰아 붙인다
   * @default false
   */
  compact?: boolean;

  /**
   * 표식을 선 시작점에 붙인다
   * @default false
   */
  snapIcon?: boolean;

  /**
   * compact에서 내용이 줄 끝까지 채운다 — 펼치는 로그 · 활동 기록처럼 내용이 카드 · 버튼 줄일 때
   * @default false
   */
  fill?: boolean;
}

const DEFAULT_ICON = <Icon name="circle-check" size="1em" />;

/**
 * NEOWAVE Timeline — `nw-timeline`
 *
 * `done`인 구간의 선과 표식은 짙은 회색 강조색으로 칠해진다. 항목의 `tone`은 표식을 상태 색으로(실패 · 장애),
 * `fill`은 compact 내용을 줄 끝까지 채운다(펼치는 로그).
 *
 * @example
 * ```tsx
 * <Timeline
 *   items={[
 *     { id: '1', start: '1984', end: '매킨토시 출시', done: true },
 *     { id: '2', start: '1998', end: 'iMac 출시', done: true },
 *     { id: '3', start: '2007', end: 'iPhone 출시' },
 *   ]}
 * />
 * ```
 */
export const Timeline = forwardRef<HTMLUListElement, TimelineProps>(
  ({ items, direction = 'vertical', compact = false, snapIcon = false, fill = false, className, ...props }, ref) => (
    <ul
      ref={ref}
      tabIndex={direction === 'horizontal' ? 0 : undefined}
      className={cx(
        'nw-timeline',
        DIRECTION[direction],
        compact && 'nw-timeline--compact',
        snapIcon && 'nw-timeline--snap-icon',
        fill && 'nw-timeline--fill',
        className,
      )}
      {...props}
    >
      {items.map((item, index) => {
        const box = item.box ?? true;
        const nextDone = items[index + 1]?.done;
        const start = item.start && <div className={cx('nw-timeline__start', box && 'nw-timeline__box')}>{item.start}</div>;
        const end = item.end && <div className={cx('nw-timeline__end', box && 'nw-timeline__box')}>{item.end}</div>;

        return (
          <li key={item.id} className={cx('nw-timeline__item', item.done && 'is-active', item.tone && TONE[item.tone])}>
            {index > 0 && <hr className={cx('nw-timeline__line', 'nw-timeline__line--before', item.done && 'is-active')} />}

            {/* compact: 시작·끝 내용을 한 칸에 쌓아 선 한쪽에 둔다 */}
            {compact
              ? (start || end) && (
                  <div className="nw-timeline__content">
                    {start}
                    {end}
                  </div>
                )
              : start}

            <div className="nw-timeline__middle">{item.icon ?? DEFAULT_ICON}</div>

            {!compact && end}

            {index < items.length - 1 && <hr className={cx('nw-timeline__line', 'nw-timeline__line--after', nextDone && 'is-active')} />}
          </li>
        );
      })}
    </ul>
  ),
);

Timeline.displayName = 'Timeline';

export default Timeline;
