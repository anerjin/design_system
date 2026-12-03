import React, { forwardRef } from 'react';
import { cx } from './utils';

export interface ShimmeringTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 빛이 한 번 지나가는 시간(ms). 끝나면 바로 다시 지나간다
   * @default 2000
   */
  duration?: number;
}

/**
 * NEOWAVE ShimmeringText — `nw-shimmering-text`
 *
 * 글자 위로 옅은 빛 띠가 계속 지나간다(`background-clip: text`, 잉크 → 옅은 잉크).
 * "생각하는 중…", "불러오는 중…" 같은 진행 상태 문구에 쓴다. 글자는 그대로 읽힌다.
 * reduced motion·강제 색상 모드에서는 움직이지 않는 보조 글자색(`ink-muted`)으로 보인다.
 *
 * @example
 * ```tsx
 * <ShimmeringText>답변을 만드는 중…</ShimmeringText>
 * ```
 */
export const ShimmeringText = forwardRef<HTMLSpanElement, ShimmeringTextProps>(({
  duration = 2000,
  className,
  style,
  children,
  ...props
}, ref) => (
  <span
    ref={ref}
    className={cx('nw-shimmering-text', className)}
    style={{ '--_duration': `${duration}ms`, ...style } as React.CSSProperties}
    {...props}
  >
    {children}
  </span>
));

ShimmeringText.displayName = 'ShimmeringText';

export default ShimmeringText;
