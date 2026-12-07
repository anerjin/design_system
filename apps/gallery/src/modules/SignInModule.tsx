import './sign-in.css';
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  Alert,
  AutoHeight,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Divider,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Link,
  Tabs,
  type IconName,
  ResendButton,
} from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { isEmail } from '../shared/validate';

export type SignInProvider = 'google' | 'apple' | 'github';
/** 폼이 하는 일 — 페이지가 옆 그림을 맞출 때 쓴다 */
export type SignInStatus = 'idle' | 'pending' | 'success' | 'error';
export interface SignInUser {
  name: string;
  /** '이메일' · '아이디' 또는 소셜 이름 */
  via: string;
  /** '로그인 상태 유지'를 켰는지 — 페이지가 저장 위치(localStorage · sessionStorage)를 고른다 */
  remember?: boolean;
}

export interface SignInModuleProps {
  /** 폼 위 머리(제목·설명) */
  heading?: ReactNode;
  /**
   * 비밀번호 대신 메일 링크로 로그인하는 탭
   * @default true
   */
  magicLink?: boolean;
  /**
   * 소셜 로그인. 하나면 'Google로 계속하기' 한 줄, 여럿이면 이름만 나란히
   * @default ['google', 'apple', 'github']
   */
  providers?: SignInProvider[];
  /** 로그인한 뒤. 주면 환영 화면 대신 폼이 '로그인했습니다'로 멈추고 이걸 부른다 — 페이지가 다음 화면으로 넘긴다 */
  onSignedIn?: (user: SignInUser) => void;
  onStatusChange?: (status: SignInStatus) => void;
  /** '비밀번호를 잊으셨나요?'. 주면 버튼이 지금 이메일과 함께 이걸 부르고, 없으면 비밀번호 재설정 모듈로 가는 링크 */
  onForgotPassword?: (email: string) => void;
  /** 맨 아래 한 줄(회원가입으로 바꾸기 등) */
  footer?: ReactNode;
  /** 이메일 칸의 처음 값(가입 직후 등) */
  initialEmail?: string;
  /** 처음 그릴 때 첫 빈 칸에 포커스 — 버튼으로 이 폼을 연 경우 */
  autoFocus?: boolean;
  /**
   * 첫 칸 — email: 이메일(형식 확인) · id: 아이디(형식 확인 없음)
   * @default 'email'
   */
  identifier?: 'email' | 'id';
  /** 계정 확인. 주면 데모 계정 대신 이것으로 확인하고 데모 계정 안내를 숨긴다 */
  verify?: (identifier: string, password: string) => boolean;
  /**
   * '비밀번호를 잊으셨나요?' — 찾을 길이 없는 계정(관리자 하나)이면 false
   * @default true
   */
  forgotPassword?: boolean;
}

/** 데모 계정 — 실제로는 서버가 확인한다 */
const DEMO = { email: 'demo@neowave.example', password: 'neowave1234', name: '김서준' };
const PROVIDER: Record<SignInProvider, { label: string; icon: IconName }> = {
  google: { label: 'Google', icon: 'globe' },
  apple: { label: 'Apple', icon: 'smartphone' },
  github: { label: 'GitHub', icon: 'code-xml' },
};
const PENDING_MS = 800;

type Field = 'email' | 'password';

function emailProblem(value: string) {
  const email = value.trim();
  if (!email) return '이메일을 입력해 주세요.';
  return isEmail(email) ? undefined : '이메일 형식이 올바르지 않습니다. 예: name@company.com';
}

const idProblem = (value: string) => (value.trim() ? undefined : '아이디를 입력해 주세요.');

