import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { cx } from './utils';

export type CountdownVariant = 'default' | 'inline';

const VARIANT: Record<CountdownVariant, string | undefined> = {
  default: undefined,
  inline: 'nw-countdown--inline',
};

export interface CountdownProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 표시할 숫자 (0~99). CSS가 `--value`로 숫자 열을 굴려서 보여준다.
   */
  value: number;

  /** 스크린리더용 설명 */
  label?: string;
  /**
   * 모양. inline은 문장 속 숫자(“30초 뒤에 다시 보낼 수 있습니다”) — 본문 크기 그대로,
   * 고정폭 글꼴·진한 글자로 둘레 글자와 구분한다.
   * @default 'default'
   */
  variant?: CountdownVariant;
  /**
   * 숫자가 바뀔 때마다 화면 낭독기가 읽게 한다(aria-live="polite"). 매초 바뀌는 대기 시간을 읽으면
   * 다른 안내를 덮으므로 inline은 끈다 — 그때는 숫자 대신 고정된 문장으로 알린다.
   * 꺼져 있어도 role="timer"와 label은 남아 포커스·탐색으로는 읽힌다.
   * @default variant가 inline이면 false, 아니면 true
   */
  live?: boolean;
}

/**
 * NEOWAVE Countdown — `nw-countdown`
 *
 * 숫자가 바뀔 때 굴러가는 애니메이션이 붙는다. 0~99만 표현할 수 있다.
 * 여러 자리를 이어붙이려면 `CountdownTimer`를 쓴다.
 *
 * @example
 * ```tsx
 * <Countdown value={42} label="42초 남음" />
 * <Countdown variant="inline" value={wait} label={`${wait}초`} />초 뒤에 다시 보낼 수 있습니다
 * ```
 */
export const Countdown = forwardRef<HTMLSpanElement, CountdownProps>(({
  value,
  label,
  variant = 'default',
  live = variant !== 'inline',
  className,
  style,
  ...props
}, ref) => {
  const clamped = Math.min(Math.max(Math.trunc(value), 0), 99);

  return (
    <span ref={ref} className={cx('nw-countdown', VARIANT[variant], className)} {...props}>
      <span
        style={{ '--value': clamped, ...style } as React.CSSProperties}
        role="timer"
        aria-live={live ? 'polite' : 'off'}
        aria-label={label ?? String(clamped)}
      >
        {clamped}
      </span>
    </span>
  );
});

Countdown.displayName = 'Countdown';

export type CountdownTimerSize = 'sm' | 'md';

const TIMER_SIZE: Record<CountdownTimerSize, string | undefined> = {
  sm: 'nw-countdown-timer--sm',
  md: undefined,
};

export interface CountdownTimerProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 목표 시각. 이 시점까지 남은 시간을 센다.
   * 시각 값(`getTime()`)으로 비교하므로 렌더마다 같은 시각의 새 `Date`를 넘겨도 다시 세지 않는다.
   */
  target: Date;

  /**
   * 일 단위까지 보여준다
   * @default true
   */
  showDays?: boolean;

  /** 다 셌을 때 목표 시각마다 한 번 호출된다. 인라인 함수여도 된다 */
  onComplete?: () => void;

  /**
   * 바뀔 때마다 화면 낭독기가 읽게 한다. 초가 매초 바뀌어 다른 안내를 덮으므로 기본은 끈다 —
   * 묶음 전체가 role="timer"라 탐색하면 읽히고, 끝나는 순간은 onComplete에서 따로 알린다.
   * @default false
   */
  live?: boolean;

  /**
   * 크기. md는 단위마다 큰 숫자와 그 아래 이름(행사 개막처럼 화면의 주인공).
   * sm은 글과 나란한 한 줄 `2일 03:12:09` — 작은 본문 글자, 시·분·초는 두 자리에 쌍점,
   * 시·분·초 이름은 화면 낭독기에만. 블록(div)이라 `<p>` 속이 아니라 글과 나란한 줄(flex) 안에 둔다.
   * @default 'md'
   */
  size?: CountdownTimerSize;
}

const UNIT_LABEL: Record<'days' | 'hours' | 'minutes' | 'seconds', string> = {
  days: '일',
  hours: '시간',
  minutes: '분',
  seconds: '초',
};

function remaining(targetTime: number) {
  const diff = Math.max(targetTime - Date.now(), 0);
  const totalSeconds = Math.floor(diff / 1000);

  return {
    done: diff === 0,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/**
 * NEOWAVE CountdownTimer — 목표 시각까지 남은 시간
 *
 * @example
 * ```tsx
 * <CountdownTimer target={new Date(Date.now() + 3 * 3600_000)} />
 * <div className="row"><span>할인 마감까지</span><CountdownTimer size="sm" target={saleEnds} /></div>
 * ```
 */
export const CountdownTimer = forwardRef<HTMLDivElement, CountdownTimerProps>(({
  target,
  showDays = true,
  onComplete,
  live = false,
  size = 'md',
  className,
  ...props
}, ref) => {
  const targetTime = target.getTime();
  const [left, setLeft] = useState(() => remaining(targetTime));

  // 콜백은 ref로 들고 있다. 의존성에 넣으면 인라인 함수가 렌더마다 타이머를 다시 걸어
  // 완료 뒤에도 1초마다 다시 불린다.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  // Date 객체가 아니라 시각 값에 걸어야 target={new Date(...)}가 렌더마다 처음부터 세지 않는다
  useEffect(() => {
    setLeft(remaining(targetTime));
    const timer = setInterval(() => {
      const next = remaining(targetTime);
      setLeft(next);
      if (next.done) {
        clearInterval(timer);
        onCompleteRef.current?.();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [targetTime]);

  const units = (showDays
    ? (['days', 'hours', 'minutes', 'seconds'] as const)
    : (['hours', 'minutes', 'seconds'] as const));

  return (
    <div ref={ref} role="timer" className={cx('nw-countdown-timer', TIMER_SIZE[size], className)} {...props}>
      {units.map((unit) => (
        <div key={unit} className="nw-countdown-timer__unit">
          <span className="nw-countdown nw-countdown-timer__value">
            <span
              style={{ '--value': left[unit] } as React.CSSProperties}
              aria-live={live ? 'polite' : 'off'}
            >
              {left[unit]}
            </span>
          </span>
          <span className={cx('nw-countdown-timer__label', size === 'sm' && unit !== 'days' && 'nw-sr-only')}>
            {UNIT_LABEL[unit]}
          </span>
        </div>
      ))}
    </div>
  );
});

CountdownTimer.displayName = 'CountdownTimer';

export default Countdown;
