import { EntryFrame } from './EntryFrame';
import { LoginForm } from './LoginForm';

/** login_01: a compact, centered account card over a quiet dot grid. */
export function LoginType1() {
  return (
    <EntryFrame variant="center" label="중앙 카드형 로그인">
      <LoginForm />
    </EntryFrame>
  );
}
