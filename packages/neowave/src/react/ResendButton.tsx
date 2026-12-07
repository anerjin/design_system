import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Button, type ButtonSize, type ButtonVariant } from './Button';
import { Countdown } from './Countdown';
import { Icon } from './Icon';
import { cx } from './utils';

/** 세는 동안의 모양 — 버튼이 글자 줄로 바뀜 · 버튼이 남아 숫자를 담음 */
export type ResendButtonDisplay = 'text' | 'button';

/** 남은 시간 — 초(“27초”) · 분:초(“2:59”, 1분이 넘는 대기) */
export type ResendButtonFormat = 'seconds' | 'clock';

const WAIT_SIZE: Record<ButtonSize, string> = {
  xs: 'nw-resend-button__wait--xs',
  sm: 'nw-resend-button__wait--sm',
  md: 'nw-resend-button__wait--md',
  lg: 'nw-resend-button__wait--lg',
  xl: 'nw-resend-button__wait--xl',
};

const DISPLAY: Record<ResendButtonDisplay, string> = {
  text: 'nw-resend-button--text',
  button: 'nw-resend-button--button',
};

/** 기본 대기 글 — 숫자 뒤에 붙는다 */
const WAIT_TEXT: Record<ResendButtonFormat, string> = {
  seconds: '초 뒤에 다시 보낼 수 있습니다',
  clock: ' 뒤에 다시 보낼 수 있습니다',
};

export interface ResendButtonProps {
  /**
   * 다시 보내기까지 기다리는 시간(초)
   * @default 30
   */
  seconds?: number;
  /**
   * 처음부터 세며 시작한다 — 방금 보낸 화면. false면 버튼부터
   * @default true
   */
  waiting?: boolean;
  /**
   * 버튼 글자
   * @default '다시 보내기'
   */
  children?: React.ReactNode;
  /**
   * 세는 동안 숫자 뒤 글자(`display="text"`)
   * @default format이 seconds면 '초 뒤에 다시 보낼 수 있습니다', clock이면 ' 뒤에 다시 보낼 수 있습니다'
   */
  waitText?: string;
  /**
   * 다시 보냈을 때. Promise를 돌려주면 끝날 때까지 버튼이 아이콘을 돌리며 기다리고(aria-busy, 포커스는 그대로),
   * 이루어지면 세기 시작하고 실패하면 버튼으로 남는다(오류 안내는 화면 몫)
   */
  onResend?: () => void | Promise<unknown>;
  /**
   * 세는 동안의 모양. text는 버튼이 흐린 글자 줄(“27초 뒤에 …”)로 바뀌고, button은 버튼이 남아(누를 수 없음) 끝에 남은 시간을 담는다 —
   * 버튼이 사라지면 안 되는 곳(폼 아래 큰 버튼, 버튼 줄)
   * @default 'text'
   */
  display?: ResendButtonDisplay;
  /**
   * 버튼이 줄 폭을 채운다(`display="button"`과 함께 — 모바일 폼 아래)
   * @default false
   */
  block?: boolean;
  /**
   * 남은 시간 표기. clock은 분:초(“2:59”) — 문자 인증처럼 1분이 넘게 기다릴 때. seconds는 99초까지
   * @default 'seconds'
   */
  format?: ResendButtonFormat;
  /** 다시 보낼 수 있는 횟수. 다 쓰고 대기가 끝나면 버튼 대신 `limitText`를 보인다 */
  maxAttempts?: number;
  /**
   * `maxAttempts`를 다 쓴 뒤의 글
   * @default '보낼 수 있는 횟수를 모두 썼습니다. 잠시 후 처음부터 다시 시도해 주세요.'
   */
  limitText?: React.ReactNode;
  /**
   * 버튼 크기(세는 동안의 글자 줄도 같은 높이)
   * @default 'sm'
   */
  size?: ButtonSize;
  /**
   * 버튼 모양
   * @default 'ghost'
   */
  variant?: ButtonVariant;
  disabled?: boolean;
  className?: string;
}

const isPromise = (value: unknown): value is Promise<unknown> =>
  !!value && typeof (value as Promise<unknown>).then === 'function';

