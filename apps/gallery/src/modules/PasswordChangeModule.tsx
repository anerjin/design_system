import './password-change.css';
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, Badge, Button, Icon, Input, Label } from '@neowave/core';
import { relativeTime } from '../shared/time';
import { NewPasswordFields, newPasswordState } from './NewPasswordFields';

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

  const { score, match } = newPasswordState(password, confirm);
  const same = password.length > 0 && password === current;
  const canSave = current.length > 0 && score >= 3 && match && !same && phase !== 'saving';

  const change = (setter: (value: string) => void) => (value: string) => {
    setter(value);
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
          onChange={(event) => change(setCurrent)(event.target.value)}
        />
      </div>

      <NewPasswordFields
        idPrefix={id}
        password={password}
        onPasswordChange={change(setPassword)}
        confirm={confirm}
        onConfirmChange={change(setConfirm)}
        hint={same ? '지금 비밀번호와 달라야 합니다.' : undefined}
        revealable
        columns={columns}
      />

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
