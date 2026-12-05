import './password-reset.css';
import { useEffect, useId, useRef, useState } from 'react';
import {
  Alert,
  Button,
  EmptyState,
  FieldsetHint,
  Icon,
  Input,
  Label,
  Link,
  Progress,
  Steps,
  type IconName,
} from '@neowave/core';
import { PASSWORD_STRENGTH, passwordScore } from '../shared/validate';
import { StepPanel } from './StepPanel';
import { ResendButton, VerifyCode } from './VerifyCode';

type Phase = 'request' | 'sent' | 'reset' | 'done';
const ORDER: Phase[] = ['request', 'sent', 'reset', 'done'];

const ICON: Record<Phase, IconName> = { request: 'lock', sent: 'mail-check', reset: 'lock', done: 'circle-check-big' };

export interface PasswordResetModuleProps {
  /** 이메일 칸의 처음 값 — 로그인 폼에 적던 주소 */
  initialEmail?: string;
  /**
   * '로그인으로 돌아가기'·'로그인하러 가기'. 주면 버튼이 이걸 부르고(로그인 폼 위 Modal을 닫는 등),
   * 없으면 로그인 모듈로 가는 링크
   */
  onBack?: () => void;
  /** onBack이 없을 때 돌아가기 링크의 주소 */
  backHref?: string;
  /**
   * 본인 확인 방법 — link: 메일의 링크를 누른다 · code: 메일로 받은 6자리 코드를 이 화면에 넣는다
   * @default 'link'
   */
  method?: 'link' | 'code';
  /** 위에 단계 표시(이메일 → 확인 → 새 비밀번호). 페이지 하나가 이 모듈만 보일 때 */
  steps?: boolean;
}

