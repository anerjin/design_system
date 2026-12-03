import React, { forwardRef, useEffect, useMemo, useState } from 'react';
import { cx } from './utils';

export interface SlidingNumberProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 보여 줄 값. 바뀌면 자리마다 숫자 띠가 굴러간다 */
  value: number;
  /** `Intl.NumberFormat` 옵션 (자릿수 구분·소수·통화 …) */
  format?: Intl.NumberFormatOptions;
  /** `Intl.NumberFormat` 로캘. 생략하면 런타임 기본값 */
  locale?: string | string[];
}

const REEL = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const isDigit = (char: string) => char >= '0' && char <= '9';

/**
 * NEOWAVE SlidingNumber — `nw-sliding-number`
 *
 * 주행 거리계(odometer)처럼 자리마다 0~9 띠를 굴려 숫자를 바꾼다. 부호·자릿수 구분·소수점은 그대로 두고,
 * 자리는 오른쪽부터 맞춰서 99 → 100처럼 길이가 바뀌어도 기존 자리가 이어 굴러간다(새 자리는 펼쳐지며 들어온다).
 * 마운트할 때는 굴리지 않는다. reduced motion이면 바로 바뀐다. 스크린리더에는 서식이 적용된 값만 읽힌다.
 *
 * @example
 * ```tsx
 * <SlidingNumber value={count} locale="ko-KR" />
 * ```
 */
export const SlidingNumber = forwardRef<HTMLSpanElement, SlidingNumberProps>(({
  value,
  format,
  locale,
  className,
  ...props
}, ref) => {
  const formatKey = `${JSON.stringify(locale ?? null)}|${JSON.stringify(format ?? null)}`;
  const formatted = useMemo(() => new Intl.NumberFormat(locale, format).format(value), [value, formatKey]);
  const chars = Array.from(formatted);

  // 첫 프레임이 지나야 새 자리의 진입(@starting-style)을 켠다 — 마운트 때는 굴리지 않는다
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span
      ref={ref}
      className={cx('nw-sliding-number', className)}
      data-ready={ready ? '' : undefined}
      {...props}
    >
      <span className="nw-sliding-number__track" aria-hidden="true">
        {chars.map((char, i) => {
          // 오른쪽부터 센 위치를 키로 써서 자리 수가 바뀌어도 같은 자리를 유지한다
          const place = chars.length - i;
          if (!isDigit(char)) {
            return (
              <span key={`s${place}${char}`} className="nw-sliding-number__symbol">
                {char}
              </span>
            );
          }
          return (
            <span
              key={`d${place}`}
              className="nw-sliding-number__digit"
              style={{ '--d': char } as React.CSSProperties}
            >
              <span className="nw-sliding-number__reel">
                {REEL.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
      <span className="nw-sr-only">{formatted}</span>
    </span>
  );
});

SlidingNumber.displayName = 'SlidingNumber';

export default SlidingNumber;
