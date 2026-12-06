import { useState } from 'react';
import { AppBar, Avatar, Button, EmptyState, Icon, type IconName } from '@neowave/core';
import { SignInModule, type SignInUser } from '../modules/SignInModule';
import { PasswordResetModule } from '../modules/PasswordResetModule';
import { LiveRegion } from '../shared/announce';
import { MobileApp, MobileBody, MobilePage, MobileSection, useMobileStack } from './mobile-app';
import './mb-login.css';

/**
 * NW-MB-LOGIN — 앱 첫 로그인. 시작 화면(소셜 · 이메일로 계속하기) → 이메일 로그인(SignInModule, 데모 계정
 * demo@neowave.example / neowave1234) → 비밀번호 찾기(PasswordResetModule 코드 방식) → 로그인 완료.
 * 소셜은 잠깐 기다린 뒤 바로 로그인된다(아무것도 보내지 않는다).
 */
type Page = { kind: 'welcome' } | { kind: 'email'; email?: string } | { kind: 'reset'; email: string } | { kind: 'done'; user: SignInUser };

const SOCIAL: { id: string; label: string; icon: IconName }[] = [
  { id: 'google', label: 'Google', icon: 'globe' },
  { id: 'apple', label: 'Apple', icon: 'smartphone' },
];
const SOCIAL_MS = 900;

export function LoginScreen() {
  const stack = useMobileStack<Page>({ kind: 'welcome' });
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const page = stack.top;

  const signedIn = (user: SignInUser) => {
    setMessage(`${user.name}님, 로그인했습니다.`);
    stack.reset({ kind: 'done', user });
  };
  const social = (label: string) => {
    setPending(label);
    setMessage(`${label} 계정을 확인하는 중입니다.`);
    window.setTimeout(() => {
      setPending(null);
      signedIn({ name: '김서준', via: label });
    }, SOCIAL_MS);
  };

  if (page.kind === 'welcome') {
    return (
      <MobileApp className="mb-login mb-login--welcome">
        <MobilePage stack={stack} className="mb-login-welcome">
          <div className="mb-login-hero">
            <span className="mb-login-mark" aria-hidden="true">
              <Icon name="sparkles" size={34} />
            </span>
            <h1 className="mb-login-title">
              일은 가볍게,
              <br />
              흐름은 끊김 없이
            </h1>
            <p className="mb-login-text">NEOWAVE 계정 하나로 휴대폰과 컴퓨터에서 이어서 일하세요.</p>
          </div>
          <MobileSection boxClassName="mb-login-actions">
            {SOCIAL.map((item) => (
              <Button
                key={item.id}
                variant="outline"
                size="lg"
                block
                leftIcon={<Icon name={item.icon} size={18} />}
                loading={pending === item.label}
                disabled={!!pending && pending !== item.label}
                onClick={() => social(item.label)}
              >
                {item.label}로 계속하기
              </Button>
            ))}
            <Button
              color="primary"
              size="lg"
              block
              leftIcon={<Icon name="mail" size={18} />}
              disabled={!!pending}
              onClick={() => stack.push({ kind: 'email' })}
            >
              이메일로 계속하기
            </Button>
            <p className="mb-login-terms">
              계속하면 <a href="#terms" onClick={(event) => event.preventDefault()}>이용약관</a>과{' '}
              <a href="#privacy" onClick={(event) => event.preventDefault()}>개인정보 처리방침</a>에 동의하게 됩니다.
            </p>
          </MobileSection>
        </MobilePage>
        <LiveRegion message={message} />
      </MobileApp>
    );
  }

  if (page.kind === 'done') {
    return (
      <MobileApp className="mb-login" appBar={<AppBar title="NEOWAVE" align="center" divider="none" />}>
        <MobilePage stack={stack}>
          <MobileBody className="mb-login-done">
          <MobileSection>
          <EmptyState
            icon={<Avatar name={page.user.name} size="lg" />}
            title={`${page.user.name}님, 반가워요`}
            description={`${page.user.via}(으)로 로그인했습니다.`}
            actions={
              <Button
                variant="surface"
                onClick={() => {
                  setMessage('로그아웃했습니다.');
                  stack.reset({ kind: 'welcome' });
                }}
              >
                로그아웃
              </Button>
            }
          />
          </MobileSection>
          </MobileBody>
        </MobilePage>
        <LiveRegion message={message} />
      </MobileApp>
    );
  }

  return (
    <MobileApp
      className="mb-login"
      appBar={
        <AppBar
          title={page.kind === 'email' ? '이메일로 로그인' : '비밀번호 찾기'}
          onBack={stack.pop}
        />
      }
    >
      <MobilePage stack={stack}>
        <MobileBody>
        <MobileSection>
        {page.kind === 'email' ? (
          <SignInModule
            heading={
              <div className="mb-login-form-head">
                <h2 className="mb-login-form-title">다시 오신 걸 환영해요</h2>
                <p className="mb-login-text">가입한 이메일과 비밀번호를 입력하세요.</p>
              </div>
            }
            providers={[]}
            initialEmail={page.email}
            autoFocus
            onSignedIn={signedIn}
            onForgotPassword={(email) => stack.push({ kind: 'reset', email })}
          />
        ) : (
          <PasswordResetModule method="code" steps initialEmail={page.email} onBack={stack.pop} />
        )}
        </MobileSection>
        </MobileBody>
      </MobilePage>
      <LiveRegion message={message} />
    </MobileApp>
  );
}
