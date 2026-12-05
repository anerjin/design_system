import './sign-up.css';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Avatar,
  Button,
  Card,
  Checkbox,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Progress,
  Select,
  Steps,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { PASSWORD_RULES, PASSWORD_STRENGTH, isEmail, passwordScore } from '../shared/validate';
import { StepPanel } from './StepPanel';
import { VerifyCode } from './VerifyCode';

const TAKEN = ['seojun@neowave.example', 'admin@neowave.example'];
const TERMS = [
  { id: 'service', label: '서비스 이용약관 동의', required: true },
  { id: 'privacy', label: '개인정보 수집·이용 동의', required: true },
  { id: 'marketing', label: '새 기능·혜택 소식 받기', required: false },
];
const ROLES = ['디자이너', '개발자', '기획자', 'PM', '그 밖의 직무'];

type EmailState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
type StepId = 'account' | 'verify' | 'profile' | 'terms';

const STEP_LABEL: Record<StepId, string> = { account: '계정', verify: '인증', profile: '프로필', terms: '약관' };

const EMAIL_HINT: Record<EmailState, { text: string; color?: 'success' | 'error' }> = {
  idle: { text: `예: ${TAKEN[0]}은 이미 가입되어 있습니다` },
  checking: { text: '확인하는 중…' },
  available: { text: '사용할 수 있는 이메일입니다', color: 'success' },
  taken: { text: '이미 가입된 이메일입니다. 로그인하거나 다른 이메일을 써 주세요.', color: 'error' },
  invalid: { text: '이메일 형식을 확인해 주세요.', color: 'error' },
};

/** 완료 화면의 조각들 — 가운데에서 바깥으로 흩어진다 */
const CONFETTI = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2;
  return { x: Math.cos(angle) * 72, y: Math.sin(angle) * 48, r: (i % 2 ? 1 : -1) * (90 + i * 18) };
});

export interface SignUpModuleProps {
  /** 단계 위 머리(제목·설명). 완료 화면에서는 숨긴다 */
  heading?: ReactNode;
  /** 맨 아래 한 줄(로그인으로 바꾸기 등). 완료 화면에서는 숨긴다 */
  footer?: ReactNode;
  /** 주면 완료 화면의 버튼이 '로그인하기'(가입한 이메일과 함께)와 '다른 이메일로 가입'이 된다 */
  onSignIn?: (email: string) => void;
  /** 진행 상태 — 페이지가 옆 그림을 맞출 때 */
  onStatusChange?: (status: 'idle' | 'pending' | 'success' | 'error') => void;
  /** 처음 그릴 때 이메일 칸에 포커스 — 버튼으로 이 폼을 연 경우 */
  autoFocus?: boolean;
  /** 계정 다음에 이메일 인증 단계(메일로 받은 6자리 코드) */
  verifyEmail?: boolean;
}

