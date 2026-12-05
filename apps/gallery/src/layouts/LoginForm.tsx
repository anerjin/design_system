import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { Alert, AutoHeight, Button, Divider, Fieldset, Icon, Input, Label, Modal, Tabs } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { PASSWORD_STRENGTH, isEmail, passwordScore } from '../shared/validate';

type AuthMode = 'login' | 'signup';
type SocialStyle = 'google' | 'github' | 'multiple';
type FieldKey = 'name' | 'email' | 'password';
type Values = Record<FieldKey, string>;
type Errors = Partial<Record<FieldKey, string>>;
/** How the next view enters: first paint staggers rows, a mode switch slides, a result rises. */
type Enter = 'stagger' | 'next' | 'prev' | 'rise' | null;
/** What the form is doing. LoginType3's visual panel follows it. */
export type AuthStatus = 'idle' | 'pending' | 'success' | 'error';
/** Where a successful sign-in goes. The label is read out just before the move. */
export interface LoginRedirect {
  href: string;
  label: string;
}

/** UI demo only: nothing is sent. A real product asks its auth service. */
const DEMO = { email: 'demo@neowave.example', password: 'neowave1234', name: '김서준' };
const PENDING_MS = 900;
/** Signed in: the button and LiveRegion confirm it this long, then the page moves on. No "continue" step. */
const REDIRECT_MS = 700;
const DEFAULT_REDIRECT: LoginRedirect = { href: '#/layout?layout=NW-L-DASHBOARD-01', label: '대시보드' };
const FIELD_ORDER: Record<AuthMode, FieldKey[]> = {
  login: ['email', 'password'],
  signup: ['name', 'email', 'password'],
};

function validate(mode: AuthMode, values: Values): Errors {
  const errors: Errors = {};
  const email = values.email.trim();
  if (mode === 'signup' && !values.name.trim()) errors.name = '이름을 입력해 주세요.';
  if (!email) errors.email = '이메일을 입력해 주세요.';
  else if (!isEmail(email)) errors.email = '이메일 형식이 올바르지 않습니다. 예: name@company.com';
  if (!values.password) errors.password = '비밀번호를 입력해 주세요.';
  else if (mode === 'signup' && values.password.length < 8) errors.password = '비밀번호는 8자 이상이어야 합니다.';
  return errors;
}

function displayName(email: string) {
  const address = email.trim().toLowerCase();
  return address === DEMO.email ? DEMO.name : address.split('@')[0] || '사용자';
}

/**
 * Shared by LoginType1/2/3. Sign-in: submit → checking (spinner) → signed in → straight to `redirect`
 * (error: Alert, the form stays). Sign-up ends on the "check your mail" view instead — no account exists yet.
 */
