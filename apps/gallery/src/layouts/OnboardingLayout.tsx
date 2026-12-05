import { Link } from '@neowave/core';
import { EntryFrame } from './EntryFrame';
import { OnboardingModule } from '../modules/OnboardingModule';
import { layoutHref } from '../router';

const DASHBOARD_HREF = `${layoutHref}?layout=NW-L-DASHBOARD-01`;

/** 가입 직후 온보딩 — 작업 공간 → 팀원 초대 → 관심 분야. 끝나면 대시보드로 */
export function OnboardingLayout() {
  return (
    <EntryFrame
      variant="center"
      width="md"
      label="작업 공간 시작하기"
      footer={<Link href={DASHBOARD_HREF}>나중에 설정하고 둘러보기</Link>}
    >
      <OnboardingModule
        onFinish={() => {
          window.location.hash = DASHBOARD_HREF;
        }}
      />
    </EntryFrame>
  );
}