/**
 * NEOWAVE ResendButton — `nw-resend-button`
 *
 * 인증 메일·코드를 보낸 뒤 N초를 세고 '다시 보내기' 버튼으로 돌아온다. 누른 버튼이 대기 글자로 바뀌어도
 * 포커스가 body로 떨어지지 않게 글자로, 다 세면 다시 버튼으로 옮긴다(포커스가 이 안에 있을 때만).
 * 숫자는 Countdown inline이라 매초 읽히지 않고, 글자로 가면 한 문장으로 읽힌다.
 * 버튼을 남기고 숫자만 담기(`display="button"`), 분:초(`format="clock"`), 횟수 제한(`maxAttempts`),
 * 보내는 동안 기다리기(`onResend`가 Promise)를 고를 수 있다.
 *
 * @example
 * ```tsx
 * <ResendButton onResend={sendAgain}>코드 다시 보내기</ResendButton>
 * <ResendButton display="button" format="clock" seconds={180} maxAttempts={3} onResend={() => api.sendSms()}>
 *   인증번호 다시 받기
 * </ResendButton>
 * ```
 */
export const ResendButton = forwardRef<HTMLElement, ResendButtonProps>(
  (
    {
      seconds = 30,
      waiting = true,
      children = '다시 보내기',
      format = 'seconds',
      waitText = WAIT_TEXT[format],
      onResend,
      display = 'text',
      block = false,
      maxAttempts,
      limitText = '보낼 수 있는 횟수를 모두 썼습니다. 잠시 후 처음부터 다시 시도해 주세요.',
      size = 'sm',
      variant = 'ghost',
      disabled,
      className,
    },
    ref,
  ) => {
    const [wait, setWait] = useState(waiting ? seconds : 0);
    const [sent, setSent] = useState(0);
    const [sending, setSending] = useState(false);
    const counting = wait > 0;
    const exhausted = !counting && maxAttempts !== undefined && sent >= maxAttempts;
    /** 버튼 대신 글자 줄 — 세는 동안(text) 또는 횟수를 다 쓴 뒤 */
    const asText = exhausted || (counting && display === 'text');
    const textRef = useRef<HTMLSpanElement | null>(null);
    const buttonRef = useRef<HTMLElement | null>(null);
    /** 포커스가 이 안에 있었나 — 버튼↔글자가 바뀔 때만 따라 옮긴다 */
    const holding = useRef(false);

    useEffect(() => {
      if (!counting) return undefined;
      const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
      return () => window.clearTimeout(timer);
    }, [counting, wait]);

    useEffect(() => {
      if (holding.current) (asText ? textRef : buttonRef).current?.focus();
    }, [asText]);

    const setRef = (node: HTMLElement | null) => {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLElement | null>).current = node;
    };
    const hold = {
      onFocus: () => {
        holding.current = true;
      },
      onBlur: () => {
        holding.current = false;
      },
    };

    const started = () => {
      setSent((value) => value + 1);
      setWait(seconds);
    };
    const resend = () => {
      if (counting || sending) return;
      const result = onResend?.();
      if (!isPromise(result)) {
        started();
        return;
      }
      setSending(true);
      result.then(
        () => {
          setSending(false);
          started();
        },
        () => setSending(false),
      );
    };

    const minutes = Math.floor(wait / 60);
    const rest = wait % 60;
    const left =
      format === 'clock' ? (
        <span className="nw-resend-button__clock" role="timer" aria-label={minutes ? `${minutes}분 ${rest}초` : `${rest}초`}>
          <Countdown variant="inline" value={minutes} aria-hidden="true" />:
          <Countdown variant="inline" value={rest} aria-hidden="true" style={{ '--digits': 2 } as React.CSSProperties} />
        </span>
      ) : (
        <Countdown variant="inline" value={wait} label={display === 'button' ? `${wait}초` : undefined} />
      );

    if (asText) {
      return (
        <span
          ref={(node) => {
            textRef.current = node;
            setRef(node);
          }}
          tabIndex={-1}
          className={cx('nw-resend-button__wait', WAIT_SIZE[size], exhausted && 'nw-resend-button__wait--limit', className)}
          {...hold}
        >
          {exhausted ? (
            limitText
          ) : (
            <>
              {left}
              {waitText}
            </>
          )}
        </span>
      );
    }

    const blocked = counting || sending;
    return (
      <Button
        ref={(node: HTMLElement | null) => {
          buttonRef.current = node;
          setRef(node);
        }}
        type="button"
        size={size}
        variant={variant}
        block={block}
        disabled={disabled}
        // 세는 동안 · 보내는 동안에도 포커스가 남게 disabled 대신 aria-disabled
        aria-disabled={blocked || undefined}
        aria-busy={sending || undefined}
        leftIcon={<Icon name="refresh-cw" size="1em" className="nw-resend-button__icon" />}
        className={cx('nw-resend-button', DISPLAY[display], className)}
        onClick={resend}
        {...hold}
      >
        {children}
        {counting && (
          <span className="nw-resend-button__left">
            {left}
            {format === 'seconds' && <span aria-hidden="true">초</span>}
          </span>
        )}
      </Button>
    );
  },
);

ResendButton.displayName = 'ResendButton';

export default ResendButton;
