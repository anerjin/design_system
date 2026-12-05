import type { CSSProperties } from 'react';
import { clock } from '../shared/time';
import { LEVEL, LEVELS, type Bucket } from './admin-logs-data';

/**
 * 시간대별 로그 수 막대(레벨별로 쌓음). 막대 하나가 버튼이라 누르면 그 구간만 보고, 다시 누르면 푼다.
 * 높이는 가장 많은 구간 기준. 막대는 아래에서 자라 오르고(× --nw-motion), 고른 막대 말고는 흐려진다.
 */
export function LogHistogram({
  buckets,
  selected,
  onSelect,
}: {
  buckets: Bucket[];
  selected: number | null;
  onSelect: (start: number | null) => void;
}) {
  const max = Math.max(1, ...buckets.map((bucket) => bucket.total));
  const span = (bucket: Bucket) => `${clock(bucket.start, { hour12: false })}–${clock(bucket.end, { hour12: false })}`;

  return (
    <div className="admin-logs-histogram">
      <ol className="admin-logs-bars" aria-label="시간대별 로그 수 — 막대를 누르면 그 구간만 봅니다">
        {buckets.map((bucket, index) => {
          const pressed = selected === bucket.start;
          const parts = LEVELS.filter((level) => bucket.counts[level]).map(
            (level) => `${LEVEL[level].label} ${bucket.counts[level]}`,
          );
          return (
            <li key={bucket.start} className="admin-logs-bar-slot">
              <button
                type="button"
                className="admin-logs-bar"
                aria-pressed={pressed}
                aria-label={`${span(bucket)}, 로그 ${bucket.total}건${parts.length ? ` (${parts.join(', ')})` : ''}`}
                title={`${span(bucket)} · ${bucket.total}건`}
                data-dim={selected !== null && !pressed ? '' : undefined}
                // 한 건이라도 있으면 보이게(최소 3%)
                style={{ '--admin-logs-h': bucket.total ? Math.max(bucket.total / max, 0.03) : 0, '--admin-logs-i': index } as CSSProperties}
                onClick={() => onSelect(pressed ? null : bucket.start)}
              >
                <span className="admin-logs-bar-stack" aria-hidden="true">
                  {LEVELS.map((level) =>
                    bucket.counts[level] ? (
                      <span
                        key={level}
                        className="admin-logs-bar-part"
                        data-level={level}
                        style={{ flexGrow: bucket.counts[level] } as CSSProperties}
                      />
                    ) : null,
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="admin-logs-axis" aria-hidden="true">
        <span>{clock(buckets[0].start, { hour12: false })}</span>
        <span>{clock(buckets[Math.floor(buckets.length / 2)].start, { hour12: false })}</span>
        <span>지금</span>
      </div>
    </div>
  );
}
