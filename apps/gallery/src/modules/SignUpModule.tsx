import './sign-up.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  AutoHeight,
  Avatar,
  Button,
  Checkbox,
  Icon,
  Input,
  Label,
  Progress,
  Select,
  Steps,
} from '@neowave/core';

const TAKEN = ['seojun@neowave.example', 'admin@neowave.example'];
const RULES = [
  { id: 'length', label: '8자 이상', test: (value: string) => value.length >= 8 },
  { id: 'letter', label: '영문 포함', test: (value: string) => /[a-z]/i.test(value) },
  { id: 'number', label: '숫자 포함', test: (value: string) => /\d/.test(value) },
  { id: 'symbol', label: '특수문자 포함', test: (value: string) => /[^a-z0-9\s]/i.test(value) },
];
const STRENGTH = [
  { label: '입력 전', color: undefined },
  { label: '약함', color: 'error' },
  { label: '보통', color: 'warning' },
  { label: '좋음', color: 'info' },
  { label: '강함', color: 'success' },
] as const;
const TERMS = [
  { id: 'service', label: '서비스 이용약관 동의', required: true },
  { id: 'privacy', label: '개인정보 수집·이용 동의', required: true },
  { id: 'marketing', label: '새 기능·혜택 소식 받기', required: false },
];
const ROLES = ['디자이너', '개발자', '기획자', 'PM', '그 밖의 직무'];

type EmailState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

/** 완료 화면의 조각들 — 가운데에서 바깥으로 흩어진다 */
const CONFETTI = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2;
  return { x: Math.cos(angle) * 72, y: Math.sin(angle) * 48, r: (i % 2 ? 1 : -1) * (90 + i * 18) };
});

