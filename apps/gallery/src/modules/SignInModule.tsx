import './sign-in.css';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  Alert,
  AutoHeight,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Countdown,
  Divider,
  Icon,
  Input,
  Join,
  Label,
  Link,
  Tabs,
  type IconName,
} from '@neowave/core';

/** 데모 계정 — 실제로는 서버가 확인한다 */
const DEMO = { email: 'demo@neowave.example', password: 'neowave1234', name: '김서준' };
const SOCIAL: { id: string; label: string; icon: IconName }[] = [
  { id: 'google', label: 'Google', icon: 'globe' },
  { id: 'apple', label: 'Apple', icon: 'smartphone' },
  { id: 'github', label: 'GitHub', icon: 'code-xml' },
];
const RESEND_SECONDS = 30;

export function SignInModule() {
  const id = useId();
  const [tab, setTab] = useState('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [user, setUser] = useState<{ name: string; via: string } | null>(null);
  const [linkEmail, setLinkEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [wait, setWait] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const watchCaps = (event: KeyboardEvent<HTMLInputElement>) => setCaps(event.getModifierState('CapsLock'));

  const signIn = () => {
    setPending('password');
    setError('');
    window.setTimeout(() => {
      setPending(null);
      if (email.trim().toLowerCase() === DEMO.email && password === DEMO.password) {
        setUser({ name: DEMO.name, via: '이메일' });
        return;
      }
      setShake((n) => n + 1);
      setError('이메일 또는 비밀번호가 올바르지 않습니다. 다시 확인해 주세요.');
      setPassword('');
    }, 800);
  };

  const social = (provider: string) => {
    setPending(provider);
    window.setTimeout(() => {
      setPending(null);
      setUser({ name: DEMO.name, via: provider });
    }, 900);
  };

  const signOut = () => {
    setUser(null);
    setEmail('');
    setPassword('');
    setError('');
    setShow(false);
    setLinkSent(false);
    setLinkEmail('');
  };

  if (user) {
    return (
      <AutoHeight>
        <div className="sign-in-welcome" role="status">
          <span className="sign-in-avatar">
            <Avatar size="lg" initials={user.name.slice(-2)} color="primary" />
          </span>
          <strong>환영합니다, {user.name}님</strong>
          <span className="module-small">
            {user.via}(으)로 로그인했습니다{remember ? ' · 이 기기에서 로그인 상태를 유지합니다' : ''}
          </span>
          <Button size="sm" variant="surface" leftIcon={<Icon name="log-out" size={14} />} onClick={signOut}>
            로그아웃
          </Button>
        </div>
      </AutoHeight>
    );
  }

  const passwordForm = (
    <form
      key={shake}
      className="sign-in-form"
      data-shake={shake > 0 ? '' : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        signIn();
      }}
    >
      {error && <Alert color="error" description={error} />}
      <div className="module-field">
        <Label htmlFor={`${id}-email`} required>
          이메일
        </Label>
        <Input
          ref={emailRef}
          id={`${id}-email`}
          className="module-fill"
          type="email"
          required
          autoComplete="username"
          placeholder="you@example.com"
          value={email}
          aria-invalid={error ? true : undefined}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="module-field">
        <div className="sign-in-label-row">
          <Label htmlFor={`${id}-password`} required>
            비밀번호
          </Label>
          <Link href="#/modules?module=NW-M-PASSWORD-RESET" className="module-small">
            비밀번호를 잊으셨나요?
          </Link>
        </div>
        <Join className="sign-in-password">
          <Input
            id={`${id}-password`}
            type={show ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            aria-invalid={error ? true : undefined}
            aria-describedby={caps ? `${id}-caps` : undefined}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={watchCaps}
            onKeyUp={watchCaps}
            onBlur={() => setCaps(false)}
          />
          <Button
            type="button"
            variant="surface"
            aria-pressed={show}
            aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'}
            onClick={() => setShow((value) => !value)}
          >
            <Icon name="eye" size={16} />
            {show ? '숨기기' : '보기'}
          </Button>
        </Join>
        {caps && (
          <span id={`${id}-caps`} className="sign-in-caps" role="status">
            <Icon name="triangle-alert" size={14} />
            Caps Lock이 켜져 있습니다
          </span>
        )}
      </div>
      <Checkbox label="로그인 상태 유지" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
      <Button type="submit" color="primary" className="module-fill" loading={pending === 'password'} disabled={!!pending}>
        로그인
      </Button>
      <span className="sign-in-demo module-small">
        데모 계정 <Badge size="sm" variant="soft">{DEMO.email}</Badge> <Badge size="sm" variant="soft">{DEMO.password}</Badge>
      </span>
    </form>
  );

  const linkForm = linkSent ? (
    <div className="sign-in-sent" role="status">
      <span className="sign-in-sent-icon">
        <Icon name="mail-check" size={24} />
      </span>
      <strong>메일함을 확인하세요</strong>
      <span className="module-small sign-in-break">
        {linkEmail}(으)로 로그인 링크를 보냈습니다. 링크는 15분 동안 유효합니다.
      </span>
      <div className="sign-in-sent-actions">
        {wait > 0 ? (
          <span className="module-small sign-in-wait">
            <Countdown value={wait} label={`${wait}초`} />초 뒤에 다시 보낼 수 있습니다
          </span>
        ) : (
          <Button size="sm" variant="ghost" leftIcon={<Icon name="refresh-cw" size={14} />} onClick={() => setWait(RESEND_SECONDS)}>
            다시 보내기
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setLinkSent(false)}>
          다른 이메일 쓰기
        </Button>
      </div>
    </div>
  ) : (
    <form
      className="sign-in-form"
      onSubmit={(event) => {
        event.preventDefault();
        setPending('link');
        window.setTimeout(() => {
          setPending(null);
          setLinkSent(true);
          setWait(RESEND_SECONDS);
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
      <Button type="submit" color="primary" className="module-fill" loading={pending === 'link'} leftIcon={<Icon name="send" size={16} />}>
        로그인 링크 받기
      </Button>
    </form>
  );

  return (
    <div className="sign-in">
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
      <Divider>또는</Divider>
      <div className="sign-in-social">
        {SOCIAL.map((provider) => (
          <Button
            key={provider.id}
            variant="outline"
            loading={pending === provider.label}
            disabled={!!pending && pending !== provider.label}
            leftIcon={<Icon name={provider.icon} size={16} />}
            onClick={() => social(provider.label)}
          >
            {provider.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
