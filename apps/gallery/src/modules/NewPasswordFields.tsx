import './new-password.css';
import { useState, type ReactNode } from 'react';
import { FieldsetHint, Icon, Input, Label, Progress } from '@neowave/core';
import { LiveRegion } from '../shared/announce';
import { PASSWORD_RULES, PASSWORD_STRENGTH, passwordScore } from '../shared/validate';

/*
 * 새 비밀번호 칸 — 새 비밀번호(강도 막대) + 확인 칸(같은지 알림) + 규칙 목록(선택).
 * 비밀번호 변경(PasswordChangeModule)·재설정(PasswordResetModule)·가입(SignUpModule)이 함께 쓴다.
 * 값은 쓰는 쪽이 들고, 저장할 수 있는지는 newPasswordState로 쓰는 쪽이 정한다(가입은 규칙, 재설정은 강도 + 일치).
 */

export interface NewPasswordFieldsProps {
  /** 입력 id 앞부분 — `<prefix>-new`·`<prefix>-confirm` */
  idPrefix: string;
  password: string;
  onPasswordChange: (value: string) => void;
  /** 확인 칸 값 — `onConfirmChange`를 주면 확인 칸을 그린다 */
  confirm?: string;
  onConfirmChange?: (value: string) => void;
  /** @default '새 비밀번호' */
  label?: ReactNode;
  /** @default '새 비밀번호 확인' */
  confirmLabel?: ReactNode;
  /** 강도 막대 아래 한 줄. 기본은 만드는 법, `rules`면 없음. null이면 그리지 않는다 */
  hint?: ReactNode;
  /** 규칙 목록(8자 이상·영문·숫자·특수문자)을 하나씩 켜지는 체크로 보인다 */
  rules?: boolean;
  /** 눈 버튼으로 새 비밀번호를 보이기 */
  revealable?: boolean;
  /** 새 비밀번호와 확인 칸을 나란히(넓은 카드). 좁으면 한 칸으로 접힌다 */
  columns?: 1 | 2;
  /** 다르다는 알림을 바로 보인다 — 저장을 눌렀을 때. 그 전에는 확인 칸을 떠나거나 길이가 같아지면 */
  showMismatch?: boolean;
  autoFocus?: boolean;
}

const HINT = '8자 이상, 영문·숫자·특수문자 중 세 가지 이상을 섞어 주세요.';

/** 강도(0~4)·이름·색과 두 칸이 같은지 — 쓰는 쪽이 저장 조건을 만든다 */
export function newPasswordState(password: string, confirm = '') {
  const score = passwordScore(password);
  return {
    score,
    strength: PASSWORD_STRENGTH[score],
    match: confirm.length > 0 && confirm === password,
    passed: PASSWORD_RULES.filter((rule) => rule.test(password)).map((rule) => rule.id),
  };
}

export function NewPasswordFields({
  idPrefix,
  password,
  onPasswordChange,
  confirm = '',
  onConfirmChange,
  label = '새 비밀번호',
  confirmLabel = '새 비밀번호 확인',
  hint,
  rules = false,
  revealable = false,
  columns = 1,
  showMismatch = false,
  autoFocus,
}: NewPasswordFieldsProps) {
  const [left, setLeft] = useState(false);
  const { score, strength, match } = newPasswordState(password, confirm);
  const withConfirm = onConfirmChange !== undefined;
  const mismatch = withConfirm && !match && confirm.length > 0 && (showMismatch || left || confirm.length >= password.length);
  const shownHint = hint === undefined ? (rules ? null : HINT) : hint;
  const describedBy = [`${idPrefix}-strength`, shownHint != null && `${idPrefix}-hint`, rules && `${idPrefix}-rules`].filter(Boolean).join(' ');

  return (
    <div className={columns === 2 ? 'new-password new-password--2' : 'new-password'}>
      <div className="module-field">
        <Label htmlFor={`${idPrefix}-new`} required>
          {label}
        </Label>
        <Input
          id={`${idPrefix}-new`}
          className="module-fill"
          type="password"
          revealable={revealable}
          autoComplete="new-password"
          autoFocus={autoFocus}
          value={password}
          aria-describedby={describedBy}
          onChange={(event) => onPasswordChange(event.target.value)}
        />
        <div id={`${idPrefix}-strength`} className="new-password-meter">
          <Progress
            value={score}
            max={4}
            segments={4}
            color={strength.color}
            size="sm"
            layout="inline"
            showValue
            formatValue={(shown) => PASSWORD_STRENGTH[shown]?.label ?? strength.label}
            aria-label="비밀번호 강도"
            aria-valuetext={strength.label}
          />
        </div>
        {/* 막대 대신 이름만 알린다 — 칸마다 읽지 않게 */}
        <LiveRegion message={score > 0 ? `비밀번호 강도 ${strength.label}` : ''} />
        {rules && (
          <ul id={`${idPrefix}-rules`} className="new-password-rules" aria-label="비밀번호 규칙">
            {PASSWORD_RULES.map((rule) => {
              const ok = rule.test(password);
              return (
                <li key={rule.id} data-ok={ok || undefined}>
                  <span className="new-password-rule-mark" aria-hidden="true">
                    <Icon name={ok ? 'check' : 'minus'} size={12} />
                  </span>
                  {rule.label}
                  <span className="nw-sr-only">{ok ? ' 충족' : ' 미충족'}</span>
                </li>
              );
            })}
          </ul>
        )}
        {shownHint != null && (
          <span id={`${idPrefix}-hint`} className="module-small">
            {shownHint}
          </span>
        )}
      </div>

      {withConfirm && (
        <div className="module-field">
          <Label htmlFor={`${idPrefix}-confirm`} required>
            {confirmLabel}
          </Label>
          <Input
            id={`${idPrefix}-confirm`}
            className="module-fill"
            type="password"
            autoComplete="new-password"
            value={confirm}
            aria-invalid={mismatch || undefined}
            aria-describedby={`${idPrefix}-match`}
            onChange={(event) => onConfirmChange(event.target.value)}
            onBlur={() => setLeft(true)}
          />
          {/* The live region stays mounted; the hint inside remounts so it rises in on each change */}
          <div id={`${idPrefix}-match`} className="new-password-match" role="status">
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
      )}
    </div>
  );
}
