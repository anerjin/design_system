import React, { forwardRef } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

export type DiffHandle = 'bar' | 'arrows';

const HANDLE: Record<DiffHandle, string> = {
  bar: 'nw-diff--bar',
  arrows: 'nw-diff--arrows',
};

export interface DiffProps extends React.HTMLAttributes<HTMLElement> {
  /** 왼쪽(기준) 내용 */
  before: React.ReactNode;

  /** 오른쪽(비교) 내용 */
  after: React.ReactNode;

  /** 스크린리더용 설명 */
  label?: string;

  /** 왼쪽 위 모서리 표시("전", "원본") — 손잡이가 지나가면 함께 가려진다 */
  beforeLabel?: React.ReactNode;

  /** 오른쪽 위 모서리 표시("후", "보정") */
  afterLabel?: React.ReactNode;

  /**
   * 처음 손잡이 위치(왼쪽에서 %, 0–100)
   * @default 50
   */
  defaultPosition?: number;

  /**
   * 손잡이 모양 — bar는 세로 알약, arrows는 좌우 화살표가 든 동그라미(사진 비교)
   * @default 'bar'
   */
  handle?: DiffHandle;
}

/**
 * NEOWAVE Diff — `nw-diff`
 *
 * 가운데 손잡이를 끌어 두 내용을 겹쳐 비교한다.
 * 높이는 지정하지 않으니 `aspect-ratio`나 `height`를 준다(`style={{ aspectRatio: '16 / 9' }}`).
 * 모서리 표시(`beforeLabel`·`afterLabel`)는 그 판과 함께 가려진다.
 *
 * @example
 * ```tsx
 * <Diff
 *   style={{ aspectRatio: '16 / 9' }}
 *   before={<img src="/before.jpg" alt="변경 전" />}
 *   after={<img src="/after.jpg" alt="변경 후" />}
 *   beforeLabel="전"
 *   afterLabel="후"
 * />
 * ```
 */
export const Diff = forwardRef<HTMLElement, DiffProps>(
  ({ before, after, label = '변경 전후 비교', beforeLabel, afterLabel, defaultPosition, handle = 'bar', className, style, ...props }, ref) => {
    const position = defaultPosition === undefined ? undefined : Math.min(100, Math.max(0, defaultPosition));
    return (
      <figure
        ref={ref as React.Ref<HTMLElement>}
        className={cx('nw-diff', HANDLE[handle], className)}
        tabIndex={0}
        aria-label={label}
        style={position === undefined ? style : ({ '--_pos': position, ...style } as React.CSSProperties)}
        {...props}
      >
        <div className="nw-diff__before" role="img">
          {before}
          {beforeLabel != null && <span className="nw-diff__label nw-diff__label--before">{beforeLabel}</span>}
        </div>
        <div className="nw-diff__after" role="img">
          {after}
          {afterLabel != null && <span className="nw-diff__label nw-diff__label--after">{afterLabel}</span>}
          {handle === 'arrows' && (
            <span className="nw-diff__knob" aria-hidden="true">
              <Icon name="chevron-left" size={14} />
              <Icon name="chevron-right" size={14} />
            </span>
          )}
        </div>
        <div className="nw-diff__resizer" />
      </figure>
    );
  },
);

Diff.displayName = 'Diff';

export default Diff;
