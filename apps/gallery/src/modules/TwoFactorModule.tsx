import './two-factor.css';
import { useEffect, useId, useRef, useState } from 'react';
import { AutoHeight, Badge, Button, Checkbox, CodeInput, EmptyState, FieldsetHint, Icon, ResendButton } from '@neowave/core';

const LENGTH = 6;
/** 데모용 정답. 실제로는 서버가 확인한다 */
const DEMO_CODE = '246810';
const MAX_ATTEMPTS = 3;

type Phase = 'input' | 'verifying' | 'success';

export function TwoFactorModule() {
  const id = useId();
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>('input');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [notice, setNotice] = useState('');
  const [remember, setRemember] = useState(true);
  /** 다시 시작할 때 ResendButton을 새로 세게 한다 */
  const [round, setRound] = useState(0);
  /** 첫 칸으로 포커스할 차례 — 확인하는 동안 잠겼던 칸이 다시 열린 뒤에 */
  const [focusTick, setFocusTick] = useState(0);
  const firstRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const locked = attempts >= MAX_ATTEMPTS;

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (focusTick) firstRef.current?.focus();
  }, [focusTick]);

  const verify = (entered: string) => {
    setPhase('verifying');
    // 틀린 표시를 잠깐 지웠다가 다시 붙여 줄이 매번 흔들리게 한다
    setError('');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (entered === DEMO_CODE) {
        setPhase('success');
        return;
      }
      const used = attempts + 1;
      setAttempts(used);
      setPhase('input');
      setCode('');
      setError(
        used >= MAX_ATTEMPTS
          ? '시도 횟수를 모두 썼습니다. 새 코드를 받아 다시 입력해 주세요.'
          : `코드가 올바르지 않습니다. ${MAX_ATTEMPTS - used}번 더 시도할 수 있습니다.`,
      );
      if (used < MAX_ATTEMPTS) setFocusTick((n) => n + 1);
    }, 700);
  };

  const resend = () => {
    setAttempts(0);
    setError('');
    setCode('');
    setNotice('새 코드를 보냈습니다. 인증 앱에서 확인해 주세요.');
    setFocusTick((n) => n + 1);
  };

  const reset = () => {
    setPhase('input');
    setCode('');
    setAttempts(0);
    setError('');
    setNotice('');
    setRound((n) => n + 1);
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
          <CodeInput
            ref={firstRef}
            length={LENGTH}
            value={code}
            invalid={!!error}
            disabled={phase === 'verifying' || locked}
            digitLabel={(index) => `${index + 1}번째 숫자`}
            aria-labelledby={`${id}-label`}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(next) => {
              setCode(next);
              setError('');
            }}
            onComplete={verify}
          />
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
              disabled={code.length < LENGTH || locked}
            >
              {phase === 'verifying' ? '확인하는 중' : '확인'}
            </Button>
            <ResendButton key={round} waitText="초 뒤에 코드를 다시 받을 수 있습니다" onResend={resend}>
              코드 다시 받기
            </ResendButton>
          </div>
          <p className="module-small two-factor-notice" role="status">
            {notice}
          </p>
        </form>
      )}
    </AutoHeight>
  );
}
