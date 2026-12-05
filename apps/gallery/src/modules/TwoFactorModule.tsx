import './two-factor.css';
import { useEffect, useId, useRef, useState } from 'react';
import {
  AutoHeight,
  Badge,
  Button,
  Checkbox,
  CodeInput,
  EmptyState,
  FieldsetHint,
  Icon,
  ResendButton,
  type IconName,
} from '@neowave/core';

/** 데모용 정답. 실제로는 서버가 확인한다 */
const DEMO_CODE = '246810';

export type TwoFactorMethod = 'app' | 'sms' | 'email';

const METHOD: Record<
  TwoFactorMethod,
  { icon: IconName; label: string; contact: string; prompt: (contact: string, length: number) => string; resent: string }
> = {
  app: {
    icon: 'smartphone',
    label: '인증 앱',
    contact: '김서준의 iPhone',
    prompt: (_, length) => `인증 앱에 표시된 ${length}자리 코드를 입력하세요.`,
    resent: '새 코드를 보냈습니다. 인증 앱에서 확인해 주세요.',
  },
  sms: {
    icon: 'message-circle',
    label: '문자',
    contact: '010-****-1357',
    prompt: (contact, length) => `${contact}(으)로 보낸 ${length}자리 코드를 입력하세요.`,
    resent: '문자로 새 코드를 보냈습니다.',
  },
  email: {
    icon: 'mail',
    label: '이메일',
    contact: 'se****@neowave.example',
    prompt: (contact, length) => `${contact}(으)로 보낸 ${length}자리 코드를 입력하세요.`,
    resent: '메일로 새 코드를 보냈습니다. 받은편지함을 확인해 주세요.',
  },
};

export interface TwoFactorModuleProps {
  /**
   * 코드를 받는 곳
   * @default 'app'
   */
  method?: TwoFactorMethod;
  /** 기기 이름·전화번호·이메일(가린 형태). 기본은 방법마다의 데모 값 */
  contact?: string;
  /**
   * 코드 자리 수
   * @default 6
   */
  length?: number;
  /**
   * 틀려도 되는 횟수 — 다 쓰면 새 코드를 받아야 한다
   * @default 3
   */
  maxAttempts?: number;
  /** 코드 확인 — true면 통과(Promise도 된다). 없으면 데모 코드 246810과 비교하고 칸 위에 데모 코드를 보인다 */
  onVerify?: (code: string) => boolean | Promise<boolean>;
  /** 통과했을 때 — '이 기기 기억' 선택과 함께 */
  onVerified?: (result: { remember: boolean }) => void;
  /** 코드 다시 받기 */
  onResend?: () => void;
  /**
   * '이 기기에서 묻지 않기' 일수. 0이면 그 칸을 숨긴다
   * @default 30
   */
  rememberDays?: number;
}

type Phase = 'input' | 'verifying' | 'success';

/** 2단계 인증 — 코드 입력(core CodeInput), 틀린 횟수 제한, 다시 받기(core ResendButton), 이 기기 기억 */
export function TwoFactorModule({
  method = 'app',
  contact,
  length = 6,
  maxAttempts = 3,
  onVerify,
  onVerified,
  onResend,
  rememberDays = 30,
}: TwoFactorModuleProps = {}) {
  const id = useId();
  const how = METHOD[method];
  const shownContact = contact ?? how.contact;
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>('input');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [notice, setNotice] = useState('');
  const [remember, setRemember] = useState(rememberDays > 0);
  /** 다시 시작할 때 ResendButton을 새로 세게 한다 */
  const [round, setRound] = useState(0);
  /** 첫 칸으로 포커스할 차례 — 확인하는 동안 잠겼던 칸이 다시 열린 뒤에 */
  const [focusTick, setFocusTick] = useState(0);
  const firstRef = useRef<HTMLInputElement>(null);
  /** 확인이 끝나기 전에 사라졌으면 결과를 버린다 */
  const alive = useRef(true);
  const locked = attempts >= maxAttempts;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (focusTick) firstRef.current?.focus();
  }, [focusTick]);

  const verify = (entered: string) => {
    setPhase('verifying');
    // 틀린 표시를 잠깐 지웠다가 다시 붙여 줄이 매번 흔들리게 한다
    setError('');
    const check = onVerify
      ? Promise.resolve(onVerify(entered))
      : new Promise<boolean>((done) => window.setTimeout(() => done(entered === DEMO_CODE), 700));
    check
      .catch(() => false)
      .then((ok) => {
        if (!alive.current) return;
        if (ok) {
          setPhase('success');
          onVerified?.({ remember });
          return;
        }
        const used = attempts + 1;
        setAttempts(used);
        setPhase('input');
        setCode('');
        setError(
          used >= maxAttempts
            ? '시도 횟수를 모두 썼습니다. 새 코드를 받아 다시 입력해 주세요.'
            : `코드가 올바르지 않습니다. ${maxAttempts - used}번 더 시도할 수 있습니다.`,
        );
        if (used < maxAttempts) setFocusTick((n) => n + 1);
      });
  };

  const resend = () => {
    setAttempts(0);
    setError('');
    setCode('');
    setNotice(how.resent);
    setFocusTick((n) => n + 1);
    onResend?.();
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
          description={remember ? `이 기기는 ${rememberDays}일 동안 코드를 묻지 않습니다.` : '다음 로그인에서도 코드를 확인합니다.'}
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
            if (code.length === length && !locked) verify(code);
          }}
        >
          <div className="module-row">
            <span className="two-factor-device">
              <Icon name={how.icon} size={16} />
              {how.label} · {shownContact}
            </span>
            {!onVerify && (
              <Badge size="sm" variant="soft">
                데모 코드 {DEMO_CODE}
              </Badge>
            )}
          </div>
          <p className="module-muted module-break" id={`${id}-label`}>
            {how.prompt(shownContact, length)}
          </p>
          <CodeInput
            ref={firstRef}
            length={length}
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
          {rememberDays > 0 && (
            <Checkbox
              label={`이 기기에서 ${rememberDays}일 동안 묻지 않기`}
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
          )}
          <div className="two-factor-actions">
            <Button
              type="submit"
              color="primary"
              loading={phase === 'verifying'}
              disabled={code.length < length || locked}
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
