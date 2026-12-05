import './sign-up.css';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  AutoHeight,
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

const TAKEN = ['seojun@neowave.example', 'admin@neowave.example'];
const TERMS = [
  { id: 'service', label: '서비스 이용약관 동의', required: true },
  { id: 'privacy', label: '개인정보 수집·이용 동의', required: true },
  { id: 'marketing', label: '새 기능·혜택 소식 받기', required: false },
];
const ROLES = ['디자이너', '개발자', '기획자', 'PM', '그 밖의 직무'];

type EmailState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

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

  const passed = PASSWORD_RULES.filter((rule) => rule.test(password));
  const score = passwordScore(password);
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
    if (!isEmail(value)) {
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
        title={`가입을 축하합니다, ${name || '새 멤버'}님!`}
        description={
          <>
            <span className="module-break">{email}</span> 계정이 만들어졌습니다. 확인 메일을 보냈어요.
          </>
        }
        actions={
          <Button size="sm" variant="surface" onClick={reset}>
            처음부터 다시 해 보기
          </Button>
        }
      />
    );
  }

  const strength = PASSWORD_STRENGTH[score];
  const emailHint = EMAIL_HINT[emailState];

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
