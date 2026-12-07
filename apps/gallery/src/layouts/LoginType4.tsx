import { useEffect, useRef } from 'react';
import { SectionHeading, type IconName } from '@neowave/core';
import { EntryBackLink, EntryFeatures, EntryFrame } from './EntryFrame';
import { SocialSignInModule } from '../modules/SocialSignInModule';
import { modulesHref } from '../router';

/*
 * NW-L-LOGIN-4 — 소셜 간편 로그인. 회원가입 · 비밀번호 없이 카카오 · 네이버 · 구글 계정으로만 들어온다.
 * 로그인 타입 2의 split 틀에서 이야기 상자를 오른쪽으로(storySide="end"), 카드는 SocialSignInModule.
 * 로그인하면 버튼이 ‘로그인했습니다’로 멈추고 잠시 뒤 대시보드로 넘어간다(LoginForm과 같은 흐름).
 */

const features: { icon: IconName; title: string; description: string }[] = [
  {
    icon: 'zap',
    title: '회원가입 없이 바로',
    description: '처음 로그인하면 계정이 자동으로 만들어져요.',
  },
  {
    icon: 'lock',
    title: '비밀번호 걱정 없이',
    description: '새 비밀번호를 만들거나 외울 필요가 없어요.',
  },
  {
    icon: 'shield-check',
    title: '필요한 정보만',
    description: '이름과 이메일만 받고, 연결은 언제든 해제할 수 있어요.',
  },
];

/** Signed in: the button confirms it this long, then the page moves on */
const REDIRECT_MS = 700;
const REDIRECT_HREF = '#/layout?layout=NW-L-DASHBOARD-01';

export function LoginType4() {
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <EntryFrame
      variant="split"
      storySide="end"
      label="소셜 간편 로그인"
      story={
        <>
          <SectionHeading
            size="lg"
            eyebrow="ONE TAP TO START"
            title={
              <>
                가입은 건너뛰고, <br />
                바로 시작하세요.
              </>
            }
            description={
              <>
                쓰던 카카오 · 네이버 · 구글 계정 하나면 충분합니다.
                <br />
                비밀번호를 새로 만들 필요가 없어요.
              </>
            }
          />
          <EntryFeatures items={features} />
        </>
      }
      footer={<EntryBackLink href={modulesHref}>홈으로</EntryBackLink>}
    >
      <SocialSignInModule
        onSignedIn={() => {
          timer.current = window.setTimeout(() => {
            window.location.hash = REDIRECT_HREF;
          }, REDIRECT_MS);
        }}
      />
    </EntryFrame>
  );
}