export function SignUpModule() {
  const id = useId();
  const [step, setStep] = useState(0);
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
  const firstRender = useRef(true);
  const checkTimer = useRef(0);

  const passed = RULES.filter((rule) => rule.test(password));
  const score = password ? passed.length : 0;
  const passwordOk = ['length', 'letter', 'number'].every((rule) => passed.some((p) => p.id === rule));
  const requiredOk = TERMS.filter((term) => term.required).every((term) => agreed.includes(term.id));
  const allAgreed = agreed.length === TERMS.length;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);
  useEffect(() => () => window.clearTimeout(checkTimer.current), []);

  const checkEmail = () => {
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setEmailState(value ? 'invalid' : 'idle');
      return;
    }
    setEmailState('checking');
    window.clearTimeout(checkTimer.current);
    // 서버에 묻는 척 — 잠깐 기다린다
    checkTimer.current = window.setTimeout(() => setEmailState(TAKEN.includes(value) ? 'taken' : 'available'), 700);
  };

  const go = (next: number) => {
    setDir(next > step ? 'next' : 'back');
    setStep(next);
  };

  const reset = () => {
    setStep(0);
    setDir('back');
    setEmail('');
    setEmailState('idle');
    setPassword('');
    setName('');
    setAgreed([]);
    setDone(false);
  };

  if (done) {
    return (
      <div className="sign-up-done" role="status">
        <span className="sign-up-burst" aria-hidden="true">
          {CONFETTI.map((piece, i) => (
            <span
              key={i}
              className="sign-up-confetti"
              style={{ '--_x': `${piece.x}px`, '--_y': `${piece.y}px`, '--_r': `${piece.r}deg`, '--_i': i } as CSSProperties}
            />
          ))}
          <span className="sign-up-done-icon">
            <Icon name="sparkles" size={28} />
          </span>
        </span>
        <strong>가입을 축하합니다, {name || '새 멤버'}님!</strong>
        <span className="module-small sign-up-break">{email} 계정이 만들어졌습니다. 확인 메일을 보냈어요.</span>
        <Button size="sm" variant="surface" onClick={reset}>
          처음부터 다시 해 보기
        </Button>
      </div>
    );
  }

  const strength = STRENGTH[score];

  return (
    <div className="sign-up">
      <Steps className="module-fill" steps={['계정', '프로필', '약관']} currentStep={step} />
      <AutoHeight>
        <div key={step} className="sign-up-panel" data-dir={dir}>
          {step === 0 && (
            <form
              className="module-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (emailState === 'available' && passwordOk) go(1);
                else if (emailState === 'idle' || emailState === 'invalid') checkEmail();
              }}
            >
              <h3 ref={headingRef} tabIndex={-1} className="sign-up-title">
                계정 만들기
              </h3>
              <div className="module-field">
                <Label htmlFor={`${id}-email`} required>
                  이메일
                </Label>
                <div className="sign-up-email-row">
                  <Input
                    id={`${id}-email`}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    aria-invalid={emailState === 'taken' || emailState === 'invalid' ? true : undefined}
                    aria-describedby={`${id}-email-state`}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setEmailState('idle');
                    }}
                    onBlur={() => email && emailState === 'idle' && checkEmail()}
                  />
                  <Button type="button" variant="surface" loading={emailState === 'checking'} onClick={checkEmail}>
                    중복 확인
                  </Button>
                </div>
                <span id={`${id}-email-state`} className="sign-up-email-state" data-state={emailState} role="status">
                  {emailState === 'checking' && '확인하는 중…'}
                  {emailState === 'available' && (
                    <>
                      <Icon name="circle-check" size={14} /> 사용할 수 있는 이메일입니다
                    </>
                  )}
                  {emailState === 'taken' && '이미 가입된 이메일입니다. 로그인하거나 다른 이메일을 써 주세요.'}
                  {emailState === 'invalid' && '이메일 형식을 확인해 주세요.'}
                  {emailState === 'idle' && <span className="module-small">예: {TAKEN[0]}은 이미 가입되어 있습니다</span>}
                </span>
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
                <div className="sign-up-meter">
                  <Progress value={score * 25} color={strength.color} size="sm" aria-label="비밀번호 강도" />
                  <span className="sign-up-meter-label" data-score={score} aria-live="polite">
                    {strength.label}
                  </span>
                </div>
                <ul id={`${id}-rules`} className="sign-up-rules" aria-label="비밀번호 규칙">
                  {RULES.map((rule) => {
                    const ok = rule.test(password);
                    return (
                      <li key={rule.id} data-ok={ok || undefined}>
                        <span className="sign-up-rule-mark" aria-hidden="true">
                          <Icon name={ok ? 'check' : 'minus'} size={12} />
                        </span>
                        {rule.label}
                        <span className="sign-up-sr">{ok ? ' 충족' : ' 미충족'}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="sign-up-actions">
                <span className="module-small">{passwordOk ? '' : '8자 이상, 영문과 숫자를 섞어 주세요.'}</span>
                <Button type="submit" color="primary" disabled={emailState !== 'available' || !passwordOk} rightIcon={<Icon name="arrow-right" size={16} />}>
                  다음
                </Button>
              </div>
            </form>
          )}

          {step === 1 && (
            <form
              className="module-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (name.trim()) go(2);
              }}
            >
              <h3 ref={headingRef} tabIndex={-1} className="sign-up-title">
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
              <div className="sign-up-actions">
                <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => go(0)}>
                  계정
                </Button>
                <Button type="submit" color="primary" disabled={!name.trim()} rightIcon={<Icon name="arrow-right" size={16} />}>
                  다음
                </Button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form
              className="module-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!requiredOk) return;
                setSubmitting(true);
                window.setTimeout(() => {
                  setSubmitting(false);
                  setDone(true);
                }, 900);
              }}
            >
              <h3 ref={headingRef} tabIndex={-1} className="sign-up-title">
                약관 동의
              </h3>
              <div className="sign-up-terms">
                <Checkbox
                  label={<strong>전체 동의</strong>}
                  checked={allAgreed}
                  indeterminate={agreed.length > 0 && !allAgreed}
                  onChange={(event) => setAgreed(event.target.checked ? TERMS.map((term) => term.id) : [])}
                />
                <div className="sign-up-term-list">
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
                </div>
              </div>
              <div className="sign-up-actions">
                <Button type="button" variant="ghost" leftIcon={<Icon name="arrow-left" size={16} />} onClick={() => go(1)}>
                  프로필
                </Button>
                <Button type="submit" color="primary" disabled={!requiredOk} loading={submitting}>
                  가입하기
                </Button>
              </div>
            </form>
          )}
        </div>
      </AutoHeight>
    </div>
  );
}
