import { Link, SectionHeading, type IconName } from '@neowave/core';
import { EntryFeatures, EntryFrame } from './EntryFrame';
import { SignUpModule } from '../modules/SignUpModule';
import { layoutHref } from '../router';

const LOGIN_HREF = `${layoutHref}?layout=NW-L-LOGIN-1`;

const benefits: { icon: IconName; title: string; description: string }[] = [
  { icon: 'rocket', title: '5분이면 첫 프로젝트', description: '템플릿을 고르고 팀원을 부르면 바로 시작합니다.' },
  { icon: 'users', title: '팀원 10명까지 무료', description: '작은 팀은 기간 제한 없이 무료로 씁니다.' },
  { icon: 'lock', title: '데이터는 안전하게', description: '모든 데이터는 암호화해 국내 리전에 보관합니다.' },
];

/** 회원가입 — 계정 → 이메일 인증(6자리 코드) → 프로필 → 약관. 왼쪽은 가입 혜택 이야기 */
export function SignUpLayout() {
  return (
    <EntryFrame
      variant="split"
      width="md"
      label="회원가입"
      story={
        <>
          <SectionHeading
            size="lg"
            eyebrow="START FOR FREE"
            title={
              <>
                팀의 다음 프로젝트를 <br />
                오늘 시작하세요.
              </>
            }
            description="카드 등록 없이 가입하고, 모든 기능을 14일 동안 써 보세요."
          />
          <EntryFeatures items={benefits} />
        </>
      }
      footer={
        <>
          이미 계정이 있으신가요? <Link href={LOGIN_HREF}>로그인</Link>
        </>
      }
    >
      <SignUpModule verifyEmail />
    </EntryFrame>
  );
}
