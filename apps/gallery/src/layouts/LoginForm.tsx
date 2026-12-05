import { useEffect, useId, useRef, useState } from 'react';
import { AutoHeight, Button, Modal, Tabs } from '@neowave/core';
import { PasswordResetModule } from '../modules/PasswordResetModule';
import { SignInModule, type SignInProvider } from '../modules/SignInModule';
import { SignUpModule } from '../modules/SignUpModule';
import { LiveRegion } from '../shared/announce';

type AuthMode = 'login' | 'signup';
type SocialStyle = 'google' | 'github' | 'multiple';
/** How the next view enters: first paint staggers rows, a mode switch slides. */
type Enter = 'stagger' | 'next' | 'prev' | null;
/** What the form is doing. LoginType3's visual panel follows it. */
export type AuthStatus = 'idle' | 'pending' | 'success' | 'error';
/** Where a successful sign-in goes. The label is read out just before the move. */
export interface LoginRedirect {
  href: string;
  label: string;
}

const PROVIDERS: Record<SocialStyle, SignInProvider[]> = {
  google: ['google'],
  github: ['github'],
  multiple: ['apple', 'google', 'github'],
};
/** Signed in: the button and LiveRegion confirm it this long, then the page moves on. No "continue" step. */
const REDIRECT_MS = 700;
const DEFAULT_REDIRECT: LoginRedirect = { href: '#/layout?layout=NW-L-DASHBOARD-01', label: '대시보드' };

/**
 * Shared by LoginType1/2/3: the card's heading and the sign-in ⇄ sign-up switch around the modules.
 * Sign-in is SignInModule (straight to `redirect` once signed in), sign-up is SignUpModule (its done view
 * offers "로그인하기" with the new address), and "비밀번호를 잊으셨나요?" opens PasswordResetModule in a Modal.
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
  const [status, setStatus] = useState<AuthStatus>('idle');
  /** Carried into the next form (sign-up → sign-in keeps the address). */
  const [carryEmail, setCarryEmail] = useState('');
  /** Focus the first empty field when a form appears because of a button, not on first paint or a tab click. */
  const [focusOnMount, setFocusOnMount] = useState(false);
  const [leaving, setLeaving] = useState(false);
  /** The reset Modal; `session` remounts the module so each opening starts at the first step. */
  const [recover, setRecover] = useState({ open: false, email: '', session: 0 });
  const recoverRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  // The row stagger is for the first paint only; drop it so rows added later do not replay it.
  useEffect(() => {
    const first = window.setTimeout(() => setEnter((value) => (value === 'stagger' ? null : value)), 1200);
    return () => window.clearTimeout(first);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const report = (next: AuthStatus) => {
    setStatus(next);
    onStatusChange?.(next);
  };

  const switchMode = (next: AuthMode, focus: boolean, email = '') => {
    // Tabs slides its own panel; the plain card slides the form from the side it came from.
    setEnter(tabs ? null : next === 'signup' ? 'next' : 'prev');
    setMode(next);
    setCarryEmail(email);
    setFocusOnMount(focus);
    report('idle');
  };

  const closeRecover = () => setRecover((current) => ({ ...current, open: false }));

  const heading = !tabs && (
    <header className={centered ? 'login-form-heading login-form-heading-centered' : 'login-form-heading'}>
      <h2>{mode === 'signup' ? '새로운 시작을 함께해요' : centered ? '다시 만나 반가워요' : '계정에 로그인'}</h2>
      <p>{mode === 'signup' ? 'NEOWAVE에서 나만의 작업 공간을 만들어 보세요.' : '이메일로 NEOWAVE 워크스페이스에 로그인하세요.'}</p>
    </header>
  );
  const footer = !tabs && (
    <p className="login-switch">
      {mode === 'signup' ? '이미 계정이 있으신가요?' : '아직 계정이 없으신가요?'}{' '}
      <Button
        variant="link"
        inline
        className="login-text-action"
        disabled={status === 'pending' || leaving}
        onClick={() => switchMode(mode === 'login' ? 'signup' : 'login', true)}
      >
        {mode === 'signup' ? '로그인' : '회원가입'}
      </Button>
    </p>
  );

  const form =
    mode === 'login' ? (
      <SignInModule
        key="login"
        heading={heading}
        footer={footer}
        magicLink={false}
        providers={PROVIDERS[social]}
        initialEmail={carryEmail}
        autoFocus={focusOnMount}
        onStatusChange={report}
        onForgotPassword={(email) => setRecover((current) => ({ open: true, email, session: current.session + 1 }))}
        onSignedIn={() => {
          setLeaving(true);
          timer.current = window.setTimeout(() => {
            window.location.hash = redirect.href;
          }, REDIRECT_MS);
        }}
      />
    ) : (
      <SignUpModule
        key="signup"
        heading={heading}
        footer={footer}
        autoFocus={focusOnMount}
        onStatusChange={report}
        onSignIn={(email) => switchMode('login', true, email)}
      />
    );

  return (
    <>
      <AutoHeight className="login-auto">
        {/* Tabs stays mounted across tab switches (its panel slide needs that); the plain card re-keys per mode. */}
        <div key={tabs ? 'tabs' : mode} className="login-view" data-enter={enter ?? undefined}>
          {tabs ? (
            <>
              <header className="login-form-heading login-form-heading-centered login-tabbed-heading">
                <h2>NEOWAVE</h2>
                <p>당신의 다음 아이디어가 시작되는 곳</p>
              </header>
              <Tabs
                variant="box"
                size="sm"
                justified
                activeKey={`${id}-${mode}`}
                onChange={(key) => switchMode(key === `${id}-signup` ? 'signup' : 'login', false)}
                panelSpacing="lg"
                items={[
                  { key: `${id}-login`, label: '로그인', content: mode === 'login' ? form : null },
                  { key: `${id}-signup`, label: '회원가입', content: mode === 'signup' ? form : null },
                ]}
              />
            </>
          ) : (
            form
          )}
        </div>
      </AutoHeight>
      <LiveRegion message={leaving ? `${redirect.label} 화면으로 이동합니다.` : ''} />
      <Modal
        open={recover.open}
        onClose={closeRecover}
        onOpen={() => recoverRef.current?.querySelector('input')?.focus()}
        title="비밀번호 찾기"
        size="sm"
      >
        <div ref={recoverRef}>
          <PasswordResetModule key={recover.session} initialEmail={recover.email} onBack={closeRecover} />
        </div>
      </Modal>
    </>
  );
}
