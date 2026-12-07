import './social-sign-in.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AutoHeight, Avatar, Badge, Button, EmptyState, Icon, Link } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { notify } from '../shared/toast';
import { GoogleMark, KakaoMark, NaverMark } from './social-logos';
import type { SignInStatus, SignInUser } from './SignInModule';

/*
 * 소셜 간편 로그인 — 회원가입 · 비밀번호 없이 카카오 · 네이버 · 구글 계정으로만 들어온다.
 *   버튼을 누르면 그 버튼만 연결 중(나머지는 잠김) → 연결 취소할 수 있음 → 로그인.
 *   지난번에 쓴 방법에는 ‘최근 사용’ 표시(이 기기 localStorage, 실패해도 동작).
 *   onSignedIn을 주면 버튼이 ‘로그인했습니다’로 멈추고 페이지가 다음 화면으로 넘긴다. 없으면 환영 카드.
 * 서버로 아무것도 보내지 않는다 — 연결은 가짜 지연이다.
 */

export type SocialProvider = 'kakao' | 'naver' | 'google';

export interface SocialSignInModuleProps {
  /** 버튼 위 머리(제목 · 설명). 주지 않으면 ‘간편 로그인’ */
  heading?: ReactNode;
  /**
   * 보여 줄 계정과 순서
   * @default ['kakao', 'naver', 'google']
   */
  providers?: SocialProvider[];
  /** 로그인한 뒤 — 주면 환영 카드 대신 이걸 부른다(페이지가 다음 화면으로 넘긴다) */
  onSignedIn?: (user: SignInUser) => void;
  onStatusChange?: (status: SignInStatus) => void;
  /** 맨 아래 안내. 주지 않으면 자동 가입 · 약관 안내 */
  footer?: ReactNode;
}

const PROVIDER: Record<SocialProvider, { name: string; Mark: (props: { size?: number }) => ReactNode }> = {
  kakao: { name: '카카오', Mark: KakaoMark },
  naver: { name: '네이버', Mark: NaverMark },
  google: { name: 'Google', Mark: GoogleMark },
};

const LAST_KEY = 'nw-social-sign-in-last';
const CONNECT_MS = 1400;
const DEMO_NAME = '김서준';

function readLast(): SocialProvider | null {
  try {
    const value = localStorage.getItem(LAST_KEY);
    return value === 'kakao' || value === 'naver' || value === 'google' ? value : null;
  } catch {
    return null;
  }
}

function saveLast(provider: SocialProvider) {
  try {
    localStorage.setItem(LAST_KEY, provider);
  } catch {
    /* private mode · storage off: the badge just will not show next time */
  }
}

const demoLink = (label: string) => (event: React.MouseEvent) => {
  event.preventDefault();
  notify.info(`‘${label}’ 페이지는 이 데모에 포함되어 있지 않아요.`, { autoClose: 3200 });
};

export function SocialSignInModule({
  heading,
  providers = ['kakao', 'naver', 'google'],
  onSignedIn,
  onStatusChange,
  footer,
}: SocialSignInModuleProps = {}) {
  const [last, setLast] = useState<SocialProvider | null>(readLast);
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [done, setDone] = useState<SocialProvider | null>(null);
  const [user, setUser] = useState<SignInUser | null>(null);
  const [message, setMessage] = useState('');
  const timer = useRef(0);
  const buttonRefs = useRef<Partial<Record<SocialProvider, HTMLButtonElement | null>>>({});
  const welcomeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (user && !onSignedIn) welcomeRef.current?.focus();
  }, [user, onSignedIn]);

  const start = (provider: SocialProvider) => {
    if (pending || done) return;
    setPending(provider);
    setMessage(`${PROVIDER[provider].name} 계정으로 연결하는 중입니다.`);
    onStatusChange?.('pending');
    timer.current = window.setTimeout(() => {
      const signed: SignInUser = { name: DEMO_NAME, via: PROVIDER[provider].name };
      saveLast(provider);
      setLast(provider);
      setPending(null);
      setMessage(`${DEMO_NAME}님, ${PROVIDER[provider].name}(으)로 로그인했습니다.`);
      onStatusChange?.('success');
      if (onSignedIn) {
        setDone(provider);
        onSignedIn(signed);
      } else {
        setUser(signed);
      }
    }, CONNECT_MS);
  };

  const cancel = () => {
    if (!pending) return;
    window.clearTimeout(timer.current);
    const provider = pending;
    setPending(null);
    setMessage('로그인을 취소했어요. 다른 계정을 고르거나 다시 시도해 주세요.');
    onStatusChange?.('idle');
    // The cancel link disappears with the pending state — keep the keyboard where it was
    requestAnimationFrame(() => buttonRefs.current[provider]?.focus());
  };

  const signOut = () => {
    setUser(null);
    setMessage('로그아웃했습니다.');
    onStatusChange?.('idle');
    requestAnimationFrame(() => buttonRefs.current[last ?? providers[0]]?.focus());
  };

  if (user) {
    return (
      <AutoHeight>
        <EmptyState
          role="status"
          size="lg"
          color="success"
          icon={<Avatar size="sm" name={user.name} color="primary" />}
          title={
            <span ref={welcomeRef} tabIndex={-1} className="social-sign-in-welcome">
              환영합니다, {user.name}님
            </span>
          }
          description={`${user.via}(으)로 로그인했습니다`}
          actions={
            <Button size="sm" variant="surface" leftIcon={<Icon name="log-out" size={14} />} onClick={signOut}>
              로그아웃
            </Button>
          }
        />
      </AutoHeight>
    );
  }

  return (
    <div className="social-sign-in">
      {heading ?? (
        <header className="social-sign-in-heading">
          <h2>간편 로그인</h2>
          <p>회원가입 없이 쓰던 계정으로 바로 시작하세요.</p>
        </header>
      )}
      <ul className="social-sign-in-list">
        {providers.map((provider) => {
          const { name, Mark } = PROVIDER[provider];
          const isDone = done === provider;
          return (
            <li key={provider}>
              <Button
                ref={(element: HTMLButtonElement | null) => {
                  buttonRefs.current[provider] = element;
                }}
                variant="outline"
                size="lg"
                block
                className="social-sign-in-button"
                loading={pending === provider}
                disabled={(pending !== null && pending !== provider) || (done !== null && !isDone)}
                aria-disabled={isDone || undefined}
                leftIcon={isDone ? <Icon name="circle-check" size={20} /> : <Mark size={20} />}
                onClick={() => start(provider)}
              >
                <span className="social-sign-in-label">
                  {isDone ? '로그인했습니다' : pending === provider ? `${name} 연결 중…` : `${name}로 시작하기`}
                </span>
                {last === provider && !pending && !done && (
                  <Badge size="xs" variant="soft" className="social-sign-in-last">
                    최근 사용
                  </Badge>
                )}
              </Button>
            </li>
          );
        })}
      </ul>
      {pending && (
        <Button variant="link" size="sm" className="social-sign-in-cancel" onClick={cancel}>
          연결 취소
        </Button>
      )}
      {footer ?? (
        <p className="social-sign-in-terms">
          처음 로그인하면 계정이 자동으로 만들어져요. 계속하면{' '}
          <Link href="#" onClick={demoLink('이용약관')}>
            이용약관
          </Link>
          과{' '}
          <Link href="#" onClick={demoLink('개인정보처리방침')}>
            개인정보처리방침
          </Link>
          에 동의하는 것으로 봅니다.
        </p>
      )}
      <LiveRegion message={message} />
    </div>
  );
}