export function SignInModule({
  heading,
  magicLink = true,
  providers = ['google', 'apple', 'github'],
  onSignedIn,
  onStatusChange,
  onForgotPassword,
  footer,
  initialEmail = '',
  autoFocus = false,
  identifier = 'email',
  verify,
  forgotPassword = true,
}: SignInModuleProps = {}) {
  const byId = identifier === 'id';
  const idLabel = byId ? '아이디' : '이메일';
  const id = useId();
  const [tab, setTab] = useState('password');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [caps, setCaps] = useState(false);
  const [remember, setRemember] = useState(true);
  /** 'password'·'link' 또는 소셜 이름. 페이지로 넘길 때(onSignedIn)는 로그인한 뒤에도 그대로 둔다 */
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  /** 실패 횟수 — 폼을 다시 그려 흔들고 Alert를 다시 읽힌다 */
  const [shake, setShake] = useState(0);
  const [user, setUser] = useState<SignInUser | null>(null);
  const [linkEmail, setLinkEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const refocus = useRef<Field | null>(null);
  const welcomeRef = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (autoFocus) (initialEmail ? passwordRef : emailRef).current?.focus();
    // 처음 그릴 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 다시 그린 폼에서 고칠 칸으로
  useEffect(() => {
    const field = refocus.current;
    refocus.current = null;
    if (field) (field === 'email' ? emailRef : passwordRef).current?.focus();
  }, [shake]);
  // 누른 버튼이 사라지므로 포커스를 옮긴다 — 로그인하면 환영 제목으로, 로그아웃하면 이메일 칸으로
  const welcome = Boolean(user) && !onSignedIn;
  const wasWelcome = useRef(false);
  useEffect(() => {
    if (welcome) welcomeRef.current?.focus();
    else if (wasWelcome.current) emailRef.current?.focus();
    wasWelcome.current = welcome;
  }, [welcome]);

  const busy = pending !== null;
  const watchCaps = (event: KeyboardEvent<HTMLInputElement>) => setCaps(event.getModifierState('CapsLock'));

  const fail = (field: Field) => {
    refocus.current = field;
    setShake((n) => n + 1);
  };

  const finish = (next: Omit<SignInUser, 'remember'>) => {
    const signed = { ...next, remember };
    setUser(signed);
    onStatusChange?.('success');
    if (onSignedIn) onSignedIn(signed);
    else setPending(null);
  };

  const edit = (field: Field, value: string) => {
    (field === 'email' ? setEmail : setPassword)(value);
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (error) {
      setError('');
      onStatusChange?.('idle');
    }
  };

  const signIn = () => {
    if (busy) return;
    const found = { email: (byId ? idProblem : emailProblem)(email), password: password ? undefined : '비밀번호를 입력해 주세요.' };
    setErrors(found);
    setError('');
    if (found.email || found.password) {
      fail(found.email ? 'email' : 'password');
      return;
    }
    setPending('password');
    onStatusChange?.('pending');
    timer.current = window.setTimeout(() => {
      const typed = email.trim();
      if (verify ? verify(typed, password) : typed.toLowerCase() === DEMO.email && password === DEMO.password) {
        finish({ name: verify ? typed : DEMO.name, via: idLabel });
        return;
      }
      setPending(null);
      setError(`${idLabel} 또는 비밀번호가 올바르지 않습니다. 다시 확인해 주세요.`);
      setPassword('');
      onStatusChange?.('error');
      fail('password');
    }, PENDING_MS);
  };

  const social = (provider: string) => {
    if (busy) return;
    setPending(provider);
    onStatusChange?.('pending');
    timer.current = window.setTimeout(() => finish({ name: DEMO.name, via: provider }), PENDING_MS + 100);
  };

  const signOut = () => {
    setUser(null);
    setEmail('');
    setPassword('');
    setError('');
    setLinkSent(false);
    setLinkEmail('');
    onStatusChange?.('idle');
  };

  if (user && !onSignedIn) {
    return (
      <AutoHeight>
        <EmptyState
          role="status"
          size="lg"
          color="success"
          icon={<Avatar size="sm" name={user.name} color="primary" />}
          title={
            <span ref={welcomeRef} tabIndex={-1} className="sign-in-welcome-title">
              환영합니다, {user.name}님
            </span>
          }
          description={`${user.via}(으)로 로그인했습니다${remember ? ' · 이 기기에서 로그인 상태를 유지합니다' : ''}`}
          actions={
            <Button size="sm" variant="surface" leftIcon={<Icon name="log-out" size={14} />} onClick={signOut}>
              로그아웃
            </Button>
          }
        />
      </AutoHeight>
    );
  }

  const fieldHint = (field: Field, text: string | undefined, color: 'error' | 'warning' = 'error') =>
    text && (
      <FieldsetHint key={text} id={`${id}-${field}-hint`} color={color} icon>
        {text}
      </FieldsetHint>
    );
  const capsWarning = caps && !errors.password ? 'Caps Lock이 켜져 있습니다' : undefined;

  const passwordForm = (
    <form
      key={shake}
      className="sign-in-form"
      data-shake={shake > 0 ? '' : undefined}
      aria-label="로그인"
      aria-busy={busy || undefined}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        signIn();
      }}
    >
      {error && <Alert color="error" description={error} />}
      <div className="module-field">
        <Label htmlFor={`${id}-email`} required>
          {idLabel}
        </Label>
        <Input
          ref={emailRef}
          id={`${id}-email`}
          className="module-fill"
          type={byId ? 'text' : 'email'}
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={byId ? undefined : 'you@example.com'}
          readOnly={busy}
          value={email}
          aria-invalid={errors.email || error ? true : undefined}
          aria-describedby={errors.email ? `${id}-email-hint` : undefined}
          onChange={(event) => edit('email', event.target.value)}
        />
        {fieldHint('email', errors.email)}
      </div>
      <div className="module-field">
        <Label
          htmlFor={`${id}-password`}
          required
          extra={
            !forgotPassword ? null : onForgotPassword ? (
              <Button variant="link" inline className="module-small" onClick={() => onForgotPassword(email.trim())}>
                비밀번호를 잊으셨나요?
              </Button>
            ) : (
              <Link href="#/modules?module=NW-M-PASSWORD-RESET" className="module-small">
                비밀번호를 잊으셨나요?
              </Link>
            )
          }
        >
          비밀번호
        </Label>
        <Input
          ref={passwordRef}
          id={`${id}-password`}
          className="module-fill"
          type="password"
          revealable
          required
          autoComplete="current-password"
          readOnly={busy}
          value={password}
          aria-invalid={errors.password || error ? true : undefined}
          aria-describedby={errors.password || capsWarning ? `${id}-password-hint` : undefined}
          onChange={(event) => edit('password', event.target.value)}
          onKeyDown={watchCaps}
          onKeyUp={watchCaps}
          onBlur={() => setCaps(false)}
        />
        <div role="status">{fieldHint('password', errors.password ?? capsWarning, errors.password ? 'error' : 'warning')}</div>
      </div>
      <Checkbox label="로그인 상태 유지" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
      <Button type="submit" color="primary" block loading={pending === 'password' && !user} disabled={busy}>
        {user ? '로그인했습니다' : '로그인'}
      </Button>
      {!verify && (
        <span className="sign-in-demo module-small">
          데모 계정 <Badge size="sm" variant="soft">{DEMO.email}</Badge> <Badge size="sm" variant="soft">{DEMO.password}</Badge>
        </span>
      )}
    </form>
  );

  const linkForm = linkSent ? (
    <EmptyState
      role="status"
      color="info"
      icon={<Icon name="mail-check" />}
      title="메일함을 확인하세요"
      description={
        <>
          <span className="module-break">{linkEmail}</span>(으)로 로그인 링크를 보냈습니다. 링크는 15분 동안 유효합니다.
        </>
      }
      actions={
        <>
          <ResendButton />
          <Button size="sm" variant="ghost" onClick={() => setLinkSent(false)}>
            다른 이메일 쓰기
          </Button>
        </>
      }
    />
  ) : (
    <form
      className="sign-in-form"
      onSubmit={(event) => {
        event.preventDefault();
        setPending('link');
        window.setTimeout(() => {
          setPending(null);
          setLinkSent(true);
        }, 700);
      }}
    >
      <p className="module-muted">비밀번호 없이, 이메일로 받은 링크를 눌러 로그인합니다.</p>
      <div className="module-field">
        <Label htmlFor={`${id}-link`} required>
          이메일
        </Label>
        <Input
          id={`${id}-link`}
          className="module-fill"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={linkEmail}
          onChange={(event) => setLinkEmail(event.target.value)}
        />
      </div>
      <Button type="submit" color="primary" block loading={pending === 'link'} leftIcon={<Icon name="send" size={16} />}>
        로그인 링크 받기
      </Button>
    </form>
  );

  const single = providers.length === 1;

  return (
    <div className="sign-in">
      {heading}
      {magicLink ? (
        <Tabs
          variant="box"
          justified
          size="sm"
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: 'password', label: '비밀번호', content: <AutoHeight>{passwordForm}</AutoHeight> },
            { key: 'link', label: '매직 링크', content: <AutoHeight>{linkForm}</AutoHeight> },
          ]}
        />
      ) : (
        passwordForm
      )}
      {providers.length > 0 && (
        <>
          <Divider>또는</Divider>
          <div className="sign-in-social" style={{ '--_sign-in-cols': providers.length } as CSSProperties}>
            {providers.map((key) => {
              const { label, icon } = PROVIDER[key];
              return (
                <Button
                  key={key}
                  variant="outline"
                  block={single}
                  aria-label={single ? undefined : `${label}로 로그인`}
                  loading={pending === label}
                  disabled={busy && pending !== label}
                  leftIcon={<Icon name={icon} size={16} />}
                  onClick={() => social(label)}
                >
                  {single ? `${label}로 계속하기` : label}
                </Button>
              );
            })}
          </div>
        </>
      )}
      {footer}
      <LiveRegion
        message={
          user
            ? `${user.name}님, 로그인했습니다.`
            : pending === 'password'
              ? '로그인 정보를 확인하는 중입니다.'
              : pending && pending !== 'link'
                ? `${pending} 계정으로 연결하는 중입니다.`
                : ''
        }
      />
    </div>
  );
}
