import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Button, type ButtonSize, type ButtonVariant } from './Button';
import { Countdown } from './Countdown';
import { Icon } from './Icon';
import { cx } from './utils';

const WAIT_SIZE: Record<ButtonSize, string> = {
  xs: 'nw-resend-button__wait--xs',
  sm: 'nw-resend-button__wait--sm',
  md: 'nw-resend-button__wait--md',
  lg: 'nw-resend-button__wait--lg',
  xl: 'nw-resend-button__wait--xl',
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
   * 세는 동안 숫자 뒤 글자
   * @default '초 뒤에 다시 보낼 수 있습니다'
   */
  waitText?: string;
  /** 다시 보냈을 때 — 다시 세기 시작한다 */
  onResend?: () => void;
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

/**
 * NEOWAVE ResendButton — `nw-resend-button`
 *
 * 인증 메일·코드를 보낸 뒤 N초를 세고 '다시 보내기' 버튼으로 돌아온다. 누른 버튼이 대기 글자로 바뀌어도
 * 포커스가 body로 떨어지지 않게 글자로, 다 세면 다시 버튼으로 옮긴다(포커스가 이 안에 있을 때만).
 * 숫자는 Countdown inline이라 매초 읽히지 않고, 글자로 가면 한 문장으로 읽힌다.
 *
 * @example
 * ```tsx
 * <ResendButton onResend={sendAgain}>코드 다시 보내기</ResendButton>
 * ```
 */
export const ResendButton = forwardRef<HTMLElement, ResendButtonProps>(
  (
    {
      seconds = 30,
      waiting = true,
      children = '다시 보내기',
      waitText = '초 뒤에 다시 보낼 수 있습니다',
      onResend,
      size = 'sm',
      variant = 'ghost',
      disabled,
      className,
    },
    ref,
  ) => {
    const [wait, setWait] = useState(waiting ? seconds : 0);
    const counting = wait > 0;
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
      if (holding.current) (counting ? textRef : buttonRef).current?.focus();
    }, [counting]);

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

    return counting ? (
      <span
        ref={(node) => {
          textRef.current = node;
          setRef(node);
        }}
        tabIndex={-1}
        className={cx('nw-resend-button__wait', WAIT_SIZE[size], className)}
        {...hold}
      >
        <Countdown variant="inline" value={wait} />
        {waitText}
      </span>
    ) : (
      <Button
        ref={(node: HTMLElement | null) => {
          buttonRef.current = node;
          setRef(node);
        }}
        type="button"
        size={size}
        variant={variant}
        disabled={disabled}
        leftIcon={<Icon name="refresh-cw" size="1em" />}
        className={cx('nw-resend-button', className)}
        onClick={() => {
          setWait(seconds);
          onResend?.();
        }}
        {...hold}
      >
        {children}
      </Button>
    );
  },
);

ResendButton.displayName = 'ResendButton';

export default ResendButton;
