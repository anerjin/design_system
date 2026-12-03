import { Card, Icon } from '@neowave/core';
import { LoginForm } from './LoginForm';

/** login_01: a compact, centered account card over a quiet dot grid. */
export function LoginType1() {
  return (
    <section className="login-layout login-layout-simple" aria-label="중앙 카드형 로그인">
      <div className="login-simple-stack">
        <div className="login-brand">
          <span className="login-brand-mark">
            <Icon name="blocks" size={18} />
          </span>
          NEOWAVE
        </div>
        <Card variant="border" className="login-card login-card-simple">
          <Card.Body>
            <LoginForm />
          </Card.Body>
        </Card>
      </div>
    </section>
  );
}
