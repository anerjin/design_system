import './verify-code.css';
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode } from 'react';
import { CodeInput, FieldsetHint, Label, ResendButton } from '@neowave/core';

/**
 * 인증 화면들이 함께 쓰는 조각(모듈이 아니다 — 카탈로그에 없다).
 * VerifyCode: 인증 코드 칸(core CodeInput) + 결과 한 줄 + 다시 보내기(core ResendButton) —
 * 회원가입 이메일 인증·비밀번호 재설정 코드·2단계 인증
 */

/** 데모용 정답. 실제로는 서버가 확인한다 */
export const DEMO_CODE = '246810';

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
