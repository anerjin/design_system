import { EntryFrame } from './EntryFrame';
import { PasswordResetModule } from '../modules/PasswordResetModule';
import { layoutHref } from '../router';

/** 비밀번호 재설정 — 이메일 → 메일로 받은 6자리 코드 → 새 비밀번호. 로그인 1과 같은 가운데 카드 */
export function PasswordResetLayout() {
  return (
    <EntryFrame variant="center" label="비밀번호 재설정">
      <PasswordResetModule method="code" steps backHref={`${layoutHref}?layout=NW-L-LOGIN-1`} />
    </EntryFrame>
  );
}
