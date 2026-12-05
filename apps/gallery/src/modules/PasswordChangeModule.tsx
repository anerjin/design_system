import './password-change.css';
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, Badge, Button, FieldsetHint, Icon, Input, Label, Progress } from '@neowave/core';
import { PASSWORD_STRENGTH, passwordScore } from '../shared/validate';
import { relativeTime } from '../shared/time';

export interface PasswordChangeModuleProps {
  /** 마지막으로 바꾼 때(ms) — "3개월 전에 바꿨습니다". 기본: 약 3개월 전 */
  changedAt?: number;
  /** 지금 비밀번호가 맞는지. 기본(데모): `neowave1!`만 맞다 */
  onVerifyCurrent?: (password: string) => boolean | Promise<boolean>;
  /** 바꾼 뒤 */
  onChanged?: () => void;
  /** 새 비밀번호와 확인 칸을 나란히(넓은 카드). 좁으면 한 칸으로 접힌다 */
  columns?: 1 | 2;
  /** 입력 id 앞부분 — `<prefix>-current`·`<prefix>-new`·`<prefix>-confirm` */
  idPrefix?: string;
}

const DEMO_PASSWORD = 'neowave1!';
const DAY = 86_400_000;

/**
 * 비밀번호 변경 — 지금 비밀번호 확인, 새 비밀번호(강도 막대), 한 번 더 입력.
 * 강도가 "좋음" 이상이고 두 칸이 같아야 바꿀 수 있다. 지금 비밀번호가 틀리면 그 칸으로 돌아간다.
 */
export function PasswordChangeModule({
  changedAt: initialChangedAt,
  onVerifyCurrent,
  onChanged,
  columns = 1,
  idPrefix,
}: PasswordChangeModuleProps = {}) {
  const autoId = useId();
  const id = idPrefix ?? autoId;
  const [changedAt, setChangedAt] = useState(() => initialChangedAt ?? Date.now() - 92 * DAY);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'saving' | 'done'>('idle');
  const [error, setError] = useState('');
  const currentRef = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const score = passwordScore(password);
  const level = PASSWORD_STRENGTH[score];
  const match = confirm.length > 0 && confirm === password;
  const mismatch = touched && confirm.length > 0 && !match;
  const same = password.length > 0 && password === current;
  const canSave = current.length > 0 && score >= 3 && match && !same && phase !== 'saving';

  const edit = (setter: (value: string) => void) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setter(event.target.value);
    setError('');
    if (phase === 'done') setPhase('idle');
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) return;
    setPhase('saving');
    const [ok] = await Promise.all([
      Promise.resolve(onVerifyCurrent ? onVerifyCurrent(current) : current === DEMO_PASSWORD),
      new Promise((resolve) => window.setTimeout(resolve, 700)),
    ]);
    if (!alive.current) return;
    if (!ok) {
      setPhase('idle');
      setError('지금 비밀번호가 맞지 않습니다. 다시 입력해 주세요.');
      currentRef.current?.focus();
      currentRef.current?.select();
      return;
    }
    setPhase('done');
    setChangedAt(Date.now());
    setCurrent('');
    setPassword('');
    setConfirm('');
    setTouched(false);
    onChanged?.();
  };

  return (
    <form className="module-form" onSubmit={submit} noValidate>
      <div className="module-row">
        <span className="module-small">
          <Icon name="clock" size={14} /> {relativeTime(changedAt)}에 바꿨습니다
        </span>
        {!onVerifyCurrent && (
          <Badge size="sm" variant="soft">
            데모 비밀번호 {DEMO_PASSWORD}
          </Badge>
        )}
      </div>

      <div className="module-field password-change-current">
        <Label htmlFor={`${id}-current`} required>
          지금 비밀번호
        </Label>
        <Input
          ref={currentRef}
          id={`${id}-current`}
          className="module-fill"
          type="password"
          revealable
          autoComplete="current-password"
          value={current}
          aria-invalid={error ? true : undefined}
          onChange={edit(setCurrent)}
        />
      </div>

      <div className={columns === 2 ? 'password-change-fields password-change-fields--2' : 'password-change-fields'}>
        <div className="module-field">
          <Label htmlFor={`${id}-new`} required>
            새 비밀번호
          </Label>
          <Input
            id={`${id}-new`}
            className="module-fill"
            type="password"
            revealable
            autoComplete="new-password"
            value={password}
            aria-describedby={`${id}-strength ${id}-rule`}
            onChange={edit(setPassword)}
          />
          <div id={`${id}-strength`} className="password-change-meter" aria-live="polite">
            <Progress
              value={score}
              max={4}
              segments={4}
              color={level.color}
              size="sm"
              layout="inline"
              showValue
              formatValue={(shown) => PASSWORD_STRENGTH[shown]?.label}
              aria-label="새 비밀번호 강도"
            />
          </div>
          <span id={`${id}-rule`} className="module-small">
            {same ? '지금 비밀번호와 달라야 합니다.' : '8자 이상, 영문·숫자·특수문자 중 세 가지 이상을 섞어 주세요.'}
          </span>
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
            onChange={edit(setConfirm)}
            onBlur={() => setTouched(true)}
          />
          <div id={`${id}-match`} role="status">
            {match && (
              <FieldsetHint key="ok" color="success" icon>
                두 비밀번호가 같습니다
              </FieldsetHint>
            )}
            {mismatch && (
              <FieldsetHint key="no" color="error" icon>
                두 비밀번호가 다릅니다
              </FieldsetHint>
            )}
          </div>
        </div>
      </div>

      {error && <Alert color="error" description={error} />}
      {phase === 'done' && (
        <Alert color="success" icon={<Icon name="check" size={20} />} description="비밀번호를 바꿨습니다. 다른 기기에서는 다시 로그인해야 합니다." />
      )}
      <div className="module-row">
        <Button type="submit" color="primary" size="sm" disabled={!canSave} loading={phase === 'saving'}>
          비밀번호 변경
        </Button>
      </div>
    </form>
  );
}
