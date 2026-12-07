import React, { forwardRef, useMemo, useRef } from 'react';
import { useCountUp, type CountUpStart } from './motion';
import { useComposedRef } from './motion/shared';
import { cx } from './utils';

export interface CountingNumberProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children' | 'prefix'> {
  /** 최종 값 */
  value: number;
  /** `Intl.NumberFormat` 옵션 (통화·퍼센트·소수 자릿수 …) */
  format?: Intl.NumberFormatOptions;
  /** `Intl.NumberFormat` 로캘. 생략하면 런타임 기본값 */
  locale?: string | string[];
  /**
   * 세는 시간(ms)
   * @default 1200
   */
  duration?: number;
  /**
   * `mount`는 마운트하자마자, `visible`은 30% 보일 때 센다
   * @default 'mount'
   */
  start?: CountUpStart;
  /**
   * 처음 셀 때 출발 값
   * @default 0
   */
  from?: number;
  /** 숫자 앞에 붙는 단위(₩ · +). 작고 옅은 글자로, 읽기 순서대로 읽힌다 */
  prefix?: React.ReactNode;
  /** 숫자 뒤에 붙는 단위(원 · 건 · % · 명). 작고 옅은 글자로, 읽기 순서대로 읽힌다 */
  suffix?: React.ReactNode;
}

/**
 * NEOWAVE CountingNumber — `nw-counting-number`
 *
 * 숫자가 0에서 목표값까지 세어 올라간다(ease-out-expo). 값이 바뀌면 지금 보이는 값에서 이어 센다.
 * 움직이는 숫자는 `aria-hidden`이고 최종값만 스크린리더에 읽힌다. reduced motion이면 바로 최종값.
 *
 * @example
 * ```tsx
 * <CountingNumber value={12840} locale="ko-KR" start="visible" />
 * ```
 */
export const CountingNumber = forwardRef<HTMLSpanElement, CountingNumberProps>(({
  value,
  format,
  locale,
  duration,
  start = 'mount',
  from,
  prefix,
  suffix,
  className,
  ...props
}, ref) => {
  const inner = useRef<HTMLSpanElement | null>(null);
  const setRef = useComposedRef(inner, ref);
  const text = useCountUp(value, { duration, format, locale, start, from, ref: inner });

  const formatKey = `${JSON.stringify(locale ?? null)}|${JSON.stringify(format ?? null)}`;
  const final = useMemo(() => new Intl.NumberFormat(locale, format).format(value), [value, formatKey]);

  return (
    <span ref={setRef} className={cx('nw-counting-number', className)} {...props}>
      {prefix != null && <span className="nw-counting-number__unit nw-counting-number__unit--prefix">{prefix}</span>}
      <span className="nw-counting-number__value" aria-hidden="true">
        {text}
      </span>
      <span className="nw-sr-only">{final}</span>
      {suffix != null && <span className="nw-counting-number__unit">{suffix}</span>}
    </span>
  );
});

CountingNumber.displayName = 'CountingNumber';

export default CountingNumber;
