import './password-reset.css';
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, AutoHeight, Button, Countdown, Icon, Input, Label, Link, Progress, type IconName } from '@neowave/core';

type Phase = 'request' | 'sent' | 'reset' | 'done';
const ORDER: Phase[] = ['request', 'sent', 'reset', 'done'];
const RESEND_SECONDS = 30;

const STRENGTH = [
  { label: '입력 전', color: undefined },
  { label: '약함', color: 'error' },
  { label: '보통', color: 'warning' },
  { label: '좋음', color: 'info' },
  { label: '강함', color: 'success' },
] as const;

function strength(value: string) {
  if (!value) return 0;
  return [value.length >= 8, /[a-z]/i.test(value), /\d/.test(value), /[^a-z0-9\s]/i.test(value)].filter(Boolean).length;
}

const ICON: Record<Phase, IconName> = { request: 'lock', sent: 'mail-check', reset: 'lock', done: 'circle-check-big' };

export function PasswordResetModule() {
  const id = useId();
  const [phase, setPhase] = useState<Phase>('request');
  const [dir, setDir] = useState<'next' | 'back'>('next');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(0);
  const [resent, setResent] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const score = strength(password);
  const level = STRENGTH[score];
  const match = confirm.length > 0 && confirm === password;
  const canSave = score >= 3 && match;

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [phase]);

  const go = (next: Phase) => {
    setDir(ORDER.indexOf(next) >= ORDER.indexOf(phase) ? 'next' : 'back');
    setPhase(next);
  };

  const heading = (title: string, text: string) => (
    <div className="password-reset-head">
      <span className="password-reset-icon" data-phase={phase}>
        <Icon name={ICON[phase]} size={22} />
      </span>
      <h3 ref={headingRef} tabIndex={-1} className="password-reset-title">
        {title}
      </h3>
      <p className="module-muted password-reset-break">{text}</p>
    </div>
  );

  return (
    <AutoHeight>
      <div key={phase} className="password-reset-panel" data-dir={dir}>
        {phase === 'request' && (
          <form
            className="module-form"
            onSubmit={(event) => {
              event.preventDefault();
              setSending(true);
              window.setTimeout(() => {
                setSending(false);
                setWait(RESEND_SECONDS);
                setResent(false);
                go('sent');
              }, 700);
            }}
          >
            {heading('비밀번호를 잊으셨나요?', '가입한 이메일을 입력하면 재설정 링크를 보내 드립니다.')}
            <div className="module-field">
              <Label htmlFor={`${id}-email`} required>
                이메일
              </Label>
              <Input
                id={`${id}-email`}
                className="module-fill"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <Button type="submit" color="primary" className="module-fill" loading={sending} leftIcon={<Icon name="send" size={16} />}>
              재설정 링크 보내기
            </Button>
            <Link href="#/modules?module=NW-M-SIGN-IN" className="password-reset-back module-small">
              로그인으로 돌아가기
            </Link>
          </form>
        )}

        {phase === 'sent' && (
          <div className="module-form">
            {heading(
              '메일을 보냈어요',
              `${email}이(가) 가입된 이메일이면 몇 분 안에 링크가 도착합니다. 링크는 30분 동안 유효합니다.`,
            )}
            {resent && <Alert color="success" description="링크를 다시 보냈습니다. 가장 최근 메일의 링크를 눌러 주세요." />}
            <div className="password-reset-row">
              {wait > 0 ? (
                <span className="module-small password-reset-wait">
                  <Countdown value={wait} label={`${wait}초`} />초 뒤에 다시 보낼 수 있습니다
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Icon name="refresh-cw" size={14} />}
                  onClick={() => {
                    setWait(RESEND_SECONDS);
                    setResent(true);
                  }}
                >
                  링크 다시 보내기
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => go('request')}>
                이메일 다시 입력
              </Button>
            </div>
            <div className="password-reset-demo">
              <span className="module-small">데모: 메일 속 링크를 눌렀다고 가정합니다</span>
              <Button size="sm" variant="surface" rightIcon={<Icon name="external-link" size={14} />} onClick={() => go('reset')}>
                메일의 링크 열기
              </Button>
            </div>
          </div>
        )}

        {phase === 'reset' && (
          <form
            className="module-form"
            onSubmit={(event) => {
              event.preventDefault();
              setTouched(true);
              if (!canSave) return;
              setSaving(true);
              window.setTimeout(() => {
                setSaving(false);
                go('done');
              }, 800);
            }}
          >
            {heading('새 비밀번호 만들기', '이전에 쓰지 않은 비밀번호로 만들어 주세요.')}
            <div className="module-field">
              <Label htmlFor={`${id}-new`} required>
                새 비밀번호
              </Label>
              <Input
                id={`${id}-new`}
                className="module-fill"
                type="password"
                autoComplete="new-password"
                value={password}
                aria-describedby={`${id}-strength`}
                onChange={(event) => setPassword(event.target.value)}
              />
              <div className="password-reset-meter">
                <Progress value={score * 25} color={level.color} size="sm" aria-label="비밀번호 강도" />
                <span id={`${id}-strength`} className="password-reset-meter-label" data-score={score} aria-live="polite">
                  {level.label}
                </span>
              </div>
              <span className="module-small">8자 이상, 영문·숫자·특수문자 중 세 가지 이상을 섞어 주세요.</span>
            </div>
            <div className="module-field">
              <Label htmlFor={`${id}-confirm`} required>
                새 비밀번호 확인
              </Label>
              <Input
                id={`${id}-confirm`}
                className="module-fill"
                type="password"
                autoComplete="new-password"
                value={confirm}
                aria-invalid={(touched || confirm.length >= password.length) && confirm.length > 0 && !match ? true : undefined}
                aria-describedby={`${id}-match`}
                onChange={(event) => setConfirm(event.target.value)}
                onBlur={() => setTouched(true)}
              />
              <span
                id={`${id}-match`}
                className="password-reset-match"
                data-state={match ? 'ok' : confirm && (touched || confirm.length >= password.length) ? 'bad' : 'idle'}
                role="status"
              >
                {match && (
                  <>
                    <Icon name="circle-check" size={14} /> 두 비밀번호가 같습니다
                  </>
                )}
                {!match && confirm && (touched || confirm.length >= password.length) && '두 비밀번호가 다릅니다'}
              </span>
            </div>
            <Button type="submit" color="primary" className="module-fill" loading={saving} disabled={touched && !canSave}>
              비밀번호 변경
            </Button>
          </form>
        )}

        {phase === 'done' && (
          <div className="module-form password-reset-done" role="status">
            {heading('비밀번호를 바꿨어요', '모든 기기에서 로그아웃했습니다. 새 비밀번호로 다시 로그인해 주세요.')}
            <div className="password-reset-row">
              <Link href="#/modules?module=NW-M-SIGN-IN">로그인하러 가기</Link>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEmail('');
                  setPassword('');
                  setConfirm('');
                  setTouched(false);
                  go('request');
                }}
              >
                처음부터 다시 해 보기
              </Button>
            </div>
          </div>
        )}
      </div>
    </AutoHeight>
  );
}