export function SignUpModule({ heading, footer, onSignIn, onStatusChange, autoFocus = false, verifyEmail = false }: SignUpModuleProps = {}) {
  const id = useId();
  const flow: StepId[] = verifyEmail ? ['account', 'verify', 'profile', 'terms'] : ['account', 'profile', 'terms'];
  const [step, setStep] = useState(0);
  const current = flow[step];
  /** 인증한 이메일 — 이메일을 바꾸면 다시 인증한다 */
  const [verified, setVerified] = useState('');
  const [dir, setDir] = useState<'next' | 'back'>('next');
  const [email, setEmail] = useState('');
  const [emailState, setEmailState] = useState<EmailState>('idle');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [agreed, setAgreed] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  /** 마지막으로 보인 단계 — 처음 그릴 때(StrictMode의 두 번째 실행 포함)는 포커스를 옮기지 않는다 */
  const shownStep = useRef(step);
  const checkTimer = useRef(0);

  const passed = PASSWORD_RULES.filter((rule) => rule.test(password));
  const score = passwordScore(password);
  const passwordOk = ['length', 'letter', 'number'].every((rule) => passed.some((p) => p.id === rule));
  const requiredOk = TERMS.filter((term) => term.required).every((term) => agreed.includes(term.id));
  const allAgreed = agreed.length === TERMS.length;

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    // 인증 단계는 코드 첫 칸이 포커스를 받는다(VerifyCode autoFocus)
    if (current === 'verify') return;
    headingRef.current?.focus();
  }, [step, current]);
  useEffect(() => () => window.clearTimeout(checkTimer.current), []);
  useEffect(() => {
    if (autoFocus) emailRef.current?.focus();
    // 처음 그릴 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 누른 버튼이 완료 화면과 함께 사라지므로 결과 제목으로
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  const checkEmail = () => {
    const value = email.trim().toLowerCase();
    if (!isEmail(value)) {
      setEmailState(value ? 'invalid' : 'idle');
      return;
    }
    setEmailState('checking');
    window.clearTimeout(checkTimer.current);
    // 서버에 묻는 척 — 잠깐 기다린다
    checkTimer.current = window.setTimeout(() => {
      const taken = TAKEN.includes(value);
      setEmailState(taken ? 'taken' : 'available');
      if (taken) onStatusChange?.('error');
    }, 700);
  };

  const go = (next: number) => {
    setDir(next > step ? 'next' : 'back');
    setStep(next);
  };
  const goTo = (target: StepId) => go(flow.indexOf(target));
  /** 계정 다음 — 이미 인증한 이메일이면 인증을 건너뛴다 */
  const afterAccount = () => goTo(verifyEmail && verified !== email.trim().toLowerCase() ? 'verify' : 'profile');

  const reset = () => {
    setStep(0);
    setDir('back');
    setEmail('');
    setEmailState('idle');
    setPassword('');
    setName('');
    setAgreed([]);
    setVerified('');
    setDone(false);
    onStatusChange?.('idle');
  };

  if (done) {
    return (
      <EmptyState
        role="status"
        size="lg"
        color="success"
        icon={
          <span className="sign-up-burst">
            {CONFETTI.map((piece, i) => (
              <span
                key={i}
                className="sign-up-confetti"
                style={{ '--_x': `${piece.x}px`, '--_y': `${piece.y}px`, '--_r': `${piece.r}deg`, '--_i': i } as CSSProperties}
              />
            ))}
            <Icon name="sparkles" size={24} />
          </span>
        }
        title={
          <span ref={doneRef} tabIndex={-1} className="sign-up-done-title">
            가입을 축하합니다, {name || '새 멤버'}님!
          </span>
        }
        description={
          <>
            <span className="module-break">{email}</span> 계정이 만들어졌습니다.{verifyEmail ? '' : ' 확인 메일을 보냈어요.'}
          </>
        }
        actions={
          onSignIn ? (
            <>
              <Button size="sm" color="primary" onClick={() => onSignIn(email.trim())}>
                로그인하기
              </Button>
              <Button size="sm" variant="ghost" onClick={reset}>
                다른 이메일로 가입
              </Button>
            </>
          ) : (
            <Button size="sm" variant="surface" onClick={reset}>
              처음부터 다시 해 보기
            </Button>
          )
        }
      />
    );
  }

  const strength = PASSWORD_STRENGTH[score];
  const emailHint = EMAIL_HINT[emailState];

  return (
    <div className="sign-up">
      {heading}
      <Steps className="module-fill" steps={flow.map((item) => STEP_LABEL[item])} currentStep={step} />
      <StepPanel step={step} dir={dir}>
        {current === 'account' && (
          <form
            className="module-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (emailState === 'available' && passwordOk) afterAccount();
              else if (emailState === 'idle' || emailState === 'invalid') checkEmail();
            }}
          >
            <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
              계정 만들기
            </h3>
            <div className="module-field">
              <Label htmlFor={`${id}-email`} required>
                이메일
              </Label>
              <div className="sign-up-email-row">
                <Input
                  ref={emailRef}
                  id={`${id}-email`}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  aria-invalid={emailState === 'taken' || emailState === 'invalid' ? true : undefined}
                  aria-describedby={`${id}-email-state`}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (emailState === 'taken') onStatusChange?.('idle');
                    setEmailState('idle');
                  }}
                  onBlur={() => email && emailState === 'idle' && checkEmail()}
                />
                <Button type="button" variant="surface" loading={emailState === 'checking'} onClick={checkEmail}>
                  중복 확인
                </Button>
              </div>
              <div id={`${id}-email-state`} role="status">
                <FieldsetHint key={emailState} color={emailHint.color} icon={!!emailHint.color}>
                  {emailHint.text}
                </FieldsetHint>
              </div>
            </div>
            <div className="module-field">
              <Label htmlFor={`${id}-password`} required>
                비밀번호
              </Label>
              <Input
                id={`${id}-password`}
                className="module-fill"
                type="password"
                autoComplete="new-password"
                value={password}
                aria-describedby={`${id}-rules`}
                onChange={(event) => setPassword(event.target.value)}
              />
              <Progress
                value={score}
                max={4}
                segments={4}
                layout="inline"
                showValue
                formatValue={(shown) => PASSWORD_STRENGTH[shown]?.label ?? strength.label}
                color={strength.color}
                size="sm"
                aria-label="비밀번호 강도"
                aria-valuetext={strength.label}
              />
              <LiveRegion message={score > 0 ? `비밀번호 강도 ${strength.label}` : ''} />
              <ul id={`${id}-rules`} className="sign-up-rules" aria-label="비밀번호 규칙">
                {PASSWORD_RULES.map((rule) => {
                  const ok = rule.test(password);
                  return (
                    <li key={rule.id} data-ok={ok || undefined}>
                      <span className="sign-up-rule-mark" aria-hidden="true">
                        <Icon name={ok ? 'check' : 'minus'} size={12} />
                      </span>
                      {rule.label}
                      <span className="nw-sr-only">{ok ? ' 충족' : ' 미충족'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="step-panel-actions">
              <span className="module-small">{passwordOk ? '' : '8자 이상, 영문과 숫자를 섞어 주세요.'}</span>
              <Button type="submit" color="primary" disabled={emailState !== 'available' || !passwordOk} rightIcon={<Icon name="arrow-right" size={16} />}>
                다음
              </Button>
            </div>
          </form>
        )}

        {current === 'verify' && (
          <div className="module-form">
            <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
              이메일 인증
            </h3>
            <VerifyCode
              sentTo={email.trim()}
              autoFocus
              onVerified={() => {
                setVerified(email.trim().toLowerCase());
                goTo('profile');
              }}
              actions={
                <Button size="sm" variant="ghost" onClick={() => goTo('account')}>
                  이메일 바꾸기
                </Button>
              }
            />
          </div>
        )}

        {current === 'profile' && (
          <form
            className="module-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) goTo('terms');
            }}
          >
            <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
              프로필
            </h3>
            <div className="sign-up-profile">
              <span className="sign-up-avatar" key={name.trim().slice(-2) || 'empty'}>
                <Avatar size="lg" initials={name.trim() ? name.trim().slice(-2) : '?'} color={name.trim() ? 'primary' : 'secondary'} />
              </span>
              <div className="module-field sign-up-grow">
                <Label htmlFor={`${id}-name`} required>
                  이름
                </Label>
                <Input id={`${id}-name`} className="module-fill" required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
              </div>
            </div>
            <div className="module-field">
              <Label htmlFor={`${id}-role`}>직무</Label>
              <Select id={`${id}-role`} value={role} onChange={(event) => setRole(event.target.value)} options={ROLES.map((value) => ({ value, label: value }))} />
            </div>
            <div className="step-panel-actions">
              <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => goTo('account')}>
                계정
              </Button>
              <Button type="submit" color="primary" disabled={!name.trim()} rightIcon={<Icon name="arrow-right" size={16} />}>
                다음
              </Button>
            </div>
          </form>
        )}

        {current === 'terms' && (
          <form
            className="module-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!requiredOk) return;
              setSubmitting(true);
              onStatusChange?.('pending');
              window.setTimeout(() => {
                setSubmitting(false);
                setDone(true);
                onStatusChange?.('success');
              }, 900);
            }}
          >
            <h3 ref={headingRef} tabIndex={-1} className="step-panel-title">
              약관 동의
            </h3>
            <Card variant="border" size="xs">
              <Card.Header>
                <Checkbox
                  label={<strong>전체 동의</strong>}
                  checked={allAgreed}
                  indeterminate={agreed.length > 0 && !allAgreed}
                  onChange={(event) => setAgreed(event.target.checked ? TERMS.map((term) => term.id) : [])}
                />
              </Card.Header>
              <Card.Body>
                {TERMS.map((term) => (
                  <Checkbox
                    key={term.id}
                    label={
                      <>
                        {term.label} <span className="module-small">({term.required ? '필수' : '선택'})</span>
                      </>
                    }
                    checked={agreed.includes(term.id)}
                    onChange={(event) =>
                      setAgreed((list) => (event.target.checked ? [...list, term.id] : list.filter((item) => item !== term.id)))
                    }
                  />
                ))}
              </Card.Body>
            </Card>
            <div className="step-panel-actions">
              <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => goTo('profile')}>
                프로필
              </Button>
              <Button type="submit" color="primary" disabled={!requiredOk} loading={submitting}>
                가입하기
              </Button>
            </div>
          </form>
        )}
      </StepPanel>
      {footer}
    </div>
  );
}