export function LoginForm({
  tabs = false,
  social = 'google',
  centered = false,
  redirect = DEFAULT_REDIRECT,
  onStatusChange,
}: {
  tabs?: boolean;
  social?: SocialStyle;
  centered?: boolean;
  redirect?: LoginRedirect;
  onStatusChange?: (status: AuthStatus) => void;
}) {
  const id = useId();
  const [mode, setMode] = useState<AuthMode>('login');
  const [enter, setEnter] = useState<Enter>('stagger');
  /** The address a sign-up mail went to; shows the "check your mail" view. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  /** Carried into the next form (sign-up → sign-in keeps the address). */
  const [carryEmail, setCarryEmail] = useState('');
  /** Focus the first empty field when a form appears because of a button, not on first paint or a tab click. */
  const [focusOnMount, setFocusOnMount] = useState(false);

  // The row stagger is for the first paint only; drop it so rows added later do not replay it.
  useEffect(() => {
    const timer = window.setTimeout(() => setEnter((value) => (value === 'stagger' ? null : value)), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const switchMode = (next: AuthMode, focus: boolean) => {
    // Tabs slides its own panel; the plain card slides the form from the side it came from.
    setEnter(tabs ? null : next === 'signup' ? 'next' : 'prev');
    setMode(next);
    setCarryEmail('');
    setFocusOnMount(focus);
    onStatusChange?.('idle');
  };

  const showForm = (next: AuthMode, email = '') => {
    setEnter('rise');
    setSentTo(null);
    setMode(next);
    setCarryEmail(email);
    setFocusOnMount(true);
    onStatusChange?.('idle');
  };

  const form = (
    <CredentialsForm
      key={mode}
      mode={mode}
      social={social}
      heading={!tabs}
      centered={centered}
      showSwitch={!tabs}
      initialEmail={carryEmail}
      focusOnMount={focusOnMount}
      redirectLabel={redirect.label}
      onSwitchMode={() => switchMode(mode === 'login' ? 'signup' : 'login', true)}
      onStatus={(status) => onStatusChange?.(status)}
      onSignedIn={() => {
        window.location.hash = redirect.href;
      }}
      onSignedUp={(email) => {
        setEnter('rise');
        setSentTo(email);
      }}
    />
  );

  let body = form;
  if (sentTo) {
    body = (
      <SignupSentView
        email={sentTo}
        onContinue={() => showForm('login', sentTo)}
        onRestart={() => showForm('signup')}
      />
    );
  } else if (tabs) {
    body = (
      <Tabs
        variant="box"
        size="sm"
        justified
        activeKey={`${id}-${mode}`}
        onChange={(key) => switchMode(key === `${id}-signup` ? 'signup' : 'login', false)}
        contentClassName="login-tab-content"
        items={[
          { key: `${id}-login`, label: '로그인', content: mode === 'login' ? form : null },
          { key: `${id}-signup`, label: '회원가입', content: mode === 'signup' ? form : null },
        ]}
      />
    );
  }

  // Tabs stays mounted across tab switches (its panel slide needs that); the plain card re-keys per mode.
  const view = sentTo ? 'result' : tabs ? 'form' : mode;
  return (
    <AutoHeight className="login-auto">
      <div key={view} className="login-view" data-enter={enter ?? undefined}>
        {tabs && (
          <header className="login-form-heading login-form-heading-centered login-tabbed-heading">
            <h2>NEOWAVE</h2>
            <p>당신의 다음 아이디어가 시작되는 곳</p>
          </header>
        )}
        {body}
      </div>
    </AutoHeight>
  );
}

function CredentialsForm({
  mode,
  social,
  heading,
  centered,
  showSwitch,
  initialEmail,
  focusOnMount,
  redirectLabel,
  onSwitchMode,
  onStatus,
  onSignedIn,
  onSignedUp,
}: {
  mode: AuthMode;
  social: SocialStyle;
  heading: boolean;
  centered: boolean;
  showSwitch: boolean;
  initialEmail: string;
  focusOnMount: boolean;
  redirectLabel: string;
  onSwitchMode: () => void;
  onStatus: (status: AuthStatus) => void;
  onSignedIn: () => void;
  onSignedUp: (email: string) => void;
}) {
  const id = useId();
  const signup = mode === 'signup';
  const [values, setValues] = useState<Values>({ name: '', email: initialEmail, password: '' });
  const [errors, setErrors] = useState<Errors>({});
  /** Fields that validate while typing: after a blur with a value, or after a submit. */
  const [live, setLive] = useState<Partial<Record<FieldKey, boolean>>>({});
  /** 'form' while the credentials are checked, or the provider name for social sign-in. Kept through the redirect. */
  const [pending, setPending] = useState<string | null>(null);
  /** Signed in as this name; the page moves on after REDIRECT_MS. */
  const [signedIn, setSignedIn] = useState<string | null>(null);
  /** Failed sign-ins. The count re-keys the alert so it is announced again on each failure. */
  const [failure, setFailure] = useState({ count: 0, visible: false });
  const [shake, setShake] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [caps, setCaps] = useState(false);
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverSession, setRecoverSession] = useState(0);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const recoveryRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const fieldRefs: Record<FieldKey, RefObject<HTMLInputElement>> = {
    name: nameRef,
    email: emailRef,
    password: passwordRef,
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!focusOnMount) return;
    const order = FIELD_ORDER[mode];
    const target = order.find((key) => !fieldRefs[key].current?.value) ?? order[0];
    fieldRefs[target].current?.focus();
    // Mount only: the form is re-keyed per mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busy = pending !== null;
  const providers =
    social === 'multiple' ? ['Apple', 'Google', 'GitHub'] : [social === 'github' ? 'GitHub' : 'Google'];
  const level = signup ? passwordScore(values.password) : 0;
  const capsWarning = caps && !errors.password ? 'Caps Lock이 켜져 있습니다.' : undefined;
  const messageId = (key: FieldKey) => `${id}-${key}-message`;
  const describedBy = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined;

  const update = (key: FieldKey, value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (live[key]) setErrors((prev) => ({ ...prev, [key]: validate(mode, next)[key] }));
    if (failure.visible) {
      setFailure((prev) => ({ ...prev, visible: false }));
      onStatus('idle');
    }
  };

  const check = (key: FieldKey) => {
    if (!values[key] && !live[key]) return; // an untouched empty field is not an error yet
    setLive((prev) => ({ ...prev, [key]: true }));
    setErrors((prev) => ({ ...prev, [key]: validate(mode, values)[key] }));
  };

  const fail = (target: RefObject<HTMLInputElement>) => {
    setShake((count) => count + 1);
    target.current?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const found = validate(mode, values);
    setErrors(found);
    setLive({ name: true, email: true, password: true });
    const firstInvalid = FIELD_ORDER[mode].find((key) => found[key]);
    if (firstInvalid) {
      fail(fieldRefs[firstInvalid]);
      return;
    }
    setPending('form');
    onStatus('pending');
    timer.current = window.setTimeout(() => {
      const email = values.email.trim();
      if (!signup && values.password !== DEMO.password) {
        setPending(null);
        setFailure((prev) => ({ count: prev.count + 1, visible: true }));
        setValues((prev) => ({ ...prev, password: '' }));
        setLive((prev) => ({ ...prev, password: false }));
        onStatus('error');
        fail(passwordRef);
        return;
      }
      if (signup && email.toLowerCase() === DEMO.email) {
        setPending(null);
        setErrors({ email: '이미 가입된 이메일입니다. 로그인하거나 다른 이메일을 쓰세요.' });
        onStatus('error');
        fail(emailRef);
        return;
      }
      if (signup) {
        setPending(null);
        onStatus('success');
        onSignedUp(email);
        return;
      }
      redirect(displayName(email));
    }, PENDING_MS);
  };

  /** Signed in: confirm for a moment (button label + LiveRegion), then leave. The form stays busy. */
  const redirect = (name: string) => {
    setSignedIn(name);
    onStatus('success');
    timer.current = window.setTimeout(onSignedIn, REDIRECT_MS);
  };

  const continueWith = (provider: string) => {
    if (busy) return;
    setPending(provider);
    onStatus('pending');
    timer.current = window.setTimeout(() => redirect(DEMO.name), PENDING_MS);
  };

  const watchCaps = (event: KeyboardEvent<HTMLInputElement>) => setCaps(event.getModifierState('CapsLock'));

  return (
    <>
      <form
        className="login-form"
        aria-label={signup ? '회원가입' : '로그인'}
        aria-busy={busy || undefined}
        noValidate
        onSubmit={submit}
      >
        {heading && (
          <header className={`login-form-heading${centered ? ' login-form-heading-centered' : ''}`}>
            <h2>{signup ? '새로운 시작을 함께해요' : centered ? '다시 만나 반가워요' : '계정에 로그인'}</h2>
            <p>
              {signup
                ? 'NEOWAVE에서 나만의 작업 공간을 만들어 보세요.'
                : '이메일로 NEOWAVE 워크스페이스에 로그인하세요.'}
            </p>
          </header>
        )}
        {failure.count > 0 && (
          <Alert
            key={failure.count}
            visible={failure.visible}
            className="login-notice"
            color="error"
            description="이메일 또는 비밀번호가 올바르지 않습니다. 다시 확인해 주세요."
          />
        )}
        <Fieldset
          className="login-fields"
          aria-label={signup ? '계정 생성 정보' : '로그인 정보'}
          data-shake={shake ? (shake % 2 ? 'odd' : 'even') : undefined}
        >
          {signup && (
            <div className="login-field" data-invalid={errors.name ? '' : undefined}>
              <Label htmlFor={`${id}-name`}>이름</Label>
              <Input
                ref={nameRef}
                id={`${id}-name`}
                name="name"
                autoComplete="name"
                placeholder="이름을 입력하세요"
                required
                maxLength={80}
                readOnly={busy}
                value={values.name}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy(errors.name && messageId('name'))}
                onChange={(event) => update('name', event.target.value)}
                onBlur={() => check('name')}
              />
              <FieldMessage id={messageId('name')} message={errors.name} />
            </div>
          )}
          <div className="login-field" data-invalid={errors.email ? '' : undefined}>
            <Label htmlFor={`${id}-email`}>이메일</Label>
            <Input
              ref={emailRef}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete={signup ? 'email' : 'username'}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="name@company.com"
              required
              readOnly={busy}
              value={values.email}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy(errors.email && messageId('email'))}
              onChange={(event) => update('email', event.target.value)}
              onBlur={() => check('email')}
            />
            <FieldMessage id={messageId('email')} message={errors.email} />
          </div>
          <div className="login-field" data-invalid={errors.password ? '' : undefined}>
            <div className="login-field-label">
              <Label htmlFor={`${id}-password`}>비밀번호</Label>
              {!signup && (
                <Button
                  variant="link"
                  size="xs"
                  className="login-text-action"
                  onClick={() => {
                    setRecoverSession((count) => count + 1);
                    setRecoverOpen(true);
                  }}
                >
                  비밀번호 찾기
                </Button>
              )}
            </div>
            <div className="login-password">
              <Input
                ref={passwordRef}
                id={`${id}-password`}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={signup ? 'new-password' : 'current-password'}
                placeholder={signup ? '8자 이상 입력하세요' : '비밀번호를 입력하세요'}
                required
                readOnly={busy}
                value={values.password}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={describedBy(
                  (errors.password || capsWarning) && messageId('password'),
                  signup && `${id}-strength`,
                )}
                onChange={(event) => update('password', event.target.value)}
                onBlur={() => {
                  setCaps(false);
                  check('password');
                }}
                onKeyDown={watchCaps}
                onKeyUp={watchCaps}
              />
              <Button
                variant="ghost"
                size="xs"
                shape="circle"
                className="login-eye"
                aria-label="비밀번호 표시"
                aria-controls={`${id}-password`}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                <Icon name="eye" size={16} />
              </Button>
            </div>
            <FieldMessage
              id={messageId('password')}
              message={errors.password ?? capsWarning}
              tone={errors.password ? 'error' : 'warning'}
              live
            />
            {signup && (
              <div className="login-strength" id={`${id}-strength`} data-level={level}>
                <span className="login-strength-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span key={step} data-on={step <= level ? '' : undefined} />
                  ))}
                </span>
                <span className="login-strength-text">
                  {level ? `보안 수준: ${PASSWORD_STRENGTH[level].label}` : '문자·숫자·기호를 섞으면 더 안전해요.'}
                </span>
              </div>
            )}
          </div>
        </Fieldset>
        <Button color="primary" type="submit" block loading={pending === 'form'} disabled={busy && pending !== 'form'}>
          {pending === 'form'
            ? signup
              ? '계정 만드는 중…'
              : signedIn
                ? '로그인했습니다. 이동하는 중…'
                : '로그인 중…'
            : signup
              ? '계정 만들기'
              : '로그인'}
        </Button>
        {!signup && (
          <>
            {social !== 'google' && <Divider className="login-divider">또는 다음 계정으로 계속</Divider>}
            <div className={`login-social${social === 'multiple' ? ' login-social-multiple' : ''}`}>
              {providers.map((provider) => (
                <Button
                  key={provider}
                  variant="surface"
                  block
                  aria-label={social === 'multiple' ? `${provider}로 로그인` : undefined}
                  loading={pending === provider}
                  disabled={busy && pending !== provider}
                  onClick={() => continueWith(provider)}
                >
                  {social === 'multiple' ? provider : `${provider}로 계속하기`}
                </Button>
              ))}
            </div>
            <p className="login-demo">
              데모: 아무 이메일과 비밀번호 <code>{DEMO.password}</code>
            </p>
          </>
        )}
        {showSwitch && (
          <p className="login-switch">
            {signup ? '이미 계정이 있으신가요?' : '아직 계정이 없으신가요?'}{' '}
            <Button variant="link" size="xs" className="login-text-action" disabled={busy} onClick={onSwitchMode}>
              {signup ? '로그인' : '회원가입'}
            </Button>
          </p>
        )}
      </form>
      <LiveRegion
        message={
          signedIn
            ? `${signedIn}님, 로그인했습니다. ${redirectLabel} 화면으로 이동합니다.`
            : pending === 'form'
              ? signup
                ? '계정을 만드는 중입니다.'
                : '로그인 정보를 확인하는 중입니다.'
              : pending
                ? `${pending} 계정으로 연결하는 중입니다.`
                : ''
        }
      />
      <Modal
        open={recoverOpen}
        onClose={() => setRecoverOpen(false)}
        onOpen={() => recoveryRef.current?.focus()}
        title="비밀번호 찾기"
        size="sm"
        footer={
          <Button variant="surface" onClick={() => setRecoverOpen(false)}>
            닫기
          </Button>
        }
      >
        <PasswordRecovery key={recoverSession} initialEmail={values.email.trim()} inputRef={recoveryRef} />
      </Modal>
    </>
  );
}