export function PasswordResetModule({
  initialEmail = '',
  onBack,
  backHref = '#/modules?module=NW-M-SIGN-IN',
  method = 'link',
  steps = false,
}: PasswordResetModuleProps = {}) {
  const code = method === 'code';
  const id = useId();
  const [phase, setPhase] = useState<Phase>('request');
  const [dir, setDir] = useState<'next' | 'back'>('next');
  const [email, setEmail] = useState(initialEmail);
  const [sending, setSending] = useState(false);
  const [resent, setResent] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  /** 마지막으로 보인 단계 — 처음 그릴 때(StrictMode의 두 번째 실행 포함)는 포커스를 옮기지 않는다 */
  const shownPhase = useRef(phase);

  const score = passwordScore(password);
  const level = PASSWORD_STRENGTH[score];
  const match = confirm.length > 0 && confirm === password;
  const mismatch = !match && confirm.length > 0 && (touched || confirm.length >= password.length);
  const canSave = score >= 3 && match;

  useEffect(() => {
    if (shownPhase.current === phase) return;
    shownPhase.current = phase;
    // 코드 단계는 첫 칸이 포커스를 받는다(VerifyCode autoFocus) — 제목과 안내는 칸의 설명으로 읽힌다
    if (code && phase === 'sent') return;
    (phase === 'done' ? doneRef : headingRef).current?.focus();
  }, [phase, code]);

  const go = (next: Phase) => {
    setDir(ORDER.indexOf(next) >= ORDER.indexOf(phase) ? 'next' : 'back');
    setPhase(next);
  };

  const heading = (title: string, text?: string) => (
    <div className="password-reset-head">
      <span className="password-reset-icon" data-phase={phase}>
        <Icon name={ICON[phase]} size={22} />
      </span>
      <h3 ref={headingRef} tabIndex={-1} className="password-reset-title">
        {title}
      </h3>
      {text && <p className="module-muted password-reset-break">{text}</p>}
    </div>
  );

  const panel = (
    <StepPanel step={phase} dir={dir}>
      {phase === 'request' && (
        <form
          className="module-form"
          onSubmit={(event) => {
            event.preventDefault();
            setSending(true);
            window.setTimeout(() => {
              setSending(false);
              setResent(false);
              go('sent');
            }, 700);
          }}
        >
          {heading(
            '비밀번호를 잊으셨나요?',
            code ? '가입한 이메일을 입력하면 인증 코드를 보내 드립니다.' : '가입한 이메일을 입력하면 재설정 링크를 보내 드립니다.',
          )}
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
            {code ? '인증 코드 보내기' : '재설정 링크 보내기'}
          </Button>
          {onBack ? (
            <Button variant="link" inline className="password-reset-back module-small" onClick={onBack}>
              로그인으로 돌아가기
            </Button>
          ) : (
            <Link href={backHref} className="password-reset-back module-small">
              로그인으로 돌아가기
            </Link>
          )}
        </form>
      )}

      {phase === 'sent' && code && (
        <div className="module-form">
          {heading('메일을 확인해 주세요')}
          <VerifyCode
            sentTo={email}
            autoFocus
            onVerified={() => go('reset')}
            actions={
              <Button size="sm" variant="ghost" onClick={() => go('request')}>
                이메일 다시 입력
              </Button>
            }
          />
        </div>
      )}

      {phase === 'sent' && !code && (
        <div className="module-form">
          {heading(
            '메일을 보냈어요',
            `${email}이(가) 가입된 이메일이면 몇 분 안에 링크가 도착합니다. 링크는 30분 동안 유효합니다.`,
          )}
          {resent && <Alert color="success" description="링크를 다시 보냈습니다. 가장 최근 메일의 링크를 눌러 주세요." />}
          <div className="password-reset-row">
            <ResendButton onResend={() => setResent(true)}>링크 다시 보내기</ResendButton>
            <Button size="sm" variant="ghost" onClick={() => go('request')}>
              이메일 다시 입력
            </Button>
          </div>
          <Alert
            variant="dash"
            role="note"
            description="데모: 메일 속 링크를 눌렀다고 가정합니다"
            actions={
              <Button size="sm" variant="surface" rightIcon={<Icon name="external-link" size={14} />} onClick={() => go('reset')}>
                메일의 링크 열기
              </Button>
            }
          />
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
            <div id={`${id}-strength`} className="password-reset-meter" aria-live="polite">
              <Progress
                value={score}
                max={4}
                segments={4}
                color={level.color}
                size="sm"
                layout="inline"
                showValue
                formatValue={(shown) => PASSWORD_STRENGTH[shown]?.label}
                aria-label="비밀번호 강도"
              />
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
              aria-invalid={mismatch || undefined}
              aria-describedby={`${id}-match`}
              onChange={(event) => setConfirm(event.target.value)}
              onBlur={() => setTouched(true)}
            />
            {/* The live region stays mounted; the hint inside remounts so it rises in on each change */}
            <div id={`${id}-match`} className="password-reset-match" role="status">
              {match && (
                <FieldsetHint key="ok" color="success" icon>
                  두 비밀번호가 같습니다
                </FieldsetHint>
              )}
              {mismatch && (
                <FieldsetHint key="bad" color="error" icon>
                  두 비밀번호가 다릅니다
                </FieldsetHint>
              )}
            </div>
          </div>
          <Button type="submit" color="primary" className="module-fill" loading={saving} disabled={touched && !canSave}>
            비밀번호 변경
          </Button>
        </form>
      )}

      {phase === 'done' && (
        <EmptyState
          role="status"
          color="success"
          titleAs="h3"
          icon={<Icon name={ICON.done} />}
          title={
            <span ref={doneRef} tabIndex={-1} className="password-reset-done-title">
              비밀번호를 바꿨어요
            </span>
          }
          description="모든 기기에서 로그아웃했습니다. 새 비밀번호로 다시 로그인해 주세요."
          actions={
            <>
              {onBack ? (
                <Button size="sm" color="primary" onClick={onBack}>
                  로그인하러 가기
                </Button>
              ) : (
                <Link href={backHref}>로그인하러 가기</Link>
              )}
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
            </>
          }
        />
      )}
    </StepPanel>
  );

  if (!steps) return panel;
  return (
    <div className="password-reset">
      {phase !== 'done' && (
        <Steps
          className="module-fill"
          steps={['이메일', code ? '인증 코드' : '메일 확인', '새 비밀번호']}
          currentStep={ORDER.indexOf(phase)}
        />
      )}
      {panel}
    </div>
  );
}
