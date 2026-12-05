import './verify-code.css';
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode } from 'react';
import { Button, CodeInput, Countdown, FieldsetHint, Icon, Label } from '@neowave/core';

/**
 * 인증 화면들이 함께 쓰는 조각(모듈이 아니다 — 카탈로그에 없다).
 * - ResendButton: 보낸 뒤 N초를 세고 다시 보내기 버튼으로 돌아온다(로그인 링크·재설정·2단계 인증·회원가입 인증)
 * - VerifyCode: 인증 코드 칸 + 결과 한 줄 + 다시 보내기(회원가입 이메일 인증·재설정 코드)
 */

export const RESEND_SECONDS = 30;
/** 데모용 정답. 실제로는 서버가 확인한다 */
export const DEMO_CODE = '246810';

export interface ResendButtonProps {
  /** 기다리는 시간(초) */
  seconds?: number;
  /** 처음부터 세며 시작 — 방금 보낸 화면 */
  waiting?: boolean;
  /** 버튼 글자 */
  children?: ReactNode;
  /** 세는 동안 숫자 뒤 글자 */
  waitText?: string;
  onResend?: () => void;
}

/**
 * 다시 보내기 — 세는 동안은 'N초 뒤에 다시 보낼 수 있습니다', 끝나면 버튼.
 * 누른 버튼이 글자로 바뀌어도 포커스가 body로 떨어지지 않게 글자로, 다 세면 다시 버튼으로 옮긴다.
 * 숫자는 매초 읽히지 않게 숨기고 화면 낭독기에는 한 문장만 준다.
 */
export function ResendButton({
  seconds = RESEND_SECONDS,
  waiting = true,
  children = '다시 보내기',
  waitText = '초 뒤에 다시 보낼 수 있습니다',
  onResend,
}: ResendButtonProps) {
  const [wait, setWait] = useState(waiting ? seconds : 0);
  const counting = wait > 0;
  const textRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  /** 포커스가 이 조각 안에 있었나 — 버튼↔글자가 바뀔 때만 옮긴다 */
  const holding = useRef(false);

  useEffect(() => {
    if (!counting) return undefined;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [counting, wait]);

  useEffect(() => {
    if (!holding.current) return;
    (counting ? textRef : buttonRef).current?.focus();
  }, [counting]);

  const hold = { onFocus: () => (holding.current = true), onBlur: () => (holding.current = false) };

  return counting ? (
    <span ref={textRef} tabIndex={-1} className="verify-code-wait module-small" {...hold}>
      <span aria-hidden="true" className="verify-code-wait-text">
        <Countdown variant="inline" value={wait} />
        {waitText}
      </span>
      <span className="nw-sr-only">
        {seconds}
        {waitText}
      </span>
    </span>
  ) : (
    <Button
      ref={buttonRef}
      type="button"
      size="sm"
      variant="ghost"
      leftIcon={<Icon name="refresh-cw" size={14} />}
      onClick={() => {
        setWait(seconds);
        onResend?.();
      }}
      {...hold}
    >
      {children}
    </Button>
  );
}

export interface VerifyCodeProps {
  /** 코드를 보낸 곳 — 안내 문장에 쓴다 */
  sentTo: string;
  /** 칸 위 이름 */
  label?: string;
  /** 맞는 코드(데모) */
  code?: string;
  /** 맞는 코드를 다 넣었을 때 — 성공 한 줄을 잠깐 보인 뒤 */
  onVerified: () => void;
  /** 다시 보냈을 때 */
  onResend?: () => void;
  /** 다시 보내기 옆 버튼(이메일 다시 입력 등) */
  actions?: ReactNode;
  /** 처음 그릴 때 첫 칸에 포커스 — 단계가 바뀌어 이 화면이 열렸을 때 */
  autoFocus?: boolean;
}

export interface VerifyCodeHandle {
  focus: () => void;
}

type CheckState = 'idle' | 'checking' | 'wrong' | 'ok' | 'resent';

/** 인증 코드 칸 — 다 채우면 바로 확인하고, 틀리면 칸을 비우고 첫 칸으로 돌아간다 */
export const VerifyCode = forwardRef<VerifyCodeHandle, VerifyCodeProps>(function VerifyCode(
  { sentTo, label = '인증 코드', code = DEMO_CODE, onVerified, onResend, actions, autoFocus = false },
  ref,
) {
  const id = useId();
  const [value, setValue] = useState('');
  const [state, setState] = useState<CheckState>('idle');
  const firstRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);

  useImperativeHandle(ref, () => ({ focus: () => firstRef.current?.focus() }), []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // 틀리면 첫 칸으로 — 확인하는 동안 잠겼던 칸이 다시 열린 뒤에
  useEffect(() => {
    if (state === 'wrong') firstRef.current?.focus();
  }, [state]);

  const check = (entered: string) => {
    setState('checking');
    window.clearTimeout(timer.current);
    // 서버에 묻는 척 — 잠깐 기다린다
    timer.current = window.setTimeout(() => {
      if (entered === code) {
        setState('ok');
        timer.current = window.setTimeout(onVerified, 500);
      } else {
        setState('wrong');
        setValue('');
      }
    }, 600);
  };

  const hint: Record<CheckState, { text: string; color?: 'success' | 'error' }> = {
    idle: { text: `데모 코드는 ${code}입니다.` },
    checking: { text: '확인하는 중…' },
    wrong: { text: '코드가 올바르지 않습니다. 메일의 코드를 다시 확인해 주세요.', color: 'error' },
    ok: { text: '확인했습니다.', color: 'success' },
    resent: { text: '코드를 다시 보냈습니다. 가장 최근 메일의 코드를 넣어 주세요.', color: 'success' },
  };
  const shown = hint[state];

  return (
    <div className="verify-code">
      <p id={`${id}-sent`} className="module-muted verify-code-sent">
        <span className="module-break">{sentTo}</span>(으)로 보낸 {code.length}자리 코드를 넣어 주세요. 코드는 10분 동안 유효합니다.
      </p>
      <div className="module-field">
        <Label htmlFor={`${id}-code`}>{label}</Label>
        <CodeInput
          ref={firstRef}
          id={`${id}-code`}
          length={code.length}
          value={value}
          autoFocus={autoFocus}
          disabled={state === 'checking' || state === 'ok'}
          invalid={state === 'wrong'}
          aria-label={label}
          aria-describedby={`${id}-sent ${id}-hint`}
          onChange={(next) => {
            setValue(next);
            if (state === 'wrong' || state === 'resent') setState('idle');
          }}
          onComplete={check}
        />
        {/* The live region stays mounted; the hint inside remounts so it rises in on each change */}
        <div id={`${id}-hint`} className="verify-code-hint" role="status">
          <FieldsetHint key={state} color={shown.color} icon={!!shown.color}>
            {shown.text}
          </FieldsetHint>
        </div>
      </div>
      <div className="verify-code-row">
        <ResendButton
          onResend={() => {
            setValue('');
            setState('resent');
            onResend?.();
          }}
        >
          코드 다시 보내기
        </ResendButton>
        {actions}
      </div>
    </div>
  );
});
