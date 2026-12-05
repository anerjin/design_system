import './two-factor.css';
import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { AutoHeight, Badge, Button, Checkbox, Countdown, EmptyState, FieldsetHint, Icon } from '@neowave/core';

const LENGTH = 6;
/** 데모용 정답. 실제로는 서버가 확인한다 */
const DEMO_CODE = '246810';
const RESEND_SECONDS = 30;
const MAX_ATTEMPTS = 3;

type Phase = 'input' | 'verifying' | 'success';

export function TwoFactorModule() {
  const id = useId();
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(''));
  const [phase, setPhase] = useState<Phase>('input');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [shake, setShake] = useState(0);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [notice, setNotice] = useState('');
  const [remember, setRemember] = useState(true);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const locked = attempts >= MAX_ATTEMPTS;

  // 재전송 대기 카운트다운
  useEffect(() => {
    if (wait <= 0 || phase === 'success') return undefined;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait, phase]);

  const focus = (index: number) => {
    const target = inputs.current[Math.max(0, Math.min(LENGTH - 1, index))];
    target?.focus();
    target?.select();
  };

  const verify = (code: string) => {
    setPhase('verifying');
    setError('');
    window.setTimeout(() => {
      if (code === DEMO_CODE) {
        setPhase('success');
        return;
      }
      const used = attempts + 1;
      setAttempts(used);
      setPhase('input');
      setShake((n) => n + 1);
      setDigits(Array(LENGTH).fill(''));
      setError(
        used >= MAX_ATTEMPTS
          ? '시도 횟수를 모두 썼습니다. 새 코드를 받아 다시 입력해 주세요.'
          : `코드가 올바르지 않습니다. ${MAX_ATTEMPTS - used}번 더 시도할 수 있습니다.`,
      );
      requestAnimationFrame(() => focus(0));
    }, 700);
  };

  /** index부터 글자들을 채운다. 다 차면 바로 확인한다 */
  const fill = (index: number, text: string) => {
    const incoming = text.replace(/\D/g, '').split('');
    if (!incoming.length) return;
    const next = [...digits];
    incoming.slice(0, LENGTH - index).forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    setDigits(next);
    setError('');
    const filled = next.join('');
    if (filled.length === LENGTH) verify(filled);
    else focus(index + incoming.length);
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index]) {
      event.preventDefault();
      setDigits((list) => list.map((digit, i) => (i === index - 1 ? '' : digit)));
      focus(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focus(index + 1);
    }
  };

  const onPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    fill(index, event.clipboardData.getData('text'));
  };

  const resend = () => {
    setWait(RESEND_SECONDS);
    setAttempts(0);
    setError('');
    setDigits(Array(LENGTH).fill(''));
    setNotice('새 코드를 보냈습니다. 인증 앱에서 확인해 주세요.');
    focus(0);
  };

  const reset = () => {
    setPhase('input');
    setDigits(Array(LENGTH).fill(''));
    setAttempts(0);
    setError('');
    setNotice('');
    setWait(RESEND_SECONDS);
  };

  return (
    <AutoHeight>
      {phase === 'success' ? (
        <EmptyState
          role="status"
          color="success"
          icon={<Icon name="circle-check-big" />}
          title="인증되었습니다"
          description={remember ? '이 기기는 30일 동안 코드를 묻지 않습니다.' : '다음 로그인에서도 코드를 확인합니다.'}
          actions={
            <Button size="sm" variant="surface" onClick={reset}>
              처음부터 다시 해 보기
            </Button>
          }
        />
      ) : (
        <form
          className="two-factor"
          onSubmit={(event) => {
            event.preventDefault();
            const code = digits.join('');
            if (code.length === LENGTH && !locked) verify(code);
          }}
        >
          <div className="module-row">
            <span className="two-factor-device">
              <Icon name="smartphone" size={16} />
              인증 앱 · 김서준의 iPhone
            </span>
            <Badge size="sm" variant="soft">
              데모 코드 {DEMO_CODE}
            </Badge>
          </div>
          <p className="module-muted" id={`${id}-label`}>
            인증 앱에 표시된 6자리 코드를 입력하세요.
          </p>
          <div
            key={shake}
            className="two-factor-code"
            data-shake={shake > 0 ? '' : undefined}
            role="group"
            aria-labelledby={`${id}-label`}
            aria-describedby={error ? `${id}-error` : undefined}
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(node) => {
                  inputs.current[index] = node;
                }}
                className="two-factor-digit"
                data-filled={digit ? '' : undefined}
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                pattern="[0-9]*"
                maxLength={1}
                aria-label={`${index + 1}번째 숫자`}
                aria-invalid={error ? true : undefined}
                disabled={phase === 'verifying' || locked}
                value={digit}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, '');
                  if (!value) {
                    setDigits((list) => list.map((d, i) => (i === index ? '' : d)));
                    return;
                  }
                  fill(index, value.slice(-1));
                }}
                onKeyDown={(event) => onKeyDown(index, event)}
                onPaste={(event) => onPaste(index, event)}
                onFocus={(event) => event.target.select()}
              />
            ))}
          </div>
          {/* The alert region stays mounted (and keeps its line) so each new message is read */}
          <div className="two-factor-error" role="alert">
            {error && (
              <FieldsetHint key={error} id={`${id}-error`} color="error" icon>
                {error}
              </FieldsetHint>
            )}
          </div>
          <Checkbox
            label="이 기기에서 30일 동안 묻지 않기"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          <div className="two-factor-actions">
            <Button
              type="submit"
              color="primary"
              loading={phase === 'verifying'}
              disabled={digits.join('').length < LENGTH || locked}
            >
              {phase === 'verifying' ? '확인하는 중' : '확인'}
            </Button>
            {wait > 0 ? (
              <span className="two-factor-wait module-small" aria-live="off">
                <Countdown variant="inline" value={wait} label={`${wait}초`} /> 초 뒤에 코드를 다시 받을 수 있습니다
              </span>
            ) : (
              <Button type="button" variant="ghost" size="sm" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={resend}>
                코드 다시 받기
              </Button>
            )}
          </div>
          <p className="module-small two-factor-notice" role="status">
            {notice}
          </p>
        </form>
      )}
    </AutoHeight>
  );
}