/** Error / warning under a field. The row opens with the height transition; the text rises in. */
function FieldMessage({
  id,
  message,
  tone = 'error',
  live = false,
}: {
  id: string;
  message?: string;
  tone?: 'error' | 'warning';
  live?: boolean;
}) {
  return (
    <div className="login-field-message" data-open={message ? '' : undefined} aria-live={live ? 'polite' : undefined}>
      <div>
        {message && (
          <p key={message} id={id} className="login-field-text" data-tone={tone}>
            <Icon name={tone === 'error' ? 'circle-x' : 'triangle-alert'} size={14} />
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

/** After sign-up: no account to enter yet, so the form asks the user to confirm the mail. */
function SignupSentView({
  email,
  onContinue,
  onRestart,
}: {
  email: string;
  onContinue: () => void;
  onRestart: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The form that held focus is gone: move it to the new heading so the outcome is read out.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="login-result">
      <span className="login-result-icon" aria-hidden="true">
        <Icon name="mail-check" size={24} />
      </span>
      <h2 ref={headingRef} tabIndex={-1}>
        인증 메일을 보냈어요
      </h2>
      <p>
        <strong>{email}</strong> 주소로 보낸 링크를 누르면 가입이 끝납니다. 링크는 24시간 동안 유효합니다.
      </p>
      <div className="login-result-actions">
        <Button color="primary" block onClick={onContinue}>
          로그인하기
        </Button>
        <Button variant="ghost" block onClick={onRestart}>
          다른 이메일로 가입
        </Button>
      </div>
    </div>
  );
}

function PasswordRecovery({
  initialEmail,
  inputRef,
}: {
  initialEmail: string;
  inputRef: RefObject<HTMLInputElement>;
}) {
  const id = useId();
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasSent = useRef(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Keep focus inside the dialog when one view replaces the other.
  useEffect(() => {
    if (sentTo) headingRef.current?.focus();
    else if (wasSent.current) inputRef.current?.focus();
    wasSent.current = Boolean(sentTo);
  }, [sentTo, inputRef]);

  const problem = (value: string) =>
    !value.trim() ? '이메일을 입력해 주세요.' : isEmail(value) ? '' : '이메일 형식이 올바르지 않습니다.';

  if (sentTo) {
    return (
      <div className="login-recovery-sent">
        <span className="login-result-icon" aria-hidden="true">
          <Icon name="mail-check" size={24} />
        </span>
        <h3 ref={headingRef} tabIndex={-1}>
          메일을 보냈어요
        </h3>
        <p>
          <strong>{sentTo}</strong> 주소로 비밀번호 재설정 링크를 보냈습니다. 링크는 30분 동안 유효합니다.
        </p>
        <Button variant="ghost" size="sm" onClick={() => setSentTo('')}>
          다른 이메일 입력
        </Button>
      </div>
    );
  }

  return (
    <form
      className="login-recovery"
      noValidate
      aria-busy={pending || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const found = problem(email);
        setError(found);
        setLive(true);
        if (found) {
          inputRef.current?.focus();
          return;
        }
        setPending(true);
        timer.current = window.setTimeout(() => {
          setPending(false);
          setSentTo(email.trim());
        }, PENDING_MS);
      }}
    >
      <p>가입할 때 사용한 이메일을 입력하면 비밀번호 재설정 링크를 보내 드립니다.</p>
      <div className="login-field" data-invalid={error ? '' : undefined}>
        <Label htmlFor={id}>이메일</Label>
        <Input
          ref={inputRef}
          id={id}
          type="email"
          name="recovery-email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="name@company.com"
          required
          readOnly={pending}
          value={email}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-message` : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (live) setError(problem(event.target.value));
          }}
        />
        <FieldMessage id={`${id}-message`} message={error} />
      </div>
      <Button color="primary" type="submit" block loading={pending}>
        {pending ? '보내는 중…' : '재설정 링크 보내기'}
      </Button>
    </form>
  );
}
