import React, { forwardRef } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

export interface ValidatorProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 검증에 실패했을 때 보여줄 안내.
   * 브라우저 기본 검증(`required`, `type="email"`, `pattern` 등)이 통과하면 숨겨진다.
   */
  hint?: React.ReactNode;

  /**
   * 안내 문구가 들어갈 자리를 미리 비워 둬 레이아웃이 흔들리지 않게 한다.
   *
   * 안내는 기본이 `visibility: hidden`이라 보이지 않아도 자리를 차지한다.
   * 끄면 자리까지 없애고, 오류일 때만 나타나게 한다.
   *
   * @default true
   */
  reserveSpace?: boolean;

  /**
   * 늘 보이는 도움말("8자 이상, 숫자 포함") — 오류가 나면 그 자리를 `hint`가, 통과하면 `success`가 대신한다.
   * 주면 도움말 · 오류 · 확인이 한 자리에 겹쳐 놓여 높이가 바뀌지 않는다
   */
  help?: React.ReactNode;

  /** 값이 검증을 통과했을 때의 확인 글("쓸 수 있는 아이디예요") — 초록 글자 */
  success?: React.ReactNode;

  /**
   * 오류 · 확인 글 앞에 상태 아이콘(circle-x · circle-check)
   * @default false
   */
  icon?: boolean;

  /** 도움말 `<p>`의 id — 입력의 `aria-describedby`로 잇는다 */
  helpId?: string;

  /** 오류 안내 `<p>`의 id — 입력의 `aria-describedby`로 잇는다 */
  hintId?: string;

  /** 검증할 입력 요소. 안쪽 어디에 있어도 된다 */
  children: React.ReactNode;
}

/**
 * NEOWAVE Validator — `nw-validator`
 *
 * 브라우저 기본 폼 검증(HTML5)에 기대는 컴포넌트다. 별도 상태가 없다.
 * 사용자가 값을 바꾼 뒤(`:user-invalid` / `:user-valid`) 안쪽 입력의 테두리가
 * 오류·성공 색으로 바뀌고 안내가 나타난다. 입력에 따로 클래스를 붙일 필요는 없다.
 * 늘 보이는 도움말은 `help`, 통과했을 때의 확인 글은 `success`, 상태 아이콘은 `icon`.
 * 화면 읽기 프로그램에 닿게 하려면 입력의 `aria-describedby`를 도움말 · 안내의 `id`로 잇는다(`helpId` · `hintId`).
 *
 * @example
 * ```tsx
 * <Validator hint="올바른 이메일을 입력하세요">
 *   <Input type="email" required placeholder="me@example.com" />
 * </Validator>
 * ```
 */
export const Validator = forwardRef<HTMLDivElement, ValidatorProps>(
  ({ hint, reserveSpace = true, help, success, icon = false, helpId, hintId, className, children, ...props }, ref) => {
    const errorText = hint && (
      <p
        id={hintId}
        className={cx(
          'nw-validator__hint',
          !reserveSpace && help == null && success == null && 'nw-validator__hint--collapse',
          icon && 'nw-validator__hint--icon',
        )}
      >
        {icon && <Icon name="circle-x" size="1.15em" />}
        {hint}
      </p>
    );
    if (help == null && success == null) {
      return (
        <div ref={ref} className={cx('nw-validator', className)} {...props}>
          {children}
          {errorText}
        </div>
      );
    }
    return (
      <div ref={ref} className={cx('nw-validator', className)} {...props}>
        {children}
        <div className="nw-validator__messages">
          {help != null && (
            <p id={helpId} className="nw-validator__help">
              {help}
            </p>
          )}
          {errorText}
          {success != null && (
            <p className={cx('nw-validator__success', icon && 'nw-validator__hint--icon')}>
              {icon && <Icon name="circle-check" size="1.15em" />}
              {success}
            </p>
          )}
        </div>
      </div>
    );
  },
);

Validator.displayName = 'Validator';

export default Validator;
