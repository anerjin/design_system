import React, { forwardRef } from 'react';
import { cx } from './utils';

/** 바탕 글자색과 지나가는 빛의 짝 — ink: 잉크 → 옅은 잉크 · muted: 회색 → 잉크(생각하는 중) · primary: 주요 색 */
export type ShimmeringTextTone = 'ink' | 'muted' | 'primary';
/** band: 글자 위를 빛 띠가 쓸고 지나간다 · wave: 글자가 하나씩 밝아지며 살짝 떠오른다(문자열만) */
export type ShimmeringTextVariant = 'band' | 'wave';

const TONE: Record<ShimmeringTextTone, string | undefined> = {
  ink: undefined,
  muted: 'nw-shimmering-text--muted',
  primary: 'nw-shimmering-text--primary',
};

export interface ShimmeringTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 빛이 한 번 지나가는 시간(ms). 끝나면 바로 다시 지나간다
   * @default 2000
   */
  duration?: number;
  /**
   * 바탕 글자색과 빛
   * @default 'ink'
   */
  tone?: ShimmeringTextTone;
  /**
   * 움직임 — wave는 children이 문자열일 때만(아니면 band)
   * @default 'band'
   */
  variant?: ShimmeringTextVariant;
}

/**
 * NEOWAVE ShimmeringText — `nw-shimmering-text`
 *
 * 글자 위로 옅은 빛 띠가 계속 지나간다(`background-clip: text`, 잉크 → 옅은 잉크).
 * "생각하는 중…", "불러오는 중…" 같은 진행 상태 문구에 쓴다. 글자는 그대로 읽힌다.
 * `variant="wave"`는 글자가 하나씩 밝아지며 살짝 떠오르는 물결이다(화면 글자는 숨기고 전체 문구를 한 번 읽힌다).
 * reduced motion·강제 색상 모드에서는 움직이지 않는 보조 글자색(`ink-muted`)으로 보인다.
 *
 * @example
 * ```tsx
 * <ShimmeringText tone="muted">답변을 만드는 중…</ShimmeringText>
 * ```
 */
export const ShimmeringText = forwardRef<HTMLSpanElement, ShimmeringTextProps>(({
  duration = 2000,
  tone = 'ink',
  variant = 'band',
  className,
  style,
  children,
  ...props
}, ref) => {
  const wave = variant === 'wave' && typeof children === 'string';
  return (
    <span
      ref={ref}
      className={cx('nw-shimmering-text', TONE[tone], wave && 'nw-shimmering-text--wave', className)}
      style={{ '--_duration': `${duration}ms`, ...style } as React.CSSProperties}
      {...props}
    >
      {wave ? (
        <>
          <span aria-hidden="true">
            {Array.from(children).map((char, index) => (
              <span key={index} className="nw-shimmering-text__char" style={{ '--i': index } as React.CSSProperties}>
                {char}
              </span>
            ))}
          </span>
          <span className="nw-sr-only">{children}</span>
        </>
      ) : (
        children
      )}
    </span>
  );
});

ShimmeringText.displayName = 'ShimmeringText';

export default ShimmeringText;
